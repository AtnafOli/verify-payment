import { Bank, BankNumbers, VerificationResult } from "@/types/bank";
import axios from "axios";

const banksApiUrl = import.meta.env.VITE_BANKS_API_URL;

if (!banksApiUrl) {
  throw new Error("VITE_BANKS_API_URL environment variable is not set");
}

const paymentVerificationApiUrl = import.meta.env
  .VITE_PAYMENT_VERIFICATION_API_URL;

if (!paymentVerificationApiUrl) {
  throw new Error(
    "VITE_PAYMENT_VERIFICATION_API_URL environment variable is not set"
  );
}

export async function getBanks(): Promise<Bank[]> {
  const response = await axios.get<Bank[]>(`${banksApiUrl}/depository-banks`);
  return response.data;
}

export async function getBankAccounts(bankId: string): Promise<BankNumbers[]> {
  const response = await axios.get<BankNumbers[]>(
    `${banksApiUrl}/depository-banks/${bankId}/numbers`
  );
  return response.data;
}

export async function verifyTransaction(
  bankName: string,
  accountNumber: string,
  reference?: string,
  transactionId?: string,
  receiptNumber?: string
): Promise<VerificationResult> {
  const response = await axios.post<VerificationResult>(
    `${paymentVerificationApiUrl}/verify`,
    {
      bank: bankName,
      account: accountNumber,
      transactionReference: reference,
      transactionId,
      receiptNumber,
      phoneNumber: accountNumber,
    }
  );
  console.log(response);
  return response.data;
}

const banksService = {
  getBanks,
  getBankAccounts,
  verifyTransaction,
};

export default banksService;
