// End-to-end API tests against a real (in-memory) MongoDB. First run downloads a mongod binary (needs internet once).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let app: any, M: typeof import("./models"), mongod: MongoMemoryServer;
const cust = request.agent as any;
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.NODE_ENV = "test"; process.env.MONGODB_URI = mongod.getUri("ricoz_test");
  await mongoose.connect(process.env.MONGODB_URI);
  M = await import("./models"); app = (await import("./app")).createApp();
  const cat = await M.Category.create({ name: "Test", slug: "test" });
  const batch = await M.Batch.create({ batchNumber: "T-BATCH-1", mfdDate: new Date(), expiryDate: new Date(Date.now() + 400 * 864e5) });
  const soon = await M.Batch.create({ batchNumber: "T-BATCH-0", mfdDate: new Date(), expiryDate: new Date(Date.now() + 120 * 864e5) }); // earlier expiry: FEFO picks first
  for (const [slug, price, qty] of [["alpha", 60000, 5], ["beta", 30000, 50]] as const) {
    const p = await M.Product.create({ sku: slug, slug, title: slug, categoryId: cat._id, isActive: true, variants: [{ sku: slug + "-1", title: "Pack", pricePaise: price }] });
    for (const b of [soon, batch]) await M.BatchStock.create({ batchId: b._id, variantId: p.variants[0]._id, onHand: b === soon ? 2 : qty });
  }
  await M.Coupon.create({ code: "TEST10", type: "PERCENT", value: 10 });
  await M.AdminUser.create({ email: "a@t.io", fullName: "A", role: "SUPER_ADMIN", passwordHash: await bcrypt.hash("AdminPass#123", 4) });
});
afterAll(async () => { await mongoose.disconnect(); await mongod.stop(); });

