# 🔍 Rug Radar

**A plain-language safety check for Solana tokens.** Connect your Phantom wallet (or paste any wallet or token address) and see which tokens show the warning signs of a rug pull, explained in one sentence anyone can understand.

**Live app:** [https://rug-radar-lilac.vercel.app]
**Demo video:** [https://youtube.com/shorts/Vo76c_Juwy8?si=7_xSeBxKGIMhneUj]

![Rug Radar results](docs/screenshot-results.png)

---

## The problem

Most new Solana tokens lose their liquidity within days. Many first-time buyers, including young people in Nigerian Telegram and WhatsApp crypto groups, buy tokens straight from hype posts without checking basic numbers like how old the token is or how much real money backs it. DEX charts are hard to read, so the warning signs go unseen until the money is gone.

## The solution

Rug Radar reads the tokens in your wallet from Solana, pulls each token's live onchain data from CoinGecko, and gives every token a flag:

| Flag | Meaning |
|---|---|
| 🔴 **Red** | Main pool under 3 days old, **or** under $10k liquidity, **or** a 24h price move above +200% / below −60% |
| 🟡 **Yellow** | Main pool under 14 days old, **or** a small pool (under $500k) holding less than 5% of the token's market cap/FDV, **or** 24h sells more than 2× buys (min. 20 sells) |
| 🟢 **Green** | None of the above |
| ⚪ **Grey** | CoinGecko has no trading pool data for the token |

Each flag comes with **one plain sentence using real numbers**, for example:
> "This token's main pool is only 2 days old and has $3k of liquidity behind a $2.0M market cap."

A live insight line at the top shows how the newest Solana pools are doing right now, e.g. *"Of the 40 newest Solana pools on CoinGecko, 29 (73%) have under $10k of liquidity."*

These are **risk signals, not financial advice.** A green flag does not mean a token is safe.

## Features (working now)

- Connect Phantom (read-only; never asks you to sign or move funds)
- Paste any Solana wallet address, **or** a single token address
- Red / Yellow / Green / Grey flag + one-sentence explanation per token, riskiest first
- "See the numbers" panel: pool age, liquidity, market cap/FDV, 24h volume, 24h price change, 24h buys/sells, link to the pool on GeckoTerminal
- Live "newest Solana pools" insight
- Friendly loading, empty and error messages; mobile-first layout
- CoinGecko attribution on every page

## How CoinGecko API is used

All calls go through server routes, so the API key (`COINGECKO_API_KEY`, Demo plan) is never exposed to the browser. Responses are cached to stay within Demo rate limits.

| Endpoint | Used for | Cache |
|---|---|---|
| `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | Batch lookup (up to 30 tokens per call) of each wallet token's name, symbol, market cap, FDV and its top pools | 5 min |
| (same response, `included` pools) | For each token we pick the **deepest pool** and read `pool_created_at`, `reserve_in_usd`, `price_change_percentage.h24`, `volume_usd.h24`, `transactions.h24.buys/sells` | 5 min |
| `GET /onchain/networks/solana/new_pools` (pages 1–2) | The live insight: share of the newest Solana pools with under $10k liquidity, and how many fell more than 60% in 24h | 10 min |

The risk rules live in [`lib/risk.ts`](lib/risk.ts); the CoinGecko helpers live in [`lib/coingecko.ts`](lib/coingecko.ts).

## How Solana is used

- **Wallet connection:** the "Connect Phantom" button uses Phantom's Solana provider (`window.phantom.solana.connect()`) to get the user's public key. Read-only, so no transaction is signed.
- **Onchain wallet data:** the server calls the Solana JSON-RPC method `getTokenAccountsByOwner` (via a Helius RPC endpoint, `HELIUS_RPC_URL`) for both the **SPL Token** and **Token-2022** programs, reads each token account's mint and balance, and skips empty accounts and NFTs.
- **Solana DEX pools:** every risk signal comes from Solana liquidity pools tracked by CoinGecko's onchain API (`networks/solana`).

## Tech stack

- Next.js (App Router) + TypeScript, deployed on Vercel
- CoinGecko onchain API (Demo plan)
- Solana JSON-RPC via Helius, Phantom wallet
- Built with AI assistance (Kiro and Claude) by a solo, non-developer builder

## Run it yourself

1. Clone the repo:
   ```bash
   git clone https://github.com/MaggieMay2/rug-radar.git
   cd rug-radar
   ```
2. Copy `.env.example` to `.env.local` and fill in:
   ```
   COINGECKO_API_KEY=   # free Demo key from coingecko.com/en/developers/dashboard
   HELIUS_RPC_URL=      # free mainnet RPC URL from dashboard.helius.dev
   ```
3. Install and start:
   ```bash
   npm install
   npm run dev
   ```
4. Open http://localhost:3000

**Deploying on Vercel:** import the repo, add the same two environment variables, then deploy.

## Screenshots

| Home | Results |
|---|---|
| ![Home](docs/screenshot-home.png) | ![Results](docs/screenshot-results.png) |

| Token details | Phantom connect |
|---|---|
| ![Details](docs/screenshot-details.png) | ![Phantom](docs/screenshot-phantom.png) |

## Built for

**Long Tail: CoinGecko API Hackathon on Solana** (Superteam Earn), Analytics, Data & Media track. Built during the hackathon window (from 1 Dec 2026).

## Team

Solo: Ifeoma ([@MaggieMay2](https://github.com/MaggieMay2)), a pharmacist in Nigeria learning data analysis.

## What's next

- A Telegram bot: forward a token address, get the flag back in the group chat
- Explanations in Pidgin, Hausa and Yoruba
- A weekly "Solana launch survival report" post built from the same data

---

Data by [CoinGecko](https://www.coingecko.com/en/api). Risk signals only, not financial advice.
