import { describe, it, expect } from "vitest";
import { computeTotals, perServingPaise, savingsVsBaseline } from "./pricing";
describe("pricing", () => {
  it("per serving", () => expect(perServingPaise(134900, 90)).toBe(1499));
  it("UPI 5% off and free shipping above threshold", () => {
    const t = computeTotals({ subtotalPaise: 134900, method: "UPI" });
    expect(t.discountPaise).toBe(6745); expect(t.shippingPaise).toBe(0); expect(t.totalPaise).toBe(128155);
  });
  it("COD adds fee, small cart pays shipping", () => {
    const t = computeTotals({ subtotalPaise: 59900, method: "COD" });
    expect(t.codFeePaise).toBe(5000); expect(t.shippingPaise).toBe(7000); expect(t.totalPaise).toBe(71900);
  });
  it("savings vs 30-pack baseline", () => {
    expect(savingsVsBaseline(134900, 90, 59900, 30).percent).toBe(25);
  });
});
