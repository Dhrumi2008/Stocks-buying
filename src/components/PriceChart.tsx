import React, { useMemo, useState } from 'react';
import type { PriceBar } from '../data/provider.ts';
import { formatDisplayDate, formatINR, formatVolume } from '../lib/formatters.ts';
import { TermTooltip } from './TermTooltip.tsx';

interface PriceChartProps {
  history: PriceBar[];
  symbol: string;
}

type TimeRange = '1M' | '6M' | '1Y';

export function PriceChart({ history, symbol }: PriceChartProps) {
  const [range, setRange] = useState<TimeRange>('1Y');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const visibleBars = useMemo(() => {
    if (!history.length) return [];
    if (range === '1M') return history.slice(-22);
    if (range === '6M') return history.slice(-126);
    return history;
  }, [history, range]);

  const width = 720;
  const height = 260;
  const padLeft = 12;
  const padRight = 12;
  const padTop = 18;
  const padBottom = 28;

  const { minVal, maxVal, pathD, areaD, points } = useMemo(() => {
    if (visibleBars.length < 2) {
      return { minVal: 0, maxVal: 0, pathD: '', areaD: '', points: [] as Array<{ x: number; y: number }> };
    }
    const vals = visibleBars.map((b) => b.adjClosePrice);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const pts = visibleBars.map((bar, idx) => {
      const x = padLeft + (idx / (visibleBars.length - 1)) * innerW;
      const y = padTop + (1 - (bar.adjClosePrice - min) / span) * innerH;
      return { x, y };
    });

    const line = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${height - padBottom} L ${pts[0].x.toFixed(1)} ${height - padBottom} Z`;

    return { minVal: min, maxVal: max, pathD: line, areaD: area, points: pts };
  }, [visibleBars]);

  const activeBar =
    hoverIdx !== null && visibleBars[hoverIdx]
      ? visibleBars[hoverIdx]
      : visibleBars[visibleBars.length - 1];
  const activePoint =
    hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : points[points.length - 1];

  const firstBar = visibleBars[0];
  const lastBar = visibleBars[visibleBars.length - 1];
  const periodChangePct =
    firstBar && lastBar && firstBar.adjClosePrice > 0
      ? ((lastBar.adjClosePrice - firstBar.adjClosePrice) / firstBar.adjClosePrice) * 100
      : 0;

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (visibleBars.length < 2) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const innerW = width - padLeft - padRight;
    const ratio = Math.min(1, Math.max(0, (relX - padLeft) / innerW));
    const idx = Math.round(ratio * (visibleBars.length - 1));
    setHoverIdx(idx);
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <TermTooltip term="adjustedClose" label={`${range} Adjusted Close History`} />
            <span aria-hidden="true">·</span>
            <span>End-of-day, not live</span>
          </div>
          {activeBar && (
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-semibold font-mono-num text-slate-900 dark:text-white">
                {formatINR(activeBar.adjClosePrice)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {formatDisplayDate(activeBar.tradeDate)} · Vol {formatVolume(activeBar.volume)}
              </span>
              <span
                className={`text-xs font-medium font-mono-num ${
                  periodChangePct >= 0
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-sky-700 dark:text-sky-400'
                }`}
              >
                {range} change: {periodChangePct >= 0 ? '+' : ''}
                {periodChangePct.toFixed(1)}%
              </span>
            </div>
          )}
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
          role="group"
          aria-label="Chart timeframe"
        >
          {(['1M', '6M', '1Y'] as TimeRange[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setRange(item);
                setHoverIdx(null);
              }}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                range === item
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {visibleBars.length < 2 ? (
        <div className="h-56 flex items-center justify-center text-sm text-slate-500">
          Not enough price history to render chart.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 sm:h-64 select-none touch-none"
            onMouseMove={handlePointerMove}
            onMouseLeave={() => setHoverIdx(null)}
            role="img"
            aria-label={`${symbol} ${range} adjusted close price chart`}
          >
            <defs>
              <linearGradient id={`chartFill-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f766e" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#0f766e" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Subtle horizontal gridlines */}
            {[0.25, 0.5, 0.75].map((pct) => {
              const y = padTop + pct * (height - padTop - padBottom);
              return (
                <line
                  key={pct}
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="1"
                />
              );
            })}

            <path d={areaD} fill={`url(#chartFill-${symbol})`} />
            <path
              d={pathD}
              fill="none"
              stroke="#0f766e"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="dark:stroke-teal-400"
            />

            {activePoint && (
              <>
                <line
                  x1={activePoint.x}
                  y1={padTop}
                  x2={activePoint.x}
                  y2={height - padBottom}
                  stroke="currentColor"
                  strokeDasharray="3 3"
                  className="text-slate-300 dark:text-slate-600"
                />
                <circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r="5"
                  className="fill-teal-700 dark:fill-teal-400 stroke-white dark:stroke-slate-900"
                  strokeWidth="2"
                />
              </>
            )}

            {/* Min / Max Axis Labels */}
            <text
              x={padLeft}
              y={height - 6}
              className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono"
            >
              {firstBar ? formatDisplayDate(firstBar.tradeDate) : ''}
            </text>
            <text
              x={width - padRight}
              y={height - 6}
              textAnchor="end"
              className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono"
            >
              {lastBar ? formatDisplayDate(lastBar.tradeDate) : ''}
            </text>
          </svg>

          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            <span>Period Low: {formatINR(minVal)}</span>
            <span>Period High: {formatINR(maxVal)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
