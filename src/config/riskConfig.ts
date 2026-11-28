// Risk Level Engine Configuration
// All thresholds and point weights are centralized here for transparency and easy tuning.

export type RiskLevel = 'Lower' | 'Medium' | 'Higher';
export type SizeCategory = 'Large Cap' | 'Mid Cap' | 'Small Cap';

export interface SignalThreshold {
  lowMax?: number;
  mediumMax?: number;
  highMin?: number;
}

export const RISK_CONFIG = {
  // 1. Volatility: Annualised standard deviation of daily returns over the last 12 months (%)
  volatility: {
    lowThresholdPct: 25, // < 25% => 1 point (Low)
    highThresholdPct: 40, // 25% - 40% => 2 points (Medium), > 40% => 3 points (High)
    tradingDaysPerYear: 252,
  },

  // 2. Liquidity: Average daily traded value (price x volume) over the last 3 months (in INR Crores)
  liquidity: {
    highThresholdCrore: 10, // > Rs 10 crore => 1 point (High liquidity / easy to trade)
    lowThresholdCrore: 2, // Rs 2 - 10 crore => 2 points (Medium), < Rs 2 crore => 3 points (Low)
    lookbackDays: 63, // ~3 months of trading days
  },

  // 3. Size: Derived from NSE index membership
  sizePoints: {
    'Large Cap': 1, // NIFTY 100
    'Mid Cap': 2, // NIFTY MIDCAP 150
    'Small Cap': 3, // NIFTY SMALLCAP 250
  } as Record<SizeCategory, number>,

  // Total point mapping (min 3, max 9)
  bands: {
    lowerMaxPoints: 4, // 3-4 points => Lower risk
    mediumMaxPoints: 6, // 5-6 points => Medium risk
    // 7-9 points => Higher risk
  },
} as const;
