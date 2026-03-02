export interface Bank {
  id: number;
  name: string;
  code: string;
  bankNumbers: BankNumbers[];
}

export interface BankNumbers {
  id: number;
  bank: Bank;
  bankNumber: string;
}

export interface Transaction {
  id: string;
  amount: number;
  reference: string;
  date: string;
}

export interface VerificationResult {
  success: boolean;
  payer?: string;
  payerAccount?: string;
  receiver?: string;
  receiverAccount?: string;
  amount?: number;
  date?: Date;
  reference?: string;
  reason?: string | null;
  error?: string | null;
}
