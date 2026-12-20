import express from "express";
import { z } from "zod";
import { getBanknotesDescending } from "./utils.js";

const PORT = 3000;

const server = express();
server.use(express.json());

const SUPPORTED_BANKNOTES = [1, 5, 10, 20, 100, 500, 1000];
let atm = null;

server.post("/", (req, res) => {
  const { body } = req;

  const BanknotesSchema = z
    .object({
      banknotes: z.union([z.null(), z.array(z.number())]),
    })
    .strict();

  const result = BanknotesSchema.safeParse(body);

  if (!result.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const banknotes = body.banknotes;

  let chosenBanknotes = [];

  if (banknotes === null || banknotes.length === 0) {
    chosenBanknotes = SUPPORTED_BANKNOTES;
  } else {
    chosenBanknotes = banknotes;
  }

  const isSupportedSubset = (SUPPORTED_BANKNOTES, banknotes) =>
    banknotes.every((banknote) => SUPPORTED_BANKNOTES.includes(banknote));

  if (!isSupportedSubset(SUPPORTED_BANKNOTES, chosenBanknotes)) {
    res.status(400).json({ error: "Invalid list of banknotes!" });
    return;
  }

  atm = new Map();

  atm.set(1, 0);

  for (const banknote of chosenBanknotes) {
    atm.set(banknote, 0);
  }

  atm.set("total", 0);

  res.status(201).json({ message: "ATM is up and running!" });
});

server.post("/deposit", (req, res) => {
  if (atm === null) {
    res
      .status(400)
      .json({ error: "Cannot make transaction. ATM is not initialized!" });
    return;
  }

  const { body } = req;

  const AmountSchema = z
    .object({
      amount: z.int().positive(),
    })
    .strict();

  const result = AmountSchema.safeParse(body);

  if (!result.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const amount = body.amount;
  const transaction = {};
  let amountForMap = amount;

  // const keys = atm.keys();
  // const atmBanknotes = [...keys].filter((key) => typeof key === "number");
  // const sortedKeys = atmBanknotes.sort((a, b) => b - a);

  const sortedBanknotes = getBanknotesDescending(atm);

  for (const key of sortedBanknotes) {
    if (amountForMap / key >= 1) {
      const roundedValue = Math.floor(amountForMap / key);
      atm.set(key, atm.get(key) + roundedValue);
      transaction[key] = roundedValue;
      amountForMap = amountForMap - roundedValue * key;
    }
  }

  atm.set("total", atm.get("total") + amount);

  transaction["total"] = amount;

  res.status(201).json({
    message: `Successful DEPOSIT of ${amount} EUR!`,
    transaction: transaction,
  });
});

server.get("/withdraw", (req, res) => {
  if (atm === null) {
    res
      .status(400)
      .json({ error: "Cannot make transaction. ATM is not initialized!" });
    return;
  }

  const { query } = req;

  const AmountSchema = z
    .object({
      amount: z.coerce.number().int().positive(),
    })
    .strict();

  const result = AmountSchema.safeParse(query);

  if (!result.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }

  const amountToWithdraw = result.data.amount;

  if (amountToWithdraw > atm.get("total")) {
    res.status(400).json({ error: "Not enough money in the ATM!" });
    return;
  }

  const transaction = {};
  let amountForMap = amountToWithdraw;
  const sortedBanknotes = getBanknotesDescending(atm);

  for (const key of sortedBanknotes) {
    if (amountForMap / key >= 1) {
      const roundedValue = Math.floor(amountForMap / key);
      const value = atm.get(key);
      const valueToReduce = Math.min(value, roundedValue);

      if (valueToReduce > 0) {
        amountForMap = amountForMap - valueToReduce * key;
        transaction[key] = valueToReduce;
      }
    }
  }

  if (amountForMap > 0) {
    res
      .status(400)
      .json({ error: "Not enough banknotes to complete the transaction!" });
    return;
  }

  for (const [key, value] of Object.entries(transaction)) {
    atm.set(Number(key), atm.get(Number(key)) - value);
  }

  atm.set("total", atm.get("total") - amountToWithdraw);
  transaction["total"] = amountToWithdraw;

  res.json({
    message: `Successful WITHDRAWAL of ${amountToWithdraw} EUR!`,
    transaction: transaction,
  });
});

server.get("/balance", (req, res) => {
  if (atm === null) {
    res
      .status(400)
      .json({ error: "Cannot check balance. ATM is not initialized!" });
    return;
  }

  const balance = atm.get("total");

  res.json({
    balance: balance,
  });
});

server.listen(PORT, (error) => {
  if (error) {
    console.error("Failed to start:", error.message);
    return;
  }
  console.log(`Server is listening on port ${PORT}`);
});
