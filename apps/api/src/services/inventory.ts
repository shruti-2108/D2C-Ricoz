import { Batch, BatchStock, Product } from "../models";
import { env } from "../config/env";

async function eligibleBatchIds() {
  const cutoff = new Date(Date.now() + env.MIN_SHELF_LIFE_DAYS * 864e5);
  return (await Batch.find({ isRecalled: false, expiryDate: { $gt: cutoff } }).sort({ expiryDate: 1 }).select("_id expiryDate").lean());
}
export async function availability(variantIds: string[]) {
  const batches = await eligibleBatchIds();
  const stocks = await BatchStock.find({ variantId: { $in: variantIds }, batchId: { $in: batches.map((b) => b._id) } }).lean();
  const m = new Map<string, number>();
  stocks.forEach((s) => m.set(String(s.variantId), (m.get(String(s.variantId)) ?? 0) + s.onHand - s.reserved));
  return m;
}
/** FEFO: take from the earliest-expiring eligible batches using atomic conditional decrements (no oversell under concurrency). */
export async function allocate(variantId: string, qty: number) {
  const batches = await eligibleBatchIds();
  const stocks = await BatchStock.find({ variantId, batchId: { $in: batches.map((b) => b._id) } }).lean();
  const order = new Map(batches.map((b, i) => [String(b._id), i]));
  stocks.sort((a, b) => order.get(String(a.batchId))! - order.get(String(b.batchId))!);
  const taken: { batchStockId: any; quantity: number }[] = []; let need = qty;
  for (const s of stocks) {
    if (need <= 0) break;
    const take = Math.min(need, s.onHand - s.reserved); if (take <= 0) continue;
    const r = await BatchStock.updateOne({ _id: s._id, onHand: { $gte: take } }, { $inc: { onHand: -take } });
    if (r.modifiedCount === 1) { taken.push({ batchStockId: s._id, quantity: take }); need -= take; }
  }
  if (need > 0) { await restock(taken); return null; }
  return taken;
}
export async function restock(allocs: { batchStockId: any; quantity: number }[]) {
  for (const a of allocs) await BatchStock.updateOne({ _id: a.batchStockId }, { $inc: { onHand: a.quantity } });
}

/** Resolve cart lines {variantId, quantity} into priced, availability-checked snapshots. */
export async function hydrateLines(items: { variantId: any; quantity: number }[]) {
  const ids = items.map((i) => String(i.variantId));
  const products = await Product.find({ isActive: true, deletedAt: { $exists: false }, "variants._id": { $in: ids } }).lean();
  const vm = new Map<string, { p: any; v: any }>();
  products.forEach((p) => p.variants.forEach((v: any) => v.isActive && vm.set(String(v._id), { p, v })));
  const avail = await availability(ids);
  return items.map((i) => {
    const id = String(i.variantId), m = vm.get(id);
    if (!m) return { variantId: id, quantity: i.quantity, ok: false, reason: "UNAVAILABLE", unitPricePaise: 0 };
    const available = avail.get(id) ?? 0, ok = available >= i.quantity;
    return { variantId: id, quantity: i.quantity, ok, reason: ok ? undefined : "INSUFFICIENT_STOCK", available, unitPricePaise: m.v.pricePaise as number,
      productId: String(m.p._id), slug: m.p.slug as string, title: m.p.title as string, variantTitle: m.v.title as string,
      sachetCount: (m.v.sachetCount ?? 0) as number, art: m.p.art as { type: string; color: string } };
  });
}
