"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
/** Client-side redirect for friendliness only. The API enforces access on every request. */
export function useGuard() {
  const { user, loading } = useAuth(), router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(location.pathname)}`); }, [user, loading, router]);
  return { user, ready: !loading && !!user };
}
export const when = (d: string) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
export const LABEL: Record<string, string> = { ORDER_PLACED: "Order Placed", CONFIRMED: "Confirmed", PROCESSING: "Processing", PACKED: "Packed", SHIPPED: "Shipped", OUT_FOR_DELIVERY: "Out for Delivery", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
export const statusPill = (s: string) => (s === "DELIVERED" ? "pill pill-ok" : s === "CANCELLED" ? "pill pill-bad" : "pill pill-warn");
export const payPill = (s: string) => (s === "SUCCESS" ? "pill pill-ok" : s === "FAILED" || s === "CANCELLED" ? "pill pill-bad" : "pill pill-warn");
