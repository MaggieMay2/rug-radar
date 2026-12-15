// GET /api/insight
// "This week on Solana": how many of the newest Solana pools on CoinGecko
// already have very low liquidity. Cached for 10 minutes.

import { cg } from "../../../lib/coingecko";
import { RULES, toNum } from "../../../lib/risk";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pages = await Promise.all([
      cg("/networks/solana/new_pools?page=1", 600),
      cg("/networks/solana/new_pools?page=2", 600),
    ]);

    const pools: any[] = pages.flatMap((p) => p?.data ?? []);
    const total = pools.length;
    if (total === 0) return Response.json({ total: 0 });

    let low = 0;
    let dumped = 0;
    for (const p of pools) {
      const liq = toNum(p?.attributes?.reserve_in_usd) ?? 0;
      if (liq < RULES.redLiquidityUsd) low++;
      const pc = toNum(p?.attributes?.price_change_percentage?.h24);
      if (pc !== null && pc < RULES.redDumpPct) dumped++;
    }

    return Response.json({
      total,
      lowLiquidity: low,
      lowLiquidityPct: Math.round((low / total) * 100),
      dumped,
      threshold: RULES.redLiquidityUsd,
      checkedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return Response.json({ error: err?.message ?? "Could not load insight." }, { status: 500 });
  }
}
