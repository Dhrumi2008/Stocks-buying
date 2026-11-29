import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { CHARGES_CONFIG, type BrokerPresetId } from '../config/chargesConfig.ts';
import {
  calculateTrueCost,
  type CalculatorInputMode,
  type TrueCostResult,
} from '../lib/chargesCalculator.ts';
import { formatINR } from '../lib/formatters.ts';
import { TermTooltip } from './TermTooltip.tsx';

interface TrueCostCalculatorProps {
  sharePrice: number;
  stockSymbol: string;
  onResultChange?: (result: TrueCostResult) => void;
}

export function TrueCostCalculator({
  sharePrice,
  stockSymbol,
  onResultChange,
}: TrueCostCalculatorProps) {
  const [inputMode, setInputMode] = useState<CalculatorInputMode>('shares');
  const [sharesInput, setSharesInput] = useState<number>(1);
  const [budgetInput, setBudgetInput] = useState<number>(2000);
  const [brokerPreset, setBrokerPreset] = useState<BrokerPresetId>('zero');
  const [customBrokerage, setCustomBrokerage] = useState<number>(10);
  const [showWorkedExample, setShowWorkedExample] = useState<boolean>(false);

  const result = useMemo(
    () =>
      calculateTrueCost({
        sharePrice,
        shares: sharesInput,
        budgetAmount: budgetInput,
        inputMode,
        brokerPreset,
        customBrokeragePerOrder: customBrokerage,
      }),
    [sharePrice, sharesInput, budgetInput, inputMode, brokerPreset, customBrokerage],
  );

  useEffect(() => {
    onResultChange?.(result);
  }, [result, onResultChange]);

  const workedSingleShare = useMemo(
    () => calculateTrueCost({ sharePrice: 400, shares: 1, inputMode: 'shares', brokerPreset: 'zero' }),
    [],
  );
  const workedTenShares = useMemo(
    () => calculateTrueCost({ sharePrice: 400, shares: 10, inputMode: 'shares', brokerPreset: 'zero' }),
    [],
  );

  return (
    <section
      aria-labelledby="true-cost-heading"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="true-cost-heading"
            className="text-xl font-semibold text-slate-900 dark:text-white"
          >
            True Cost Calculator
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Share price {formatINR(sharePrice)} → You actually pay about{' '}
            <span className="font-semibold font-mono-num text-slate-900 dark:text-white">
              {formatINR(calculateTrueCost({ sharePrice, shares: 1, brokerPreset }).entry.totalPayable)}
            </span>{' '}
            for 1 share (plus exit charges later).
          </p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Charges are estimates · <TermTooltip term="delivery" label="Delivery only" />
        </span>
      </div>

      {/* Delivery beginner note */}
      <div className="mt-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-900/60 px-4 py-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <span className="font-semibold text-slate-900 dark:text-white">
          Transaction type: Equity Delivery (holding).
        </span>{' '}
        Intraday trading (entering and exiting on the same day) amplifies short-term swings and is not
        for beginners.
      </div>

      {/* Controls */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Calculate by
            </span>
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setInputMode('shares')}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  inputMode === 'shares'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Number of shares
              </button>
              <button
                type="button"
                onClick={() => setInputMode('amount')}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  inputMode === 'amount'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Rupee amount
              </button>
            </div>
          </div>

          {inputMode === 'shares' ? (
            <div>
              <label
                htmlFor={`shares-input-${stockSymbol}`}
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Number of shares ({stockSymbol})
              </label>
              <input
                id={`shares-input-${stockSymbol}`}
                type="number"
                min={1}
                max={10000}
                value={sharesInput}
                onChange={(e) => setSharesInput(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor={`budget-input-${stockSymbol}`}
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Your total budget (₹)
              </label>
              <input
                id={`budget-input-${stockSymbol}`}
                type="number"
                min={100}
                step={100}
                value={budgetInput}
                onChange={(e) => setBudgetInput(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 font-mono-num">
                Fits <strong className="text-slate-900 dark:text-white">{result.shares}</strong> whole{' '}
                {result.shares === 1 ? 'share' : 'shares'} · Leftover cash:{' '}
                {formatINR(result.leftoverCash)}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor={`broker-preset-${stockSymbol}`}
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Broker preset
            </label>
            <select
              id={`broker-preset-${stockSymbol}`}
              value={brokerPreset}
              onChange={(e) => setBrokerPreset(e.target.value as BrokerPresetId)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="zero">{CHARGES_CONFIG.brokerPresets.zero.label}</option>
              <option value="flat20">{CHARGES_CONFIG.brokerPresets.flat20.label}</option>
              <option value="custom">{CHARGES_CONFIG.brokerPresets.custom.label}</option>
            </select>
          </div>

          {brokerPreset === 'custom' && (
            <div>
              <label
                htmlFor={`custom-brokerage-${stockSymbol}`}
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Custom brokerage per order (₹)
              </label>
              <input
                id={`custom-brokerage-${stockSymbol}`}
                type="number"
                min={0}
                step={1}
                value={customBrokerage}
                onChange={(e) => setCustomBrokerage(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          )}
        </div>
      </div>

      {/* Warning banner when charges > 2% */}
      {result.showSmallAmountWarning && (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
          <div>
            <p className="font-semibold">
              With small amounts, fixed charges eat a big part of your money.
            </p>
            <p className="mt-0.5 leading-relaxed">
              Total entry + exit charges are{' '}
              <span className="font-mono-num font-semibold">
                {result.chargesPctOfInvestment.toFixed(2)}%
              </span>{' '}
              of your share value, largely because of the flat ~₹15.93{' '}
              <TermTooltip term="dpCharge" label="DP charge" /> when exiting.
            </p>
          </div>
        </div>
      )}

      {/* Key Summary Strip */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total you pay now</div>
          <div className="mt-1 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatINR(result.entry.totalPayable)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {result.shares} {result.shares === 1 ? 'share' : 'shares'} + {formatINR(result.entry.totalCharges)} charges
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <TermTooltip term="breakEven" label="Break-even price" />
          </div>
          <div className="mt-1 text-xl font-semibold font-mono-num text-teal-700 dark:text-teal-400">
            {result.shares > 0 ? formatINR(result.breakEvenPrice) : '—'}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {result.shares > 0
              ? `+${result.breakEvenMovePct.toFixed(2)}% needed to recover all fees`
              : 'Increase budget to fit 1 share'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Charges as % of investment
          </div>
          <div className="mt-1 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {result.shares > 0 ? `${result.chargesPctOfInvestment.toFixed(2)}%` : '—'}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            Entry + Exit total: {formatINR(result.totalRoundTripCharges)}
          </div>
        </div>
      </div>

      {/* Itemised Entry & Exit Breakdown */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Entry Breakdown */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">
            1. Entry Breakdown (When Acquiring Delivery Shares)
          </h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between text-slate-700 dark:text-slate-300">
              <dt>
                Share value ({result.shares} × {formatINR(sharePrice)})
              </dt>
              <dd className="font-mono-num font-medium">{formatINR(result.entry.shareValue)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="brokerage" label="Brokerage" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.entry.brokerage)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="stt" label="STT (0.1%)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.entry.stt)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="exchangeCharge" label="NSE Exchange charge (0.00297%)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.entry.exchangeCharge)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="sebiFee" label="SEBI turnover fee (₹10/Cr)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.entry.sebiFee)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="stampDuty" label="Stamp duty (0.015% entry only)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.entry.stampDuty)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="gst" label="GST (18% on brokerage + exchange + SEBI)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.entry.gst)}</dd>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-semibold text-sm text-slate-900 dark:text-white">
              <dt>Total you pay</dt>
              <dd className="font-mono-num">{formatINR(result.entry.totalPayable)}</dd>
            </div>
          </dl>
        </div>

        {/* Exit Breakdown */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">
            2. Exit Breakdown (When Exiting at Same Price)
          </h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between text-slate-700 dark:text-slate-300">
              <dt>Estimated exit value</dt>
              <dd className="font-mono-num font-medium">{formatINR(result.exit.shareValue)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="brokerage" label="Brokerage" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.exit.brokerage)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="stt" label="STT (0.1%)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.exit.stt)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="exchangeCharge" label="NSE Exchange charge (0.00297%)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.exit.exchangeCharge)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="sebiFee" label="SEBI turnover fee (₹10/Cr)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.exit.sebiFee)}</dd>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <dt>
                <TermTooltip term="gst" label="GST (18% on brokerage + exchange + SEBI)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.exit.gstOnTradeCharges)}</dd>
            </div>
            <div className="flex justify-between text-amber-800 dark:text-amber-300 font-medium">
              <dt>
                <TermTooltip term="dpCharge" label="DP Charge (flat ~₹13.50 + GST per stock)" />
              </dt>
              <dd className="font-mono-num">{formatINR(result.exit.dpCharge)}</dd>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-semibold text-sm text-slate-900 dark:text-white">
              <dt>Total exit charges</dt>
              <dd className="font-mono-num">{formatINR(result.exit.totalCharges)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Worked Example */}
      <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setShowWorkedExample((p) => !p)}
          className="inline-flex items-center gap-2 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline min-h-[36px]"
        >
          <span>See worked example: Why 1 share vs. 10 shares at ₹400 behaves differently</span>
          {showWorkedExample ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showWorkedExample && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5">
              <div className="font-semibold text-slate-900 dark:text-white">
                Example A: 1 share at ₹400 (Zero brokerage)
              </div>
              <p className="mt-1 leading-relaxed">
                Entry outlay: <span className="font-mono-num">{formatINR(workedSingleShare.entry.totalPayable)}</span>.
                Exit charges: <span className="font-mono-num">{formatINR(workedSingleShare.exit.totalCharges)}</span>{' '}
                (mostly the flat ₹15.93 DP fee). Total charges equal{' '}
                <span className="font-mono-num font-semibold">
                  {workedSingleShare.chargesPctOfInvestment.toFixed(2)}%
                </span>{' '}
                of ₹400, so the share needs to reach{' '}
                <span className="font-mono-num font-semibold">
                  {formatINR(workedSingleShare.breakEvenPrice)}
                </span>{' '}
                just to break even.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5">
              <div className="font-semibold text-slate-900 dark:text-white">
                Example B: 10 shares at ₹400 = ₹4,000 (Zero brokerage)
              </div>
              <p className="mt-1 leading-relaxed">
                Entry outlay: <span className="font-mono-num">{formatINR(workedTenShares.entry.totalPayable)}</span>.
                Because the ₹15.93 DP charge is spread across 10 shares, total round-trip charges drop to{' '}
                <span className="font-mono-num font-semibold">
                  {workedTenShares.chargesPctOfInvestment.toFixed(2)}%
                </span>
                , and the break-even price is only{' '}
                <span className="font-mono-num font-semibold">
                  {formatINR(workedTenShares.breakEvenPrice)}
                </span>
                .
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
