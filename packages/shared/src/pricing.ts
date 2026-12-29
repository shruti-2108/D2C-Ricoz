export type PaymentMethod = "UPI" | "QR" | "CARD" | "NETBANKING" | "COD";

export interface PricingConfig {
  upiDiscountPercent: number;        // e.g. 5
  codFeePaise: number;               // configurable
  freeShippingThresholdPaise: number;
  flatShippingPaise: number;
}

export const DEFAULT_PRICING: PricingConfig = {
  upiDiscountPercent: 5,
  codFeePaise: 5000,
  freeShippingThresholdPaise: 79900,
  flatShippingPaise: 7000,
};

export const rupees = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(paise / 100);

export const perServingPaise = (pricePaise: number, sachets: number) => Math.round(pricePaise / sachets);

/** Savings versus buying the baseline pack repeatedly (honest comparison, not a made-up MRP). */
export function savingsVsBaseline(pricePaise: number, sachets: number, basePricePaise: number, baseSachets: number) {
  const expected = Math.round((basePricePaise * sachets) / baseSachets);
  const paise = Math.max(0, expected - pricePaise);
  return { paise, percent: expected > 0 ? Math.round((paise / expected) * 100) : 0 };
}

export function computeTotals(input: { subtotalPaise: number; method: PaymentMethod; config?: Partial<PricingConfig> }) {
  const c = { ...DEFAULT_PRICING, ...input.config };
  const discountPaise = (input.method === "UPI" || input.method === "QR") ? Math.round((input.subtotalPaise * c.upiDiscountPercent) / 100) : 0;
  const codFeePaise = input.method === "COD" ? c.codFeePaise : 0;
  const shippingPaise = input.subtotalPaise >= c.freeShippingThresholdPaise ? 0 : c.flatShippingPaise;
  const totalPaise = input.subtotalPaise - discountPaise + codFeePaise + shippingPaise;
  return { subtotalPaise: input.subtotalPaise, discountPaise, codFeePaise, shippingPaise, totalPaise };
}

export const freeShippingRemainingPaise = (subtotalPaise: number, c: Partial<PricingConfig> = {}) =>
  Math.max(0, { ...DEFAULT_PRICING, ...c }.freeShippingThresholdPaise - subtotalPaise);
