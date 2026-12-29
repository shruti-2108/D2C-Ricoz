import { CatalogProduct, PLACEHOLDER } from "./catalog";
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields: Record<string, string> = {}) { super(message); }
}
/** Browser/API helper: cookies travel with every call (HTTP-only session, never readable by JS). */
export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(`${API_URL}/api/v1${path}`, { method: opts.method ?? (opts.body ? "POST" : "GET"), credentials: "include",
    headers: opts.body ? { "Content-Type": "application/json" } : undefined, body: opts.body ? JSON.stringify(opts.body) : undefined }).catch(() => { throw new ApiError(0, "NETWORK", "Cannot reach the server. Is the API running?"); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const fields: Record<string, string> = {};
    (j.issues ?? []).forEach((i: any) => { const k = i.path?.[0]; if (k && !fields[k]) fields[k] = i.message; });
    throw new ApiError(r.status, j.error ?? "ERROR", j.message ?? (j.error === "VALIDATION_ERROR" ? "Please check the highlighted fields." : "Something went wrong."), fields);
  }
  return j as T;
}
const map = (d: any): CatalogProduct => ({ id: d.id, slug: d.slug, title: d.title, description: d.description, art: d.art, category: d.category,
  variants: d.variants.map((v: any) => ({ id: v.id, sachets: v.sachetCount, title: v.title, pricePaise: v.pricePaise })) });

export async function getProduct(slug: string): Promise<{ product: CatalogProduct | null; source: "api" | "placeholder" }> {
  try {
    const r = await fetch(`${API_URL}/api/v1/products/${slug}`, { next: { revalidate: 30 } });
    if (r.status === 404) return { product: null, source: "api" };
    if (!r.ok) throw new Error(String(r.status));
    return { source: "api", product: map((await r.json()).data) };
  } catch { return { product: slug === PLACEHOLDER.slug ? PLACEHOLDER : null, source: "placeholder" }; }
}
export async function getProducts(): Promise<{ products: CatalogProduct[]; source: "api" | "placeholder" }> {
  try {
    const r = await fetch(`${API_URL}/api/v1/products`, { next: { revalidate: 30 } });
    if (!r.ok) throw new Error(String(r.status));
    return { source: "api", products: (await r.json()).data.map(map) };
  } catch { return { products: [PLACEHOLDER], source: "placeholder" }; }
}
