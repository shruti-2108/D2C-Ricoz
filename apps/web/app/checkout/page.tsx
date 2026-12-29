"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { rupees } from "@ricoz/shared";
import { api, ApiError } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { Smartphone, QrCode, CreditCard, Banknote, Lock, MapPin } from "lucide-react";
import { useGuard } from "@/components/useGuard";
import Stepper from "@/components/Stepper";
import AddressForm from "@/components/AddressForm";
import ProductArt from "@/components/ProductArt";

const METHODS = [["UPI", "UPI", "Google Pay, PhonePe, Paytm · prepaid discount", Smartphone], ["QR", "QR code", "Scan and pay · prepaid discount", QrCode], ["CARD", "Debit / Credit card", "No card details are collected", CreditCard], ["COD", "Cash on Delivery", "Pay when it arrives · small fee may apply", Banknote]] as const;
export default function Checkout() {
  const { ready } = useGuard(), router = useRouter(), { lines, couponCode, refresh } = useCart();
  const [addrs, setAddrs] = useState<any[]>([]), [addrId, setAddrId] = useState(""), [adding, setAdding] = useState(false), [method, setMethod] = useState("UPI");
  const [q, setQ] = useState<any>(null), [coupon, setCoupon] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const key = useRef("");
  useEffect(() => { key.current = crypto.randomUUID(); }, []);
  useEffect(() => { if (ready) api("/addresses").then((r) => { setAddrs(r.data); setAddrId((r.data.find((a: any) => a.isDefault) ?? r.data[0])?._id ?? ""); }); }, [ready]);
  useEffect(() => { if (ready && lines.length) api("/checkout/quote", { body: { method } }).then(setQ).catch((e) => setMsg(e.message)); }, [ready, method, lines, couponCode]);
  async function applyCoupon() { setMsg(""); try { await api("/cart/coupon", { body: { code: coupon } }); await refresh(); } catch (e: any) { setMsg(e.message); } }
  async function place() {
    setBusy(true); setMsg("");
    try { const r = await api("/checkout/place", { body: { addressId: addrId, method, idempotencyKey: key.current } }); await refresh(); router.push(method === "COD" ? `/order/${r.data.publicId}?placed=1` : `/pay/${r.data.publicId}`); }
    catch (e) { setMsg(e instanceof ApiError ? e.message : "Could not place order."); setBusy(false); }
  }
  if (!ready) return <p className="section">Loading…</p>;
  if (lines.length === 0) return <div className="section"><h1 className="text-3xl">Your cart is empty</h1><Link href="/shop" className="btn btn-primary mt-6">Browse the collection</Link></div>;
  const t = q?.totals;
  return (<div><div className="band"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8"><div><p className="eyebrow">Secure checkout</p><h1 className="text-3xl md:text-4xl">Checkout</h1></div><Stepper current={1} /></div></div>
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 lg:grid-cols-[1fr_390px]"><div className="space-y-6">
    <section className="card p-6 md:p-8"><h2 className="flex items-center gap-2 text-2xl"><MapPin size={20} className="text-forest" />Delivery address</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">{addrs.map((a) => <label key={a._id} className={`card cursor-pointer p-4 text-sm ${addrId === a._id ? "border-forest ring-1 ring-forest" : ""}`}>
        <input type="radio" name="addr" className="mr-2" checked={addrId === a._id} onChange={() => setAddrId(a._id)} /><b>{a.fullName}</b><p className="mt-1 text-ink/70">{a.house}, {a.street}{a.landmark ? `, ${a.landmark}` : ""}, {a.city}, {a.state} {a.pincode} · {a.phone}</p></label>)}</div>
      {adding || addrs.length === 0 ? <div className="card mt-4 p-5"><AddressForm onSaved={(a) => { setAddrs([a, ...addrs]); setAddrId(a._id); setAdding(false); }} onCancel={addrs.length ? () => setAdding(false) : undefined} /></div> : <button className="btn btn-ghost mt-4" onClick={() => setAdding(true)}>Add new address</button>}</section>
    <section className="card p-6 md:p-8"><h2 className="flex items-center gap-2 text-2xl"><Lock size={18} className="text-forest" />Payment method</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{METHODS.map(([id, name, note, Icon]) => <label key={id} className={`relative cursor-pointer rounded-2xl border p-4 transition hover:border-sage ${method === id ? "border-forest bg-cream ring-2 ring-forest/20" : "border-sand"}`}>
        <input type="radio" name="pm" className="sr-only" checked={method === id} onChange={() => setMethod(id)} /><div className="flex items-start gap-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${method === id ? "bg-forest text-paper" : "bg-cream text-forest"}`}><Icon size={20} /></span>
        <span className="text-sm"><b className="block">{name}</b><span className="text-xs text-ink/60">{note}</span></span></div>{id !== "COD" && <span className="demo-badge absolute right-3 top-3 !px-2 !py-0.5 !text-[9px]">Demo</span>}</label>)}</div>
      <p className="mt-3 text-xs text-ink/50">Online options are a simulation: no real money is charged and no card details are collected.</p></section></div>
    <aside className="card h-fit space-y-4 p-6 shadow-md lg:sticky lg:top-24"><h2 className="text-2xl">Order summary</h2>
      <ul className="space-y-3">{lines.map((l) => <li key={l.variantId} className="flex items-center gap-3 text-sm"><ProductArt art={l.art} name={l.title} className="h-14 w-11 shrink-0 rounded bg-cream" />
        <div className="flex-1"><p className="font-medium">{l.title}</p><p className="text-xs text-ink/60">{l.variantTitle} · Qty {l.qty}</p></div><span>{rupees(l.pricePaise * l.qty)}</span></li>)}</ul>
      <div className="flex gap-2"><input className="input" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} /><button className="btn btn-ghost" onClick={applyCoupon}>Apply</button></div>
      {couponCode && <p className="text-xs">Coupon <b>{couponCode}</b> applied.</p>}
      {t && <dl className="space-y-1 border-t border-sand pt-3 text-sm">{([["Subtotal", t.subtotalPaise], ["Discount", -t.discountPaise], ["COD fee", t.codFeePaise], ["Shipping", t.shippingPaise]] as [string, number][]).filter(([k, v]) => v !== 0 || k === "Shipping" || k === "Subtotal")
        .map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{k === "Shipping" && v === 0 ? "Free" : v < 0 ? `−${rupees(-v)}` : rupees(v)}</dd></div>)}
        <div className="flex justify-between border-t border-sand pt-2 text-base font-medium"><dt>Total</dt><dd>{rupees(t.totalPaise)}</dd></div></dl>}
      {msg && <p className="err" role="alert">{msg}</p>}
      <button className="btn btn-primary w-full !py-4" disabled={busy || !addrId || !q?.allOk}>{busy ? "Placing order…" : method === "COD" ? "Place order" : "Continue to payment"}</button>
      <p className="flex items-center justify-center gap-1.5 text-xs text-ink/55"><Lock size={12} />Prices and stock are verified by our server</p>{q && !q.allOk && <p className="err">Some items are unavailable or low in stock. Please update your cart.</p>}</aside></div></div>);
}
