import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { AuditLog, AdminUser, Batch, BatchStock, Category, Customer, InventoryAdjustment, Order, Payment, Product, Refund, ORDER_STATUSES } from "../../models";
import { ADMIN_COOKIE, cookieOpts, requireAdmin, signAdmin } from "../../middleware/auth";
import { ah, HttpError, oid, validate } from "../../middleware/error";
import { audit } from "../../lib/audit";
import { env } from "../../config/env";
import { serializeOrder, setStatus } from "../../services/orders";

export const adminRouter = Router();
const OPS = ["OPERATIONS", "CUSTOMER_SUPPORT", "BUSINESS_ADMIN"] as const, INV = ["INVENTORY_MANAGER", "OPERATIONS", "BUSINESS_ADMIN"] as const;
const CAT = ["BUSINESS_ADMIN", "CONTENT_EDITOR"] as const, FIN = ["FINANCE", "BUSINESS_ADMIN"] as const;
const who = (r: any) => String(r.admin.sub), V = (r: any) => r.valid;
const page = (q: any) => { const limit = Math.min(100, Math.max(1, +q.limit || 20)), p = Math.max(1, +q.page || 1); return { limit, skip: (p - 1) * limit, p }; };
const rx = (s: string) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

/* ---- admin auth (separate cookie and role from customers) ---- */
adminRouter.post("/auth/login", rateLimit({ windowMs: 15 * 60_000, limit: env.NODE_ENV === "test" ? 1000 : 10 }),
  validate(z.object({ email: z.string().email(), password: z.string().min(1).max(200) })), ah(async (req, res) => {
  const { email, password } = V(req), u = await AdminUser.findOne({ email: email.toLowerCase(), isActive: true }).select("+passwordHash");
  if (!u || !(await bcrypt.compare(password, u.passwordHash))) throw new HttpError(401, "INVALID_CREDENTIALS", "Incorrect email or password.");
  u.lastLoginAt = new Date(); await u.save();
  res.cookie(ADMIN_COOKIE, signAdmin({ sub: String(u._id), role: u.role, email: u.email }), cookieOpts(8));
  await audit({ adminUserId: String(u._id), action: "auth.login", resourceType: "AdminUser", resourceId: String(u._id), ip: req.ip });
  res.json({ data: { email: u.email, fullName: u.fullName, role: u.role } });
}));
adminRouter.post("/auth/logout", (_req, res) => { res.clearCookie(ADMIN_COOKIE, cookieOpts(0)); res.json({ ok: true }); });
adminRouter.get("/auth/me", requireAdmin(), (req, res) => res.json({ data: (req as any).admin }));

