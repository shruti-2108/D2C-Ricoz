import { Router } from "express";
import { Cart, Order } from "../../models";
import { requireCustomer } from "../../middleware/auth";
import { ah, HttpError } from "../../middleware/error";
import { cancelOrder, serializeOrder } from "../../services/orders";
export const ordersRouter = Router();
ordersRouter.use(requireCustomer);
// ownership: every lookup is scoped to the signed-in customer, and a foreign order looks identical to a missing one
const mine = async (req: any) => { const o = await Order.findOne({ publicId: req.params.publicId, customerId: req.userId }); if (!o) throw new HttpError(404, "NOT_FOUND"); return o; };
ordersRouter.get("/", ah(async (req, res) => {
  const os = await Order.find({ customerId: (req as any).userId }).sort({ createdAt: -1 }).limit(100);
  res.json({ data: await Promise.all(os.map(serializeOrder)) });
}));
ordersRouter.get("/:publicId", ah(async (req, res) => res.json({ data: await serializeOrder(await mine(req)) })));
ordersRouter.post("/:publicId/cancel", ah(async (req, res) => {
  const o = await mine(req);
  if (["PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].includes(o.status)) throw new HttpError(409, "NOT_CANCELLABLE", "This order can no longer be cancelled online. Please contact support.");
  res.json({ data: await serializeOrder(await cancelOrder(o, "customer", "Cancelled by customer")) });
}));
ordersRouter.post("/:publicId/reorder", ah(async (req, res) => {
  const o = await mine(req), uid = (req as any).userId;
  const cart = (await Cart.findOne({ userId: uid })) ?? new Cart({ userId: uid, items: [] });
  for (const it of o.items) { const x = cart.items.find((c) => String(c.variantId) === String(it.variantId));
    if (x) x.quantity = Math.min(10, x.quantity + it.quantity); else cart.items.push({ variantId: it.variantId, quantity: Math.min(10, it.quantity) } as any); }
  await cart.save(); res.json({ ok: true });
}));
