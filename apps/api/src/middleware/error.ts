import { NextFunction, Request, Response } from "express";
import { ZodError, ZodSchema } from "zod";
export class HttpError extends Error { constructor(public status: number, public code: string, message?: string) { super(message ?? code); } }
export const validate = <T>(schema: ZodSchema<T>, source: "body" | "query" = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const r = schema.safeParse(req[source]);
    if (!r.success) return next(r.error);
    (req as any).valid = r.data; next();
  };
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) return res.status(400).json({ error: "VALIDATION_ERROR", issues: err.issues });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, message: err.message });
  console.error(err); // Sentry hook goes here in M7
  res.status(500).json({ error: "INTERNAL_ERROR" });
}
export const ah = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { Promise.resolve(fn(req, res, next)).catch(next); };
export const oid = (s: string) => /^[a-f0-9]{24}$/i.test(s);
