import { Router } from "express";
import { z } from "zod";
import { checkoutPlaceSchema, paymentMethodSchema } from "@ricoz/shared";
import { Cart } from "../../models";
import { requireCustomer } from "../../middleware/auth";
import { ah, HttpError, validate } from "../../middleware/error";
import { hydrateLines } from "../../services/inventory";
import { priceLines } from "../../services/pricing";
import { placeOrder, serializeOrder } from "../../services/orders";
export const checkoutRouter = Router();
checkoutRouter.use(requireCustomer);

// Authoritative totals for a chosen payment method (UPI discount / COD fee depend on it)
checkoutRouter.post("/quote", validate(z.object({ method: paymentMethodSchema, couponCode: z.string().trim().max(30).optional() })), ah(async (req, res) => {
  const { method, couponCode } = (req as any).valid, cart = await Cart.findOne({ userId: (req as any).userId });
  if (!cart?.items.length) throw new HttpError(400, "CART_EMPTY", "Your cart is empty.");
  const lines = await hydrateLines(cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })));
  const { totals } = await priceLines(lines.filter((l) => l.unitPricePaise), method, couponCode ?? cart.couponCode);
  res.json({ totals, allOk: lines.every((l) => l.ok) });
}));
checkoutRouter.post("/place", validate(checkoutPlaceSchema), ah(async (req, res) => {
  const { order, replay } = await placeOrder((req as any).userId, (req as any).valid);
  res.status(replay ? 200 : 201).json({ data: await serializeOrder(order), replay });
}));
