import JSZip from 'jszip';
import { APP_CONFIG } from '../config/appConfig.ts';
import type { SizeCategory } from '../config/riskConfig.ts';
import { evaluateStockRisk } from '../lib/riskEngine.ts';
import type {
  BhavcopyEntry,
  MarketDataMetadata,
  MarketDataProvider,
  PriceBar,
  StockWithHistory,
  UniverseConstituent,
} from './provider.ts';
import { SampleMarketDataProvider } from './sampleStocks.ts';

const NSE_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/csv,application/zip,application/json,*/*',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://www.nseindia.com/',
};

function parseCsvLines(csvText: string): string[][] {
  const rows: string[][] = [];
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  for (const line of lines) {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }
  return rows;
}

function getRecentWeekdays(count: number): Date[] {
  const dates: Date[] = [];
  const d = new Date();
  while (dates.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      dates.push(new Date(d));
    }
    d.setDate(d.getDate() - 1);
  }
  return dates;
}

function formatYyyymmdd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export class NseLiveMarketDataProvider implements MarketDataProvider {
  readonly providerName = 'NSE India CSV + Bhavcopy + Yahoo Finance Adjusted History';
  readonly sourceType = 'live_nse' as const;
  private fallback = new SampleMarketDataProvider();

  async fetchUniverse(): Promise<UniverseConstituent[]> {
    const constituents = new Map<string, UniverseConstituent>();

    for (const indexCfg of APP_CONFIG.universeIndices) {
      const resp = await fetch(indexCfg.csvUrl, {
        headers: NSE_HEADERS,
        signal: AbortSignal.timeout(8000),
      });
      if (!resp.ok) {
        throw new Error(`Failed to fetch ${indexCfg.name} CSV: HTTP ${resp.status}`);
      }
      const csv = await resp.text();
      const rows = parseCsvLines(csv);
      if (rows.length < 2) continue;

      const header = rows[0].map((h) => h.toLowerCase());
      const symIdx = header.findIndex((h) => h === 'symbol');
      const nameIdx = header.findIndex((h) => h.includes('company name'));
      const indIdx = header.findIndex((h) => h.includes('industry'));

      if (symIdx === -1 || nameIdx === -1) continue;

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const symbol = row[symIdx]?.trim().toUpperCase();
        const name = row[nameIdx]?.trim();
        const sector = (indIdx !== -1 ? row[indIdx]?.trim() : '') || 'Diversified';
        if (!symbol || !name || constituents.has(symbol)) continue;

        constituents.set(symbol, {
          symbol,
          name,
          sector,
          sizeCategory: indexCfg.sizeCategory as SizeCategory,
          indexMembership: indexCfg.name,
        });
      }
    }

    if (constituents.size === 0) {
      throw new Error('No NIFTY 500 constituents parsed from NSE CSV endpoints.');
    }

    return Array.from(constituents.values());
  }

  async fetchLatestBhavcopy(): Promise<Map<string, BhavcopyEntry>> {
    const candidates = getRecentWeekdays(6);

    for (const dateObj of candidates) {
      const yyyymmdd = formatYyyymmdd(dateObj);
      const isoDate = `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
      const zipUrl = `https://nsearchives.nseindia.com/content/cm/BhavCopy_NSE_CM_0_0_0_${yyyymmdd}_F_0000.csv.zip`;

      try {
        const resp = await fetch(zipUrl, {
          headers: NSE_HEADERS,
          signal: AbortSignal.timeout(8000),
        });
        if (!resp.ok) continue;

        const buffer = await resp.arrayBuffer();
        const zip = await JSZip.loadAsync(buffer);
        const csvFileName = Object.keys(zip.files).find((f) => f.toLowerCase().endsWith('.csv'));
        if (!csvFileName) continue;

        const csvText = await zip.files[csvFileName].async('text');
        const rows = parseCsvLines(csvText);
        if (rows.length < 2) continue;

        const header = rows[0].map((h) => h.toUpperCase());
        const symCol = header.findIndex((h) => h === 'TCKRSYMB' || h === 'SYMBOL');
        const seriesCol = header.findIndex((h) => h === 'SCTYSRS' || h === 'SERIES');
        const closeCol = header.findIndex((h) => h === 'CLSPRIC' || h === 'CLOSE');
        const prevCol = header.findIndex((h) => h === 'PRVSCLSGPRIC' || h === 'PREVCLOSE');
        const volCol = header.findIndex((h) => h === 'TTLTRADGVOL' || h === 'TOTTRDQTY');
        const valCol = header.findIndex((h) => h === 'TTLTRFVAL' || h === 'TOTTRDVAL');

        if (symCol === -1 || closeCol === -1) continue;

        const entries = new Map<string, BhavcopyEntry>();
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          const series = seriesCol !== -1 ? r[seriesCol]?.trim().toUpperCase() : 'EQ';
          if (series && series !== 'EQ' && series !== 'BE') continue;

          const symbol = r[symCol]?.trim().toUpperCase();
          const closePrice = Number(r[closeCol]);
          const prevClose = prevCol !== -1 ? Number(r[prevCol]) || closePrice : closePrice;
          const volume = volCol !== -1 ? Number(r[volCol]) || 0 : 0;
          const tradedValue = valCol !== -1 ? Number(r[valCol]) || closePrice * volume : closePrice * volume;

          if (!symbol || !Number.isFinite(closePrice) || closePrice <= 0) continue;

          entries.set(symbol, {
            symbol,
            tradeDate: isoDate,
            closePrice,
            prevClose,
            volume,
            tradedValue,
          });
        }

        if (entries.size > 50) {
          return entries;
        }
      } catch {
        // Try previous weekday
      }
    }

    throw new Error('Unable to download recent NSE Bhavcopy archive.');
  }

  async fetchOneYearHistory(symbol: string): Promise<PriceBar[]> {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}.NS?range=1y&interval=1d`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': NSE_HEADERS['User-Agent'],
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) {
      throw new Error(`Yahoo Finance chart fetch failed for ${symbol}: HTTP ${resp.status}`);
    }

    const json = (await resp.json()) as {
      chart?: {
        result?: Array<{
          timestamp?: number[];
          indicators?: {
            quote?: Array<{ close?: Array<number | null>; volume?: Array<number | null> }>;
            adjclose?: Array<{ adjclose?: Array<number | null> }>;
          };
        }>;
      };
    };

    const result = json.chart?.result?.[0];
    const timestamps = result?.timestamp ?? [];
    const closes = result?.indicators?.quote?.[0]?.close ?? [];
    const volumes = result?.indicators?.quote?.[0]?.volume ?? [];
    const adjCloses = result?.indicators?.adjclose?.[0]?.adjclose ?? closes;

    const bars: PriceBar[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const closePrice = closes[i];
      const adjClosePrice = adjCloses[i] ?? closePrice;
      const volume = volumes[i] ?? 0;
      if (closePrice == null || adjClosePrice == null || closePrice <= 0 || adjClosePrice <= 0) {
        continue;
      }
      const tradeDate = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
      bars.push({
        tradeDate,
        closePrice: Math.round(closePrice * 100) / 100,
        adjClosePrice: Math.round(adjClosePrice * 100) / 100,
        volume,
        tradedValue: Math.round(closePrice * volume),
      });
    }

    return bars;
  }

  async loadFullDataset(): Promise<{
    stocks: StockWithHistory[];
    metadata: MarketDataMetadata;
  }> {
    try {
      const [universe, bhavcopy] = await Promise.all([
        this.fetchUniverse(),
        this.fetchLatestBhavcopy(),
      ]);

      // Fetch 1-year history in bounded batches for NIFTY 500 stocks matching Bhavcopy
      const matched = universe.filter((u) => bhavcopy.has(u.symbol));
      const stocks: StockWithHistory[] = [];
      const sampleFallback = await this.fallback.loadFullDataset();
      const sampleAboutMap = new Map(
        sampleFallback.stocks.map((s) => [s.summary.symbol, s.summary.about]),
      );

      let latestDate = '';

      const batchSize = 15;
      for (let i = 0; i < Math.min(matched.length, 150); i += batchSize) {
        const chunk = matched.slice(i, i + batchSize);
        const results = await Promise.allSettled(
          chunk.map(async (item) => {
            const bhav = bhavcopy.get(item.symbol)!;
            latestDate = bhav.tradeDate;
            const history = await this.fetchOneYearHistory(item.symbol);
            if (history.length < 30) return null;

            // Append or update latest Bhavcopy bar
            const lastBar = history[history.length - 1];
            if (lastBar.tradeDate !== bhav.tradeDate) {
              history.push({
                tradeDate: bhav.tradeDate,
                closePrice: bhav.closePrice,
                adjClosePrice: bhav.closePrice,
                volume: bhav.volume,
                tradedValue: bhav.tradedValue,
              });
            }

            const risk = evaluateStockRisk(history, item.sizeCategory);
            const adjCloses = history.map((h) => h.adjClosePrice);
            const high52w = Math.max(...adjCloses);
            const low52w = Math.min(...adjCloses);
            const avgDailyVolume = Math.round(
              history.slice(-63).reduce((acc, h) => acc + h.volume, 0) /
                Math.min(63, history.length),
            );

            const about =
              sampleAboutMap.get(item.symbol) ??
              `${item.name} (${item.symbol}) is an NSE-listed company in the ${item.sector} sector and a constituent of the ${item.indexMembership} index.`;

            const stock: StockWithHistory = {
              summary: {
                symbol: item.symbol,
                name: item.name,
                sector: item.sector,
                sizeCategory: item.sizeCategory,
                indexMembership: item.indexMembership,
                about,
                latestClose: bhav.closePrice,
                prevClose: bhav.prevClose,
                high52w,
                low52w,
                avgDailyVolume,
                avgDailyValueCr: risk.liquidityCrores,
                annualizedVolatility: risk.volatilityPct,
                riskScore: risk.totalScore,
                riskLevel: risk.riskLevel,
                riskExplanation: risk.explanation,
                sparkline30d: history.slice(-30).map((h) => h.adjClosePrice),
                adjustmentNote: null,
                asOfDate: bhav.tradeDate,
              },
              history,
            };
            return stock;
          }),
        );

        for (const r of results) {
          if (r.status === 'fulfilled' && r.value) {
            stocks.push(r.value);
          }
        }
      }

      if (stocks.length < 25) {
        throw new Error('Too few live stocks loaded; falling back to sample dataset.');
      }

      return {
        stocks,
        metadata: {
          asOfDate: latestDate || new Date().toISOString().slice(0, 10),
          dataSource: 'live_nse',
          lastSyncedAt: new Date().toISOString(),
          stockCount: stocks.length,
        },
      };
    } catch (err) {
      console.warn(
        '[PehleShare] Live NSE fetch unavailable, using seeded sample dataset:',
        err instanceof Error ? err.message : err,
      );
      return this.fallback.loadFullDataset();
    }
  }
}

export function createMarketDataProvider(mode: 'live' | 'sample' = 'sample'): MarketDataProvider {
  if (mode === 'live') {
    return new NseLiveMarketDataProvider();
  }
  return new SampleMarketDataProvider();
}