/* ---- dashboard ---- */
adminRouter.get("/dashboard", requireAdmin(), ah(async (_req, res) => {
  const since = new Date(Date.now() - 14 * 864e5);
  const [customers, products, orders, pending, sales, recentCustomers, recentOrders, payments, daily] = await Promise.all([
    Customer.countDocuments(), Product.countDocuments({ deletedAt: { $exists: false } }), Order.countDocuments(),
    Order.countDocuments({ status: { $in: ["ORDER_PLACED", "CONFIRMED", "PROCESSING"] } }),
    Order.aggregate([{ $match: { status: { $ne: "CANCELLED" } } }, { $group: { _id: null, totalPaise: { $sum: "$totalPaise" }, orders: { $sum: 1 } } }]),
    Customer.find().sort({ createdAt: -1 }).limit(5).select("fullName email createdAt").lean(),
    Order.find().sort({ createdAt: -1 }).limit(5).populate("customerId", "fullName").select("publicId status totalPaise paymentMethod paymentStatus createdAt customerId").lean(),
    Payment.aggregate([{ $group: { _id: { method: "$method", status: "$status", isSimulated: "$isSimulated" }, count: { $sum: 1 }, amountPaise: { $sum: "$amountPaise" } } }]),
    Order.aggregate([{ $match: { createdAt: { $gte: since }, status: { $ne: "CANCELLED" } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, totalPaise: { $sum: "$totalPaise" }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ]);
  res.json({ data: { customers, products, orders, pendingOrders: pending, salesPaise: sales[0]?.totalPaise ?? 0, recentCustomers, recentOrders,
    paymentSummary: payments.map((p) => ({ ...p._id, count: p.count, amountPaise: p.amountPaise })), salesByDay: daily.map((d) => ({ date: d._id, totalPaise: d.totalPaise, orders: d.orders })) } });
}));

/* ---- customers (hashes are never selected) ---- */
adminRouter.get("/customers", requireAdmin(...OPS), ah(async (req, res) => {
  const { limit, skip } = page(req.query), q: any = {};
  if (typeof req.query.q === "string" && req.query.q) q.$or = [{ fullName: rx(req.query.q) }, { email: rx(req.query.q) }, { phone: rx(req.query.q) }];
  if (req.query.blocked === "true") q.isBlocked = true;
  const [data, total] = await Promise.all([Customer.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).select("-wishlist").lean(), Customer.countDocuments(q)]);
  res.json({ data, total });
}));
adminRouter.get("/customers/:id", requireAdmin(...OPS), ah(async (req, res) => {
  if (!oid(req.params.id)) throw new HttpError(404, "NOT_FOUND");
  const c = await Customer.findById(req.params.id).select("-wishlist").lean(); if (!c) throw new HttpError(404, "NOT_FOUND");
  const orders = await Order.find({ customerId: c._id }).sort({ createdAt: -1 }).select("publicId status totalPaise paymentMethod paymentStatus createdAt").lean();
  res.json({ data: c, orders });
}));
adminRouter.patch("/customers/:id/block", requireAdmin(...OPS), validate(z.object({ blocked: z.boolean() })), ah(async (req, res) => {
  if (!oid(req.params.id)) throw new HttpError(404, "NOT_FOUND");
  await Customer.updateOne({ _id: req.params.id }, { isBlocked: V(req).blocked });
  await audit({ adminUserId: who(req), action: "customer.block", resourceType: "Customer", resourceId: req.params.id, after: V(req) }); res.json({ ok: true });
}));

/* ---- catalog ---- */
const variantIn = z.object({ _id: z.string().optional(), sku: z.string().min(2), title: z.string().min(1), sachetCount: z.number().int().min(0).default(0), pricePaise: z.number().int().min(0),
  compareAtPricePaise: z.number().int().min(0).optional(), isDefault: z.boolean().optional(), isActive: z.boolean().default(true) });
const productIn = z.object({ sku: z.string().min(2), title: z.string().min(2), slug: z.string().regex(/^[a-z0-9-]+$/), description: z.string().optional(), categoryId: z.string().optional(),
  images: z.array(z.object({ url: z.string().url(), alt: z.string().optional() })).default([]), art: z.object({ type: z.enum(["pouch", "bag", "box", "sachets"]), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).optional(),
  variants: z.array(variantIn).min(1), isActive: z.boolean().default(false) });
adminRouter.get("/products", requireAdmin(...CAT, ...INV), ah(async (req, res) => {
  const q: any = req.query.archived === "true" ? { deletedAt: { $exists: true } } : { deletedAt: { $exists: false } };
  res.json({ data: await Product.find(q).sort({ createdAt: -1 }).lean() });
}));
adminRouter.post("/products", requireAdmin(...CAT), validate(productIn), ah(async (req, res) => {
  try { const p = await Product.create(V(req)); await audit({ adminUserId: who(req), action: "product.create", resourceType: "Product", resourceId: String(p._id), after: p.toObject() }); res.status(201).json({ data: p }); }
  catch (e: any) { if (e.code === 11000) throw new HttpError(409, "DUPLICATE", "SKU or slug already exists."); throw e; }
}));
adminRouter.patch("/products/:id", requireAdmin(...CAT), validate(productIn.partial()), ah(async (req, res) => {
  if (!oid(req.params.id)) throw new HttpError(404, "NOT_FOUND");
  const before = await Product.findById(req.params.id).lean(); if (!before) throw new HttpError(404, "NOT_FOUND");
  const p = await Product.findByIdAndUpdate(req.params.id, { $set: V(req) }, { new: true, runValidators: true });
  await audit({ adminUserId: who(req), action: "product.update", resourceType: "Product", resourceId: req.params.id, before, after: p?.toObject() }); res.json({ data: p });
}));
adminRouter.delete("/products/:id", requireAdmin(...CAT), ah(async (req, res) => { // archive, never hard delete (orders reference products)
  if (!oid(req.params.id)) throw new HttpError(404, "NOT_FOUND");
  await Product.updateOne({ _id: req.params.id }, { isActive: false, deletedAt: new Date() });
  await audit({ adminUserId: who(req), action: "product.archive", resourceType: "Product", resourceId: req.params.id }); res.json({ ok: true });
}));
adminRouter.get("/categories", requireAdmin(), ah(async (_req, res) => res.json({ data: await Category.find().sort({ sortOrder: 1 }).lean() })));
adminRouter.post("/categories", requireAdmin(...CAT), validate(z.object({ name: z.string().min(2), slug: z.string().regex(/^[a-z0-9-]+$/), sortOrder: z.number().int().optional() })), ah(async (req, res) => {
  try { const c = await Category.create(V(req)); await audit({ adminUserId: who(req), action: "category.create", resourceType: "Category", resourceId: String(c._id), after: V(req) }); res.status(201).json({ data: c }); }
  catch (e: any) { if (e.code === 11000) throw new HttpError(409, "DUPLICATE", "Slug already exists."); throw e; }
}));

/* ---- orders / refunds ---- */
adminRouter.get("/orders", requireAdmin(...OPS, ...FIN), ah(async (req, res) => {
  const { limit, skip } = page(req.query), q: any = {};
  if (typeof req.query.status === "string" && req.query.status) q.status = req.query.status;
  if (typeof req.query.q === "string" && req.query.q) q.publicId = rx(req.query.q);
  const [data, total] = await Promise.all([Order.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("customerId", "fullName email phone").lean(), Order.countDocuments(q)]);
  res.json({ data: data.map((o: any) => ({ id: String(o._id), publicId: o.publicId, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, totalPaise: o.totalPaise, createdAt: o.createdAt, customer: o.customerId })), total });
}));
adminRouter.get("/orders/:publicId", requireAdmin(...OPS, ...FIN), ah(async (req, res) => {
  const o = await Order.findOne({ publicId: req.params.publicId }).populate("customerId", "fullName email phone"); if (!o) throw new HttpError(404, "NOT_FOUND");
  const refunds = await Refund.find({ orderId: o._id }).lean();
  res.json({ data: { ...(await serializeOrder(o)), customer: o.customerId }, refunds });
}));
adminRouter.patch("/orders/:publicId/status", requireAdmin(...OPS), validate(z.object({ status: z.enum(ORDER_STATUSES), note: z.string().max(200).optional() })), ah(async (req, res) => {
  const o = await Order.findOne({ publicId: req.params.publicId }); if (!o) throw new HttpError(404, "NOT_FOUND");
  const before = o.status; await setStatus(o, V(req).status, `admin:${who(req)}`, V(req).note);
  await audit({ adminUserId: who(req), action: "order.status", resourceType: "Order", resourceId: o.publicId, before: { status: before }, after: { status: o.status } });
  res.json({ data: await serializeOrder(o) });
}));
adminRouter.patch("/refunds/:id", requireAdmin(...FIN, "OPERATIONS"), validate(z.object({ status: z.enum(["COMPLETED", "REJECTED"]) })), ah(async (req, res) => {
  if (!oid(req.params.id)) throw new HttpError(404, "NOT_FOUND");
  const r = await Refund.findById(req.params.id); if (!r || r.status !== "REQUESTED") throw new HttpError(409, "NOT_PENDING");
  r.status = V(req).status; await r.save();
  if (r.status === "COMPLETED") { await Payment.updateOne({ _id: r.paymentId }, { status: "REFUNDED" }); await Order.updateOne({ _id: r.orderId }, { paymentStatus: "REFUNDED" }); }
  await audit({ adminUserId: who(req), action: "refund.update", resourceType: "Refund", resourceId: req.params.id, after: V(req) }); res.json({ data: r });
}));

/* ---- payments (simulated vs real is always visible) ---- */
adminRouter.get("/payments", requireAdmin(...FIN, ...OPS), ah(async (req, res) => {
  const { limit, skip } = page(req.query), q: any = {};
  for (const k of ["status", "method"]) if (typeof req.query[k] === "string" && req.query[k]) q[k] = req.query[k];
  const [data, total] = await Promise.all([Payment.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("orderId", "publicId").populate("customerId", "fullName").lean(), Payment.countDocuments(q)]);
  res.json({ data: data.map((p: any) => ({ paymentId: p.paymentId, orderId: p.orderId?.publicId, customerName: p.customerId?.fullName, method: p.method, amountPaise: p.amountPaise, status: p.status,
    txnRef: p.txnRef, isSimulated: p.isSimulated, testMode: p.testMode, createdAt: p.createdAt })), total });
}));

/* ---- inventory / batches ---- */
adminRouter.get("/inventory", requireAdmin(...INV), ah(async (_req, res) => {
  const [products, stocks] = await Promise.all([Product.find({ deletedAt: { $exists: false } }).lean(), BatchStock.find().populate("batchId", "batchNumber expiryDate isRecalled").lean()]);
  const rows: any[] = [];
  for (const p of products) for (const v of p.variants as any[]) {
    const mine = stocks.filter((s) => String(s.variantId) === String(v._id)), onHand = mine.reduce((n, s) => n + s.onHand, 0), thr = Math.min(...mine.map((s) => s.lowStockThreshold), 20);
    rows.push({ productId: String(p._id), variantId: String(v._id), product: p.title, variant: v.title, onHand, low: onHand <= thr,
      batches: mine.map((s: any) => ({ batchStockId: String(s._id), batchNumber: s.batchId?.batchNumber, expiryDate: s.batchId?.expiryDate, onHand: s.onHand, recalled: s.batchId?.isRecalled })) });
  }
  res.json({ data: rows });
}));
adminRouter.get("/batches", requireAdmin(...INV), ah(async (_req, res) => res.json({ data: await Batch.find().sort({ expiryDate: 1 }).lean() })));
adminRouter.post("/batches", requireAdmin(...INV), validate(z.object({ batchNumber: z.string().trim().min(3).max(64), mfdDate: z.coerce.date(), expiryDate: z.coerce.date() })), ah(async (req, res) => {
  const d = V(req); if (d.expiryDate <= d.mfdDate) throw new HttpError(400, "BAD_DATES", "Expiry must be after manufacture date.");
  try { const b = await Batch.create(d); await audit({ adminUserId: who(req), action: "batch.create", resourceType: "Batch", resourceId: String(b._id), after: d }); res.status(201).json({ data: b }); }
  catch (e: any) { if (e.code === 11000) throw new HttpError(409, "DUPLICATE", "Batch number already exists."); throw e; }
}));
adminRouter.post("/inventory/adjust", requireAdmin(...INV), validate(z.object({ variantId: z.string().regex(/^[a-f0-9]{24}$/i), batchId: z.string().regex(/^[a-f0-9]{24}$/i), delta: z.number().int().refine((n) => n !== 0), reason: z.string().min(3).max(200) })), ah(async (req, res) => {
  const d = V(req); if (!(await Batch.exists({ _id: d.batchId }))) throw new HttpError(404, "BATCH_NOT_FOUND");
  const filter: any = { batchId: d.batchId, variantId: d.variantId }; if (d.delta < 0) filter.onHand = { $gte: -d.delta }; // never below zero
  const s = await BatchStock.findOneAndUpdate(filter, { $inc: { onHand: d.delta } }, { new: true, upsert: d.delta > 0 });
  if (!s) throw new HttpError(409, "INSUFFICIENT_STOCK", "Cannot reduce below zero.");
  await InventoryAdjustment.create({ batchStockId: s._id, delta: d.delta, reason: d.reason, adminUserId: who(req) });
  await audit({ adminUserId: who(req), action: "inventory.adjust", resourceType: "BatchStock", resourceId: String(s._id), after: d }); res.json({ data: s });
}));

adminRouter.get("/audit-logs", requireAdmin("COMPLIANCE_MANAGER", "BUSINESS_ADMIN"), ah(async (_req, res) => res.json({ data: await AuditLog.find().sort({ _id: -1 }).limit(100).lean() })));
