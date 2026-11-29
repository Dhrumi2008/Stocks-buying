import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, BookOpenCheck, Heart } from 'lucide-react';
import { DataStatusLine } from '../components/DataStatusLine.tsx';
import { HowToBuyModal } from '../components/HowToBuyModal.tsx';
import { PriceChart } from '../components/PriceChart.tsx';
import { RiskBadge } from '../components/RiskBadge.tsx';
import { TermTooltip } from '../components/TermTooltip.tsx';
import { TrueCostCalculator } from '../components/TrueCostCalculator.tsx';
import { RISK_CONFIG, type SizeCategory } from '../config/riskConfig.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { MarketDataMetadata, PriceBar, StockSummary } from '../data/provider.ts';
import { calculateTrueCost, type TrueCostResult } from '../lib/chargesCalculator.ts';
import { formatCrores, formatINR, formatVolume } from '../lib/formatters.ts';
import { scoreLiquidity, scoreSize, scoreVolatility } from '../lib/riskEngine.ts';

interface StockDetailPageProps {
  symbol: string;
  onBack: () => void;
}

export function StockDetailPage({ symbol, onBack }: StockDetailPageProps) {
  const { watchlistSymbols, toggleWatchlist } = useAuth();
  const [summary, setSummary] = useState<StockSummary | null>(null);
  const [history, setHistory] = useState<PriceBar[]>([]);
  const [metadata, setMetadata] = useState<MarketDataMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [howToBuyOpen, setHowToBuyOpen] = useState(false);
  const [calcResult, setCalcResult] = useState<TrueCostResult | null>(null);

  const handleCalcResultChange = useCallback((res: TrueCostResult) => {
    setCalcResult(res);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const resp = await fetch(`/api/stocks/${encodeURIComponent(symbol)}`);
        if (!resp.ok) throw new Error('Stock not found');
        const data = (await resp.json()) as {
          summary: StockSummary;
          history: PriceBar[];
          metadata: MarketDataMetadata | null;
        };
        if (!active) return;
        setSummary(data.summary);
        setHistory(data.history ?? []);
        setMetadata(data.metadata ?? null);
      } catch {
        if (active) setError(`Could not load details for ${symbol}.`);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [symbol]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-teal-700 dark:text-teal-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore</span>
        </button>
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-8 text-center">
          <p className="text-base font-medium text-rose-900 dark:text-rose-200">
            {error ?? 'Stock not found'}
          </p>
        </div>
      </div>
    );
  }

  const isSaved = watchlistSymbols.has(summary.symbol);
  const volScore = scoreVolatility(summary.annualizedVolatility);
  const liqScore = scoreLiquidity(summary.avgDailyValueCr);
  const sizePoints = scoreSize(summary.sizeCategory as SizeCategory);

  const dayChange = summary.latestClose - summary.prevClose;
  const dayChangePct = summary.prevClose > 0 ? (dayChange / summary.prevClose) * 100 : 0;

  const fallbackCost = calculateTrueCost({
    sharePrice: summary.latestClose,
    shares: 1,
    brokerPreset: 'zero',
  });
  const activeCostEstimate =
    calcResult && calcResult.sharePrice === summary.latestClose ? calcResult : fallbackCost;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore</span>
        </button>
        <DataStatusLine metadata={metadata} />
      </div>

      {/* Header Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                NSE: {summary.symbol}
              </span>
              <span aria-hidden="true">·</span>
              <span>{summary.sector}</span>
              <span aria-hidden="true">·</span>
              <TermTooltip
                term="marketCap"
                label={`${summary.sizeCategory} (${summary.indexMembership})`}
              />
            </div>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {summary.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold font-mono-num text-slate-900 dark:text-white">
                {formatINR(summary.latestClose)}
              </span>
              <span className="text-xs font-mono-num text-slate-600 dark:text-slate-400">
                1-day EOD change: {dayChange >= 0 ? '+' : ''}
                {formatINR(dayChange)} ({dayChangePct >= 0 ? '+' : ''}
                {dayChangePct.toFixed(2)}%)
              </span>
              <RiskBadge level={summary.riskLevel} size="md" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setHowToBuyOpen(true)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpenCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>How to buy this stock</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWatchlist(summary.symbol)}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isSaved
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-700'
                  : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved in Watchlist' : 'Add to Watchlist'}</span>
            </button>
          </div>
        </div>

        {/* Key Stats Strip */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">52-Week High</div>
            <div className="mt-1 text-base font-semibold font-mono-num text-slate-900 dark:text-white">
              {formatINR(summary.high52w)}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">52-Week Low</div>
            <div className="mt-1 text-base font-semibold font-mono-num text-slate-900 dark:text-white">
              {formatINR(summary.low52w)}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Avg Daily Volume (3M)</div>
            <div className="mt-1 text-base font-semibold font-mono-num text-slate-900 dark:text-white">
              {formatVolume(summary.avgDailyVolume)} shares
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">
              <TermTooltip term="liquidity" label="Avg Daily Traded Value" />
            </div>
            <div className="mt-1 text-base font-semibold font-mono-num text-slate-900 dark:text-white">
              {formatCrores(summary.avgDailyValueCr)}
            </div>
          </div>
        </div>

        {summary.adjustmentNote && (
          <p className="mt-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold">Split / Bonus Adjustment Note:</span>{' '}
            {summary.adjustmentNote}
          </p>
        )}
      </section>

      {/* Price Chart */}
      <PriceChart history={history} symbol={summary.symbol} />

      {/* Risk Explanation & 3 Signal Meters + About Company */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-labelledby="risk-panel-heading"
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="risk-panel-heading"
              className="text-xl font-semibold text-slate-900 dark:text-white"
            >
              Risk Level Breakdown
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                Score: {summary.riskScore}/9
              </span>
              <RiskBadge level={summary.riskLevel} />
            </div>
          </div>

          {/* Why this label box */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              Why this label
            </div>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {summary.riskExplanation}
            </p>
          </div>

          {/* 3 Signal Meters */}
          <div className="space-y-4">
            {/* 1. Volatility */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  1. <TermTooltip term="volatility" label="12-Month Annualised Volatility" />
                </span>
                <span className="font-mono-num text-slate-900 dark:text-white font-semibold">
                  {summary.annualizedVolatility.toFixed(1)}% ({volScore.label} · {volScore.points}/3 pts)
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden grid grid-cols-3 gap-0.5">
                <div
                  className={
                    volScore.points >= 1
                      ? volScore.points === 1
                        ? 'bg-emerald-500'
                        : volScore.points === 2
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      : 'bg-transparent'
                  }
                />
                <div
                  className={
                    volScore.points >= 2
                      ? volScore.points === 2
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                      : 'bg-transparent'
                  }
                />
                <div className={volScore.points >= 3 ? 'bg-rose-500' : 'bg-transparent'} />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>Low (&lt;{RISK_CONFIG.volatility.lowThresholdPct}%)</span>
                <span>Medium (25–40%)</span>
                <span>High (&gt;{RISK_CONFIG.volatility.highThresholdPct}%)</span>
              </div>
            </div>

            {/* 2. Liquidity */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  2. <TermTooltip term="liquidity" label="3-Month Average Daily Traded Value" />
                </span>
                <span className="font-mono-num text-slate-900 dark:text-white font-semibold">
                  {formatCrores(summary.avgDailyValueCr)} ({liqScore.label} · {liqScore.points}/3 pts)
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden grid grid-cols-3 gap-0.5">
                <div
                  className={
                    liqScore.points >= 1
                      ? liqScore.points === 1
                        ? 'bg-emerald-500'
                        : liqScore.points === 2
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      : 'bg-transparent'
                  }
                />
                <div
                  className={
                    liqScore.points >= 2
                      ? liqScore.points === 2
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                      : 'bg-transparent'
                  }
                />
                <div className={liqScore.points >= 3 ? 'bg-rose-500' : 'bg-transparent'} />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>High (&gt;₹10 Cr)</span>
                <span>Medium (₹2–10 Cr)</span>
                <span>Low (&lt;₹2 Cr)</span>
              </div>
            </div>

            {/* 3. Size */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  3. <TermTooltip term="marketCap" label="Company Size Category" />
                </span>
                <span className="font-mono-num text-slate-900 dark:text-white font-semibold">
                  {summary.sizeCategory} ({sizePoints}/3 pts)
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden grid grid-cols-3 gap-0.5">
                <div
                  className={
                    sizePoints >= 1
                      ? sizePoints === 1
                        ? 'bg-emerald-500'
                        : sizePoints === 2
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      : 'bg-transparent'
                  }
                />
                <div
                  className={
                    sizePoints >= 2
                      ? sizePoints === 2
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                      : 'bg-transparent'
                  }
                />
                <div className={sizePoints >= 3 ? 'bg-rose-500' : 'bg-transparent'} />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>Large Cap (NIFTY 100)</span>
                <span>Mid Cap (Midcap 150)</span>
                <span>Small Cap (Smallcap 250)</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
            Note: &ldquo;Lower risk&rdquo; does not mean zero risk, and past price movement or
            trading volume does not predict future results.
          </p>
        </section>

        {/* About This Company */}
        <section
          aria-labelledby="about-company-heading"
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between"
        >
          <div>
            <h2
              id="about-company-heading"
              className="text-xl font-semibold text-slate-900 dark:text-white"
            >
              About this company
            </h2>
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {summary.about}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Exchange</span>
              <span className="font-medium text-slate-900 dark:text-white">NSE India</span>
            </div>
            <div className="flex justify-between">
              <span>Index Membership</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {summary.indexMembership}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Sector</span>
              <span className="font-medium text-slate-900 dark:text-white">{summary.sector}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Full True Cost Calculator */}
      <TrueCostCalculator
        sharePrice={summary.latestClose}
        stockSymbol={summary.symbol}
        onResultChange={handleCalcResultChange}
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setHowToBuyOpen(true)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-900 dark:text-white transition-colors"
        >
          <BookOpenCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <span>How to buy this stock</span>
        </button>
      </div>

      <HowToBuyModal
        open={howToBuyOpen}
        onClose={() => setHowToBuyOpen(false)}
        stockName={summary.name}
        stockSymbol={summary.symbol}
        costEstimate={activeCostEstimate}
      />
    </div>
  );
}
