export interface VerifyResult {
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

export interface BankAdapter {
  /**
   * Verify a transaction for a bank
   * @param transactionId - transaction reference ID
   * @param account - optional account suffix
   * @param transactionReference - optional transaction reference
   */
  verify(
    transactionId?: string,
    account?: string,
    transactionReference?: string
  ): Promise<VerifyResult>;
}
