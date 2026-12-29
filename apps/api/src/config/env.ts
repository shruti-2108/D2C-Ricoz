import { z } from "zod";
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
  MONGODB_URI: z.string().default("mongodb://localhost:27017/ricoz"),
  JWT_ACCESS_SECRET: z.string().min(16).default("dev-only-change-me-please-123456"),
  UPI_DISCOUNT_PERCENT: z.coerce.number().default(5),
  COD_FEE_PAISE: z.coerce.number().default(5000),
  FREE_SHIPPING_THRESHOLD_PAISE: z.coerce.number().default(79900),
  STOCK_RESERVATION_MINUTES: z.coerce.number().default(15),
  MIN_SHELF_LIFE_DAYS: z.coerce.number().default(60),
  FLAT_SHIPPING_PAISE: z.coerce.number().default(7000),
  // Simulated payments: on in dev/test, hard-off in production unless explicitly allowed
  ALLOW_SIMULATED_PAYMENTS: z.enum(["true", "false"]).optional(),
});
export const env = schema.parse(process.env);
if (env.NODE_ENV === "production" && env.JWT_ACCESS_SECRET.startsWith("dev-only")) throw new Error("Set JWT_ACCESS_SECRET in production");
export const pricingConfig = {
  upiDiscountPercent: env.UPI_DISCOUNT_PERCENT,
  codFeePaise: env.COD_FEE_PAISE,
  freeShippingThresholdPaise: env.FREE_SHIPPING_THRESHOLD_PAISE,
  flatShippingPaise: env.FLAT_SHIPPING_PAISE,
};
export const simulatedPaymentsEnabled = env.ALLOW_SIMULATED_PAYMENTS ? env.ALLOW_SIMULATED_PAYMENTS === "true" : env.NODE_ENV !== "production";
