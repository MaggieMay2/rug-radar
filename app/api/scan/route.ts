// POST /api/scan  { address: "<Solana wallet or token address>" }
// 1. Reads the wallet's token accounts from Solana (Helius RPC).
// 2. Looks up each token's onchain data on CoinGecko.
// 3. Returns a Red / Yellow / Green / Grey report per token.
// If the address holds no tokens, it is treated as a token address and checked directly.

import { buildReport, TokenReport } from "../../../lib/risk";
import { lookupTokens } from "../../../lib/coingecko";

export const dynamic = "force-dynamic";

const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const MAX_TOKENS = 60;
const ORDER = { red: 0, yellow: 1, grey: 2, green: 3 } as const;

function isSolanaAddress(s: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
}

async function getTokenAccounts(owner: string, programId: string): Promise<any[]> {
  // Tolerate stray text around the URL (e.g. a pasted "RPC URL: " label or quotes).
  const raw = process.env.HELIUS_RPC_URL ?? "";
  const rpc = raw.match(/https?:\/\/\S+/)?.[0]?.replace(/["']+$/, "");
  if (!rpc) throw new Error("The Solana RPC isn't set up correctly on the server.");

  let res: Response;
  try {
    res = await fetch(rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "rug-radar",
      method: "getTokenAccountsByOwner",
      params: [owner, { programId }, { encoding: "jsonParsed" }],
    }),
    cache: "no-store",
    });
  } catch {
    // Never echo the RPC URL: it contains the API key.
    throw new Error("Couldn't reach the Solana network. Please try again in a moment.");
  }
  if (!res.ok) throw new Error(`Solana RPC returned an error (${res.status}).`);
  const json = await res.json();
  if (json.error) {
    // An address that isn't a wallet (e.g. a token mint) can return an error; treat as empty.
    return [];
  }
  return json.result?.value ?? [];
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const address = String(body?.address ?? "").trim();

    if (!isSolanaAddress(address)) {
      return Response.json(
        { error: "That doesn't look like a Solana address. Check it and try again." },
        { status: 400 }
      );
    }

    // 1. Wallet tokens from Solana
    const [classic, t22] = await Promise.all([
      getTokenAccounts(address, TOKEN_PROGRAM),
      getTokenAccounts(address, TOKEN_2022_PROGRAM),
    ]);

    const balances = new Map<string, number>();
    for (const acc of [...classic, ...t22]) {
      const info = acc?.account?.data?.parsed?.info;
      const mint: string | undefined = info?.mint;
      const ui = Number(info?.tokenAmount?.uiAmount ?? 0);
      const decimals = Number(info?.tokenAmount?.decimals ?? 0);
      if (!mint || !(ui > 0)) continue;
      if (decimals === 0 && ui <= 1) continue; // skip NFTs
      balances.set(mint, (balances.get(mint) ?? 0) + ui);
    }

    let mode: "wallet" | "token" = "wallet";
    let mints = Array.from(balances.keys());
    let truncated = false;

    // No tokens? Maybe the user pasted a token address instead of a wallet.
    if (mints.length === 0) {
      mode = "token";
      mints = [address];
    }
    if (mints.length > MAX_TOKENS) {
      mints = mints.slice(0, MAX_TOKENS);
      truncated = true;
    }

    // 2. CoinGecko onchain data
    const found = await lookupTokens(mints);

    if (mode === "token" && !found.has(address)) {
      return Response.json({
        mode: "wallet",
        address,
        tokens: [],
        message:
          "No tokens found in this wallet, and CoinGecko has no data for it as a token address either.",
      });
    }

    // 3. Reports
    const tokens: TokenReport[] = mints.map((mint) => {
      const hit = found.get(mint);
      return buildReport({
        mint,
        amount: mode === "wallet" ? balances.get(mint) ?? null : null,
        token: hit?.token ?? null,
        pool: hit?.pool ?? null,
      });
    });

    tokens.sort((a, b) => ORDER[a.flag] - ORDER[b.flag]);

    const counts = { red: 0, yellow: 0, green: 0, grey: 0 };
    for (const t of tokens) counts[t.flag]++;

    return Response.json({ mode, address, tokens, counts, truncated, checkedAt: new Date().toISOString() });
  } catch (err: any) {
    return Response.json(
      { error: err?.message ?? "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
