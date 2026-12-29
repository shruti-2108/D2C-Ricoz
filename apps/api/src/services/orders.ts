import crypto from "crypto";
import { Address, Cart, Coupon, Order, Payment, Refund, ORDER_STATUSES } from "../models";
import { HttpError } from "../middleware/error";
import { allocate, hydrateLines, restock } from "./inventory";
import { priceLines } from "./pricing";

const rid = (n: number) => crypto.randomBytes(n).toString("hex").toUpperCase();
export const newPublicId = () => { const d = new Date(); return `RZ${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${rid(3)}`; };
export const newPaymentId = () => `PAY-${rid(5)}`;

export async function placeOrder(userId: string, input: { addressId: string; method: any; couponCode?: string; idempotencyKey: string }) {
  const key = `${userId}:${input.idempotencyKey}`;
  const existing = await Order.findOne({ idempotencyKey: key });
  if (existing) return { order: existing, replay: true };

  const cart = await Cart.findOne({ userId });
  if (!cart || cart.items.length === 0) throw new HttpError(400, "CART_EMPTY", "Your cart is empty.");
  const address = await Address.findOne({ _id: input.addressId, userId }).lean();
  if (!address) throw new HttpError(400, "ADDRESS_INVALID", "Choose a valid delivery address.");

  const lines = await hydrateLines(cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })));
  const bad = lines.find((l) => !l.ok);
  if (bad) throw new HttpError(409, bad.reason!, bad.reason === "UNAVAILABLE" ? "An item in your cart is no longer available." : `Only ${(bad as any).available} left of ${(bad as any).title}.`);
  const { coupon, totals } = await priceLines(lines, input.method, input.couponCode ?? cart.couponCode);

  // reserve stock first (FEFO); roll back everything if any line fails
  const done: { batchStockId: any; quantity: number }[][] = [], items: any[] = [];
  for (const l of lines as any[]) {
    const a = await allocate(l.variantId, l.quantity);
    if (!a) { for (const d of done) await restock(d); throw new HttpError(409, "INSUFFICIENT_STOCK", `Sorry, ${l.title} just sold out.`); }
    done.push(a);
    items.push({ productId: l.productId, variantId: l.variantId, slug: l.slug, title: l.title, variantTitle: l.variantTitle, sachetCount: l.sachetCount,
      art: l.art, quantity: l.quantity, unitPricePaise: l.unitPricePaise, allocations: a });
  }
  const snap = (({ fullName, phone, house, street, landmark, city, state, pincode }) => ({ fullName, phone, house, street, landmark, city, state, pincode }))(address as any);
  try {
    let order: any;
    for (let i = 0; i < 4 && !order; i++) {
      try {
        order = await Order.create({ publicId: newPublicId(), customerId: userId, status: "ORDER_PLACED", paymentMethod: input.method, paymentStatus: "PENDING", items,
          subtotalPaise: totals.subtotalPaise, discountPaise: totals.discountPaise, codFeePaise: totals.codFeePaise, shippingPaise: totals.shippingPaise, totalPaise: totals.totalPaise,
          coupon: coupon ? { code: coupon.code, discountPaise: totals.couponDiscountPaise } : undefined, shippingAddress: snap, idempotencyKey: key,
          history: [{ status: "ORDER_PLACED", actor: "customer", note: "Order placed" }] });
      } catch (e: any) { if (e.code !== 11000 || e.keyPattern?.publicId == null) throw e; }
    }
    if (!order) throw new HttpError(500, "ORDER_ID_FAILED");
    if (coupon) await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: 1 } });
    if (input.method === "COD") // COD is a real (non-simulated) method; it stays Pending until cash is collected
      await Payment.create({ paymentId: newPaymentId(), orderId: order._id, customerId: userId, method: "COD", amountPaise: totals.totalPaise, status: "PENDING", isSimulated: false });
    await Cart.updateOne({ userId }, { $set: { items: [] }, $unset: { couponCode: 1 } });
    return { order, replay: false };
  } catch (e) { for (const d of done) await restock(d); throw e; }
}

export async function cancelOrder(order: any, actor: string, note = "Order cancelled") {
  if (["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].includes(order.status)) throw new HttpError(409, "NOT_CANCELLABLE", "This order can no longer be cancelled.");
  for (const it of order.items) await restock(it.allocations.map((a: any) => ({ batchStockId: a.batchStockId, quantity: a.quantity })));
  order.status = "CANCELLED"; order.history.push({ status: "CANCELLED", actor, note });
  if (order.paymentStatus === "PENDING") order.paymentStatus = "CANCELLED";
  await order.save();
  const paid = await Payment.findOne({ orderId: order._id, status: "SUCCESS", method: { $ne: "COD" } });
  if (paid && !(await Refund.exists({ orderId: order._id }))) // refund is a record only; no real money moves
    await Refund.create({ orderId: order._id, paymentId: paid._id, amountPaise: paid.amountPaise, reason: note, isSimulated: paid.isSimulated });
  return order;
}

export async function setStatus(order: any, to: string, actor: string, note?: string) {
  const from = ORDER_STATUSES.indexOf(order.status), next = ORDER_STATUSES.indexOf(to as any);
  if (to === "CANCELLED") return cancelOrder(order, actor, note ?? "Cancelled by admin");
  if (order.status === "CANCELLED" || order.status === "DELIVERED") throw new HttpError(409, "FINAL_STATE", "This order is already closed.");
  if (next < 0 || next <= from) throw new HttpError(400, "BAD_TRANSITION", "Status can only move forward.");
  order.status = to; order.history.push({ status: to, actor, note });
  if (to === "DELIVERED" && order.paymentMethod === "COD" && order.paymentStatus === "PENDING") {
    order.paymentStatus = "SUCCESS"; // cash collected on delivery
    await Payment.updateOne({ orderId: order._id, method: "COD" }, { status: "SUCCESS", txnRef: "COD-COLLECTED" });
  }
  await order.save(); return order;
}

export async function serializeOrder(o: any) {
  const pays = await Payment.find({ orderId: o._id }).sort({ createdAt: -1 }).lean();
  return { id: String(o._id), publicId: o.publicId, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, createdAt: o.createdAt,
    items: o.items.map((i: any) => ({ id: String(i._id), productId: String(i.productId), variantId: String(i.variantId), slug: i.slug, title: i.title, variantTitle: i.variantTitle, art: i.art, quantity: i.quantity, unitPricePaise: i.unitPricePaise })),
    totals: { subtotalPaise: o.subtotalPaise, discountPaise: o.discountPaise, codFeePaise: o.codFeePaise, shippingPaise: o.shippingPaise, totalPaise: o.totalPaise },
    coupon: o.coupon?.code ? o.coupon : undefined, shippingAddress: o.shippingAddress, history: o.history.map((h: any) => ({ status: h.status, note: h.note, at: h.at })),
    payments: pays.map((p) => ({ paymentId: p.paymentId, method: p.method, app: p.app, amountPaise: p.amountPaise, status: p.status, txnRef: p.txnRef, isSimulated: p.isSimulated, testMode: p.testMode, failureReason: p.failureReason, at: p.createdAt })) };
}
