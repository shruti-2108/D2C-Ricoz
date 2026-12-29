"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import type { Art, Variant } from "./catalog";
import { api } from "./api";
import { useAuth } from "./auth";

export interface CartLine { variantId: string; title: string; variantTitle: string; sachets: number; pricePaise: number; qty: number; slug?: string; art?: Art; ok?: boolean; reason?: string }
export interface Totals { subtotalPaise: number; couponDiscountPaise: number; discountPaise: number; shippingPaise: number; totalPaise: number }
interface Meta { title: string; slug?: string; art?: Art }
interface Ctx { lines: CartLine[]; open: boolean; setOpen: (o: boolean) => void; add: (v: Variant, qty: number, m: Meta) => Promise<void>; setQty: (id: string, qty: number) => Promise<void>;
  remove: (id: string) => Promise<void>; refresh: () => Promise<void>; subtotalPaise: number; totals: Totals | null; couponCode?: string; count: number; error: string }
const CartCtx = createContext<Ctx | null>(null);
const KEY = "ricoz.cart.v2", isId = (s: string) => /^[a-f0-9]{24}$/i.test(s);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]), [totals, setTotals] = useState<Totals | null>(null), [couponCode, setCoupon] = useState<string>();
  const [open, setOpen] = useState(false), [error, setError] = useState("");
  const readLocal = (): CartLine[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };
  const writeLocal = (l: CartLine[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {} };
  const apply = (d: any) => { setLines(d.lines.filter((l: any) => l.title).map((l: any) => ({ variantId: l.variantId, title: l.title, variantTitle: l.variantTitle, sachets: l.sachetCount, pricePaise: l.unitPricePaise, qty: l.quantity, slug: l.slug, art: l.art, ok: l.ok, reason: l.reason }))); setTotals(d.totals); setCoupon(d.couponCode); };
  const refresh = useCallback(async () => { if (user) apply(await api("/cart")); }, [user]);

  useEffect(() => { // logged in: server cart (guest items merged once); logged out: local cart
    if (loading) return;
    (async () => {
      try {
        if (!user) { setLines(readLocal()); setTotals(null); setCoupon(undefined); return; }
        const guest = readLocal().filter((l) => isId(l.variantId));
        if (guest.length) { apply(await api("/cart/merge", { body: { items: guest.map((l) => ({ variantId: l.variantId, quantity: l.qty })) } })); writeLocal([]); }
        else apply(await api("/cart"));
      } catch (e: any) { setError(e.message); }
    })();
  }, [user, loading]);

  const value = useMemo<Ctx>(() => {
    const run = async (fn: () => Promise<void>) => { setError(""); try { await fn(); } catch (e: any) { setError(e.message); } };
    const local = (fn: (p: CartLine[]) => CartLine[]) => setLines((p) => { const n = fn(p); writeLocal(n); return n; });
    return {
      lines, open, setOpen, totals, couponCode, error, refresh,
      add: (v, qty, m) => run(async () => {
        const cur = lines.find((l) => l.variantId === v.id)?.qty ?? 0, q = Math.min(10, cur + qty);
        if (user) apply(await api("/cart/items", { method: "PUT", body: { variantId: v.id, quantity: q } }));
        else local((p) => { const i = p.findIndex((l) => l.variantId === v.id); const line = { variantId: v.id, title: m.title, variantTitle: v.title, sachets: v.sachets, pricePaise: v.pricePaise, qty: q, slug: m.slug, art: m.art };
          return i >= 0 ? p.map((l, j) => (j === i ? line : l)) : [...p, line]; });
        setOpen(true);
      }),
      setQty: (id, qty) => run(async () => { const q = Math.max(1, Math.min(10, qty)); if (user) apply(await api("/cart/items", { method: "PUT", body: { variantId: id, quantity: q } })); else local((p) => p.map((l) => (l.variantId === id ? { ...l, qty: q } : l))); }),
      remove: (id) => run(async () => { if (user) apply(await api(`/cart/items/${id}`, { method: "DELETE" })); else local((p) => p.filter((l) => l.variantId !== id)); }),
      subtotalPaise: totals?.subtotalPaise ?? lines.reduce((s, l) => s + l.pricePaise * l.qty, 0), // guest value is display-only; server recomputes
      count: lines.reduce((s, l) => s + l.qty, 0),
    };
  }, [lines, open, user, totals, couponCode, error, refresh]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
export const useCart = () => { const c = useContext(CartCtx); if (!c) throw new Error("CartProvider missing"); return c; };
