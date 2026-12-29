import { Router } from "express";
import { Customer, Product } from "../../models";
import { requireCustomer } from "../../middleware/auth";
import { ah, HttpError, oid } from "../../middleware/error";
export const wishlistRouter = Router();
wishlistRouter.use(requireCustomer);
const lite = (p: any) => ({ id: String(p._id), slug: p.slug, title: p.title, art: p.art, fromPricePaise: Math.min(...p.variants.filter((v: any) => v.isActive).map((v: any) => v.pricePaise)) });
wishlistRouter.get("/", ah(async (req, res) => {
  const u = await Customer.findById((req as any).userId).lean();
  const ps = await Product.find({ _id: { $in: u?.wishlist ?? [] }, isActive: true, deletedAt: { $exists: false } }).lean();
  res.json({ data: ps.map(lite) });
}));
wishlistRouter.post("/:productId", ah(async (req, res) => {
  if (!oid(req.params.productId) || !(await Product.exists({ _id: req.params.productId, isActive: true }))) throw new HttpError(404, "NOT_FOUND");
  await Customer.updateOne({ _id: (req as any).userId }, { $addToSet: { wishlist: req.params.productId } }); res.json({ ok: true });
}));
wishlistRouter.delete("/:productId", ah(async (req, res) => {
  if (oid(req.params.productId)) await Customer.updateOne({ _id: (req as any).userId }, { $pull: { wishlist: req.params.productId } });
  res.json({ ok: true });
}));
