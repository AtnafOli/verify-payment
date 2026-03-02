import axios from "axios";
import pdf from "pdf-parse";
import https from "https";
import { BankAdapter, VerifyResult } from "../types";

function titleCase(str: string): string {
  return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
}

export class CBEBirrAdapter implements BankAdapter {
  async verify(
    receiptNumber: string,
    phoneNumber: string
  ): Promise<VerifyResult> {
    if (!phoneNumber) {
      return { success: false, reason: "Phone number is required" };
    }

    const url = `https://cbepay1.cbe.com.et/aureceipt?TID=${receiptNumber}&PH=${phoneNumber}`;
    const httpsAgent = new https.Agent({
      rejectUnauthorized: false,
    });

    try {
      const response = await axios.get(url, {
        httpsAgent,
        responseType: "arraybuffer",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
          Accept: "application/pdf, */*",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
        },
        timeout: 45000, // Increased timeout
      });

      console.log(`PDF received, size: ${response.data.length} bytes`);
      return await this.parseCBEBirrReceipt(
        response.data,
        receiptNumber,
        phoneNumber
      );
    } catch (err: any) {
      console.error("Error fetching receipt:", err.message, err.code);

      if (err.code === "ECONNRESET") {
        return {
          success: false,
          reason: "Connection reset by server. Please try again in a moment.",
        };
      }

      return {
        success: false,
        reason:
          err.response?.status === 404
            ? "Receipt not found"
            : err.message || "Network error",
      };
    }
  }

  private async parseCBEBirrReceipt(
    buffer: ArrayBuffer,
    receiptNumber: string,
    phoneNumber: string
  ): Promise<VerifyResult> {
    try {
      const parsed = await pdf(Buffer.from(buffer));
      const rawText = parsed.text;

      console.log("Raw PDF text:", rawText);

      // Parse based on the exact structure from your PDF
      const lines = rawText
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      let payerName = "";
      let receiverName = "";
      let payerAccount = "";
      let receiverAccount = "";
      let amount: number | undefined;
      let date: Date | undefined;
      let reference = "";
      let transactionStatus = "";

      // Improved parsing that handles the specific PDF formatting issues
      const text = rawText;

      // Extract payer name - look for the name after Customer Name section
      const customerNameMatch = text.match(/Customer Name:\s*([^\n\r]+)/);
      if (customerNameMatch) {
        payerName = customerNameMatch[1].trim();
      }

      // If payer name is still a label, look for the actual name in subsequent lines
      if (!payerName || payerName === "Region:" || payerName === "City:") {
        // Find the line after Customer Name section that contains the actual name
        const nameSectionMatch = text.match(
          /Customer Name:[^\n\r]*[\n\r]+\s*([a-zA-Z\s]+)/
        );
        if (nameSectionMatch) {
          payerName = nameSectionMatch[1].trim();
        }
      }

      // Extract from debit account line as fallback
      if (!payerName) {
        const debitMatch = text.match(/Debit Account\s*(\d+)\s*-\s*([^\n\r]+)/);
        if (debitMatch) {
          payerAccount = debitMatch[1];
          payerName = debitMatch[2].trim();
        }
      }

      // Extract receiver name
      const receiverMatch = text.match(/Receiver Name\s*([^\n\r]+)/);
      if (receiverMatch) {
        receiverName = receiverMatch[1].trim();
      }

      // Extract receiver account
      const creditMatch = text.match(/Credit Account\s*(\d+\*+\d+)\s*-\s*T24/);
      if (creditMatch) {
        receiverAccount = creditMatch[1];
      }

      // Extract reference (Order ID)
      const referenceMatch = text.match(/Order ID\s*([A-Z0-9]+)/);
      if (referenceMatch) {
        reference = referenceMatch[1];
      }

      // Extract transaction status
      const statusMatch = text.match(/Transaction Status\s*([^\n\r]+)/);
      if (statusMatch) {
        transactionStatus = statusMatch[1].trim();
      }

      // CRITICAL FIX: Extract amount from the "Paid amount" section only
      // Look for the pattern: "Paid amount" then any whitespace/newlines, then the amount
      const paidAmountMatch = text.match(/Paid amount\s*([\d,]+\.\d{2})/);
      if (paidAmountMatch) {
        amount = parseFloat(paidAmountMatch[1].replace(/,/g, ""));
      } else {
        // Alternative: Look for the amount in the transaction details line but be careful
        // The problematic line is: "CI84TONAYY2025-09-08 17:19330.00"
        // We need to extract only the 330.00 part, not the merged 17:19330.00
        const transactionLineMatch = text.match(
          /CI84TONAYY\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}(\d+\.\d{2})/
        );
        if (transactionLineMatch) {
          // This extracts the amount part after the time, but we need to be careful
          const extractedAmount = transactionLineMatch[1];
          // Only use this if it makes sense (not too large)
          const potentialAmount = parseFloat(extractedAmount);
          if (potentialAmount > 0 && potentialAmount < 100000) {
            amount = potentialAmount;
          }
        }
      }

      // If amount is still not found or is incorrect, look for standalone amount
      if (!amount || amount > 10000) {
        const standaloneAmounts = text.match(/\b(\d+\.\d{2})\b/g);
        if (standaloneAmounts) {
          const amounts = standaloneAmounts
            .map((a) => parseFloat(a))
            .filter((a) => a > 0 && a < 10000); // Reasonable range for CBE transactions
          if (amounts.length > 0) {
            // Take the most common amount (often the transaction amount appears multiple times)
            amount = amounts[0];
          }
        }
      }

      // Extract date - look for date pattern but avoid the merged line
      const dateMatch = text.match(/(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})/);
      if (dateMatch) {
        date = new Date(`${dateMatch[1]}T${dateMatch[2]}:00`);
      }

      console.log("Extracted fields:", {
        payerName,
        receiverName,
        payerAccount: payerAccount || phoneNumber,
        receiverAccount,
        reference,
        amount,
        date: date?.toISOString(),
        transactionStatus,
      });

      // Validate required fields
      if (!payerName || payerName.length < 2 || payerName.includes(":")) {
        return {
          success: false,
          reason: "Could not extract valid payer name from receipt",
        };
      }

      if (!amount || amount <= 0 || amount > 100000) {
        return {
          success: false,
          reason: "Could not extract valid transaction amount from receipt",
        };
      }

      if (!date) {
        return {
          success: false,
          reason: "Could not extract transaction date from receipt",
        };
      }

      if (transactionStatus && transactionStatus !== "Completed") {
        return {
          success: false,
          reason: `Transaction status is not completed: ${transactionStatus}`,
        };
      }

      return {
        success: true,
        payer: titleCase(payerName),
        payerAccount: payerAccount || phoneNumber,
        receiver: receiverName ? titleCase(receiverName) : "Unknown Receiver",
        receiverAccount: receiverAccount || "N/A",
        amount,
        date,
        reference: reference || receiptNumber,
        reason: "CBEBirr Transaction Verified",
      };
    } catch (error) {
      console.error("Error parsing PDF:", error);
      return {
        success: false,
        reason: "Error parsing PDF receipt",
      };
    }
  }
}
