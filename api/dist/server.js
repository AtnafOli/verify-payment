"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const bankManager_1 = require("./bankManager");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.post("/verify", async (req, res) => {
    console.log(req.body);
    const { bank, transactionId, account, transactionReference } = req.body;
    if (!bank || !account) {
        return res
            .status(400)
            .json({ ok: false, reason: "Missing bank or account" });
    }
    try {
        const result = await (0, bankManager_1.verify)(bank, transactionId, account, transactionReference);
        res.json(result);
    }
    catch (error) {
        res
            .status(500)
            .json({ ok: false, reason: error.message || "Server error" });
    }
});
const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
