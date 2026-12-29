import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AdminRole } from "../models";
import { HttpError } from "./error";

export const CUSTOMER_COOKIE = "ricoz_session";
export const ADMIN_COOKIE = "ricoz_admin";
export const COOKIE = ADMIN_COOKIE;
export interface AdminClaims { sub: string; role: AdminRole; email: string; kind?: "admin" }
export interface CustomerClaims { sub: string; kind: "customer" }
const sign = (c: object, h: number) => jwt.sign(c, env.JWT_ACCESS_SECRET, { expiresIn: `${h}h` });
export const signAdmin = (c: AdminClaims) => sign({ ...c, kind: "admin" }, 8);
export const signCustomer = (id: string) => sign({ sub: id, kind: "customer" }, 24 * 7);
export const cookieOpts = (hours: number) => ({ httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "strict" as const, maxAge: hours * 3600_000 });

function read<T extends { kind?: string }>(req: Request, cookie: string, kind: string): T {
  const token = req.cookies?.[cookie];
  if (!token) throw new HttpError(401, "UNAUTHENTICATED");
  try { const c = jwt.verify(token, env.JWT_ACCESS_SECRET) as T; if (c.kind !== kind) throw 0; return c; }
  catch { throw new HttpError(401, "UNAUTHENTICATED"); }
}
export function requireCustomer(req: Request, _res: Response, next: NextFunction) {
  try { (req as any).userId = read<CustomerClaims>(req, CUSTOMER_COOKIE, "customer").sub; next(); } catch (e) { next(e); }
}
export function requireAdmin(...roles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const c = read<AdminClaims>(req, ADMIN_COOKIE, "admin");
      if (roles.length && c.role !== "SUPER_ADMIN" && !roles.includes(c.role)) throw new HttpError(403, "FORBIDDEN");
      (req as any).admin = c; next();
    } catch (e) { next(e); }
  };
}
