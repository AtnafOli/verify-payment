"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AwashAdapter = void 0;
const puppeteer_1 = __importDefault(require("puppeteer"));
const https_1 = __importDefault(require("https"));
function titleCase(str) {
    return str.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
class AwashAdapter {
    async verify(transactionId, accountSuffix) {
        if (!accountSuffix) {
            return { success: false, reason: "Account suffix required" };
        }
        const fullUrl = `https://awashpay.awashbank.com:8225/${transactionId}-${accountSuffix}`;
        let browser;
        try {
            browser = await puppeteer_1.default.launch({
                headless: true,
                args: [
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--ignore-certificate-errors",
                ],
                executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
            });
            const page = await browser.newPage();
            const httpsAgent = new https_1.default.Agent({ rejectUnauthorized: false });
            await page.goto(fullUrl, { waitUntil: "networkidle2", timeout: 30000 });
            const htmlContent = await page.evaluate(() => document.body.innerText);
            await browser.close();
            return this.parseAwashReceipt(htmlContent);
        }
        catch (err) {
            if (browser)
                await browser.close();
            return {
                success: false,
                reason: `Failed to fetch Awash receipt: ${err.message}`,
            };
        }
    }
    parseAwashReceipt(rawText) {
        try {
            const cleanText = rawText.replace(/\s+/g, " ").trim();
            // Sender/Receiver
            const payer = cleanText.match(/Sender Name\s*:?\s*(.*?)\s+Receiver/i)?.[1];
            const payerAccount = cleanText.match(/Sender Account\s*:?\s*([\d\*\/]+)/i)?.[1];
            const receiver = cleanText.match(/Receiver Name\s*:?\s*(.*?)\s+Reason/i)?.[1];
            const receiverAccount = cleanText.match(/Receiver Account\s*:?\s*([\d\*]+)/i)?.[1];
            // Transaction info
            const amountText = cleanText.match(/Amount\s*:?\s*([\d,\.]+)\s*ETB/i)?.[1];
            const chargeText = cleanText.match(/Charge\s*:?\s*([\d,\.]+)\s*ETB/i)?.[1];
            const vatText = cleanText.match(/VAT\s*:?\s*([\d,\.]+)\s*ETB/i)?.[1];
            const reference = cleanText.match(/Transaction ID\s*:?\s*([\d]+)/i)?.[1];
            const dateRaw = cleanText.match(/Transaction Date\s*:?\s*([\d\- :]+)/i)?.[1];
            const reason = cleanText.match(/Reason\s*:?\s*(.*?)\s+Transaction ID/i)?.[1];
            const amount = amountText
                ? parseFloat(amountText.replace(/,/g, ""))
                : undefined;
            const charge = chargeText
                ? parseFloat(chargeText.replace(/,/g, ""))
                : undefined;
            const vat = vatText ? parseFloat(vatText.replace(/,/g, "")) : undefined;
            const date = dateRaw ? new Date(dateRaw) : undefined;
            if (payer && payerAccount && receiver && reference && amount && date) {
                return {
                    success: true,
                    payer: titleCase(payer),
                    payerAccount,
                    receiver: titleCase(receiver),
                    receiverAccount,
                    amount,
                    date,
                    reference,
                    reason: reason || null,
                };
            }
            return {
                success: false,
                reason: "Could not extract all required fields from Awash receipt",
            };
        }
        catch (err) {
            return {
                success: false,
                reason: `Error parsing Awash receipt: ${err.message}`,
            };
        }
    }
}
exports.AwashAdapter = AwashAdapter;
