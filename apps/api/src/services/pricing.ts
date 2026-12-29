import { computeTotals, PaymentMethod } from "@ricoz/shared";
import { Coupon } from "../models";
import { HttpError } from "../middleware/error";
import { pricingConfig } from "../config/env";

export async function resolveCoupon(code: string | undefined | null, subtotalPaise: number) {
  if (!code) return { coupon: null, discountPaise: 0 };
  const c = await Coupon.findOne({ code: code.trim().toUpperCase(), isActive: true });
  const now = new Date();
  const bad = (m: string) => { throw new HttpError(400, "COUPON_INVALID", m); };
  if (!c) return bad("This coupon code is not valid.");
  if ((c.startsAt && c.startsAt > now) || (c.endsAt && c.endsAt < now)) return bad("This coupon is not active right now.");
  if (c.maxUses != null && c.usedCount >= c.maxUses) return bad("This coupon has been fully used.");
  if (subtotalPaise < c.minCartPaise) return bad(`Add items worth ₹${Math.ceil((c.minCartPaise - subtotalPaise) / 100)} more to use this coupon.`);
  let d = c.type === "PERCENT" ? Math.round((subtotalPaise * c.value) / 100) : c.value;
  if (c.maxDiscountPaise) d = Math.min(d, c.maxDiscountPaise);
  return { coupon: c, discountPaise: Math.min(d, subtotalPaise) };
}

/** The only place totals are computed. Frontend numbers are never trusted. */
export async function priceLines(lines: { unitPricePaise: number; quantity: number }[], method: PaymentMethod, couponCode?: string | null) {
  const subtotalPaise = lines.reduce((s, l) => s + l.unitPricePaise * l.quantity, 0);
  const { coupon, discountPaise: couponDiscountPaise } = await resolveCoupon(couponCode, subtotalPaise);
  const base = computeTotals({ subtotalPaise, method, config: pricingConfig });
  const totalPaise = Math.max(0, base.totalPaise - couponDiscountPaise);
  return { coupon, totals: { subtotalPaise, couponDiscountPaise, prepaidDiscountPaise: base.discountPaise, discountPaise: base.discountPaise + couponDiscountPaise,
    codFeePaise: base.codFeePaise, shippingPaise: base.shippingPaise, totalPaise } };
}
