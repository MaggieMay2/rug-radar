"use client";

import { useEffect, useState } from "react";

type Flag = "red" | "yellow" | "green" | "grey";

interface TokenReport {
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
    valueUsd: number | null;
    valueLabel: string | null;
    volume24hUsd: number | null;
    priceChange24h: number | null;
    buys24h: number | null;
    sells24h: number | null;
  };
}

interface ScanResult {
  mode: "wallet" | "token";
  address: string;
  tokens: TokenReport[];
  counts?: Record<Flag, number>;
  truncated?: boolean;
  message?: string;
  error?: string;
}

interface Insight {
  total: number;
  lowLiquidity?: number;
  lowLiquidityPct?: number;
  dumped?: number;
  error?: string;
}

const FLAG_LABEL: Record<Flag, string> = {
  red: "Red: high risk signals",
  yellow: "Yellow: be careful",
  green: "Green: no major signals",
  grey: "Grey: not enough data",
};

function money(n: number | null): string {
  if (n === null) return "–";
  const abs = Math.abs(n);
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${Math.round(n / 1e3).toLocaleString("en-US")}k`;
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

function age(d: number | null): string {
  if (d === null) return "–";
  if (d < 1) return `${Math.max(1, Math.round(d * 24))}h`;
  if (d < 60) return `${Math.floor(d)} days`;
  return `${Math.round(d / 30)} months`;
}

function short(addr: string): string {
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

export default function Home() {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [insight, setInsight] = useState<Insight | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/insight")
      .then((r) => r.json())
      .then(setInsight)
      .catch(() => setInsight(null));
  }, []);

  async function scan(addr?: string) {
    const target = (addr ?? address).trim();
    if (!target) {
      setError("Paste a Solana wallet address, or connect Phantom.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setOpen(null);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: target }),
      });
      const json: ScanResult = await res.json();
      if (!res.ok || json.error) setError(json.error ?? "Something went wrong. Please try again.");
      else setResult(json);
    } catch {
      setError("Couldn't reach Rug Radar. Check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function connectPhantom() {
    const provider = (window as any)?.phantom?.solana ?? (window as any)?.solana;
    if (!provider?.isPhantom) {
      window.open("https://phantom.com/download", "_blank", "noopener");
      setError("Phantom isn't installed in this browser. Install it, or paste your wallet address instead.");
      return;
    }
    try {
      const resp = await provider.connect();
      const pk = resp?.publicKey?.toString?.() ?? provider.publicKey?.toString?.();
      if (pk) {
        setAddress(pk);
        scan(pk);
      }
    } catch {
      setError("Phantom connection was cancelled.");
    }
  }

  return (
    <main className="wrap">
      <header className="hero">
        <h1>
          <span aria-hidden="true">🔍</span> Rug Radar
        </h1>
        <p className="tagline">
          A plain-language safety check for Solana tokens. See which tokens in your wallet show the
          warning signs of a rug pull, before you buy more.
        </p>
      </header>

      {insight && !insight.error && insight.total > 0 && (
        <section className="insight" aria-label="This week on Solana">
          <p className="insight-label">Live on Solana right now</p>
          <p className="insight-text">
            Of the <strong>{insight.total}</strong> newest Solana pools on CoinGecko,{" "}
            <strong>
              {insight.lowLiquidity} ({insight.lowLiquidityPct}%)
            </strong>{" "}
            have under $10k of liquidity
            {insight.dumped ? (
              <>
                , and <strong>{insight.dumped}</strong> have already fallen more than 60% in 24 hours
              </>
            ) : null}
            .
          </p>
        </section>
      )}

      <section className="card">
        <button className="btn primary" onClick={connectPhantom} disabled={loading}>
          Connect Phantom
        </button>
        <p className="or">or paste a wallet or token address</p>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            scan();
          }}
        >
          <label htmlFor="addr" className="sr-only">
            Solana wallet or token address
          </label>
          <input
            id="addr"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Solana address"
            autoComplete="off"
            spellCheck={false}
          />
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Checking…" : "Scan"}
          </button>
        </form>
        <p className="hint">Read-only: Rug Radar never asks you to sign anything or move funds.</p>
      </section>

      {loading && (
        <p className="status" role="status">
          Checking your tokens against live CoinGecko data…
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {result && (
        <section aria-live="polite">
          {result.tokens.length === 0 ? (
            <p className="status">{result.message ?? "No tokens found in this wallet."}</p>
          ) : (
            <>
              <div className="summary">
                <p>
                  {result.mode === "token" ? "Token" : "Wallet"} <code>{short(result.address)}</code>
                  {result.mode === "wallet" ? ` · ${result.tokens.length} tokens checked` : ""}
                </p>
                {result.counts && (
                  <div className="pills">
                    {(["red", "yellow", "green", "grey"] as Flag[]).map((f) =>
                      result.counts![f] ? (
                        <span key={f} className={`pill ${f}`}>
                          <span className={`dot ${f}`} aria-hidden="true" />
                          {result.counts![f]} {f}
                        </span>
                      ) : null
                    )}
                  </div>
                )}
                {result.truncated && <p className="hint">Showing the first 60 tokens.</p>}
              </div>

              <ul className="list">
                {result.tokens.map((t) => {
                  const s = t.stats;
                  const isOpen = open === t.mint;
                  return (
                    <li key={t.mint} className={`token ${t.flag}`}>
                      <div className="token-head">
                        <span className={`dot ${t.flag}`} aria-hidden="true" />
                        <div className="token-name">
                          <strong>{t.symbol}</strong> <span className="muted">{t.name}</span>
                        </div>
                        <span className={`badge ${t.flag}`}>{FLAG_LABEL[t.flag].split(":")[0]}</span>
                      </div>
                      <p className="sentence">{t.sentence}</p>
                      {t.flag !== "grey" && (
                        <button className="link" onClick={() => setOpen(isOpen ? null : t.mint)}>
                          {isOpen ? "Hide the numbers" : "See the numbers"}
                        </button>
                      )}
                      {isOpen && (
                        <div className="details">
                          <dl>
                            <div>
                              <dt>Pool age</dt>
                              <dd>{age(s.ageDays)}</dd>
                            </div>
                            <div>
                              <dt>Liquidity</dt>
                              <dd>{money(s.liquidityUsd)}</dd>
                            </div>
                            <div>
                              <dt>{s.valueLabel === "FDV" ? "FDV" : "Market cap"}</dt>
                              <dd>{money(s.valueUsd)}</dd>
                            </div>
                            <div>
                              <dt>24h volume</dt>
                              <dd>{money(s.volume24hUsd)}</dd>
                            </div>
                            <div>
                              <dt>24h price</dt>
                              <dd>
                                {s.priceChange24h === null
                                  ? "–"
                                  : `${s.priceChange24h > 0 ? "+" : ""}${s.priceChange24h.toFixed(1)}%`}
                              </dd>
                            </div>
                            <div>
                              <dt>24h buys / sells</dt>
                              <dd>
                                {s.buys24h ?? "–"} / {s.sells24h ?? "–"}
                              </dd>
                            </div>
                          </dl>
                          {t.reasons.length > 1 && (
                            <ul className="reasons">
                              {t.reasons.slice(1).map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          )}
                          {s.poolAddress && (
                            <a
                              className="link"
                              href={`https://www.geckoterminal.com/solana/pools/${s.poolAddress}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View pool on GeckoTerminal ↗
                            </a>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      )}

      <section className="legend" aria-label="What the flags mean">
        <h2>What the flags mean</h2>
        <ul>
          <li>
            <span className="dot red" aria-hidden="true" /> <strong>Red</strong>: pool under 3 days old,
            under $10k liquidity, or a 24h price swing above +200% / below −60%.
          </li>
          <li>
            <span className="dot yellow" aria-hidden="true" /> <strong>Yellow</strong>: pool under 14 days
            old, a small pool (under $500k) holding less than 5% of the token&apos;s value, or sells more than
            double buys.
          </li>
          <li>
            <span className="dot green" aria-hidden="true" /> <strong>Green</strong>: none of the above.
          </li>
          <li>
            <span className="dot grey" aria-hidden="true" /> <strong>Grey</strong>: CoinGecko has no
            trading data for it.
          </li>
        </ul>
      </section>

      <footer className="foot">
        <p>
          Data by{" "}
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer">
            CoinGecko
          </a>
          . Wallet data from Solana.
        </p>
        <p>Risk signals only, not financial advice. A green flag doesn&apos;t mean a token is safe.</p>
      </footer>
    </main>
  );
}
