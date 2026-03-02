import axios, { AxiosResponse } from "axios";
import pdf from "pdf-parse";
import https from "https";
import { BankAdapter, VerifyResult } from "../types";

function titleCase(str: string): string {
  return str.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export class DashenAdapter implements BankAdapter {
  async verify(reference: string): Promise<VerifyResult> {
    const url = `https://receipt.dashensuperapp.com/receipt/${reference}`;
    const httpsAgent = new https.Agent({ rejectUnauthorized: false });

    try {
      const response: AxiosResponse<ArrayBuffer> = await axios.get(url, {
        httpsAgent,
        responseType: "arraybuffer",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          Accept: "application/pdf",
        },
        timeout: 30000,
      });

      return await this.parseDashenReceipt(response.data);
    } catch (err: any) {
      return { success: false, reason: `Fetch failed: ${err.message}` };
    }
  }

  private async parseDashenReceipt(buffer: ArrayBuffer): Promise<VerifyResult> {
    try {
      const parsed = await pdf(Buffer.from(buffer));
      const rawText = parsed.text.replace(/\s+/g, " ").trim();

      const payer = rawText.match(/Sender\s*Name\s*:?\s*(.*?)\s+Sender/i)?.[1];
      const payerAccount = rawText.match(
        /Sender\s*Account\s*:?\s*([A-Z0-9\*\-]+)/i
      )?.[1];
      const receiver = rawText.match(
        /Receiver\s*Name\s*:?\s*(.*?)\s+(?:Phone|Institution)/i
      )?.[1];
      const reference = rawText.match(
        /Transaction\s*Reference\s*:?\s*([A-Z0-9\-]+)/i
      )?.[1];
      const amountText = rawText.match(
        /Transaction\s*Amount\s*(?:ETB|Birr)?\s*([\d,]+\.?\d*)/i
      )?.[1];
      const dateRaw = rawText.match(
        /Transaction\s*Date\s*:?\s*([\d\/\-,: ]+(?:[APM]{2})?)/i
      )?.[1];

      const amount = amountText
        ? parseFloat(amountText.replace(/,/g, ""))
        : undefined;
      const date = dateRaw ? new Date(dateRaw) : undefined;

      if (payer && payerAccount && reference && amount) {
        return {
          success: true,
          payer: titleCase(payer),
          payerAccount,
          receiver: receiver ? titleCase(receiver) : undefined,
          receiverAccount: undefined,
          amount,
          date,
          reference,
          reason: null,
        };
      }

      return {
        success: false,
        reason: "Could not extract required fields from Dashen PDF",
      };
    } catch (e: any) {
      return { success: false, reason: "Error parsing Dashen PDF" };
    }
  }
}
