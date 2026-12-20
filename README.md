# ATM API

A small REST API that simulates an ATM, built with Node.js and Express as a personal learning project. The ATM is configured with the banknotes it supports, accepts deposits, and pays out withdrawals using as few banknotes as possible.

## Tech Stack

- Node.js (ES modules) and Express 5
- [zod](https://zod.dev) for request validation
- In-memory state (no database): the ATM resets when the server restarts
- nodemon for development

## Getting started

Requires Node.js 18 or newer

```bash
npm install
npm start        # runs node index.js
npm run dev      # restarts the server on file changes (nodemon)
```

The server listens on `http://localhost:3000`.

## How the ATM works

- Supported banknotes: `1, 5, 10, 20, 100, 500, 1000`.
- The ATM starts **uninitialized**. Deposit, withdraw and balance return an error until it is initialized with `POST /`.
- The banknote `1` is always supported, so any whole amount can be paid.
- Deposits and withdrawals use the fewest banknotes possible (largest banknotes first).
- A withdrawal can only use banknotes that the ATM currently holds.
- Initializing again resets the ATM.

## Endpoints

### `POST /` - initialize the ATM

Body:

```json
{ "banknotes": [10, 20, 100] }
```

`banknotes` is an array of supported values, or `null` / `[]` to support all of them. Banknote `1` is added automatically.

Response `201`:

```json
{ "message": "ATM is up and running!" }
```

Errors (`400`):

```json
{ "error": "Invalid list of banknotes!" }
```

(the list contains an unsupported banknote), or `{ "error": "Invalid request body" }` (wrong shape or types).

### `POST /deposit` - deposit money

Body (`amount` is a positive whole number):

```json
{ "amount": 390 }
```

Response `201`:

```json
{
  "message": "Successful DEPOSIT of 390 EUR!",
  "transaction": { "10": 1, "20": 4, "100": 3, "total": 390 }
}
```

`transaction` lists the banknotes used in this deposit, and `total` is the amount deposited (not the ATM's balance).

Errors (`400`): `Cannot make transaction. ATM is not initialized!`, `Invalid request body`.

### `GET /withdraw?amount={number}` - withdraw money

Example: `GET /withdraw?amount=70`

Response `200`:

```json
{
  "message": "Successful WITHDRAWAL of 70 EUR!",
  "transaction": { "10": 1, "20": 3, "total": 70 }
}
```

Errors (`400`):

- ATM not initialized: `Cannot make transaction. ATM is not initialized!`
- Invalid or missing `amount`: `Invalid query`
- Amount larger than the ATM's total: `Not enough money in the ATM!`
- Not the right banknotes for the amount: `Not enough banknotes to complete the transaction!`

### `GET /balance` - check the balance

Response `200`:

```json
{ "balance": 320 }
```

Error (`400`): `Cannot check balance. ATM is not initialized!`

## Example session

Run these in order (Postman or curl). The state lives in memory, so the order matters.

1. `GET /balance` -> `400`, not initialized
2. `POST /` with `{ "banknotes": [10, 20, 100] }` -> `201`
3. `POST /deposit` with `{ "amount": 390 }` -> `100: 3, 20: 4, 10: 1`
4. `GET /withdraw?amount=95` -> `400`, not enough banknotes (ATM unchanged)
5. `GET /withdraw?amount=90` -> `20: 4, 10: 1`
6. `GET /withdraw?amount=90` -> `400`, not enough banknotes (only `100`s left)
7. `GET /withdraw?amount=300` -> `100: 3`
8. `GET /withdraw?amount=10` -> `400`, not enough money
9. `GET /balance` -> `{ "balance": 0 }`

Invalid input examples:

- `POST /` with `{ "banknotes": [7, 13] }` -> `Invalid list of banknotes!`
- `POST /deposit` with `{ "amount": -5 }`, `0`, `2.5` or `"20"` -> `Invalid request body`
- `GET /withdraw?amount=abc` -> `Invalid query`

## Design decisions

- **`Map` for the ATM.** The banknote values are numbers, and a `Map` lets me use them as number keys. The helper `getBanknotesDescending` in `utils.js` gives me the banknotes from largest to smallest, without the `"total"` entry.
- **Greedy algorithm.** For each banknote, starting from the largest, I take as many as fit into the amount that's left. When withdrawing, I can't take more than the ATM has. If some amount is still left at the end, the ATM can't pay it.
- **Check first, change later.** I validate the request with zod and work out the transaction first. The ATM is only changed after all the checks pass, so a failed request doesn't change anything.
- **Query values are strings.** The `amount` in `/withdraw` arrives as a string, so I convert it to a number with `z.coerce.number()` before checking it.

## Project structure

```
index.js   # Express server and routes
utils.js   # helper that returns the ATM's banknotes, largest first
```
