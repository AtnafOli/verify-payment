"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashenAdapter = void 0;
const axios_1 = __importDefault(require("axios"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
const https_1 = __importDefault(require("https"));
function titleCase(str) {
    return str.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
class DashenAdapter {
    async verify(reference) {
        const url = `https://receipt.dashensuperapp.com/receipt/${reference}`;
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
            return await this.parseDashenReceipt(response.data);
        }
        catch (err) {
            return { success: false, reason: `Fetch failed: ${err.message}` };
        }
    }
    async parseDashenReceipt(buffer) {
        try {
            const parsed = await (0, pdf_parse_1.default)(Buffer.from(buffer));
            const rawText = parsed.text.replace(/\s+/g, " ").trim();
            const payer = rawText.match(/Sender\s*Name\s*:?\s*(.*?)\s+Sender/i)?.[1];
            const payerAccount = rawText.match(/Sender\s*Account\s*:?\s*([A-Z0-9\*\-]+)/i)?.[1];
            const receiver = rawText.match(/Receiver\s*Name\s*:?\s*(.*?)\s+(?:Phone|Institution)/i)?.[1];
            const reference = rawText.match(/Transaction\s*Reference\s*:?\s*([A-Z0-9\-]+)/i)?.[1];
            const amountText = rawText.match(/Transaction\s*Amount\s*(?:ETB|Birr)?\s*([\d,]+\.?\d*)/i)?.[1];
            const dateRaw = rawText.match(/Transaction\s*Date\s*:?\s*([\d\/\-,: ]+(?:[APM]{2})?)/i)?.[1];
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
        }
        catch (e) {
            return { success: false, reason: "Error parsing Dashen PDF" };
        }
    }
}
exports.DashenAdapter = DashenAdapter;
