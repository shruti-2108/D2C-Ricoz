import { Router } from "express";
import { Category } from "../../models";
import { ah } from "../../middleware/error";
export const categoriesRouter = Router();
categoriesRouter.get("/", ah(async (_req, res) => res.json({ data: (await Category.find().sort({ sortOrder: 1 }).lean()).map((c) => ({ id: String(c._id), name: c.name, slug: c.slug })) })));
