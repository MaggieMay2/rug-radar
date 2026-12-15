// Rug Radar risk rules.
// Turns CoinGecko onchain token + pool data into a Red / Yellow / Green / Grey flag
// with one plain-language sentence. These are risk signals, not financial advice.

export type Flag = "red" | "yellow" | "green" | "grey";

export interface TokenReport {
  mint: string;
  name: string;
  symbol: string;
  amount: number | null;
  flag: Flag;
  sentence: string;
  reasons: string[];
  stats: {
    poolName: string | null;
    poolAddress: string | null;
    ageDays: number | null;
    liquidityUsd: number | null;
    valueUsd: number | null; // market cap if known, otherwise FDV
    valueLabel: "market cap" | "FDV" | null;
    volume24hUsd: number | null;
    priceChange24h: number | null;
    buys24h: number | null;
    sells24h: number | null;
  };
}

// Thresholds (kept in one place so the README can quote them).
export const RULES = {
  redAgeDays: 3,
  redLiquidityUsd: 10_000,
  redPumpPct: 200,
  redDumpPct: -60,
  yellowAgeDays: 14,
  yellowLiquidityToValue: 0.05,
  yellowLiquidityCapUsd: 500_000, // the ratio rule only applies to pools smaller than this
  yellowSellToBuy: 2,
  yellowMinSells: 20,
};

export function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
}

export function money(n: number | null): string {
  if (n === null) return "unknown";
  const abs = Math.abs(n);
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${Math.round(n / 1e3).toLocaleString("en-US")}k`;
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

function days(n: number): string {
  if (n < 1) {
    const hours = Math.max(1, Math.round(n * 24));
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const d = Math.floor(n);
  return `${d} day${d === 1 ? "" : "s"}`;
}

export function buildReport(input: {
  mint: string;
  amount: number | null;
  token: any | null; // CoinGecko token object (data[i])
  pool: any | null; // CoinGecko pool object (included[j]) - the token's deepest pool
}): TokenReport {
  const { mint, amount, token, pool } = input;
  const ta = token?.attributes ?? {};
  const pa = pool?.attributes ?? {};

  const name: string = ta.name ?? "Unknown token";
  const symbol: string = ta.symbol ?? "?";

  const createdAt = pa.pool_created_at ? Date.parse(pa.pool_created_at) : NaN;
  const ageDays = Number.isFinite(createdAt) ? (Date.now() - createdAt) / 86_400_000 : null;
  const liquidityUsd = toNum(pa.reserve_in_usd) ?? toNum(ta.total_reserve_in_usd);
  const mcap = toNum(ta.market_cap_usd) ?? toNum(pa.market_cap_usd);
  const fdv = toNum(ta.fdv_usd) ?? toNum(pa.fdv_usd);
  const valueUsd = mcap ?? fdv;
  const valueLabel = mcap !== null ? "market cap" : fdv !== null ? "FDV" : null;
  const volume24hUsd = toNum(pa.volume_usd?.h24) ?? toNum(ta.volume_usd?.h24);
  const priceChange24h = toNum(pa.price_change_percentage?.h24);
  const buys24h = toNum(pa.transactions?.h24?.buys);
  const sells24h = toNum(pa.transactions?.h24?.sells);

  const stats = {
    poolName: pa.name ?? null,
    poolAddress: pa.address ?? null,
    ageDays,
    liquidityUsd,
    valueUsd,
    valueLabel: valueLabel as TokenReport["stats"]["valueLabel"],
    volume24hUsd,
    priceChange24h,
    buys24h,
    sells24h,
  };

  // No CoinGecko pool data at all -> Grey.
  if (!token || !pool) {
    return {
      mint,
      name,
      symbol,
      amount,
      flag: "grey",
      sentence: token
        ? "CoinGecko lists this token but has no trading pool data for it, so it can't be checked."
        : "CoinGecko has no trading data for this token yet. Unknown tokens carry extra risk.",
      reasons: [],
      stats,
    };
  }

  const red: string[] = [];
  const yellow: string[] = [];
  const valuePart =
    valueUsd !== null && valueLabel ? ` behind a ${money(valueUsd)} ${valueLabel}` : "";

  // --- Red signals ---
  if (ageDays !== null && ageDays < RULES.redAgeDays) {
    red.push(
      `This token's main pool is only ${days(ageDays)} old and has ${money(liquidityUsd)} of liquidity${valuePart}.`
    );
  }
  if (liquidityUsd !== null && liquidityUsd < RULES.redLiquidityUsd) {
    red.push(
      `Only ${money(liquidityUsd)} of liquidity${valuePart}. A few sellers could drain it.`
    );
  }
  if (priceChange24h !== null && priceChange24h > RULES.redPumpPct) {
    red.push(
      `The price jumped ${Math.round(priceChange24h)}% in 24 hours. Sudden pumps often end in sudden dumps.`
    );
  }
  if (priceChange24h !== null && priceChange24h < RULES.redDumpPct) {
    red.push(
      `The price fell ${Math.abs(Math.round(priceChange24h))}% in 24 hours. Holders may be rushing out.`
    );
  }

  // --- Yellow signals ---
  if (ageDays !== null && ageDays >= RULES.redAgeDays && ageDays < RULES.yellowAgeDays) {
    yellow.push(`This token's main pool is ${days(ageDays)} old. Most new tokens fade within weeks.`);
  }
  if (
    liquidityUsd !== null &&
    valueUsd !== null &&
    valueUsd > 0 &&
    liquidityUsd >= RULES.redLiquidityUsd &&
    liquidityUsd < RULES.yellowLiquidityCapUsd &&
    liquidityUsd / valueUsd < RULES.yellowLiquidityToValue
  ) {
    const pct = (liquidityUsd / valueUsd) * 100;
    yellow.push(
      `Liquidity is ${money(liquidityUsd)}, just ${pct < 1 ? pct.toFixed(1) : Math.round(pct)}% of its ${money(valueUsd)} ${valueLabel}. The price is easier to push around than it looks.`
    );
  }
  if (
    buys24h !== null &&
    sells24h !== null &&
    sells24h >= RULES.yellowMinSells &&
    sells24h > RULES.yellowSellToBuy * Math.max(buys24h, 1)
  ) {
    yellow.push(
      `${sells24h.toLocaleString("en-US")} sells vs ${buys24h.toLocaleString("en-US")} buys in 24 hours. More people are leaving than joining.`
    );
  }

  if (red.length > 0) {
    return { mint, name, symbol, amount, flag: "red", sentence: red[0], reasons: [...red, ...yellow], stats };
  }
  if (yellow.length > 0) {
    return { mint, name, symbol, amount, flag: "yellow", sentence: yellow[0], reasons: yellow, stats };
  }

  const agePart = ageDays !== null ? `${days(ageDays)} old` : "established";
  return {
    mint,
    name,
    symbol,
    amount,
    flag: "green",
    sentence: `No major warning signs: pool is ${agePart} with ${money(liquidityUsd)} of liquidity.`,
    reasons: [],
    stats,
  };
}
