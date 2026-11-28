import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';
import { RiskBadge } from '../components/RiskBadge.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import type { StockSummary } from '../data/provider.ts';
import { formatDisplayDate, formatINR } from '../lib/formatters.ts';

interface WatchlistEntry {
  id: number;
  symbol: string;
  addedPrice: number;
  addedDate: string;
  stock: StockSummary;
}

interface WatchlistPageProps {
  onSelectStock: (symbol: string) => void;
  onBrowseExplore: () => void;
}

export function WatchlistPage({ onSelectStock, onBrowseExplore }: WatchlistPageProps) {
  const { user, authLoading, openAuthModal, getToken, toggleWatchlist } = useAuth();
  const [items, setItems] = useState<WatchlistEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWatchlist = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const resp = await fetch('/api/watchlist', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error('Unable to load watchlist');
      const data = (await resp.json()) as { items: WatchlistEntry[] };
      setItems(data.items ?? []);
    } catch {
      setError('Unable to load your watchlist right now.');
    } finally {
      setLoading(false);
    }
  }, [user, getToken]);

  useEffect(() => {
    void loadWatchlist();
  }, [loadWatchlist]);

  const handleRemove = async (symbol: string) => {
    setItems((prev) => prev.filter((item) => item.symbol !== symbol));
    await toggleWatchlist(symbol);
  };

  if (authLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-44 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-40 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
          <Bookmark className="w-6 h-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
          Sign in to view your Watchlist
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Your Watchlist saves NIFTY 500 companies you want to observe over time—with the closing
          price from the day you added each one. No alerts, no spam, no trading prompts.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="mt-6 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-6 py-2.5 text-sm font-medium text-white transition-colors"
        >
          Sign in to continue
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Your Watchlist
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Track how closing prices evolve from the day you saved each stock. End-of-day prices only.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-6 text-center text-sm text-rose-900 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Your watchlist is empty
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tap the heart icon on any stock card in Explore to start observing it here.
          </p>
          <button
            type="button"
            onClick={onBrowseExplore}
            className="mt-5 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white px-5 py-2 text-sm font-medium transition-colors"
          >
            <span>Explore stocks</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => {
            const diff = item.stock.latestClose - item.addedPrice;
            const diffPct = item.addedPrice > 0 ? (diff / item.addedPrice) * 100 : 0;

            return (
              <div
                key={item.symbol}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {item.symbol}
                    </span>{' '}
                    · {item.stock.sector} · Added {formatDisplayDate(item.addedDate)}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectStock(item.symbol)}
                      className="text-lg font-semibold text-slate-900 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 text-left"
                    >
                      {item.stock.name}
                    </button>
                    <RiskBadge level={item.stock.riskLevel} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Latest EOD</div>
                    <div className="text-lg font-semibold font-mono-num text-slate-900 dark:text-white">
                      {formatINR(item.stock.latestClose)}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Since added ({formatINR(item.addedPrice)})
                    </div>
                    <div
                      className={`text-sm font-semibold font-mono-num ${
                        diff >= 0
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-sky-700 dark:text-sky-400'
                      }`}
                    >
                      {diff >= 0 ? '+' : ''}
                      {formatINR(diff)} ({diffPct >= 0 ? '+' : ''}
                      {diffPct.toFixed(2)}%)
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectStock(item.symbol)}
                      className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Calculator
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.symbol)}
                      aria-label={`Remove ${item.stock.name} from watchlist`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
