import crypto from "crypto";
import { AuditLog } from "../models";
export async function audit(entry: { adminUserId?: string; action: string; resourceType: string; resourceId?: string; before?: unknown; after?: unknown; ip?: string }) {
  const last = await AuditLog.findOne().sort({ _id: -1 }).select("hash").lean();
  const prevHash = last?.hash ?? "GENESIS";
  const hash = crypto.createHash("sha256").update(prevHash + JSON.stringify({ ...entry, t: Date.now() })).digest("hex");
  await AuditLog.create({ ...entry, prevHash, hash });
}
