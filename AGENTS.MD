# Project: Rug Radar

Problem: New Solana token buyers can't tell which tokens show rug-pull warning signs.
User: First-time crypto buyers in Nigerian Telegram/WhatsApp groups, mostly on phones.
Done statement: User connects Phantom or pastes a Solana wallet address and sees each token with a Red/Yellow/Green flag and one plain sentence explaining why, from live CoinGecko onchain data.

Must-have features (build in this order, one at a time):
1. Paste a Solana wallet address -> list its tokens using a server route that calls HELIUS_RPC_URL (getTokenAccountsByOwner, Token and Token-2022 programs, jsonParsed). Skip zero balances.
2. For each token, fetch CoinGecko onchain data server-side: https://api.coingecko.com/api/v3/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools with header x-cg-demo-api-key = COINGECKO_API_KEY. Show name, symbol, liquidity (reserve_in_usd), FDV/market cap, 24h volume, 24h price change, pool created date, 24h buys vs sells. Cache 5 minutes.
3. Flags:
   - Red if ANY: pool under 3 days old; liquidity under $10,000; 24h price change above +200% or below -60%.
   - Yellow if ANY: pool under 14 days old; liquidity under 5% of FDV or market cap; 24h sells more than 2x buys.
   - Green: none of the above.
   - Grey "Not enough data": CoinGecko has no pool for the token.
   Each token shows a coloured dot plus the word, and ONE plain sentence with real numbers, e.g. "This token is 2 days old and has only $3,000 of liquidity behind a $2M value."
4. "Connect Phantom" button using window.phantom.solana.connect(); fills the address and runs the scan. If Phantom is missing, link to phantom.com.
5. Footer: "Data by CoinGecko" linking to coingecko.com, and "Risk signals only — not financial advice."

Should-have (only after must-haves work): top line from /onchain/networks/solana/new_pools: "Of the N newest Solana pools, X% have under $10k liquidity." Cache 10 minutes.

Tools: Next.js, deployed on Vercel. All API calls in server routes so keys stay hidden.
Design: one clean, mobile-first page; big readable text; calm colours; flags never rely on colour alone. Friendly loading, empty and error messages.

Rules:
- I'm not a developer. Explain things in plain language.
- Build one feature at a time and tell me how to test it.
- Never put API keys in the code. Use .env.local, and .env.example with empty values.
- Never invent or hard-code data. Show "Not enough data" instead.
- Stay under CoinGecko Demo limits (30 calls/min): batch and cache.
- Wording: "risk signals", never "this is a scam".
- Explain errors before you fix them.
- Make a git commit after each feature that works.
- Keep changes small. I have limited Kiro credits.
- The terminal does not work. Never run terminal commands. Write and edit files directly using file tools only.
- Deployment is via GitHub push → Vercel build. After each feature, list exactly which files changed.