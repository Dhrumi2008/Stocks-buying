import { describe, expect, it } from 'vitest';
import {
  buildRiskExplanation,
  computeAnnualizedVolatility,
  computeAverageDailyValueCrores,
  evaluateStockRisk,
  mapTotalScoreToRiskLevel,
  scoreLiquidity,
  scoreSize,
  scoreVolatility,
  type DailyBarInput,
} from '../riskEngine.ts';

function generateSyntheticBars(
  days: number,
  dailyPctMoves: number[],
  dailyVolume: number,
  startPrice = 400,
): DailyBarInput[] {
  const bars: DailyBarInput[] = [];
  let price = startPrice;
  for (let i = 0; i < days; i++) {
    if (i > 0) {
      const move = dailyPctMoves[(i - 1) % dailyPctMoves.length];
      price = Math.round(price * (1 + move) * 100) / 100;
    }
    bars.push({
      tradeDate: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`,
      closePrice: price,
      adjClosePrice: price,
      volume: dailyVolume,
      tradedValue: price * dailyVolume,
    });
  }
  return bars;
}

describe('Risk Level Engine', () => {
  it('computes annualised volatility accurately from daily returns', () => {
    // Alternating +1% and -1% daily returns => std dev ~ 1% * sqrt(252) ~ 15.87%
    const bars = generateSyntheticBars(252, [0.01, -0.01], 100_000, 500);
    const vol = computeAnnualizedVolatility(bars.map((b) => b.adjClosePrice));
    expect(vol).toBeGreaterThan(14);
    expect(vol).toBeLessThan(18);
  });

  it('scores volatility, liquidity, and size thresholds accurately', () => {
    expect(scoreVolatility(18)).toEqual({ points: 1, label: 'Low' });
    expect(scoreVolatility(25)).toEqual({ points: 2, label: 'Medium' });
    expect(scoreVolatility(40)).toEqual({ points: 2, label: 'Medium' });
    expect(scoreVolatility(41.5)).toEqual({ points: 3, label: 'High' });

    expect(scoreLiquidity(25)).toEqual({ points: 1, label: 'High' });
    expect(scoreLiquidity(5)).toEqual({ points: 2, label: 'Medium' });
    expect(scoreLiquidity(1.5)).toEqual({ points: 3, label: 'Low' });

    expect(scoreSize('Large Cap')).toBe(1);
    expect(scoreSize('Mid Cap')).toBe(2);
    expect(scoreSize('Small Cap')).toBe(3);
  });

  it('maps total score bands (3-4 Lower, 5-6 Medium, 7-9 Higher)', () => {
    expect(mapTotalScoreToRiskLevel(3)).toBe('Lower');
    expect(mapTotalScoreToRiskLevel(4)).toBe('Lower');
    expect(mapTotalScoreToRiskLevel(5)).toBe('Medium');
    expect(mapTotalScoreToRiskLevel(6)).toBe('Medium');
    expect(mapTotalScoreToRiskLevel(7)).toBe('Higher');
    expect(mapTotalScoreToRiskLevel(9)).toBe('Higher');
  });

  it('computes 3-month average daily value in INR Crores', () => {
    // 400 * 500,000 = 200,000,000 = Rs 20 Crore
    const bars = generateSyntheticBars(90, [0, 0], 500_000, 400);
    const crores = computeAverageDailyValueCrores(bars);
    expect(crores).toBe(20);
  });

  it('evaluates full stock risk and avoids banned advisory words', () => {
    const lowVolBars = generateSyntheticBars(252, [0.008, -0.008], 1_000_000, 500);
    const lowerResult = evaluateStockRisk(lowVolBars, 'Large Cap');
    expect(lowerResult.riskLevel).toBe('Lower');
    expect(lowerResult.totalScore).toBe(3);
    expect(lowerResult.explanation).toContain('Lower risk because:');

    const highVolBars = generateSyntheticBars(252, [0.032, -0.031], 20_000, 400);
    const higherResult = evaluateStockRisk(highVolBars, 'Small Cap');
    expect(higherResult.riskLevel).toBe('Higher');
    expect(higherResult.totalScore).toBe(9);
    expect(higherResult.explanation).toContain('Higher risk because:');

    const bannedWords = ['safe', 'best', 'recommended', 'top picks', 'multibagger'];
    for (const word of bannedWords) {
      expect(lowerResult.explanation.toLowerCase()).not.toContain(word);
      expect(higherResult.explanation.toLowerCase()).not.toContain(word);
    }
  });

  it('formats plain-English explanation consistently', () => {
    const text = buildRiskExplanation({
      riskLevel: 'Medium',
      sizeCategory: 'Mid Cap',
      volatilityPct: 32,
      volatilityLabel: 'Medium',
      liquidityLabel: 'High',
    });
    expect(text).toContain('Medium risk because:');
    expect(text).toContain('32%');
    expect(text).toContain('mid-size company');
  });
});
