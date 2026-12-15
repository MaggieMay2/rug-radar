// Small helpers for the CoinGecko onchain API (Demo plan).
// The API key stays on the server (Vercel environment variable COINGECKO_API_KEY).

const BASE = "https://api.coingecko.com/api/v3/onchain";

export async function cg(path: string, revalidateSeconds: number): Promise<any> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error("COINGECKO_API_KEY is not set on the server.");

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { accept: "application/json", "x-cg-demo-api-key": key.trim() },
      // Cache responses so we stay inside the Demo plan's 30 calls/minute.
      next: { revalidate: revalidateSeconds },
    } as RequestInit);
  } catch {
    throw new Error("Couldn't reach CoinGecko. Please try again in a moment.");
  }

  if (res.status === 404) return null;
  if (res.status === 429) throw new Error("CoinGecko rate limit reached. Please wait a minute and try again.");
  if (!res.ok) throw new Error(`CoinGecko returned an error (${res.status}).`);
  return res.json();
}

// Look up many Solana tokens at once (max 30 per call) with their top pools.
// Returns a map: mint address -> { token, pool } where pool is the deepest top pool.
export async function lookupTokens(mints: string[]): Promise<Map<string, { token: any; pool: any | null }>> {
  const out = new Map<string, { token: any; pool: any | null }>();

  for (let i = 0; i < mints.length; i += 30) {
    const batch = mints.slice(i, i + 30);
    const json = await cg(`/networks/solana/tokens/multi/${batch.join(",")}?include=top_pools`, 300);
    if (!json) continue;

    const pools = new Map<string, any>();
    for (const inc of json.included ?? []) {
      if (inc?.type === "pool") pools.set(inc.id, inc);
    }

    for (const token of json.data ?? []) {
      const address: string | undefined = token?.attributes?.address;
      if (!address) continue;
      const refs: any[] = token?.relationships?.top_pools?.data ?? [];
      let best: any | null = null;
      for (const ref of refs) {
        const p = pools.get(ref?.id);
        if (!p) continue;
        const liq = parseFloat(p?.attributes?.reserve_in_usd ?? "0") || 0;
        const bestLiq = best ? parseFloat(best?.attributes?.reserve_in_usd ?? "0") || 0 : -1;
        if (liq > bestLiq) best = p;
      }
      out.set(address, { token, pool: best });
    }
  }
  return out;
}
