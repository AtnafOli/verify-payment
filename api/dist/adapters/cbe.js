"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CBEAdapter = void 0;
const puppeteer_1 = __importDefault(require("puppeteer"));
const axios_1 = __importDefault(require("axios"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
const https_1 = __importDefault(require("https"));
function titleCase(str) {
    return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
}
class CBEAdapter {
    async verify(transactionId, account, trxnRef) {
        // last 8 digits of the account number
        const accountSuffix = account?.slice(-8);
        if (!accountSuffix)
            return { success: false, reason: "Account suffix required" };
        const fullId = `${trxnRef}${accountSuffix}`;
        const url = `https://apps.cbe.com.et:100/?id=${fullId}`;
        const httpsAgent = new https_1.default.Agent({ rejectUnauthorized: false });
        try {
            const response = await axios_1.default.get(url, {
                httpsAgent,
                responseType: "arraybuffer",
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
                    Accept: "application/pdf",
                },
                timeout: 30000,
            });
            return await this.parseCBEReceipt(response.data);
        }
        catch (directErr) {
            let browser;
            try {
                browser = await puppeteer_1.default.launch({
                    headless: true,
                    args: [
                        "--no-sandbox",
                        "--disable-setuid-sandbox",
                        "--ignore-certificate-errors",
                        "--disable-dev-shm-usage",
                        "--disable-gpu",
                    ],
                    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
                });
                const page = await browser.newPage();
                let detectedPdfUrl = null;
                page.on("response", async (response) => {
                    const contentType = response.headers()["content-type"];
                    if (contentType?.includes("pdf"))
                        detectedPdfUrl = response.url();
                });
                await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
                await new Promise((res) => setTimeout(res, 3000));
                await browser.close();
                if (!detectedPdfUrl)
                    return { success: false, reason: "Cannot Find the transaction." };
                const pdfRes = await axios_1.default.get(detectedPdfUrl, {
                    httpsAgent,
                    responseType: "arraybuffer",
                });
                return await this.parseCBEReceipt(pdfRes.data);
            }
            catch (puppetErr) {
                if (browser)
                    await browser.close();
                return {
                    success: false,
                    reason: `Both direct and Puppeteer failed: ${puppetErr.message}`,
                };
            }
        }
    }
    async parseCBEReceipt(buffer) {
        try {
            const parsed = await (0, pdf_parse_1.default)(Buffer.from(buffer));
            const rawText = parsed.text.replace(/\s+/g, " ").trim();
            let payerName = rawText
                .match(/Payer\s*:?\s*(.*?)\s+Account/i)?.[1]
                ?.trim();
            let receiverName = rawText
                .match(/Receiver\s*:?\s*(.*?)\s+Account/i)?.[1]
                ?.trim();
            const accountMatches = [
                ...rawText.matchAll(/Account\s*:?\s*([A-Z0-9]?\*{4}\d{4})/gi),
            ];
            const payerAccount = accountMatches?.[0]?.[1];
            const receiverAccount = accountMatches?.[1]?.[1];
            const reason = rawText
                .match(/Reason\s*\/\s*Type of service\s*:?\s*(.*?)\s+Transferred Amount/i)?.[1]
                ?.trim();
            const amountText = rawText.match(/Transferred Amount\s*:?\s*([\d,]+\.\d{2})\s*ETB/i)?.[1];
            const referenceMatch = rawText
                .match(/Reference No\.?\s*\(VAT Invoice No\)\s*:?\s*([A-Z0-9]+)/i)?.[1]
                ?.trim();
            const dateRaw = rawText
                .match(/Payment Date & Time\s*:?\s*([\d\/,: ]+[APM]{2})/i)?.[1]
                ?.trim();
            const amount = amountText
                ? parseFloat(amountText.replace(/,/g, ""))
                : undefined;
            const date = dateRaw ? new Date(dateRaw) : undefined;
            payerName = payerName ? titleCase(payerName) : undefined;
            receiverName = receiverName ? titleCase(receiverName) : undefined;
            if (payerName &&
                payerAccount &&
                receiverName &&
                receiverAccount &&
                amount &&
                date &&
                referenceMatch) {
                return {
                    success: true,
                    payer: payerName,
                    payerAccount,
                    receiver: receiverName,
                    receiverAccount,
                    amount,
                    date,
                    reference: referenceMatch,
                    reason: reason || null,
                };
            }
            else {
                return {
                    success: false,
                    reason: "Could not extract all required fields from PDF.",
                };
            }
        }
        catch (parseErr) {
            return { success: false, reason: "Error parsing PDF data" };
        }
    }
}
exports.CBEAdapter = CBEAdapter;
