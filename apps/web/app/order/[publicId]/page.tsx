"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rupees } from "@ricoz/shared";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { ClipboardCheck, BadgeCheck, Cog, Package, Truck, Navigation, Home } from "lucide-react";
import { LABEL, payPill, statusPill, useGuard, when } from "@/components/useGuard";
import ProductArt from "@/components/ProductArt";
const ICONS = [ClipboardCheck, BadgeCheck, Cog, Package, Truck, Navigation, Home];
const FLOW = ["ORDER_PLACED", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];

export default function OrderPage({ params }: { params: { publicId: string } }) {
  const { ready } = useGuard(), { refresh, setOpen } = useCart(), id = params.publicId;
  const [o, setO] = useState<any>(null), [err, setErr] = useState(""), [placed, setPlaced] = useState(false);
  const load = () => api(`/orders/${id}`).then((r) => setO(r.data)).catch(() => setErr("We could not find this order in your account."));
  useEffect(() => { setPlaced(new URLSearchParams(location.search).has("placed")); }, []);
  useEffect(() => { if (ready) { load(); const t = setInterval(load, 20000); return () => clearInterval(t); } }, [ready, id]);
  if (err) return <div className="section"><p>{err}</p><Link className="underline" href="/account">Back to account</Link></div>;
  if (!ready || !o) return <p className="section">Loading…</p>;
  const cancelled = o.status === "CANCELLED", idx = FLOW.indexOf(o.status), canCancel = !["PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].includes(o.status);
  const needsPay = o.paymentMethod !== "COD" && !cancelled && ["PENDING", "FAILED", "CANCELLED"].includes(o.paymentStatus);
  const at = (s: string) => o.history.find((h: any) => h.status === s)?.at;
  return (<div className="section max-w-4xl">
    {placed && <div className="mb-6 flex items-center gap-3 rounded-2xl bg-forest px-5 py-4 text-paper" role="status"><BadgeCheck size={22} /><span><b>Thank you!</b> Your order {o.publicId} has been placed{o.paymentMethod === "COD" ? ". Pay in cash on delivery." : "."}</span></div>}
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-ink/50">Order</p><h1 className="text-3xl md:text-4xl">{o.publicId}</h1><p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink/60">{when(o.createdAt)} <span className={statusPill(o.status)}>{LABEL[o.status]}</span> <span className={payPill(o.paymentStatus)}>Payment {o.paymentStatus.toLowerCase()}</span></p></div>
      <div className="flex gap-2">{needsPay && <Link className="btn btn-primary" href={`/pay/${o.publicId}`}>{o.paymentStatus === "PENDING" ? "Pay now" : "Retry payment"}</Link>}
        <button className="btn btn-ghost" onClick={async () => { await api(`/orders/${id}/reorder`, { body: {} }); await refresh(); setOpen(true); }}>Reorder</button>
        {canCancel && <button className="btn btn-ghost" onClick={async () => { if (confirm("Cancel this order?")) { await api(`/orders/${id}/cancel`, { body: {} }); load(); } }}>Cancel order</button>}</div></div>
    <div className="card mt-8 p-6">{cancelled ? <p><span className="pill pill-bad">Cancelled</span> <span className="text-sm text-ink/60">{when(at("CANCELLED") ?? o.createdAt)}</span></p> :
      <ol className="grid grid-cols-2 gap-5 sm:grid-cols-7" aria-label="Order progress">{FLOW.map((st, i) => { const Icon = ICONS[i], done = i <= idx; return (<li key={st} className="relative flex flex-col items-center text-center">
        {i < FLOW.length - 1 && <span className={`absolute left-1/2 top-5 hidden h-0.5 w-full sm:block ${i < idx ? "bg-forest" : "bg-sand"}`} />}
        <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full border-2 ${done ? "border-forest bg-forest text-paper" : "border-sand bg-milk text-ink/35"} ${i === idx ? "ring-4 ring-forest/20" : ""}`}><Icon size={18} /></span>
        <p className={`mt-2 text-xs font-semibold ${done ? "text-ink" : "text-ink/40"}`}>{LABEL[st]}</p>{at(st) && <p className="text-[10px] text-ink/50">{when(at(st))}</p>}</li>); })}</ol>}</div>
    <div className="mt-6 grid gap-6 md:grid-cols-[1fr_300px]">
      <div className="card divide-y divide-sand">{o.items.map((i: any) => <div key={i.id} className="flex items-center gap-4 p-4"><ProductArt art={i.art} name={i.title} className="h-20 w-16 rounded bg-cream" />
        <div className="flex-1 text-sm"><Link href={`/product/${i.slug}`} className="font-medium underline">{i.title}</Link><p className="text-ink/60">{i.variantTitle} · Qty {i.quantity}</p></div><span className="text-sm">{rupees(i.unitPricePaise * i.quantity)}</span></div>)}</div>
      <div className="space-y-4 text-sm"><div className="card p-5"><h2 className="text-lg">Delivery</h2><p className="mt-2 text-ink/70">{o.shippingAddress.fullName}<br />{o.shippingAddress.house}, {o.shippingAddress.street}<br />{o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pincode}</p></div>
        <div className="card space-y-1 p-5"><h2 className="text-lg">Summary</h2>{[["Subtotal", o.totals.subtotalPaise], ["Discount", -o.totals.discountPaise], ["COD fee", o.totals.codFeePaise], ["Shipping", o.totals.shippingPaise]].filter(([, v]) => v !== 0).map(([k, v]: any) => <div key={k} className="flex justify-between"><span>{k}</span><span>{v < 0 ? `−${rupees(-v)}` : rupees(v)}</span></div>)}
          <div className="flex justify-between border-t border-sand pt-2 font-medium"><span>Total</span><span>{rupees(o.totals.totalPaise)}</span></div></div>
        <div className="card p-5"><h2 className="text-lg">Payment</h2><p className="mt-2">{o.paymentMethod} · <span className="pill">{o.paymentStatus}</span></p>
          {o.payments.map((p: any) => <p key={p.paymentId} className="mt-2 text-xs text-ink/60">{p.paymentId} · {p.status} · {p.txnRef ?? "—"} {p.isSimulated && <span className="demo-badge ml-1">Simulated</span>}</p>)}</div></div></div></div>);
}
