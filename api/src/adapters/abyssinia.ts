import axios, { AxiosError } from "axios";
import { BankAdapter, VerifyResult } from "../types";

export class AbyssiniaAdapter implements BankAdapter {
  async verify(transactionId?: string, account?: string, reference?: string) {
    // 5 last digits of account number
    const suffix = account?.slice(-5);
    if (!suffix) {
      return { success: false, reason: "Account suffix required" };
    }
    console.log(reference + suffix);

    const apiUrl = `https://cs.bankofabyssinia.com/api/onlineSlip/getDetails/?id=${reference}${suffix}`;

    try {
      const response = await axios.get(apiUrl, {
        timeout: 30000,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "application/json, text/plain, */*",
        },
      });

      const jsonData = response.data;

      if (
        !jsonData ||
        !jsonData.header ||
        !jsonData.body ||
        !Array.isArray(jsonData.body)
      ) {
        return { success: false, reason: "Invalid response structure" };
      }

      if (jsonData.header.status !== "success") {
        return {
          success: false,
          reason: `API error: ${jsonData.header.status}`,
        };
      }

      if (jsonData.body.length === 0) {
        return { success: false, reason: "No transaction data found" };
      }

      const tx = jsonData.body[0];
      const amountStr = tx["Transferred Amount"] || "";
      const amount = amountStr
        ? parseFloat(amountStr.replace(/[^\d.]/g, ""))
        : undefined;
      const date = tx["Transaction Date"]
        ? new Date(tx["Transaction Date"])
        : undefined;

      return {
        success: true,
        payer: tx["Payer's Name"],
        payerAccount: tx["Source Account"],
        receiver: tx["Source Account Name"],
        receiverAccount: undefined,
        amount,
        date,
        reference: tx["Transaction Reference"],
        reason: tx["Narrative"] || null,
      };
    } catch (error) {
      if (error instanceof AxiosError) {
        return { success: false, reason: `HTTP error: ${error.message}` };
      }
      return { success: false, reason: "Unexpected error verifying Abyssinia" };
    }
  }
}
