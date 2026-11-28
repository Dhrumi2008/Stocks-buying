import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { DataStatusLine } from '../components/DataStatusLine.tsx';
import { RiskBadge } from '../components/RiskBadge.tsx';
import { TermTooltip } from '../components/TermTooltip.tsx';
import { CHARGES_CONFIG, type BrokerPresetId } from '../config/chargesConfig.ts';
import type { MarketDataMetadata, StockSummary } from '../data/provider.ts';
import { calculateTrueCost } from '../lib/chargesCalculator.ts';
import { formatINR } from '../lib/formatters.ts';

interface BudgetModePageProps {
  initialAmount?: number;
  onSelectStock: (symbol: string) => void;
}

export function BudgetModePage({ initialAmount = 3000, onSelectStock }: BudgetModePageProps) {
  const [budget, setBudget] = useState<number>(initialAmount);
  const [brokerPreset, setBrokerPreset] = useState<BrokerPresetId>('zero');
  const [allStocks, setAllStocks] = useState<StockSummary[]>([]);
  const [metadata, setMetadata] = useState<MarketDataMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBudget(initialAmount);
  }, [initialAmount]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const resp = await fetch('/api/stocks?minPrice=100&maxPrice=2000&sort=name_asc&limit=all');
        if (!resp.ok) throw new Error('Failed to load stocks');
        const data = (await resp.json()) as {
          stocks: StockSummary[];
          metadata: MarketDataMetadata | null;
        };
        if (!active) return;
        setAllStocks(data.stocks ?? []);
        setMetadata(data.metadata ?? null);
      } catch {
        if (active) setError('Unable to load stocks for Budget Mode right now.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const affordableList = useMemo(() => {
    if (budget <= 0) return [];
    return allStocks
      .map((stock) => {
        const calc = calculateTrueCost({
          sharePrice: stock.latestClose,
          budgetAmount: budget,
          inputMode: 'amount',
          brokerPreset,
        });
        return { stock, calc };
      })
      .filter((entry) => entry.calc.shares >= 1);
  }, [allStocks, budget, brokerPreset]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Budget Mode
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Enter your rupee budget to see which NIFTY 500 stocks (₹100–₹2,000) fit at least 1
            whole share <em>including entry charges</em>.
          </p>
        </div>
        <DataStatusLine metadata={metadata} />
      </div>

      {/* Budget + Broker Controls */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="budget-mode-amount"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Your budget (₹)
            </label>
            <input
              id="budget-mode-amount"
              type="number"
              min={100}
              step={100}
              value={budget}
              onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-base font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[500, 1000, 3000, 5000, 10000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setBudget(amt)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-mono-num font-medium transition-colors ${
                    budget === amt
                      ? 'bg-teal-700 text-white dark:bg-teal-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {formatINR(amt, 0)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="budget-broker-preset"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Broker preset
            </label>
            <select
              id="budget-broker-preset"
              value={brokerPreset}
              onChange={(e) => setBrokerPreset(e.target.value as BrokerPresetId)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="zero">{CHARGES_CONFIG.brokerPresets.zero.label}</option>
              <option value="flat20">{CHARGES_CONFIG.brokerPresets.flat20.label}</option>
            </select>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Charges shown below are estimates and include both entry taxes and the ~₹15.93{' '}
              <TermTooltip term="dpCharge" label="DP exit fee" /> in the % column.
            </p>
          </div>
        </div>

        {/* Diversification 2-line tip */}
        <div className="rounded-xl border border-teal-200 dark:border-teal-900/70 bg-teal-50/70 dark:bg-teal-950/30 p-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          <span className="font-semibold text-teal-900 dark:text-teal-300">
            <TermTooltip term="diversification" label="Diversification tip:" />
          </span>{' '}
          Avoid putting your entire budget into a single stock. Spreading a small amount across 2–3
          different sectors (or a broad <TermTooltip term="etf" label="index ETF" />) lowers the
          impact if one company has a difficult year.
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-6 text-center text-sm text-rose-900 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading && !error && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      )}

      {!loading && !error && affordableList.length === 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No stocks fit {formatINR(budget, 0)} after entry charges
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Stocks in PehleShare start at ₹100 per share plus statutory charges (and ₹20 brokerage
            if using a flat-fee broker). Try increasing your budget above ₹125.
          </p>
        </div>
      )}

      {!loading && !error && affordableList.length > 0 && (
        <div className="space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {affordableList.length}
            </strong>{' '}
            companies fit within {formatINR(budget, 0)} (listed alphabetically A–Z)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {affordableList.map(({ stock, calc }) => (
              <div
                key={stock.symbol}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                        {stock.symbol}
                      </span>{' '}
                      · {stock.sector} · {stock.sizeCategory}
                    </div>
                    <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-white">
                      {stock.name}
                    </h3>
                  </div>
                  <RiskBadge level={stock.riskLevel} />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Max shares</div>
                    <div className="mt-0.5 text-base font-semibold font-mono-num text-slate-900 dark:text-white">
                      {calc.shares} {calc.shares === 1 ? 'share' : 'shares'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      @ {formatINR(stock.latestClose)}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Total entry cost</div>
                    <div className="mt-0.5 text-base font-semibold font-mono-num text-slate-900 dark:text-white">
                      {formatINR(calc.entry.totalPayable)}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      Left: {formatINR(calc.leftoverCash)}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Round-trip fees</div>
                    <div
                      className={`mt-0.5 text-base font-semibold font-mono-num ${
                        calc.showSmallAmountWarning
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      {calc.chargesPctOfInvestment.toFixed(2)}%
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {formatINR(calc.totalRoundTripCharges)} total
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {calc.showSmallAmountWarning ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 dark:text-amber-300">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Charges &gt; 2% of investment</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Charges under 2% threshold
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectStock(stock.symbol)}
                    className="min-h-[36px] inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                  >
                    <span>Open Calculator</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
