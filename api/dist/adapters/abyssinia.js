"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.AbyssiniaAdapter = void 0;
const axios_1 = __importStar(require("axios"));
class AbyssiniaAdapter {
    async verify(reference, suffix) {
        if (!suffix) {
            return { success: false, reason: "Account suffix required" };
        }
        const apiUrl = `https://cs.bankofabyssinia.com/api/onlineSlip/getDetails/?id=${reference}${suffix}`;
        try {
            const response = await axios_1.default.get(apiUrl, {
                timeout: 30000,
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    Accept: "application/json, text/plain, */*",
                },
            });
            const jsonData = response.data;
            if (!jsonData ||
                !jsonData.header ||
                !jsonData.body ||
                !Array.isArray(jsonData.body)) {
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
        }
        catch (error) {
            if (error instanceof axios_1.AxiosError) {
                return { success: false, reason: `HTTP error: ${error.message}` };
            }
            return { success: false, reason: "Unexpected error verifying Abyssinia" };
        }
    }
}
exports.AbyssiniaAdapter = AbyssiniaAdapter;
