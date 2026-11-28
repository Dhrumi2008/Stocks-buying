import React from 'react';
import { Heart } from 'lucide-react';
import type { StockSummary } from '../data/provider.ts';
import { estimateOneSharePurchaseCost } from '../lib/chargesCalculator.ts';
import { formatINR } from '../lib/formatters.ts';
import { RiskBadge } from './RiskBadge.tsx';
import { Sparkline } from './Sparkline.tsx';

interface StockCardProps {
  stock: StockSummary;
  isSaved: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onSelect: (symbol: string) => void;
}

export function StockCard({
  stock,
  isSaved,
  onToggleWatchlist,
  onSelect,
}: StockCardProps) {
  const trueCost1Share = estimateOneSharePurchaseCost(stock.latestClose, 'zero');

  return (
    <article
      className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 transition-colors hover:border-teal-600/50 dark:hover:border-teal-500/50"
    >
      <div>
        {/* Top row: Unboxed metadata kicker + Watchlist Heart */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                {stock.symbol}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{stock.sector}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{stock.sizeCategory}</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white leading-snug">
              <button
                type="button"
                onClick={() => onSelect(stock.symbol)}
                className="text-left hover:text-teal-700 dark:hover:text-teal-400 focus-visible:outline-2 focus-visible:outline-teal-600 rounded transition-colors"
              >
                {stock.name}
              </button>
            </h3>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(stock.symbol);
            }}
            aria-label={isSaved ? `Remove ${stock.name} from watchlist` : `Save ${stock.name} to watchlist`}
            aria-pressed={isSaved}
            className={`inline-flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 items-center justify-center rounded-xl transition-colors ${
              isSaved
                ? 'text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50'
                : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Middle row: Price + True cost + 30D Sparkline */}
        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <div className="text-2xl font-semibold font-mono-num text-slate-900 dark:text-white">
              {formatINR(stock.latestClose)}
            </div>
            <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 font-mono-num">
              True cost (1 share): ~{formatINR(trueCost1Share)}
            </div>
          </div>

          <Sparkline values={stock.sparkline30d} width={104} height={34} />
        </div>
      </div>

      {/* Bottom row: Risk badge + Detail link */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <RiskBadge level={stock.riskLevel} />
        <button
          type="button"
          onClick={() => onSelect(stock.symbol)}
          className="min-h-[36px] px-2.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
        >
          Details &amp; Calculator →
        </button>
      </div>
    </article>
  );
}
