// SIMULATED payment gateway. No money moves, no card data is accepted, and nothing here talks to a real PSP.
// Real gateways (Razorpay/Cashfree) must live in a separate module and never share this router.
import { Router } from "express";
import crypto from "crypto";
import { paymentAttemptSchema } from "@ricoz/shared";
import { Order, Payment } from "../../models";
import { requireCustomer } from "../../middleware/auth";
import { ah, HttpError, validate } from "../../middleware/error";
import { simulatedPaymentsEnabled } from "../../config/env";
import { newPaymentId, serializeOrder } from "../../services/orders";
export const paymentsRouter = Router();
paymentsRouter.use(requireCustomer);
paymentsRouter.get("/config", (_req, res) => res.json({ simulated: true, enabled: simulatedPaymentsEnabled, testMode: simulatedPaymentsEnabled }));
const guard = () => { if (!simulatedPaymentsEnabled) throw new HttpError(403, "SIMULATION_DISABLED", "Simulated payments are disabled in this environment."); };
async function payable(req: any) {
  const o = await Order.findOne({ publicId: req.params.publicId, customerId: req.userId });
  if (!o) throw new HttpError(404, "NOT_FOUND");
  if (o.status === "CANCELLED") throw new HttpError(409, "ORDER_CANCELLED", "This order was cancelled.");
  if (o.paymentMethod === "COD") throw new HttpError(409, "COD_ORDER", "This is a Cash on Delivery order.");
  if (o.paymentStatus === "SUCCESS") throw new HttpError(409, "ALREADY_PAID", "This order is already paid.");
  return o;
}
paymentsRouter.post("/:publicId/attempt", validate(paymentAttemptSchema), ah(async (req, res) => {
  guard(); const o = await payable(req), d = (req as any).valid, key = `${o._id}:${d.idempotencyKey}`;
  const dup = await Payment.findOne({ idempotencyKey: key }); // same key = same attempt, never a second charge
  if (dup) return res.json({ data: { paymentId: dup.paymentId, status: dup.status, txnRef: dup.txnRef, failureReason: dup.failureReason, isSimulated: true }, replay: true });
  if (d.method !== o.paymentMethod) throw new HttpError(400, "METHOD_MISMATCH", "Payment method must match the one chosen at checkout.");
  const ok = d.outcome === "success";
  const p = await Payment.create({ paymentId: newPaymentId(), orderId: o._id, customerId: o.customerId, method: d.method, app: d.app, amountPaise: o.totalPaise,
    status: ok ? "SUCCESS" : "FAILED", txnRef: `SIM-${crypto.randomBytes(5).toString("hex").toUpperCase()}`, failureReason: ok ? undefined : "Simulated failure (test mode)",
    isSimulated: true, testMode: true, idempotencyKey: key });
  o.paymentStatus = ok ? "SUCCESS" : "FAILED";
  if (ok && o.status === "ORDER_PLACED") { o.status = "CONFIRMED"; o.history.push({ status: "CONFIRMED", actor: "system", note: "Simulated payment received" }); }
  await o.save();
  res.status(201).json({ data: { paymentId: p.paymentId, status: p.status, txnRef: p.txnRef, failureReason: p.failureReason, isSimulated: true }, order: await serializeOrder(o) });
}));
paymentsRouter.post("/:publicId/cancel", ah(async (req, res) => {
  guard(); const o = await payable(req);
  const p = await Payment.create({ paymentId: newPaymentId(), orderId: o._id, customerId: o.customerId, method: o.paymentMethod, amountPaise: o.totalPaise, status: "CANCELLED",
    failureReason: "Payment cancelled by customer", isSimulated: true, testMode: true });
  res.json({ data: { paymentId: p.paymentId, status: p.status } });
}));
