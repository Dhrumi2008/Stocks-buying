import { sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { marketMetadata, stockPrices, stocks } from '../db/schema.ts';
import { createMarketDataProvider } from './nseProvider.ts';
import type { MarketDataMetadata, StockWithHistory } from './provider.ts';

let seedPromise: Promise<void> | null = null;

export async function persistDatasetToDatabase(
  dataset: StockWithHistory[],
  metadata: MarketDataMetadata,
): Promise<void> {
  // Upsert stocks summary rows
  for (const item of dataset) {
    const s = item.summary;
    await db
      .insert(stocks)
      .values({
        symbol: s.symbol,
        name: s.name,
        sector: s.sector,
        sizeCategory: s.sizeCategory,
        indexMembership: s.indexMembership,
        about: s.about,
        latestClose: s.latestClose,
        prevClose: s.prevClose,
        high52w: s.high52w,
        low52w: s.low52w,
        avgDailyVolume: s.avgDailyVolume,
        avgDailyValueCr: s.avgDailyValueCr,
        annualizedVolatility: s.annualizedVolatility,
        riskScore: s.riskScore,
        riskLevel: s.riskLevel,
        riskExplanation: s.riskExplanation,
        sparkline30d: s.sparkline30d,
        adjustmentNote: s.adjustmentNote,
        asOfDate: s.asOfDate,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: stocks.symbol,
        set: {
          name: s.name,
          sector: s.sector,
          sizeCategory: s.sizeCategory,
          indexMembership: s.indexMembership,
          about: s.about,
          latestClose: s.latestClose,
          prevClose: s.prevClose,
          high52w: s.high52w,
          low52w: s.low52w,
          avgDailyVolume: s.avgDailyVolume,
          avgDailyValueCr: s.avgDailyValueCr,
          annualizedVolatility: s.annualizedVolatility,
          riskScore: s.riskScore,
          riskLevel: s.riskLevel,
          riskExplanation: s.riskExplanation,
          sparkline30d: s.sparkline30d,
          adjustmentNote: s.adjustmentNote,
          asOfDate: s.asOfDate,
          updatedAt: new Date(),
        },
      });

    // Batch insert price history in chunks of 100 rows
    const chunkSize = 100;
    for (let i = 0; i < item.history.length; i += chunkSize) {
      const slice = item.history.slice(i, i + chunkSize).map((bar) => ({
        symbol: s.symbol,
        tradeDate: bar.tradeDate,
        closePrice: bar.closePrice,
        adjClosePrice: bar.adjClosePrice,
        volume: bar.volume,
        tradedValue: bar.tradedValue,
      }));
      await db
        .insert(stockPrices)
        .values(slice)
        .onConflictDoNothing({
          target: [stockPrices.symbol, stockPrices.tradeDate],
        });
    }
  }

  await db
    .insert(marketMetadata)
    .values({
      id: 1,
      asOfDate: metadata.asOfDate,
      dataSource: metadata.dataSource,
      lastSyncedAt: new Date(),
      stockCount: metadata.stockCount,
    })
    .onConflictDoUpdate({
      target: marketMetadata.id,
      set: {
        asOfDate: metadata.asOfDate,
        dataSource: metadata.dataSource,
        lastSyncedAt: new Date(),
        stockCount: metadata.stockCount,
      },
    });
}

/**
 * Lazily seeds the database on the first incoming API request if empty.
 * Avoids top-level startup connection probes.
 */
export async function ensureMarketDataSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    try {
      const existingCount = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(stocks);
      if ((existingCount[0]?.count ?? 0) > 0) {
        return;
      }

      const providerMode = process.env.MARKET_DATA_PROVIDER === 'live' ? 'live' : 'sample';
      const provider = createMarketDataProvider(providerMode);
      const dataset = await provider.loadFullDataset();
      await persistDatasetToDatabase(dataset.stocks, dataset.metadata);
      console.log(
        `[PehleShare] Seeded ${dataset.stocks.length} stocks (${dataset.metadata.dataSource}) as of ${dataset.metadata.asOfDate}.`,
      );
    } catch (error) {
      seedPromise = null;
      throw error;
    }
  })();

  return seedPromise;
}

/**
 * Runs the daily end-of-day sync job (downloads universe + Bhavcopy + 1Y history, recomputes risk metrics, persists to Cloud SQL).
 */
export async function runDailyEodSync(mode: 'live' | 'sample' = 'live'): Promise<MarketDataMetadata> {
  const provider = createMarketDataProvider(mode);
  const dataset = await provider.loadFullDataset();
  await persistDatasetToDatabase(dataset.stocks, dataset.metadata);
  return dataset.metadata;
}
