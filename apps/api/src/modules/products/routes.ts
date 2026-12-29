import { Router } from "express";
import { Category, Product } from "../../models";
import { ah, HttpError } from "../../middleware/error";
export const productsRouter = Router();
export const serializeProduct = (p: any, cat?: any) => ({
  id: String(p._id), slug: p.slug, title: p.title, description: p.description, images: p.images, art: p.art, nutrition: p.nutrition,
  category: cat ? { id: String(cat._id), name: cat.name, slug: cat.slug } : undefined,
  variants: (p.variants ?? []).filter((v: any) => v.isActive).map((v: any) => ({ id: String(v._id), sku: v.sku, title: v.title, sachetCount: v.sachetCount ?? 0, pricePaise: v.pricePaise, compareAtPricePaise: v.compareAtPricePaise, isDefault: v.isDefault }))
    .sort((a: any, b: any) => a.pricePaise - b.pricePaise),
});
const live = { isActive: true, deletedAt: { $exists: false } };
productsRouter.get("/", ah(async (req, res) => {
  const q: any = { ...live };
  if (typeof req.query.category === "string") { const c = await Category.findOne({ slug: req.query.category }).lean(); q.categoryId = c?._id; }
  const [ps, cats] = await Promise.all([Product.find(q).sort({ createdAt: 1 }).lean(), Category.find().lean()]);
  const cm = new Map(cats.map((c) => [String(c._id), c]));
  res.json({ data: ps.map((p) => serializeProduct(p, cm.get(String(p.categoryId)))) });
}));
productsRouter.get("/:slug", ah(async (req, res) => {
  const p = await Product.findOne({ ...live, slug: req.params.slug }).lean();
  if (!p) throw new HttpError(404, "NOT_FOUND");
  res.json({ data: serializeProduct(p, p.categoryId ? await Category.findById(p.categoryId).lean() : undefined) });
}));
