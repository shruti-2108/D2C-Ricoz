import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "./app";
describe("api (no database needed)", () => {
  const app = createApp();
  it("health", async () => { expect((await request(app).get("/health")).body.ok).toBe(true); });
  it("rejects bad cart payload", async () => { expect((await request(app).post("/api/v1/cart/validate").send({ items: [] })).status).toBe(400); });
  it("rejects non-ObjectId variant", async () => {
    const r = await request(app).post("/api/v1/cart/validate").send({ items: [{ variantId: "nope", quantity: 1 }] });
    expect(r.status).toBe(400);
  });
  it("rejects short batch query", async () => { expect((await request(app).get("/api/v1/quality/verify?batch=a")).status).toBe(400); });
  it("admin routes need auth", async () => { expect((await request(app).get("/api/v1/admin/audit-logs")).status).toBe(401); });
});
