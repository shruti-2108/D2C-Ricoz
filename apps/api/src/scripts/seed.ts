// DEVELOPMENT SEED. Idempotent: safe to run repeatedly. Never overwrites edits made later in the admin panel.
// Everything is demonstration data (fictional concepts, placeholder prices, conceptual packaging art).
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "../lib/db";
import { env } from "../config/env";
import { AdminUser, Batch, BatchStock, Category, Coupon, Product } from "../models";

const CATS = [["drinks", "Nutrition Drinks"], ["mixins", "Unflavoured Mix-ins"], ["gut", "Gut Health"], ["breakfast", "Breakfast Mixes"], ["snacks", "Snacks"], ["bundles", "Bundles"]];
type P = [slug: string, cat: string, title: string, desc: string, art: string, color: string, variants: [string, number, number][]];
const PRODUCTS: P[] = [
  ["ricoz-box", "mixins", "RICOZ Unflavoured Daily Nutrition Sachet", "Unflavoured sachet designed to be stirred into food after cooking. Concept product; formulation pending approval.", "sachets", "#234C3A", [["30 sachets", 30, 59900], ["60 sachets", 60, 99900], ["90 sachets", 90, 134900]]],
  ["cocoa-blend", "drinks", "RICOZ Cocoa Blend", "Chocolate-flavoured nutrition drink powder concept.", "pouch", "#73513D", [["200 g", 0, 54900]]],
  ["vanilla-blend", "drinks", "RICOZ Vanilla Blend", "Vanilla-flavoured nutrition drink powder concept.", "pouch", "#D8C27A", [["200 g", 0, 54900]]],
  ["daily-nutrition-blend", "drinks", "RICOZ Daily Nutrition Blend", "Everyday nutrition drink powder concept.", "pouch", "#A7B99A", [["200 g", 0, 59900]]],
  ["daily-blend-unflavoured", "mixins", "RICOZ Daily Blend — Unflavoured", "Unflavoured mix-in powder concept for stirring into food.", "pouch", "#234C3A", [["150 g", 0, 49900]]],
  ["gut-mix", "gut", "RICOZ Gut Mix", "Gut-care powder concept in single-serve sachets.", "sachets", "#8FA784", [["15 sachets", 15, 39900]]],
  ["millet-morning-mix", "breakfast", "RICOZ Millet Morning Mix", "Millet-based porridge mix concept.", "pouch", "#B99A5B", [["250 g", 0, 29900]]],
  ["breakfast-mix", "breakfast", "RICOZ Breakfast Mix", "Pancake and breakfast preparation mix concept.", "pouch", "#D9A765", [["250 g", 0, 32900]]],
  ["snack-bites", "snacks", "RICOZ Snack Bites", "Portion-packed snack concept.", "bag", "#9A6F55", [["6 pieces", 0, 19900]]],
  ["discovery-box", "bundles", "RICOZ Discovery Box", "A sample selection in one box, concept bundle.", "box", "#234C3A", [["Sample set", 0, 99900]]],
  ["daily-nutrition-combo", "bundles", "RICOZ Daily Nutrition Combo", "Selected products grouped together, concept bundle.", "box", "#6F8F7A", [["Combo", 0, 89900]]],
];

async function main() {
  if (env.NODE_ENV === "production") throw new Error("Refusing to seed in production");
  await connectDb();
  const cat = new Map<string, any>();
  for (const [i, [slug, name]] of CATS.entries()) { await Category.updateOne({ slug }, { $setOnInsert: { name, sortOrder: i } }, { upsert: true }); cat.set(slug, (await Category.findOne({ slug }))!._id); }

  const batch = await Batch.findOneAndUpdate({ batchNumber: "DEMO-BATCH-001" }, { $setOnInsert: { mfdDate: new Date(), expiryDate: new Date(Date.now() + 540 * 864e5) } }, { upsert: true, new: true });
  for (const [slug, c, title, description, art, color, variants] of PRODUCTS) {
    await Product.updateOne({ slug }, { $setOnInsert: { sku: `RICOZ-${slug.toUpperCase()}`.slice(0, 40), title, description, categoryId: cat.get(c), isActive: true, art: { type: art, color },
      variants: variants.map(([t, n, price], i) => ({ sku: `${slug}-${i + 1}`.toUpperCase(), title: t, sachetCount: n, pricePaise: price, isDefault: i === variants.length - 1 })) } }, { upsert: true });
    const p = (await Product.findOne({ slug }))!;
    for (const v of p.variants) await BatchStock.updateOne({ batchId: batch._id, variantId: v._id }, { $setOnInsert: { onHand: 100, reserved: 0 } }, { upsert: true });
  }
  const coupons = [{ code: "WELCOME10", type: "PERCENT", value: 10, maxDiscountPaise: 20000, minCartPaise: 49900 }, { code: "FLAT50", type: "FLAT", value: 5000, minCartPaise: 39900 }];
  for (const { code, ...rest } of coupons) await Coupon.updateOne({ code }, { $setOnInsert: rest }, { upsert: true });

  // Development admin. Credentials are documented in README only; override via SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@ricoz.local").toLowerCase(), pw = process.env.SEED_ADMIN_PASSWORD ?? "RicozAdmin#2026";
  await AdminUser.updateOne({ email }, { $setOnInsert: { fullName: "Dev Admin", role: "SUPER_ADMIN", passwordHash: await bcrypt.hash(pw, 12) } }, { upsert: true });
  console.log(`Seed complete: ${CATS.length} categories, ${PRODUCTS.length} products, ${coupons.length} coupons, admin ${email}`);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
