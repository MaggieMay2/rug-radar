# Rug Radar

Paste a Solana wallet address and get instant Red / Yellow / Green risk signals
for every token you hold — powered by CoinGecko onchain data and Helius RPC.

Built for first-time crypto buyers who need plain-language warnings, not charts.

---

## Getting started

**1. Install dependencies** (one-time, needs Node.js ≥ 18)

```bash
npm install
```

**2. Add your API keys**

Copy `.env.example` to a new file called `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

Then open `.env.local` and paste in:
- `COINGECKO_API_KEY` — get a free Demo key at [coingecko.com/api](https://www.coingecko.com/api)
- `HELIUS_RPC_URL` — get a free RPC URL at [helius.dev](https://www.helius.dev)

> `.env.local` is listed in `.gitignore` and will never be committed to git.

**3. Run the development server**

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Add `COINGECKO_API_KEY` and `HELIUS_RPC_URL` in Vercel's Environment Variables settings.
4. Deploy — Vercel handles everything else.

---

## Stack

- [Next.js 14](https://nextjs.org) (App Router)
- [Helius](https://helius.dev) — Solana RPC
- [CoinGecko API](https://www.coingecko.com/api) — onchain token data

---

*Risk signals only — not financial advice.*
