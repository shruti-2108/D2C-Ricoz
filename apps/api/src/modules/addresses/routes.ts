import { Router } from "express";
import { addressSchema } from "@ricoz/shared";
import { Address } from "../../models";
import { requireCustomer } from "../../middleware/auth";
import { ah, HttpError, oid, validate } from "../../middleware/error";
export const addressesRouter = Router();
addressesRouter.use(requireCustomer);
const uid = (r: any) => r.userId as string;
addressesRouter.get("/", ah(async (req, res) => res.json({ data: await Address.find({ userId: uid(req) }).sort({ isDefault: -1, createdAt: -1 }).lean() })));
addressesRouter.post("/", validate(addressSchema), ah(async (req, res) => {
  const d = (req as any).valid, first = !(await Address.exists({ userId: uid(req) }));
  if (d.isDefault) await Address.updateMany({ userId: uid(req) }, { isDefault: false });
  res.status(201).json({ data: await Address.create({ ...d, userId: uid(req), isDefault: first || !!d.isDefault }) });
}));
addressesRouter.patch("/:id", validate(addressSchema.partial()), ah(async (req, res) => {
  if (!oid(req.params.id)) throw new HttpError(404, "NOT_FOUND");
  const d = (req as any).valid; if (d.isDefault) await Address.updateMany({ userId: uid(req) }, { isDefault: false });
  const a = await Address.findOneAndUpdate({ _id: req.params.id, userId: uid(req) }, { $set: d }, { new: true });
  if (!a) throw new HttpError(404, "NOT_FOUND"); res.json({ data: a });
}));
addressesRouter.delete("/:id", ah(async (req, res) => {
  if (!oid(req.params.id)) throw new HttpError(404, "NOT_FOUND");
  const a = await Address.findOneAndDelete({ _id: req.params.id, userId: uid(req) });
  if (!a) throw new HttpError(404, "NOT_FOUND");
  if (a.isDefault) { const n = await Address.findOne({ userId: uid(req) }); if (n) { n.isDefault = true; await n.save(); } }
  res.json({ ok: true });
}));
