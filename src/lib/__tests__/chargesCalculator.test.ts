import { describe, expect, it } from 'vitest';
import {
  calculateTrueCost,
  estimateOneSharePurchaseCost,
  maxAffordableShares,
} from '../chargesCalculator.ts';

describe('True Cost Charges Calculator', () => {
  it('computes itemised entry and exit charges for 1 share at Rs 400 with zero brokerage', () => {
    const res = calculateTrueCost({
      sharePrice: 400,
      shares: 1,
      inputMode: 'shares',
      brokerPreset: 'zero',
    });

    expect(res.shares).toBe(1);
    expect(res.entry.shareValue).toBe(400);
    expect(res.entry.brokerage).toBe(0);
    expect(res.entry.stt).toBe(0.4); // 0.1% of 400
    expect(res.entry.stampDuty).toBe(0.06); // 0.015% of 400
    expect(res.entry.exchangeCharge).toBe(0.01); // 0.00297% of 400 ~ 0.01188 -> 0.01
    expect(res.entry.totalPayable).toBeGreaterThan(400);

    // Exit includes Rs 15.93 flat DP charge
    expect(res.exit.dpCharge).toBe(15.93);
    expect(res.exit.stt).toBe(0.4);
    expect(res.totalRoundTripCharges).toBeGreaterThan(16);
    expect(res.chargesPctOfInvestment).toBeGreaterThan(2);
    expect(res.showSmallAmountWarning).toBe(true);
    expect(res.breakEvenPrice).toBeGreaterThan(416);
  });

  it('shows lower percentage charges on larger investment amounts', () => {
    const res = calculateTrueCost({
      sharePrice: 500,
      shares: 20, // Rs 10,000
      inputMode: 'shares',
      brokerPreset: 'zero',
    });

    expect(res.entry.shareValue).toBe(10000);
    expect(res.chargesPctOfInvestment).toBeLessThan(2);
    expect(res.showSmallAmountWarning).toBe(false);
  });

  it('applies flat Rs 20 brokerage plus 18% GST on both entry and exit', () => {
    const res = calculateTrueCost({
      sharePrice: 1000,
      shares: 2,
      inputMode: 'shares',
      brokerPreset: 'flat20',
    });

    expect(res.entry.brokerage).toBe(20);
    expect(res.exit.brokerage).toBe(20);
    // GST includes 18% on Rs 20 = Rs 3.60+
    expect(res.entry.gst).toBeGreaterThanOrEqual(3.6);
    expect(res.exit.gstOnTradeCharges).toBeGreaterThanOrEqual(3.6);
    expect(res.showSmallAmountWarning).toBe(true);
  });

  it('supports custom brokerage fee per order', () => {
    const res = calculateTrueCost({
      sharePrice: 500,
      shares: 10,
      inputMode: 'shares',
      brokerPreset: 'custom',
      customBrokeragePerOrder: 15,
    });

    expect(res.entry.brokerage).toBe(15);
    expect(res.exit.brokerage).toBe(15);
  });

  it('computes max affordable whole shares from a rupee budget including entry charges', () => {
    // At Rs 400/share, 1 share total payable is ~Rs 400.47.
    // With Rs 800 budget, 2 shares would cost ~Rs 800.94 (> 800), so max shares must be 1!
    const sharesAt800 = maxAffordableShares(400, 800, 'zero');
    expect(sharesAt800).toBe(1);

    // With Rs 805 budget, 2 shares fit cleanly
    const sharesAt805 = maxAffordableShares(400, 805, 'zero');
    expect(sharesAt805).toBe(2);

    const budgetRes = calculateTrueCost({
      sharePrice: 400,
      budgetAmount: 3000,
      inputMode: 'amount',
      brokerPreset: 'zero',
    });
    expect(budgetRes.shares).toBe(7);
    expect(budgetRes.entry.totalPayable).toBeLessThanOrEqual(3000);
    expect(budgetRes.leftoverCash).toBeCloseTo(3000 - budgetRes.entry.totalPayable, 2);
  });

  it('verify break-even price actually recovers the total entry outlay on exit', () => {
    const res = calculateTrueCost({
      sharePrice: 350,
      shares: 5,
      inputMode: 'shares',
      brokerPreset: 'flat20',
    });

    const exitAtBreakEven = calculateTrueCost({
      sharePrice: res.breakEvenPrice,
      shares: 5,
      inputMode: 'shares',
      brokerPreset: 'flat20',
    });

    // Net proceeds when exiting at breakEvenPrice should match original entry.totalPayable within ~₹0.10 rounding
    expect(Math.abs(exitAtBreakEven.exit.netProceeds - res.entry.totalPayable)).toBeLessThan(0.15);
  });

  it('provides a quick 1-share estimate helper', () => {
    const cost = estimateOneSharePurchaseCost(400, 'zero');
    expect(cost).toBeGreaterThan(400);
    expect(cost).toBeLessThan(402);
  });
});
