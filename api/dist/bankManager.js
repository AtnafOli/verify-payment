"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verify = verify;
const abyssinia_1 = require("./adapters/abyssinia");
const awash_1 = require("./adapters/awash");
const cbe_1 = require("./adapters/cbe");
const dashen_1 = require("./adapters/dashen");
const adapters = {
    cbe: new cbe_1.CBEAdapter(),
    dashen: new dashen_1.DashenAdapter(),
    abyssinia: new abyssinia_1.AbyssiniaAdapter(),
    awash: new awash_1.AwashAdapter(),
};
async function verify(bank, transactionId, account, transactionReference) {
    const adapter = adapters[bank.toLowerCase()];
    if (!adapter) {
        return {
            success: false,
            error: "BANK_NOT_SUPPORTED",
        };
    }
    try {
        return await adapter.verify(transactionId, account, transactionReference);
    }
    catch (err) {
        return {
            success: false,
            error: err.message || "Unknown error during verification",
        };
    }
}
