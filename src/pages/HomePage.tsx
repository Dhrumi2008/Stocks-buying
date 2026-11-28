import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Compass, ShieldCheck } from 'lucide-react';
import type { AppRoute } from '../components/Layout.tsx';
import { DataStatusLine } from '../components/DataStatusLine.tsx';
import { TermTooltip } from '../components/TermTooltip.tsx';
import type { MarketDataMetadata } from '../data/provider.ts';
import { calculateTrueCost } from '../lib/chargesCalculator.ts';
import { formatINR } from '../lib/formatters.ts';

interface HomePageProps {
  metadata: MarketDataMetadata | null;
  inRangeCount: number;
  onNavigate: (route: AppRoute) => void;
}

export function HomePage({ metadata, inRangeCount, onNavigate }: HomePageProps) {
  const [budget, setBudget] = useState<number>(3000);
  const example1Share = useMemo(
    () => calculateTrueCost({ sharePrice: 400, shares: 1, brokerPreset: 'zero' }),
    [],
  );

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'budget', initialAmount: Math.max(100, budget || 1000) });
  };

  return (
    <div className="space-y-12">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <DataStatusLine metadata={metadata} />

          <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
            Understand Indian stocks before spending your first rupee.
          </h1>

          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            PehleShare lets college students and first-time investors explore{' '}
            <TermTooltip term="nifty500" label="NIFTY 500" /> companies priced between ₹100 and
            ₹2,000, see the real total cost including taxes and depository charges, and read
            plain-English risk labels.
          </p>

          {/* Budget Input Form */}
          <form
            onSubmit={handleBudgetSubmit}
            className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 max-w-xl"
          >
            <label
              htmlFor="home-budget-input"
              className="block text-sm font-semibold text-slate-900 dark:text-white"
            >
              How much do you want to invest?
            </label>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Enter a rupee budget to see which companies fit after accounting for entry charges.
            </p>

            <div className="mt-3 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500 dark:text-slate-400">
                  ₹
                </span>
                <input
                  id="home-budget-input"
                  type="number"
                  min={100}
                  step={100}
                  value={budget}
                  onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3.5 py-2 text-base font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors"
              >
                <span>See what fits my budget</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Quick amounts:</span>
              {[500, 1500, 3000, 5000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setBudget(amt)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-mono-num font-medium transition-colors ${
                    budget === amt
                      ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-700'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {formatINR(amt, 0)}
                </button>
              ))}
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'explore' })}
              className="font-medium text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 min-h-[36px]"
            >
              <span>Browse all {inRangeCount || '60+'} stocks (₹100–₹2,000)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'learn' })}
              className="hover:underline min-h-[36px]"
            >
              Read the beginner glossary first
            </button>
          </div>
        </div>

        {/* Right Card: Real True Cost Preview */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div>
            <div className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Why True Cost Matters
            </div>
            <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
              Share price ₹400 → You actually pay about {formatINR(example1Share.entry.totalPayable)}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Even on zero-brokerage apps, statutory taxes apply when acquiring shares—and a flat
              depository (<TermTooltip term="dpCharge" label="DP" />) fee of ₹15.93 applies when
              exiting later.
            </p>

            <div className="mt-5 space-y-2.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex justify-between text-slate-700 dark:text-slate-300">
                <span>1 Share at NSE closing price</span>
                <span className="font-mono-num font-medium">₹400.00</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Entry taxes (STT + Stamp Duty + Exchange + GST)</span>
                <span className="font-mono-num">+{formatINR(example1Share.entry.totalCharges)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Exit charges later (incl. ₹15.93 DP fee)</span>
                <span className="font-mono-num">+{formatINR(example1Share.exit.totalCharges)}</span>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between font-semibold text-sm text-slate-900 dark:text-white">
                <span>Break-even price needed</span>
                <span className="font-mono-num text-teal-700 dark:text-teal-400">
                  {formatINR(example1Share.breakEvenPrice)} (+{example1Share.breakEvenMovePct.toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            With small amounts, fixed charges eat a big part of your money. PehleShare shows this
            upfront on every stock.
          </div>
        </div>
      </section>

      {/* 3 Steps */}
      <section aria-labelledby="three-steps-heading" className="pt-2">
        <h2
          id="three-steps-heading"
          className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white"
        >
          How PehleShare works in 3 steps
        </h2>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              01. Explore
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Browse established NIFTY 500 companies priced between ₹100 and ₹2,000—filtering out
              tiny, illiquid penny stocks automatically.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
              <Calculator className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              02. Understand
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Inspect a transparent 3-factor Risk Label (volatility, liquidity, company size) and
              calculate exact delivery charges and break-even price.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              03. Track
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Save companies to your personal Watchlist to observe how their closing prices behave
              over weeks—without noise, alerts, or trading pressure.
            </p>
          </div>
        </div>
      </section>

      {/* Educational Note */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <span className="font-semibold text-slate-900 dark:text-white">Educational Tool Only:</span>{' '}
        PehleShare never ranks stocks by performance, never predicts future prices, and does not
        execute orders. Lower risk never means zero risk, and past price movement does not predict
        the future.
      </section>
    </div>
  );
}
