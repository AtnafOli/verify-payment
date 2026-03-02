import { AbyssiniaAdapter } from "./adapters/abyssinia";
import { AwashAdapter } from "./adapters/awash";
import { CBEAdapter } from "./adapters/cbe";
import { DashenAdapter } from "./adapters/dashen";
import { CBEBirrAdapter } from "./adapters/cbeBirr";
import { BankAdapter, VerifyResult } from "./types";

const adapters: Record<string, BankAdapter> = {
  cbe: new CBEAdapter(),
  cbebirr: new CBEBirrAdapter(),
  dashen: new DashenAdapter(),
  abyssinia: new AbyssiniaAdapter(),
  awash: new AwashAdapter(),
};

export async function verify(
  bank: string,
  transactionId?: string,
  account?: string,
  transactionReference?: string,
  receiptNumber?: string,
  phoneNumber?: string
): Promise<VerifyResult> {
  const adapter = adapters[bank.toLowerCase()];
  if (!adapter) {
    return {
      success: false,
      error: "BANK_NOT_SUPPORTED",
    };
  }

  try {
    if (bank.toLowerCase() === "cbebirr") {
      if (!receiptNumber || !phoneNumber) {
        return {
          success: false,
          error: "Receipt number and phone number are required for CBEBirr",
        };
      }
      return await (adapter as CBEBirrAdapter).verify(
        receiptNumber,
        phoneNumber
      );
    }

    return await adapter.verify(transactionId, account, transactionReference);
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Unknown error during verification",
    };
  }
}
