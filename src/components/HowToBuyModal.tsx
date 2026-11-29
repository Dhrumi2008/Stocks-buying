import React, { useEffect } from 'react';
import { ExternalLink, ShieldAlert, X } from 'lucide-react';
import { BROKERS_LIST, SEBI_INVESTOR_URL } from '../config/brokersConfig.ts';
import type { TrueCostResult } from '../lib/chargesCalculator.ts';
import { formatINR } from '../lib/formatters.ts';

interface HowToBuyModalProps {
  open: boolean;
  onClose: () => void;
  stockName: string;
  stockSymbol: string;
  costEstimate: TrueCostResult;
}

export function HowToBuyModal({
  open,
  onClose,
  stockName,
  stockSymbol,
  costEstimate,
}: HowToBuyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const steps = [
    {
      title: '1. Open a Demat & Trading account',
      body: 'Use a SEBI-registered broker. Age 18+ requires PAN, Aadhaar, and a linked bank account (under 18 requires a parent/guardian minor Demat account).',
    },
    {
      title: '2. Add funds from your bank account',
      body: 'Transfer at least the estimated total payable amount (share price plus entry taxes) inside your broker app.',
    },
    {
      title: `3. Search for ${stockSymbol} on NSE & choose Delivery`,
      body: 'Select Delivery (long-term holding) rather than Intraday so shares settle into your Demat account.',
    },
    {
      title: '4. Place your order and confirm',
      body: 'Review the quantity, price type (Limit orders cap your price per share), and total charges before submitting in your broker app.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-buy-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              NSE: {stockSymbol}
            </div>
            <h2
              id="how-to-buy-title"
              className="mt-0.5 text-xl font-semibold text-slate-900 dark:text-white"
            >
              How to buy this stock
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{stockName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="inline-flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* True Cost Reminder Card (at top of popup) */}
        <div className="rounded-xl border border-teal-200 dark:border-teal-900/70 bg-teal-50/60 dark:bg-teal-950/30 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-teal-900 dark:text-teal-300">
              True cost estimate ({costEstimate.shares}{' '}
              {costEstimate.shares === 1 ? 'share' : 'shares'})
            </span>
            <span className="text-slate-500 dark:text-slate-400">Charges are estimates</span>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-slate-600 dark:text-slate-400">Share value</div>
              <div className="mt-0.5 font-semibold font-mono-num text-slate-900 dark:text-white">
                {formatINR(costEstimate.entry.shareValue)}
              </div>
            </div>
            <div>
              <div className="text-slate-600 dark:text-slate-400">Total you pay</div>
              <div className="mt-0.5 font-semibold font-mono-num text-slate-900 dark:text-white">
                {formatINR(costEstimate.entry.totalPayable)}
              </div>
            </div>
            <div>
              <div className="text-slate-600 dark:text-slate-400">Break-even</div>
              <div className="mt-0.5 font-semibold font-mono-num text-teal-800 dark:text-teal-300">
                {costEstimate.shares > 0 ? formatINR(costEstimate.breakEvenPrice) : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Steps */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            4 steps to place a delivery order
          </h3>
          <ol className="space-y-2.5">
            {steps.map((step) => (
              <li
                key={step.title}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* Where can you open an account and buy? */}
        <section
          aria-labelledby="broker-directory-heading"
          className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
        >
          <h3
            id="broker-directory-heading"
            className="text-sm font-semibold text-slate-900 dark:text-white"
          >
            Where can you open an account and buy?
          </h3>

          {/* Pre-departure confirmation line */}
          <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            You are leaving PehleShare. Orders are placed in your own broker app. We don&apos;t
            earn anything from these links.
          </p>

          {/* Alphabetical, identically styled neutral broker links */}
          <div className="space-y-2">
            {BROKERS_LIST.map((broker) => (
              <a
                key={broker.id}
                href={broker.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 px-4 py-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 transition-colors"
              >
                <span>Go to {broker.name}&apos;s official website</span>
                <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>

          {/* SEBI verification notice */}
          <div className="flex items-start gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
            <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              Before opening an account, check that the broker is SEBI-registered at{' '}
              <a
                href={SEBI_INVESTOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-teal-700 dark:text-teal-400 underline hover:text-teal-800 dark:hover:text-teal-300"
              >
                investor.sebi.gov.in
              </a>
              .
            </p>
          </div>
        </section>

        {/* Footer text */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          PehleShare is not a broker and does not sell or recommend stocks. This is not investment
          advice.
        </div>
      </div>
    </div>
  );
}
