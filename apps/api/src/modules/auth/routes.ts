import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { forgotSchema, loginSchema, profileSchema, resetSchema, signupSchema } from "@ricoz/shared";
import { Customer } from "../../models";
import { CUSTOMER_COOKIE, cookieOpts, requireCustomer, signCustomer } from "../../middleware/auth";
import { ah, HttpError, validate } from "../../middleware/error";
import { env } from "../../config/env";

export const authRouter = Router();
const limiter = rateLimit({ windowMs: 15 * 60_000, limit: env.NODE_ENV === "test" ? 1000 : 20, standardHeaders: true, legacyHeaders: false });
export const publicUser = (u: any) => ({ id: String(u._id), fullName: u.fullName, email: u.email, phone: u.phone, createdAt: u.createdAt });
const v = (req: any) => req.valid;
const setSession = (res: any, u: any) => res.cookie(CUSTOMER_COOKIE, signCustomer(String(u._id)), cookieOpts(24 * 7));
const hashCode = (email: string, code: string) => crypto.createHash("sha256").update(`${email}:${code}:${env.JWT_ACCESS_SECRET}`).digest("hex");

authRouter.post("/signup", limiter, validate(signupSchema), ah(async (req, res) => {
  const d = v(req) as z.infer<typeof signupSchema>;
  if (await Customer.exists({ email: d.email })) throw new HttpError(409, "EMAIL_TAKEN", "An account with this email already exists.");
  if (await Customer.exists({ phone: d.phone })) throw new HttpError(409, "PHONE_TAKEN", "An account with this mobile number already exists.");
  const u = await Customer.create({ fullName: d.fullName, email: d.email, phone: d.phone, passwordHash: await bcrypt.hash(d.password, 12) });
  setSession(res, u); res.status(201).json({ data: publicUser(u) });
}));
authRouter.post("/login", limiter, validate(loginSchema), ah(async (req, res) => {
  const d = v(req) as z.infer<typeof loginSchema>;
  const u = await Customer.findOne({ email: d.email, deletedAt: { $exists: false } }).select("+passwordHash");
  if (!u || !(await bcrypt.compare(d.password, u.passwordHash))) throw new HttpError(401, "INVALID_CREDENTIALS", "Incorrect email or password.");
  if (u.isBlocked) throw new HttpError(403, "ACCOUNT_BLOCKED", "This account is disabled. Please contact support.");
  u.lastLoginAt = new Date(); await u.save(); setSession(res, u); res.json({ data: publicUser(u) });
}));
authRouter.post("/logout", (_req, res) => { res.clearCookie(CUSTOMER_COOKIE, cookieOpts(0)); res.json({ ok: true }); });
authRouter.get("/me", requireCustomer, ah(async (req, res) => {
  const u = await Customer.findById((req as any).userId);
  if (!u || u.isBlocked || u.deletedAt) throw new HttpError(401, "UNAUTHENTICATED");
  res.json({ data: publicUser(u) });
}));
authRouter.patch("/profile", requireCustomer, validate(profileSchema), ah(async (req, res) => {
  const d = v(req) as z.infer<typeof profileSchema>, id = (req as any).userId;
  if (d.phone && (await Customer.exists({ phone: d.phone, _id: { $ne: id } }))) throw new HttpError(409, "PHONE_TAKEN", "That mobile number is already in use.");
  const u = await Customer.findByIdAndUpdate(id, { $set: d }, { new: true });
  res.json({ data: publicUser(u) });
}));

// DEVELOPMENT-ONLY mock reset flow: no email/SMS is sent. The code is returned in the response outside production.
authRouter.post("/forgot-password", limiter, validate(forgotSchema), ah(async (req, res) => {
  const { email } = v(req) as z.infer<typeof forgotSchema>;
  const u = await Customer.findOne({ email });
  const out: any = { ok: true, message: "If this email is registered, a verification code has been generated." };
  if (u) {
    const code = String(crypto.randomInt(100000, 1000000));
    await Customer.updateOne({ _id: u._id }, { resetCodeHash: hashCode(email, code), resetExpires: new Date(Date.now() + 15 * 60_000) });
    if (env.NODE_ENV !== "production") out.devCode = code; // mock "delivery"; replace with real SMS/email before launch
  }
  res.json(out);
}));
authRouter.post("/reset-password", limiter, validate(resetSchema), ah(async (req, res) => {
  const d = v(req) as z.infer<typeof resetSchema>;
  const u = await Customer.findOne({ email: d.email }).select("+resetCodeHash +resetExpires");
  if (!u?.resetCodeHash || !u.resetExpires || u.resetExpires < new Date() || u.resetCodeHash !== hashCode(d.email, d.code)) throw new HttpError(400, "CODE_INVALID", "The code is invalid or has expired.");
  u.passwordHash = await bcrypt.hash(d.password, 12); u.resetCodeHash = undefined; u.resetExpires = undefined; await u.save();
  res.json({ ok: true });
}));
