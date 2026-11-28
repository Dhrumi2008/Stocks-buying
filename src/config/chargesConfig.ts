// True Cost Calculator Configuration
// IMPORTANT: Verify against current SEBI / NSE / broker rates before relying on exact figures.
// All charges shown in the app are estimates for educational purposes.

export type BrokerPresetId = 'zero' | 'flat20' | 'custom';

export interface BrokerPreset {
  id: BrokerPresetId;
  label: string;
  shortLabel: string;
  description: string;
  flatFeePerOrder: number; // Rs per executed order
  percentFee: number; // % of trade value (e.g. 0.001 = 0.1%)
  maxFeePerOrder: number | null; // Cap per order in Rs if percentage-based
}

export const CHARGES_CONFIG = {
  // Securities Transaction Tax (STT) for Equity Delivery: 0.1% on both buy and sell value
  // Verify against current SEBI/NSE/broker rates
  sttDeliveryRate: 0.001,

  // NSE Exchange Transaction Charge (Equity Cash Market): ~0.00297% on turnover
  // Verify against current SEBI/NSE/broker rates
  nseExchangeChargeRate: 0.0000297,

  // SEBI Turnover Fee: Rs 10 per crore (0.0001%)
  // Verify against current SEBI/NSE/broker rates
  sebiTurnoverFeeRate: 0.000001,

  // Stamp Duty: 0.015% on buy value only (Equity Delivery)
  // Verify against current SEBI/NSE/broker rates
  stampDutyBuyRate: 0.00015,

  // GST: 18% on (Brokerage + Exchange Transaction Charge + SEBI Turnover Fee)
  // Verify against current SEBI/NSE/broker rates
  gstRate: 0.18,

  // Depository Participant (DP) Charge on SELL only (CDSL/NSDL + Broker DP fee)
  // Typically ~Rs 13.50 + 18% GST = Rs 15.93 per stock sold per day
  // Verify against current SEBI/NSE/broker rates
  dpChargeBaseOnSell: 13.5,
  dpChargeGstInclusiveOnSell: 15.93,

  // Threshold (%) above which we warn beginners about fixed charges eating into small investments
  smallInvestmentWarningPct: 2.0,

  brokerPresets: {
    zero: {
      id: 'zero',
      label: 'Zero brokerage (Groww / Zerodha-style delivery)',
      shortLabel: 'Zero brokerage (₹0)',
      description: 'Rs 0 delivery brokerage; only statutory taxes & exchange charges apply.',
      flatFeePerOrder: 0,
      percentFee: 0,
      maxFeePerOrder: 0,
    },
    flat20: {
      id: 'flat20',
      label: 'Flat ₹20 per order (Discount / standard order fee)',
      shortLabel: 'Flat ₹20 / order',
      description: 'Flat ₹20 brokerage on purchase and ₹20 on exit.',
      flatFeePerOrder: 20,
      percentFee: 0,
      maxFeePerOrder: 20,
    },
    custom: {
      id: 'custom',
      label: 'Custom brokerage',
      shortLabel: 'Custom brokerage',
      description: 'Enter your own flat fee per order (in ₹).',
      flatFeePerOrder: 10,
      percentFee: 0,
      maxFeePerOrder: null,
    },
  } as Record<BrokerPresetId, BrokerPreset>,
} as const;
