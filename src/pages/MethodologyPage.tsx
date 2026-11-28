import React from 'react';
import { DataStatusLine } from '../components/DataStatusLine.tsx';
import { APP_CONFIG } from '../config/appConfig.ts';
import { CHARGES_CONFIG } from '../config/chargesConfig.ts';
import { RISK_CONFIG } from '../config/riskConfig.ts';
import type { MarketDataMetadata } from '../data/provider.ts';

interface MethodologyPageProps {
  metadata: MarketDataMetadata | null;
}

export function MethodologyPage({ metadata }: MethodologyPageProps) {
  return (
    <div className="max-w-4xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          About &amp; Methodology
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Everything in PehleShare uses transparent, rule-based formulas stored in central config
          files—never black-box scores, predictions, or paid rankings.
        </p>
        <DataStatusLine metadata={metadata} />
      </div>

      {/* 1. Stock Universe */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          1. Universe &amp; Price Filter (NIFTY 500 · ₹100 – ₹2,000)
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          PehleShare restricts the stock list strictly to constituents of NSE&apos;s{' '}
          <strong>NIFTY 100</strong> (Large Cap), <strong>NIFTY Midcap 150</strong> (Mid Cap), and{' '}
          <strong>NIFTY Smallcap 250</strong> (Small Cap) indices—together forming the NIFTY 500.
          This automatically excludes tiny, thinly traded penny stocks.
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          By default, Explore shows stocks whose latest NSE closing price is between{' '}
          <span className="font-mono-num font-medium">₹{APP_CONFIG.defaultMinPrice}</span> and{' '}
          <span className="font-mono-num font-medium">₹{APP_CONFIG.defaultMaxPrice}</span> so
          students can examine whole-share investments on a modest budget. Remember that a lower
          share price does not mean a cheaper company.
        </p>
      </section>

      {/* 2. Risk Level Engine */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          2. How the Risk Level Is Calculated
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Each stock receives 1 to 3 points across three objective signals (total score: 3 to 9):
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Signal</th>
                <th className="py-2 pr-4 font-medium">1 Point</th>
                <th className="py-2 pr-4 font-medium">2 Points</th>
                <th className="py-2 font-medium">3 Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                  12M Volatility (Adj. Close)
                </td>
                <td className="py-2.5 pr-4 font-mono-num">
                  &lt; {RISK_CONFIG.volatility.lowThresholdPct}%
                </td>
                <td className="py-2.5 pr-4 font-mono-num">
                  {RISK_CONFIG.volatility.lowThresholdPct}% – {RISK_CONFIG.volatility.highThresholdPct}%
                </td>
                <td className="py-2.5 font-mono-num">
                  &gt; {RISK_CONFIG.volatility.highThresholdPct}%
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                  3M Avg Daily Value
                </td>
                <td className="py-2.5 pr-4 font-mono-num">
                  &gt; ₹{RISK_CONFIG.liquidity.highThresholdCrore} Cr
                </td>
                <td className="py-2.5 pr-4 font-mono-num">
                  ₹{RISK_CONFIG.liquidity.lowThresholdCrore} – ₹{RISK_CONFIG.liquidity.highThresholdCrore} Cr
                </td>
                <td className="py-2.5 font-mono-num">
                  &lt; ₹{RISK_CONFIG.liquidity.lowThresholdCrore} Cr
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                  Company Size Tier
                </td>
                <td className="py-2.5 pr-4">Large Cap (NIFTY 100)</td>
                <td className="py-2.5 pr-4">Mid Cap (Midcap 150)</td>
                <td className="py-2.5">Small Cap (Smallcap 250)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-3">
            <div className="font-semibold text-emerald-900 dark:text-emerald-300">
              3–4 points: Lower risk
            </div>
            <p className="mt-0.5 text-emerald-800 dark:text-emerald-200/80">
              Does NOT mean no risk; stock prices can still drop significantly.
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3">
            <div className="font-semibold text-amber-900 dark:text-amber-300">
              5–6 points: Medium risk
            </div>
            <p className="mt-0.5 text-amber-800 dark:text-amber-200/80">
              Moderate price swings or mid/small company profile.
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-3">
            <div className="font-semibold text-rose-900 dark:text-rose-300">
              7–9 points: Higher risk
            </div>
            <p className="mt-0.5 text-rose-800 dark:text-rose-200/80">
              Sharper historical swings, smaller market cap, or lower liquidity.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Charges Config */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          3. Statutory &amp; Depository Charge Rates (Estimates)
        </h2>
        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-mono-num">
          <li>
            • STT (Delivery Entry &amp; Exit): {(CHARGES_CONFIG.sttDeliveryRate * 100).toFixed(2)}%
          </li>
          <li>
            • NSE Exchange Transaction Charge:{' '}
            {(CHARGES_CONFIG.nseExchangeChargeRate * 100).toFixed(5)}%
          </li>
          <li>
            • SEBI Turnover Fee: {(CHARGES_CONFIG.sebiTurnoverFeeRate * 100).toFixed(4)}% (₹10 per
            crore)
          </li>
          <li>• Stamp Duty (Entry only): {(CHARGES_CONFIG.stampDutyBuyRate * 100).toFixed(3)}%</li>
          <li>
            • GST: {(CHARGES_CONFIG.gstRate * 100).toFixed(0)}% on (Brokerage + Exchange Charge +
            SEBI Fee)
          </li>
          <li>
            • DP Charge (Exit only): ₹{CHARGES_CONFIG.dpChargeGstInclusiveOnSell.toFixed(2)} flat
            per stock (₹{CHARGES_CONFIG.dpChargeBaseOnSell.toFixed(2)} + 18% GST)
          </li>
        </ul>
      </section>

      {/* 4. Data Sources, Schedule & Limitations */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          4. Data Sources, Daily Schedule &amp; Limitations
        </h2>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
          <li>
            <strong>Data Sources:</strong> Index constituents from NSE&apos;s published NIFTY 100,
            NIFTY Midcap 150, and NIFTY Smallcap 250 CSV lists; daily closing prices and traded
            values from NSE&apos;s official end-of-day Bhavcopy; 1-year adjusted close history from
            Yahoo Finance for split/bonus continuity.
          </li>
          <li>
            <strong>Update Schedule:</strong> Automated daily sync runs Monday–Friday after 6:35 PM
            IST once NSE publishes the Bhavcopy. If live exchange endpoints are unreachable,
            PehleShare falls back cleanly to its seeded 60+ company NIFTY 500 sample dataset.
          </li>
          <li>
            <strong>Limitations:</strong> Risk labels measure historical price movement and
            liquidity only—they do not examine company profits, debt, management quality, or
            valuations. Always verify current tax/broker schedules before placing real orders
            elsewhere.
          </li>
        </ul>
      </section>
    </div>
  );
}
