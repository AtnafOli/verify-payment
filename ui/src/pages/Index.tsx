"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Building,
  CreditCard,
  ArrowRight,
  Receipt,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import banksService from "@/services/banks.service";
import { Bank, BankNumbers, VerificationResult } from "@/types/bank";

const Index = () => {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [accounts, setAccounts] = useState<BankNumbers[]>([]);
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<BankNumbers | null>(
    null
  );
  const [reference, setReference] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [verificationResult, setVerificationResult] =
    useState<VerificationResult | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const { toast } = useToast();

  useEffect(() => {
    const fetchBanks = async () => {
      try {
        setIsLoading(true);
        const data = await banksService.getBanks();
        setBanks(data);
      } catch (error) {
        toast({
          title: "Error loading banks",
          description: "Please check your connection and try again",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchBanks();
  }, [toast]);

  useEffect(() => {
    if (selectedBank) {
      setAccounts(selectedBank.bankNumbers || []);
      setSelectedAccount(null);
      if (selectedBank.code.toLowerCase() !== "cbebirr") {
        setReceiptNumber("");
      }
    }
  }, [selectedBank]);

  const isCbeBirr = selectedBank?.code.toLowerCase() === "cbebirr";

  const resetForm = () => {
    setVerificationResult(null);
    setReference("");
    setTransactionId("");
    setReceiptNumber("");
  };

  const handleVerify = async () => {
    if (!selectedBank || !selectedAccount) {
      toast({
        title: "Missing Information",
        description: "Please select both a bank and an account number",
        variant: "destructive",
      });
      return;
    }

    if (isCbeBirr && !receiptNumber) {
      toast({
        title: "Missing Receipt Number",
        description: "Receipt number is required for CBE Birr transactions",
        variant: "destructive",
      });
      return;
    }

    if (!isCbeBirr && !reference && !transactionId) {
      toast({
        title: "Missing Transaction Details",
        description: "Please provide either a transaction reference or ID",
        variant: "destructive",
      });
      return;
    }

    setIsVerifying(true);
    try {
      let result: VerificationResult;

      if (isCbeBirr) {
        result = await banksService.verifyTransaction(
          selectedBank.code,
          selectedAccount.bankNumber,
          undefined,
          undefined,
          receiptNumber
        );
      } else {
        result = await banksService.verifyTransaction(
          selectedBank.code,
          selectedAccount.bankNumber,
          reference || undefined,
          transactionId || undefined
        );
      }

      setVerificationResult(result);
    } catch (err) {
      toast({
        title: "Verification Failed",
        description: "Could not verify this transaction. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const getStatusIcon = (success?: boolean) => {
    if (success === true)
      return <CheckCircle2 className="h-16 w-16 text-success" />;
    if (success === false)
      return <XCircle className="h-16 w-16 text-destructive" />;
    return <Clock className="h-16 w-16 text-warning" />;
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8 lg:p-12">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="bg-primary/10 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-5 shadow-md">
            <ShieldCheck className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-3 tracking-tight">
            Transaction Verification
          </h1>
          <p className="text-muted-foreground text-lg max-w-lg mx-auto">
            Securely verify your bank transactions with ease
          </p>
        </div>

        <div className="grid md:grid-cols-5 gap-6 lg:gap-8">
          {/* Left - Form */}
          <div className="md:col-span-3 space-y-6">
            <Card className="border border-border/40 shadow-lg overflow-hidden rounded-xl">
              <CardHeader className="bg-gradient-to-r from-primary to-primary/80 text-white py-5">
                <CardTitle className="text-xl font-medium flex items-center">
                  <CreditCard className="h-5 w-5 mr-2 opacity-90" />
                  Verification Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6 bg-card">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <RefreshCw className="h-8 w-8 text-primary animate-spin mb-4" />
                    <p className="text-muted-foreground">Loading banks...</p>
                  </div>
                ) : (
                  <>
                    {/* Bank Select */}
                    <div className="space-y-2.5">
                      <Label
                        htmlFor="bank-select"
                        className="text-sm font-medium text-foreground flex items-center"
                      >
                        <Building className="h-4 w-4 mr-2 text-muted-foreground" />
                        Bank
                      </Label>
                      <div className="relative">
                        <Select
                          value={selectedBank?.id.toString() || ""}
                          onValueChange={(val) =>
                            setSelectedBank(
                              banks.find((b) => b.id === parseInt(val)) || null
                            )
                          }
                        >
                          <SelectTrigger
                            id="bank-select"
                            className="bg-background border-input focus:ring-2 focus:ring-ring focus:border-primary h-11 transition-all"
                          >
                            <SelectValue placeholder="Choose a bank" />
                          </SelectTrigger>
                          <SelectContent>
                            {banks.length > 0 ? (
                              banks.map((bank) => (
                                <SelectItem
                                  key={bank.id}
                                  value={bank.id.toString()}
                                  className="py-2.5 flex justify-between"
                                >
                                  <span>{bank.name}</span>
                                  <Badge
                                    variant="outline"
                                    className="ml-2 bg-secondary text-secondary-foreground"
                                  >
                                    {bank.bankNumbers.length}{" "}
                                    {bank.bankNumbers.length === 1
                                      ? "Account"
                                      : "Accounts"}
                                  </Badge>
                                </SelectItem>
                              ))
                            ) : (
                              <div className="py-2 text-center text-muted-foreground">
                                <AlertCircle className="h-4 w-4 mx-auto mb-2" />
                                No banks available
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Account Select */}
                    <div className="space-y-2.5">
                      <Label
                        htmlFor="account-select"
                        className="text-sm font-medium text-foreground"
                      >
                        Account Number
                      </Label>
                      <Select
                        value={selectedAccount?.id.toString() || ""}
                        onValueChange={(val) =>
                          setSelectedAccount(
                            accounts.find((a) => a.id === parseInt(val)) || null
                          )
                        }
                        disabled={!selectedBank || accounts.length === 0}
                      >
                        <SelectTrigger
                          id="account-select"
                          className="bg-background border-input focus:ring-2 focus:ring-ring focus:border-primary h-11 transition-all"
                        >
                          <SelectValue
                            placeholder={
                              !selectedBank
                                ? "Select a bank first"
                                : accounts.length
                                ? "Select an account"
                                : "No accounts available"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {accounts.length > 0 ? (
                            accounts.map((acc) => (
                              <SelectItem
                                key={acc.id}
                                value={acc.id.toString()}
                              >
                                {acc.bankNumber}
                              </SelectItem>
                            ))
                          ) : (
                            <div className="py-2 text-center text-muted-foreground">
                              No accounts available
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* CBE Birr - Only Receipt */}
                    {isCbeBirr && (
                      <div className="space-y-2.5">
                        <Label
                          htmlFor="receipt"
                          className="text-sm font-medium text-foreground flex items-center"
                        >
                          <Receipt className="h-4 w-4 mr-2 text-muted-foreground" />
                          Receipt Number
                        </Label>
                        <Input
                          id="receipt"
                          placeholder="e.g., CI84TONAYY"
                          value={receiptNumber}
                          onChange={(e) => setReceiptNumber(e.target.value)}
                          className="bg-background border-input focus:ring-2 focus:ring-ring focus:border-primary h-11 transition-all"
                        />
                      </div>
                    )}

                    {/* Other Banks - Reference & Transaction ID */}
                    {!isCbeBirr && selectedBank && (
                      <div className="space-y-5">
                        <div className="space-y-2.5">
                          <Label
                            htmlFor="reference"
                            className="text-sm font-medium text-foreground"
                          >
                            Transaction Reference
                          </Label>
                          <Input
                            id="reference"
                            placeholder="e.g., TXN-36721895"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            className="bg-background border-input focus:ring-2 focus:ring-ring focus:border-primary h-11 transition-all"
                          />
                        </div>
                        <div className="relative">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-border"></div>
                          </div>
                          <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-card px-2 text-muted-foreground">
                              OR
                            </span>
                          </div>
                        </div>
                        <div className="space-y-2.5">
                          <Label
                            htmlFor="transactionId"
                            className="text-sm font-medium text-foreground"
                          >
                            Transaction ID
                          </Label>
                          <Input
                            id="transactionId"
                            placeholder="Enter transaction ID"
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            className="bg-background border-input focus:ring-2 focus:ring-ring focus:border-primary h-11 transition-all"
                          />
                        </div>
                      </div>
                    )}

                    <Button
                      onClick={handleVerify}
                      disabled={isVerifying || isLoading}
                      className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-all duration-200 mt-2"
                    >
                      {isVerifying ? (
                        <span className="flex items-center">
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Verifying...
                        </span>
                      ) : (
                        <span className="flex items-center">
                          Verify Transaction{" "}
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right - Result */}
          <div className="md:col-span-2">
            {verificationResult ? (
              <Card
                className={`border shadow-lg h-full transition-all duration-300 rounded-xl ${
                  verificationResult.success
                    ? "bg-success/5 border-l-4 border-l-success"
                    : "bg-destructive/5 border-l-4 border-l-destructive"
                }`}
              >
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="text-center mb-6">
                    {getStatusIcon(verificationResult.success)}
                    <h2
                      className={`text-2xl font-bold mt-4 ${
                        verificationResult.success
                          ? "text-success"
                          : "text-destructive"
                      }`}
                    >
                      {verificationResult.success
                        ? "Transaction Verified"
                        : "Verification Failed"}
                    </h2>
                    {verificationResult.error && (
                      <p className="text-destructive mt-2 text-sm">
                        {verificationResult.error}
                      </p>
                    )}
                  </div>

                  <div className="flex-grow space-y-3 text-sm">
                    {verificationResult.amount && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Amount
                        </span>
                        <span className="font-bold text-foreground">
                          {verificationResult.amount}
                        </span>
                      </div>
                    )}
                    {verificationResult.reference && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Reference
                        </span>
                        <span className="font-semibold text-foreground">
                          {verificationResult.reference}
                        </span>
                      </div>
                    )}
                    {verificationResult.date && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Date
                        </span>
                        <span className="font-semibold text-foreground">
                          {new Date(verificationResult.date).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {verificationResult.payer && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Payer
                        </span>
                        <span className="font-semibold text-foreground">
                          {verificationResult.payer}
                        </span>
                      </div>
                    )}
                    {verificationResult.payerAccount && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Payer Account
                        </span>
                        <span className="font-semibold text-foreground break-all">
                          {verificationResult.payerAccount}
                        </span>
                      </div>
                    )}
                    {verificationResult.receiver && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Receiver
                        </span>
                        <span className="font-semibold text-foreground">
                          {verificationResult.receiver}
                        </span>
                      </div>
                    )}
                    {verificationResult.receiverAccount && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Receiver Account
                        </span>
                        <span className="font-semibold text-foreground break-all">
                          {verificationResult.receiverAccount}
                        </span>
                      </div>
                    )}
                    {verificationResult.reason && (
                      <div className="flex justify-between py-2.5 border-b border-border">
                        <span className="font-medium text-muted-foreground">
                          Reason
                        </span>
                        <span className="font-semibold text-foreground">
                          {verificationResult.reason}
                        </span>
                      </div>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    onClick={resetForm}
                    className="mt-6 border-border hover:bg-secondary text-foreground transition-all duration-200"
                  >
                    Verify Another Transaction
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="border border-border/40 shadow-lg bg-secondary/30 h-full flex items-center justify-center rounded-xl">
                <CardContent className="p-6 text-center">
                  <div className="bg-background rounded-full p-4 w-20 h-20 mx-auto mb-4 flex items-center justify-center shadow-sm">
                    <ShieldCheck className="h-10 w-10 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    Verification Results
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    Complete the form and verify a transaction to see the
                    results here.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
