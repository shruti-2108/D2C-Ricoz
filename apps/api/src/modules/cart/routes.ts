import { Router } from "express";
import { z } from "zod";
import { cartValidateSchema, cartLineSchema } from "@ricoz/shared";
import { Cart, Product } from "../../models";
import { requireCustomer } from "../../middleware/auth";
import { ah, HttpError, oid, validate } from "../../middleware/error";
import { hydrateLines } from "../../services/inventory";
import { priceLines, resolveCoupon } from "../../services/pricing";

export const cartRouter = Router();
const publicLine = (l: any) => ({ variantId: l.variantId, quantity: l.quantity, ok: l.ok, reason: l.reason, available: l.available, unitPricePaise: l.unitPricePaise,
  slug: l.slug, title: l.title, variantTitle: l.variantTitle, sachetCount: l.sachetCount, art: l.art });

async function view(userId: string) {
  const cart = (await Cart.findOne({ userId })) ?? (await Cart.create({ userId, items: [] }));
  const lines = await hydrateLines(cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })));
  let couponCode = cart.couponCode, priced;
  try { priced = await priceLines(lines.filter((l) => l.unitPricePaise), "CARD", couponCode); }
  catch { couponCode = undefined; await Cart.updateOne({ userId }, { $unset: { couponCode: 1 } }); priced = await priceLines(lines.filter((l) => l.unitPricePaise), "CARD"); }
  return { lines: lines.map(publicLine), totals: priced.totals, couponCode };
}

// Guest price/stock check (nothing stored)
cartRouter.post("/validate", validate(cartValidateSchema), ah(async (req, res) => {
  const { items, paymentMethod } = (req as any).valid as z.infer<typeof cartValidateSchema>;
  const lines = await hydrateLines(items);
  const { totals } = await priceLines(lines.filter((l) => l.unitPricePaise), paymentMethod);
  res.json({ lines: lines.map(publicLine), totals });
}));

cartRouter.use(requireCustomer);
cartRouter.get("/", ah(async (req, res) => res.json(await view((req as any).userId))));
cartRouter.put("/items", validate(cartLineSchema.extend({ quantity: z.number().int().min(0).max(10) })), ah(async (req, res) => {
  const uid = (req as any).userId, { variantId, quantity } = (req as any).valid;
  if (quantity > 0 && !(await Product.exists({ isActive: true, "variants._id": variantId }))) throw new HttpError(404, "UNAVAILABLE", "This product is not available.");
  const cart = (await Cart.findOne({ userId: uid })) ?? new Cart({ userId: uid, items: [] });
  const i = cart.items.findIndex((x) => String(x.variantId) === variantId);
  if (quantity === 0) { if (i >= 0) cart.items.splice(i, 1); } else if (i >= 0) cart.items[i].quantity = quantity; else cart.items.push({ variantId, quantity } as any);
  await cart.save(); res.json(await view(uid));
}));
cartRouter.delete("/items/:variantId", ah(async (req, res) => {
  if (oid(req.params.variantId)) await Cart.updateOne({ userId: (req as any).userId }, { $pull: { items: { variantId: req.params.variantId } } });
  res.json(await view((req as any).userId));
}));
cartRouter.post("/merge", validate(z.object({ items: z.array(cartLineSchema).max(20) })), ah(async (req, res) => {
  const uid = (req as any).userId, { items } = (req as any).valid;
  const cart = (await Cart.findOne({ userId: uid })) ?? new Cart({ userId: uid, items: [] });
  const valid = new Set((await Product.find({ isActive: true, "variants._id": { $in: items.map((i: any) => i.variantId) } }).lean()).flatMap((p) => p.variants.map((v: any) => String(v._id))));
  for (const it of items) { if (!valid.has(it.variantId)) continue;
    const x = cart.items.find((c) => String(c.variantId) === it.variantId);
    if (x) x.quantity = Math.min(10, x.quantity + it.quantity); else cart.items.push(it); }
  await cart.save(); res.json(await view(uid));
}));
cartRouter.post("/coupon", validate(z.object({ code: z.string().trim().max(30).optional() })), ah(async (req, res) => {
  const uid = (req as any).userId, { code } = (req as any).valid;
  if (!code) await Cart.updateOne({ userId: uid }, { $unset: { couponCode: 1 } });
  else { const v0 = await view(uid); await resolveCoupon(code, v0.totals.subtotalPaise); await Cart.updateOne({ userId: uid }, { couponCode: code.toUpperCase() }); }
  res.json(await view(uid));
}));
