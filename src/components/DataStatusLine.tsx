import type { MarketDataMetadata } from '../data/provider.ts';
import { formatDisplayDate } from '../lib/formatters.ts';
import { TermTooltip } from './TermTooltip.tsx';

interface DataStatusLineProps {
  metadata: MarketDataMetadata | null;
}

export function DataStatusLine({ metadata }: DataStatusLineProps) {
  const dateLabel = metadata?.asOfDate ? formatDisplayDate(metadata.asOfDate) : 'Latest EOD';
  const isSample = !metadata || metadata.dataSource === 'sample';

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
      <span className="font-medium text-slate-800 dark:text-slate-200">
        Data as of {dateLabel}
      </span>
      <span aria-hidden="true">·</span>
      <span>
        {isSample ? 'Sample data (60+ real NIFTY 500 stocks)' : 'Live NSE Bhavcopy'}
      </span>
      <span aria-hidden="true">·</span>
      <TermTooltip term="eod" label="Prices are end-of-day, not live" />
    </div>
  );
}
