import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env";
import { errorHandler } from "./middleware/error";
import { productsRouter } from "./modules/products/routes";
import { qualityRouter } from "./modules/quality/routes";
import { cartRouter } from "./modules/cart/routes";
import { authRouter } from "./modules/auth/routes";
import { adminRouter } from "./modules/admin/routes";
import { addressesRouter } from "./modules/addresses/routes";
import { wishlistRouter } from "./modules/wishlist/routes";
import { checkoutRouter } from "./modules/checkout/routes";
import { ordersRouter } from "./modules/orders/routes";
import { paymentsRouter } from "./modules/payments/routes";
import { categoriesRouter } from "./modules/categories/routes";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  // keep raw body: payment webhooks (M4) must verify the signature on exact bytes
  app.use(express.json({ limit: "100kb", verify: (req: any, _res, buf) => { req.rawBody = buf; } }));
  app.use(cookieParser());
  // Higher limit than blueprint's 100/min: shared mobile (CGNAT) IPs would trip it
  app.use("/api/v1", rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/v1/products", productsRouter);
  app.use("/api/v1/quality", qualityRouter);
  app.use("/api/v1/cart", cartRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/admin", adminRouter);
  app.use("/api/v1/addresses", addressesRouter);
  app.use("/api/v1/wishlist", wishlistRouter);
  app.use("/api/v1/checkout", checkoutRouter);
  app.use("/api/v1/orders", ordersRouter);
  app.use("/api/v1/payments", paymentsRouter);
  app.use("/api/v1/categories", categoriesRouter);
  app.use(errorHandler);
  return app;
}
