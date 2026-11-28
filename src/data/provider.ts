import type { RiskLevel, SizeCategory } from '../config/riskConfig.ts';

export interface PriceBar {
  tradeDate: string; // YYYY-MM-DD
  closePrice: number;
  adjClosePrice: number;
  volume: number;
  tradedValue: number;
}

export interface StockSummary {
  symbol: string;
  name: string;
  sector: string;
  sizeCategory: SizeCategory;
  indexMembership: string;
  about: string;
  latestClose: number;
  prevClose: number;
  high52w: number;
  low52w: number;
  avgDailyVolume: number;
  avgDailyValueCr: number;
  annualizedVolatility: number;
  riskScore: number;
  riskLevel: RiskLevel;
  riskExplanation: string;
  sparkline30d: number[];
  adjustmentNote: string | null;
  asOfDate: string;
}

export interface StockWithHistory {
  summary: StockSummary;
  history: PriceBar[];
}

export interface MarketDataMetadata {
  asOfDate: string;
  dataSource: 'sample' | 'live_nse';
  lastSyncedAt: string;
  stockCount: number;
}

export interface UniverseConstituent {
  symbol: string;
  name: string;
  sector: string;
  sizeCategory: SizeCategory;
  indexMembership: string;
}

export interface BhavcopyEntry {
  symbol: string;
  tradeDate: string;
  closePrice: number;
  prevClose: number;
  volume: number;
  tradedValue: number;
}

export interface MarketDataProvider {
  readonly providerName: string;
  readonly sourceType: 'sample' | 'live_nse';
  fetchUniverse(): Promise<UniverseConstituent[]>;
  fetchLatestBhavcopy(): Promise<Map<string, BhavcopyEntry>>;
  fetchOneYearHistory(symbol: string): Promise<PriceBar[]>;
  loadFullDataset(): Promise<{
    stocks: StockWithHistory[];
    metadata: MarketDataMetadata;
  }>;
}
