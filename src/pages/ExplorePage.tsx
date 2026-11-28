import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { DataStatusLine } from '../components/DataStatusLine.tsx';
import { StockCard } from '../components/StockCard.tsx';
import { TermTooltip } from '../components/TermTooltip.tsx';
import { APP_CONFIG } from '../config/appConfig.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { MarketDataMetadata, StockSummary } from '../data/provider.ts';
import { formatINR } from '../lib/formatters.ts';

interface ExplorePageProps {
  onSelectStock: (symbol: string) => void;
}

export function ExplorePage({ onSelectStock }: ExplorePageProps) {
  const { watchlistSymbols, toggleWatchlist } = useAuth();

  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState<number>(APP_CONFIG.defaultMinPrice);
  const [maxPrice, setMaxPrice] = useState<number>(APP_CONFIG.defaultMaxPrice);
  const [sector, setSector] = useState('All');
  const [riskLevel, setRiskLevel] = useState('All');
  const [sizeCategory, setSizeCategory] = useState('All');
  const [sort, setSort] = useState('name_asc');
  const [page, setPage] = useState(1);

  const [stocks, setStocks] = useState<StockSummary[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [metadata, setMetadata] = useState<MarketDataMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const limit = 12;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          minPrice: String(minPrice),
          maxPrice: String(maxPrice),
          sector,
          riskLevel,
          sizeCategory,
          q: search.trim(),
          sort,
          page: String(page),
          limit: String(limit),
        });
        const resp = await fetch(`/api/stocks?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!resp.ok) throw new Error('Unable to load stocks.');
        const data = (await resp.json()) as {
          stocks: StockSummary[];
          total: number;
          sectors: string[];
          metadata: MarketDataMetadata | null;
        };
        setStocks(data.stocks ?? []);
        setTotal(data.total ?? 0);
        setSectors(data.sectors ?? []);
        setMetadata(data.metadata ?? null);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError('Could not load stock data right now. Please try again.');
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [minPrice, maxPrice, sector, riskLevel, sizeCategory, search, sort, page]);

  const resetFilters = () => {
    setSearch('');
    setMinPrice(APP_CONFIG.defaultMinPrice);
    setMaxPrice(APP_CONFIG.defaultMaxPrice);
    setSector('All');
    setRiskLevel('All');
    setSizeCategory('All');
    setSort('name_asc');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Explore NSE NIFTY 500 Stocks
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Showing stocks in the <TermTooltip term="nifty500" label="NIFTY 500" /> priced between{' '}
            <span className="font-mono-num font-medium">{formatINR(minPrice, 0)}</span> and{' '}
            <span className="font-mono-num font-medium">{formatINR(maxPrice, 0)}</span>. Sorted
            alphabetically by default—never by performance.
          </p>
        </div>
        <DataStatusLine metadata={metadata} />
      </div>

      {/* Filters Panel */}
      <section
        aria-label="Stock filters"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <label htmlFor="explore-search" className="sr-only">
              Search by company name or NSE symbol
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="explore-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search company name or NSE symbol (e.g. ITC, SBIN)..."
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Sector */}
          <div className="md:col-span-3">
            <label htmlFor="filter-sector" className="sr-only">
              Filter by sector
            </label>
            <select
              id="filter-sector"
              value={sector}
              onChange={(e) => {
                setSector(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="All">All Sectors</option>
              {sectors.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Size Category */}
          <div className="md:col-span-2">
            <label htmlFor="filter-size" className="sr-only">
              Filter by company size
            </label>
            <select
              id="filter-size"
              value={sizeCategory}
              onChange={(e) => {
                setSizeCategory(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="All">All Sizes</option>
              <option value="Large Cap">Large Cap</option>
              <option value="Mid Cap">Mid Cap</option>
              <option value="Small Cap">Small Cap</option>
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-2">
            <label htmlFor="sort-stocks" className="sr-only">
              Sort stocks
            </label>
            <select
              id="sort-stocks"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="name_asc">Name (A–Z)</option>
              <option value="price_asc">Price (Low–High)</option>
              <option value="price_desc">Price (High–Low)</option>
              <option value="risk_asc">Risk (Lower–Higher)</option>
            </select>
          </div>
        </div>

        {/* Second filter row: Price Range Sliders + Risk Segmented Control */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                <label htmlFor="min-price-slider">Min Price</label>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {formatINR(minPrice, 0)}
                </span>
              </div>
              <input
                id="min-price-slider"
                type="range"
                min={100}
                max={1900}
                step={50}
                value={minPrice}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMinPrice(val);
                  if (val > maxPrice) setMaxPrice(Math.min(2000, val + 100));
                  setPage(1);
                }}
                className="w-full accent-teal-700 dark:accent-teal-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                <label htmlFor="max-price-slider">Max Price</label>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {formatINR(maxPrice, 0)}
                </span>
              </div>
              <input
                id="max-price-slider"
                type="range"
                min={200}
                max={2000}
                step={50}
                value={maxPrice}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMaxPrice(val);
                  if (val < minPrice) setMinPrice(Math.max(100, val - 100));
                  setPage(1);
                }}
                className="w-full accent-teal-700 dark:accent-teal-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(['All', 'Lower', 'Medium', 'Higher'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRiskLevel(r);
                    setPage(1);
                  }}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    riskLevel === r
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {r === 'All' ? 'All risks' : `${r} risk`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </section>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Showing <strong className="font-mono-num text-slate-900 dark:text-white">{stocks.length}</strong> of{' '}
          <strong className="font-mono-num text-slate-900 dark:text-white">{total}</strong> matching
          stocks
        </span>
        <span className="font-mono-num">
          Page {page} of {totalPages}
        </span>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-6 text-center"
        >
          <p className="text-sm font-medium text-rose-900 dark:text-rose-200">{error}</p>
          <button
            type="button"
            onClick={() => setPage((p) => p)}
            className="mt-3 min-h-[40px] px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-medium hover:bg-rose-800"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 animate-pulse"
            >
              <div className="h-3 w-40 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="flex justify-between items-end pt-2">
                <div className="space-y-2">
                  <div className="h-7 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-36 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="h-8 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-6 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && stocks.length === 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No stocks match these filters
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Try widening your price slider or resetting your sector and risk filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white px-5 py-2 text-sm font-medium transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset all filters</span>
          </button>
        </div>
      )}

      {/* Stock Grid */}
      {!loading && !error && stocks.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stocks.map((stock) => (
              <StockCard
                key={stock.symbol}
                stock={stock}
                isSaved={watchlistSymbols.has(stock.symbol)}
                onToggleWatchlist={toggleWatchlist}
                onSelect={onSelectStock}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`min-h-[40px] min-w-[40px] rounded-xl text-xs font-mono-num font-medium transition-colors ${
                      p === page
                        ? 'bg-teal-700 text-white dark:bg-teal-600'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
