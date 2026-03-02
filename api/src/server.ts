import express from "express";
import cors from "cors";
import { verify } from "./bankManager";

const app = express();

app.use(cors());
app.use(express.json());

app.post("/verify", async (req, res) => {
  console.log(req.body);
  const {
    bank,
    transactionId,
    account,
    transactionReference,
    receiptNumber,
    phoneNumber,
  } = req.body;

  try {
    const result = await verify(
      bank,
      transactionId,
      account,
      transactionReference,
      receiptNumber,
      phoneNumber
    );
    res.json(result);
  } catch (error: any) {
    res
      .status(500)
      .json({ ok: false, reason: error.message || "Server error" });
  }
});

const PORT = 3000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
