import { CHARGES_CONFIG, type BrokerPresetId } from '../config/chargesConfig.ts';

export type CalculatorInputMode = 'shares' | 'amount';

export interface TrueCostInput {
  sharePrice: number;
  shares?: number;
  budgetAmount?: number;
  inputMode?: CalculatorInputMode;
  brokerPreset?: BrokerPresetId;
  customBrokeragePerOrder?: number;
}

export interface EntryChargesBreakdown {
  shareValue: number;
  brokerage: number;
  stt: number;
  exchangeCharge: number;
  sebiFee: number;
  stampDuty: number;
  gst: number;
  totalCharges: number;
  totalPayable: number;
}

export interface ExitChargesBreakdown {
  shareValue: number;
  brokerage: number;
  stt: number;
  exchangeCharge: number;
  sebiFee: number;
  dpCharge: number;
  gstOnTradeCharges: number;
  totalCharges: number;
  netProceeds: number;
}

export interface TrueCostResult {
  sharePrice: number;
  shares: number;
  leftoverCash: number;
  brokerPreset: BrokerPresetId;
  entry: EntryChargesBreakdown;
  exit: ExitChargesBreakdown;
  totalRoundTripCharges: number;
  chargesPctOfInvestment: number;
  breakEvenPrice: number;
  breakEvenMovePct: number;
  showSmallAmountWarning: boolean;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function resolveBrokerage(
  tradeValue: number,
  presetId: BrokerPresetId,
  customFlatFee = 0,
): number {
  if (tradeValue <= 0) return 0;
  if (presetId === 'custom') {
    return Math.max(0, customFlatFee);
  }
  const preset = CHARGES_CONFIG.brokerPresets[presetId];
  if (preset.flatFeePerOrder > 0) {
    return preset.flatFeePerOrder;
  }
  if (preset.percentFee > 0) {
    const raw = tradeValue * preset.percentFee;
    return preset.maxFeePerOrder !== null ? Math.min(raw, preset.maxFeePerOrder) : raw;
  }
  return 0;
}

function computeEntryForShares(
  sharePrice: number,
  shares: number,
  brokerPreset: BrokerPresetId,
  customFlatFee: number,
): EntryChargesBreakdown {
  const shareValue = round2(sharePrice * shares);
  if (shares <= 0 || sharePrice <= 0) {
    return {
      shareValue: 0,
      brokerage: 0,
      stt: 0,
      exchangeCharge: 0,
      sebiFee: 0,
      stampDuty: 0,
      gst: 0,
      totalCharges: 0,
      totalPayable: 0,
    };
  }

  const brokerage = round2(resolveBrokerage(shareValue, brokerPreset, customFlatFee));
  const stt = round2(shareValue * CHARGES_CONFIG.sttDeliveryRate);
  const exchangeCharge = round2(shareValue * CHARGES_CONFIG.nseExchangeChargeRate);
  const sebiFee = round2(shareValue * CHARGES_CONFIG.sebiTurnoverFeeRate);
  const stampDuty = round2(shareValue * CHARGES_CONFIG.stampDutyBuyRate);
  const gst = round2((brokerage + exchangeCharge + sebiFee) * CHARGES_CONFIG.gstRate);

  const totalCharges = round2(brokerage + stt + exchangeCharge + sebiFee + stampDuty + gst);
  const totalPayable = round2(shareValue + totalCharges);

  return {
    shareValue,
    brokerage,
    stt,
    exchangeCharge,
    sebiFee,
    stampDuty,
    gst,
    totalCharges,
    totalPayable,
  };
}

function computeExitForShares(
  sharePrice: number,
  shares: number,
  brokerPreset: BrokerPresetId,
  customFlatFee: number,
): ExitChargesBreakdown {
  const shareValue = round2(sharePrice * shares);
  if (shares <= 0 || sharePrice <= 0) {
    return {
      shareValue: 0,
      brokerage: 0,
      stt: 0,
      exchangeCharge: 0,
      sebiFee: 0,
      dpCharge: 0,
      gstOnTradeCharges: 0,
      totalCharges: 0,
      netProceeds: 0,
    };
  }

  const brokerage = round2(resolveBrokerage(shareValue, brokerPreset, customFlatFee));
  const stt = round2(shareValue * CHARGES_CONFIG.sttDeliveryRate);
  const exchangeCharge = round2(shareValue * CHARGES_CONFIG.nseExchangeChargeRate);
  const sebiFee = round2(shareValue * CHARGES_CONFIG.sebiTurnoverFeeRate);
  // DP charge (Rs 13.50 + 18% GST = Rs 15.93) is already GST-inclusive
  const dpCharge = CHARGES_CONFIG.dpChargeGstInclusiveOnSell;
  const gstOnTradeCharges = round2((brokerage + exchangeCharge + sebiFee) * CHARGES_CONFIG.gstRate);

  const totalCharges = round2(brokerage + stt + exchangeCharge + sebiFee + dpCharge + gstOnTradeCharges);
  const netProceeds = round2(shareValue - totalCharges);

  return {
    shareValue,
    brokerage,
    stt,
    exchangeCharge,
    sebiFee,
    dpCharge,
    gstOnTradeCharges,
    totalCharges,
    netProceeds,
  };
}

/**
 * Finds the maximum whole number of shares whose total entry payable fits within budgetAmount.
 */
export function maxAffordableShares(
  sharePrice: number,
  budgetAmount: number,
  brokerPreset: BrokerPresetId = 'zero',
  customBrokeragePerOrder = 0,
): number {
  if (sharePrice <= 0 || budgetAmount <= 0) return 0;
  let upper = Math.floor(budgetAmount / sharePrice);
  while (upper > 0) {
    const entry = computeEntryForShares(sharePrice, upper, brokerPreset, customBrokeragePerOrder);
    if (entry.totalPayable <= budgetAmount + 1e-9) {
      return upper;
    }
    upper -= 1;
  }
  return 0;
}

export function calculateTrueCost(input: TrueCostInput): TrueCostResult {
  const sharePrice = Math.max(0, input.sharePrice);
  const brokerPreset: BrokerPresetId = input.brokerPreset ?? 'zero';
  const customFlatFee = Math.max(0, input.customBrokeragePerOrder ?? 0);
  const inputMode: CalculatorInputMode = input.inputMode ?? 'shares';

  let shares = 0;
  let leftoverCash = 0;

  if (inputMode === 'amount') {
    const budget = Math.max(0, input.budgetAmount ?? 0);
    shares = maxAffordableShares(sharePrice, budget, brokerPreset, customFlatFee);
    const entryCheck = computeEntryForShares(sharePrice, shares, brokerPreset, customFlatFee);
    leftoverCash = shares > 0 ? round2(Math.max(0, budget - entryCheck.totalPayable)) : round2(budget);
  } else {
    shares = Math.max(0, Math.floor(input.shares ?? 1));
  }

  const entry = computeEntryForShares(sharePrice, shares, brokerPreset, customFlatFee);
  const exit = computeExitForShares(sharePrice, shares, brokerPreset, customFlatFee);

  const totalRoundTripCharges = round2(entry.totalCharges + exit.totalCharges);
  const chargesPctOfInvestment =
    entry.shareValue > 0 ? round2((totalRoundTripCharges / entry.shareValue) * 100) : 0;

  // Algebraic break-even exit price per share:
  // P_exit * shares * (1 - variableExitRate) - fixedExitCost = entry.totalPayable
  let breakEvenPrice = 0;
  let breakEvenMovePct = 0;
  if (shares > 0 && sharePrice > 0) {
    const variableExitRate =
      CHARGES_CONFIG.sttDeliveryRate +
      (CHARGES_CONFIG.nseExchangeChargeRate + CHARGES_CONFIG.sebiTurnoverFeeRate) *
        (1 + CHARGES_CONFIG.gstRate);

    const flatExitBrokerage =
      brokerPreset === 'custom'
        ? customFlatFee
        : CHARGES_CONFIG.brokerPresets[brokerPreset].flatFeePerOrder;

    const fixedExitCost =
      flatExitBrokerage * (1 + CHARGES_CONFIG.gstRate) +
      CHARGES_CONFIG.dpChargeGstInclusiveOnSell;

    const rawBreakEven = (entry.totalPayable + fixedExitCost) / (shares * (1 - variableExitRate));
    breakEvenPrice = round2(rawBreakEven);
    breakEvenMovePct = round2(((breakEvenPrice - sharePrice) / sharePrice) * 100);
  }

  const showSmallAmountWarning =
    shares > 0 && chargesPctOfInvestment > CHARGES_CONFIG.smallInvestmentWarningPct;

  return {
    sharePrice,
    shares,
    leftoverCash,
    brokerPreset,
    entry,
    exit,
    totalRoundTripCharges,
    chargesPctOfInvestment,
    breakEvenPrice,
    breakEvenMovePct,
    showSmallAmountWarning,
  };
}

/**
 * Quick 1-share purchase cost estimate shown on Explore stock cards.
 */
export function estimateOneSharePurchaseCost(
  sharePrice: number,
  brokerPreset: BrokerPresetId = 'zero',
): number {
  const result = calculateTrueCost({
    sharePrice,
    shares: 1,
    inputMode: 'shares',
    brokerPreset,
  });
  return result.entry.totalPayable;
}
