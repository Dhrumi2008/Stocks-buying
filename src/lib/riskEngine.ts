import { RISK_CONFIG, type RiskLevel, type SizeCategory } from '../config/riskConfig.ts';

export interface DailyBarInput {
  tradeDate: string;
  closePrice: number;
  adjClosePrice: number;
  volume: number;
  tradedValue?: number;
}

export interface RiskSignalBreakdown {
  volatilityPct: number;
  volatilityPoints: 1 | 2 | 3;
  volatilityLabel: 'Low' | 'Medium' | 'High';
  liquidityCrores: number;
  liquidityPoints: 1 | 2 | 3;
  liquidityLabel: 'High' | 'Medium' | 'Low';
  sizeCategory: SizeCategory;
  sizePoints: 1 | 2 | 3;
  totalScore: number;
  riskLevel: RiskLevel;
  explanation: string;
}

/**
 * Computes annualised standard deviation of daily returns from adjusted close prices.
 */
export function computeAnnualizedVolatility(adjCloses: number[]): number {
  if (adjCloses.length < 2) return 0;

  const dailyReturns: number[] = [];
  for (let i = 1; i < adjCloses.length; i++) {
    const prev = adjCloses[i - 1];
    const curr = adjCloses[i];
    if (prev > 0 && curr > 0) {
      dailyReturns.push((curr - prev) / prev);
    }
  }

  if (dailyReturns.length < 2) return 0;

  const mean = dailyReturns.reduce((acc, r) => acc + r, 0) / dailyReturns.length;
  const variance =
    dailyReturns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / (dailyReturns.length - 1);
  const dailyStdDev = Math.sqrt(variance);
  const annualized = dailyStdDev * Math.sqrt(RISK_CONFIG.volatility.tradingDaysPerYear) * 100;

  return Math.round(annualized * 10) / 10;
}

/**
 * Computes 3-month average daily traded value in INR Crores (1 Crore = 10,000,000).
 */
export function computeAverageDailyValueCrores(bars: DailyBarInput[]): number {
  if (bars.length === 0) return 0;
  const recent = bars.slice(-RISK_CONFIG.liquidity.lookbackDays);
  const totalValue = recent.reduce((acc, bar) => {
    const value = bar.tradedValue && bar.tradedValue > 0 ? bar.tradedValue : bar.closePrice * bar.volume;
    return acc + value;
  }, 0);

  const avgInr = totalValue / recent.length;
  const crores = avgInr / 10_000_000;
  return Math.round(crores * 100) / 100;
}

export function scoreVolatility(volatilityPct: number): {
  points: 1 | 2 | 3;
  label: 'Low' | 'Medium' | 'High';
} {
  if (volatilityPct < RISK_CONFIG.volatility.lowThresholdPct) {
    return { points: 1, label: 'Low' };
  }
  if (volatilityPct <= RISK_CONFIG.volatility.highThresholdPct) {
    return { points: 2, label: 'Medium' };
  }
  return { points: 3, label: 'High' };
}

export function scoreLiquidity(liquidityCrores: number): {
  points: 1 | 2 | 3;
  label: 'High' | 'Medium' | 'Low';
} {
  if (liquidityCrores > RISK_CONFIG.liquidity.highThresholdCrore) {
    return { points: 1, label: 'High' };
  }
  if (liquidityCrores >= RISK_CONFIG.liquidity.lowThresholdCrore) {
    return { points: 2, label: 'Medium' };
  }
  return { points: 3, label: 'Low' };
}

export function scoreSize(sizeCategory: SizeCategory): 1 | 2 | 3 {
  const pts = RISK_CONFIG.sizePoints[sizeCategory];
  if (pts === 1 || pts === 2 || pts === 3) return pts;
  return 2;
}

export function mapTotalScoreToRiskLevel(totalScore: number): RiskLevel {
  if (totalScore <= RISK_CONFIG.bands.lowerMaxPoints) return 'Lower';
  if (totalScore <= RISK_CONFIG.bands.mediumMaxPoints) return 'Medium';
  return 'Higher';
}

export function buildRiskExplanation(params: {
  riskLevel: RiskLevel;
  sizeCategory: SizeCategory;
  volatilityPct: number;
  volatilityLabel: 'Low' | 'Medium' | 'High';
  liquidityLabel: 'High' | 'Medium' | 'Low';
}): string {
  const sizePhrase =
    params.sizeCategory === 'Large Cap'
      ? 'this is a large, well-established company (NIFTY 100)'
      : params.sizeCategory === 'Mid Cap'
        ? 'this is a mid-size company (NIFTY Midcap 150)'
        : 'this is a smaller company (NIFTY Smallcap 250)';

  const volPhrase =
    params.volatilityLabel === 'Low'
      ? `its price moved about ${params.volatilityPct.toFixed(0)}% up or down over a year (relatively steady)`
      : params.volatilityLabel === 'Medium'
        ? `its price moved about ${params.volatilityPct.toFixed(0)}% up or down over a year (moderate swings)`
        : `its price moved about ${params.volatilityPct.toFixed(0)}% up or down over a year (wide swings)`;

  const liqPhrase =
    params.liquidityLabel === 'High'
      ? 'and it trades very actively so shares can be exited easily'
      : params.liquidityLabel === 'Medium'
        ? 'and it has moderate daily trading activity'
        : 'and it has lower daily trading activity, which can make quick exits harder';

  return `${params.riskLevel} risk because: ${sizePhrase}, ${volPhrase}, ${liqPhrase}.`;
}

export function evaluateStockRisk(
  bars: DailyBarInput[],
  sizeCategory: SizeCategory,
): RiskSignalBreakdown {
  const adjCloses = bars.map((b) => b.adjClosePrice);
  const volatilityPct = computeAnnualizedVolatility(adjCloses);
  const liquidityCrores = computeAverageDailyValueCrores(bars);

  const volScore = scoreVolatility(volatilityPct);
  const liqScore = scoreLiquidity(liquidityCrores);
  const sPoints = scoreSize(sizeCategory);

  const totalScore = volScore.points + liqScore.points + sPoints;
  const riskLevel = mapTotalScoreToRiskLevel(totalScore);

  const explanation = buildRiskExplanation({
    riskLevel,
    sizeCategory,
    volatilityPct,
    volatilityLabel: volScore.label,
    liquidityLabel: liqScore.label,
  });

  return {
    volatilityPct,
    volatilityPoints: volScore.points,
    volatilityLabel: volScore.label,
    liquidityCrores,
    liquidityPoints: liqScore.points,
    liquidityLabel: liqScore.label,
    sizeCategory,
    sizePoints: sPoints,
    totalScore,
    riskLevel,
    explanation,
  };
}