describe("customer to admin workflow", () => {
  const a = () => request.agent(app), alice = { fullName: "Alice Test", email: "alice@t.io", phone: "9876543210", password: "Passw0rdOK", confirmPassword: "Passw0rdOK" };
  let c: any, admin: any, bob: any, vA: string, vB: string, publicId: string, upiOrder: string;

  it("1-2 signup validates, rejects duplicates, logs in, persists session", async () => {
    c = a(); expect((await c.post("/api/v1/auth/signup").send({ ...alice, confirmPassword: "x" })).status).toBe(400);
    expect((await c.post("/api/v1/auth/signup").send(alice)).status).toBe(201);
    expect((await a().post("/api/v1/auth/signup").send(alice)).body.error).toBe("EMAIL_TAKEN");
    expect((await a().post("/api/v1/auth/signup").send({ ...alice, email: "o@t.io" })).body.error).toBe("PHONE_TAKEN");
    const u = await M.Customer.findOne({ email: "alice@t.io" }).select("+passwordHash").lean();
    expect(u!.passwordHash).not.toContain("Passw0rd"); expect(await bcrypt.compare("Passw0rdOK", u!.passwordHash)).toBe(true);
    expect((await c.get("/api/v1/auth/me")).body.data.email).toBe("alice@t.io");
    expect((await a().post("/api/v1/auth/login").send({ email: "alice@t.io", password: "wrong" })).status).toBe(401);
  });
  it("3-5 browse, multi-item cart persists, server prices ignore client", async () => {
    const ps = (await request(app).get("/api/v1/products")).body.data; vA = ps.find((p: any) => p.slug === "alpha").variants[0].id; vB = ps.find((p: any) => p.slug === "beta").variants[0].id;
    await c.put("/api/v1/cart/items").send({ variantId: vA, quantity: 1, pricePaise: 1 });
    const cart = (await c.put("/api/v1/cart/items").send({ variantId: vB, quantity: 2 })).body;
    expect(cart.totals.subtotalPaise).toBe(120000);
    expect((await c.get("/api/v1/cart")).body.lines).toHaveLength(2); // "refresh"
    const g = (await request(app).post("/api/v1/cart/validate").send({ items: [{ variantId: vB, quantity: 1 }], paymentMethod: "UPI" })).body; expect(g.totals.prepaidDiscountPaise).toBe(1500);
  });
  it("6-8 address, COD checkout saves order, COD payment pending, stock reduced FEFO", async () => {
    const adr = await c.post("/api/v1/addresses").send({ fullName: "Alice", phone: "9876543210", house: "B-4", street: "Green Rd", city: "Indore", state: "MP", pincode: "452001" }); expect(adr.status).toBe(201);
    const key = "idem-key-0001", body = { addressId: adr.body.data._id, method: "COD", idempotencyKey: key };
    const o = await c.post("/api/v1/checkout/place").send(body); expect(o.status).toBe(201); publicId = o.body.data.publicId;
    expect(o.body.data.paymentStatus).toBe("PENDING"); expect(o.body.data.totals.codFeePaise).toBe(5000);
    expect((await c.post("/api/v1/checkout/place").send(body)).body.replay).toBe(true); // idempotent
    expect(await M.Order.countDocuments()).toBe(1);
    const alpha = await M.BatchStock.find({ variantId: vA }).populate("batchId").lean(); // 1 unit taken from earliest-expiring batch
    expect((alpha.find((s: any) => s.batchId.batchNumber === "T-BATCH-0") as any).onHand).toBe(1);
    expect((await M.Payment.findOne({ method: "COD" }))!.status).toBe("PENDING");
    expect((await c.get("/api/v1/cart")).body.lines).toHaveLength(0);
  });
  it("9-11 simulated UPI: failure, retry, idempotency, records saved and flagged", async () => {
    const adr = (await c.get("/api/v1/addresses")).body.data[0]._id;
    await c.put("/api/v1/cart/items").send({ variantId: vB, quantity: 1 });
    const o = await c.post("/api/v1/checkout/place").send({ addressId: adr, method: "UPI", idempotencyKey: "idem-key-0002" }); upiOrder = o.body.data.publicId;
    const f = await c.post(`/api/v1/payments/${upiOrder}/attempt`).send({ method: "UPI", app: "GPAY", outcome: "failure", idempotencyKey: "attempt-0001" });
    expect(f.body.data.status).toBe("FAILED"); expect(f.body.data.isSimulated).toBe(true);
    const ok = await c.post(`/api/v1/payments/${upiOrder}/attempt`).send({ method: "UPI", app: "GPAY", outcome: "success", idempotencyKey: "attempt-0002" });
    expect(ok.body.data.status).toBe("SUCCESS");
    expect((await c.post(`/api/v1/payments/${upiOrder}/attempt`).send({ method: "UPI", idempotencyKey: "attempt-0003" })).status).toBe(409); // already paid
    const recs = await M.Payment.find({ orderId: (await M.Order.findOne({ publicId: upiOrder }))!._id }).lean();
    expect(recs).toHaveLength(2); expect(recs.every((r) => r.isSimulated && r.testMode && r.paymentId && r.txnRef)).toBe(true);
    expect((await c.get(`/api/v1/orders/${upiOrder}`)).body.data.status).toBe("CONFIRMED");
  });
  it("12-16 admin sees data and customer sees updated status", async () => {
    admin = a(); expect((await admin.post("/api/v1/admin/auth/login").send({ email: "a@t.io", password: "bad" })).status).toBe(401);
    expect((await admin.post("/api/v1/admin/auth/login").send({ email: "a@t.io", password: "AdminPass#123" })).status).toBe(200);
    const cs = await admin.get("/api/v1/admin/customers"); expect(cs.body.total).toBe(1); expect(JSON.stringify(cs.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    expect((await admin.get("/api/v1/admin/orders")).body.total).toBe(2);
    const pays = (await admin.get("/api/v1/admin/payments")).body.data; expect(pays.some((p: any) => p.isSimulated)).toBe(true);
    expect((await admin.get("/api/v1/admin/dashboard")).body.data.customers).toBe(1);
    expect((await admin.patch(`/api/v1/admin/orders/${publicId}/status`).send({ status: "PACKED" })).body.data.status).toBe("PACKED");
    expect((await admin.patch(`/api/v1/admin/orders/${publicId}/status`).send({ status: "CONFIRMED" })).status).toBe(400); // forward only
    expect((await c.get(`/api/v1/orders/${publicId}`)).body.data.status).toBe("PACKED");
    await admin.patch(`/api/v1/admin/orders/${publicId}/status`).send({ status: "DELIVERED" });
    expect((await c.get(`/api/v1/orders/${publicId}`)).body.data.paymentStatus).toBe("SUCCESS"); // COD collected
  });
  it("17 isolation: no cross-customer or admin access", async () => {
    bob = a(); await bob.post("/api/v1/auth/signup").send({ ...alice, fullName: "Bob Test", email: "bob@t.io", phone: "9123456780" });
    expect((await bob.get(`/api/v1/orders/${publicId}`)).status).toBe(404);
    expect((await bob.post(`/api/v1/orders/${publicId}/cancel`)).status).toBe(404);
    expect((await bob.get("/api/v1/orders")).body.data).toHaveLength(0);
    expect((await bob.get("/api/v1/admin/customers")).status).toBe(401);
    expect((await c.get("/api/v1/admin/dashboard")).status).toBe(401);
    expect((await request(app).get("/api/v1/orders")).status).toBe(401);
  });
  it("cancel restocks and creates a refund record for a paid order", async () => {
    const before = (await M.BatchStock.find({ variantId: vB }).lean()).reduce((n, s) => n + s.onHand, 0);
    const r = await c.post(`/api/v1/orders/${upiOrder}/cancel`); expect(r.body.data.status).toBe("CANCELLED");
    expect((await M.BatchStock.find({ variantId: vB }).lean()).reduce((n, s) => n + s.onHand, 0)).toBe(before + 1);
    expect(await M.Refund.countDocuments({ status: "REQUESTED" })).toBe(1);
  });
  it("forgot password mock flow", async () => {
    const f = await a().post("/api/v1/auth/forgot-password").send({ email: "alice@t.io" }); expect(f.body.devCode).toMatch(/^\d{6}$/);
    const r = await a().post("/api/v1/auth/reset-password").send({ email: "alice@t.io", code: f.body.devCode, password: "NewPass123", confirmPassword: "NewPass123" }); expect(r.status).toBe(200);
    expect((await a().post("/api/v1/auth/login").send({ email: "alice@t.io", password: "NewPass123" })).status).toBe(200);
  });
});
