"use client";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
import { freeShippingRemainingPaise, rupees } from "@ricoz/shared";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import ProductArt from "./ProductArt";

export default function CartDrawer() {
  const { lines, open, setOpen, setQty, remove, subtotalPaise, error } = useCart();
  const { user } = useAuth();
  const remaining = freeShippingRemainingPaise(subtotalPaise);
  const pct = Math.min(100, Math.round((subtotalPaise / (subtotalPaise + remaining || 1)) * 100));
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
        <Dialog.Content className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-paper p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-2xl">Your cart</Dialog.Title>
            <Dialog.Close aria-label="Close cart" className="rounded-full p-2 hover:bg-cream"><X size={20} /></Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Items in your cart</Dialog.Description>
          {error && <p role="alert" className="mt-3 rounded-lg bg-sand px-3 py-2 text-sm">{error}</p>}
          {lines.length === 0 ? <p className="mt-16 text-center text-ink/60">Your cart is empty.</p> : (
            <>
              <div className="mt-6">
                <p className="text-sm text-ink/70">{remaining === 0 ? "You have free shipping." : `Add ${rupees(remaining)} more for free shipping.`}</p>
                <div className="mt-2 h-1.5 rounded-full bg-sand"><div className="h-full rounded-full bg-forest transition-all" style={{ width: `${pct}%` }} /></div>
              </div>
              <ul className="mt-6 flex-1 space-y-3 overflow-y-auto">
                {lines.map((l) => (
                  <li key={l.variantId} className="card flex items-center gap-3 p-3">
                    <ProductArt art={l.art} name={l.title} className="h-16 w-12 shrink-0 rounded bg-cream" />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{l.title}</p><p className="text-xs text-ink/60">{l.variantTitle} · {rupees(l.pricePaise)}</p>
                      {l.ok === false && <p className="text-xs text-red-700">{l.reason === "UNAVAILABLE" ? "No longer available" : "Low stock"}</p>}</div>
                    <div className="flex items-center gap-1.5">
                      <button aria-label="Decrease" onClick={() => setQty(l.variantId, l.qty - 1)} className="rounded-full border border-sand p-1"><Minus size={12} /></button>
                      <span className="w-5 text-center text-sm">{l.qty}</span>
                      <button aria-label="Increase" onClick={() => setQty(l.variantId, l.qty + 1)} className="rounded-full border border-sand p-1"><Plus size={12} /></button>
                    </div>
                    <button onClick={() => remove(l.variantId)} aria-label="Remove item" className="text-xs underline text-ink/60">Remove</button>
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t border-sand pt-4">
                <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-medium">{rupees(subtotalPaise)}</span></div>
                <p className="mt-1 text-xs text-ink/50">Discounts, shipping and the final total are calculated by our server at checkout.</p>
                <Link onClick={() => setOpen(false)} href={user ? "/checkout" : "/login?next=/checkout"} className="btn btn-primary mt-4 w-full">{user ? "Checkout" : "Log in to checkout"}</Link>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
