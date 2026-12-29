"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { rupees } from "@ricoz/shared";
import { api, ApiError } from "@/lib/api";
import { Smartphone, QrCode, CreditCard } from "lucide-react";
import { useGuard } from "@/components/useGuard";
import Stepper from "@/components/Stepper";

type Phase = "choose" | "processing" | "success" | "failure" | "cancelled";
const APPS = [["GPAY", "Google Pay"], ["PHONEPE", "PhonePe"], ["PAYTM", "Paytm"]] as const;
// Decorative pattern only. It is NOT a scannable UPI code and encodes nothing.
const QR = Array.from({ length: 21 * 21 }, (_, i) => ((i * 7 + Math.floor(i / 21) * 13) % 5 < 2));

export default function Pay({ params }: { params: { publicId: string } }) {
  const { ready } = useGuard(), id = params.publicId;
  const [order, setOrder] = useState<any>(null), [cfg, setCfg] = useState<any>(null), [phase, setPhase] = useState<Phase>("choose"), [app, setApp] = useState<string>("GPAY");
  const [outcome, setOutcome] = useState<"success" | "failure">("success"), [res, setRes] = useState<any>(null), [msg, setMsg] = useState("");
  const key = useRef("");
  const fresh = () => { key.current = crypto.randomUUID(); };
  useEffect(() => { fresh(); }, []);
  useEffect(() => { if (ready) { api(`/orders/${id}`).then((r) => setOrder(r.data)).catch((e) => setMsg(e.message)); api("/payments/config").then(setCfg).catch(() => {}); } }, [ready, id]);
  if (!ready || !order) return <p className="section">{msg || "Loading…"}</p>;
  if (order.paymentStatus === "SUCCESS" && phase === "choose") return <div className="section"><p>This order is already paid.</p><Link className="btn btn-primary mt-4" href={`/order/${id}`}>View order</Link></div>;

  async function pay() {
    setPhase("processing"); setMsg("");
    await new Promise((r) => setTimeout(r, 2200)); // processing animation
    try { const r = await api(`/payments/${id}/attempt`, { body: { method: order.paymentMethod, app: order.paymentMethod === "UPI" ? app : undefined, outcome, idempotencyKey: key.current } });
      setRes(r.data); fresh(); setPhase(r.data.status === "SUCCESS" ? "success" : "failure"); }
    catch (e) { setMsg(e instanceof ApiError ? e.message : "Payment failed."); setPhase("failure"); }
  }
  async function cancel() { try { await api(`/payments/${id}/cancel`, { body: {} }); } catch {} setPhase("cancelled"); }

  const Icon = order.paymentMethod === "QR" ? QrCode : order.paymentMethod === "CARD" ? CreditCard : Smartphone;
  return (<div className="mx-auto max-w-lg px-5 py-10"><div className="mb-8 flex justify-center"><Stepper current={2} /></div>
    <div className="rounded-xl bg-[#E8D89C] px-4 py-3 text-sm font-medium text-[#3a3520]" role="note">SIMULATED PAYMENT. No real money is charged and no card details are collected.</div>
    <div className="mt-8 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-forest text-paper"><Icon size={26} /></span><p className="eyebrow mt-4">Amount to pay</p><h1 className="text-5xl">{rupees(order.totals.totalPaise)}</h1><p className="mt-1 text-sm text-ink/60">Order {order.publicId} · {order.paymentMethod === "CARD" ? "Card" : order.paymentMethod === "QR" ? "QR code" : "UPI"}</p></div>
    <div className="card mt-8 p-7 shadow-md">
      {phase === "choose" && <div className="space-y-5">
        {order.paymentMethod === "UPI" && <div className="grid gap-2">{APPS.map(([k, n]) => <label key={k} className={`card flex cursor-pointer items-center gap-3 p-3 text-sm ${app === k ? "border-forest ring-1 ring-forest" : ""}`}><input type="radio" checked={app === k} onChange={() => setApp(k)} />{n}<span className="demo-badge ml-auto">Demo</span></label>)}</div>}
        {order.paymentMethod === "QR" && <div className="text-center"><svg viewBox="0 0 21 21" className="mx-auto w-48 rounded bg-white p-2" role="img" aria-label="Demo QR placeholder, not scannable">{QR.map((on, i) => on && <rect key={i} x={i % 21} y={Math.floor(i / 21)} width="1" height="1" fill="#252A25" />)}</svg><p className="mt-2 text-xs"><span className="demo-badge">Demo QR</span> Not scannable. Click below to simulate verification.</p></div>}
        {order.paymentMethod === "CARD" && <div className="rounded-xl bg-forest p-5 text-paper"><p className="text-xs opacity-70">DEMO CARD</p><p className="mt-6 font-mono tracking-widest">•••• •••• •••• 0000</p><p className="mt-4 text-xs opacity-70">No real card number or CVV is requested or stored.</p></div>}
        {cfg?.testMode && <fieldset className="rounded-lg border border-dashed border-sage p-3 text-sm"><legend className="px-1 text-xs uppercase tracking-wider text-ink/60">Test mode</legend>
          <label className="mr-4"><input type="radio" checked={outcome === "success"} onChange={() => setOutcome("success")} /> Simulate success</label><label><input type="radio" checked={outcome === "failure"} onChange={() => setOutcome("failure")} /> Simulate failure</label></fieldset>}
        {cfg && !cfg.enabled && <p className="err">Simulated payments are disabled in this environment.</p>}
        <div className="flex gap-2"><button className="btn btn-primary flex-1" onClick={pay} disabled={cfg && !cfg.enabled}>{order.paymentMethod === "QR" ? "I have paid (simulate)" : `Pay ${rupees(order.totals.totalPaise)}`}</button><button className="btn btn-ghost" onClick={cancel}>Cancel</button></div></div>}
      {phase === "processing" && <div className="py-10 text-center" role="status" aria-live="polite"><div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-sand border-t-forest" /><p className="mt-5">Processing simulated payment…</p></div>}
      {phase === "success" && <div className="py-6 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-forest text-2xl text-paper">✓</div><h2 className="mt-4 text-2xl">Payment successful (simulated)</h2><p className="mt-1 text-sm text-ink/60">Ref {res?.txnRef}. No money moved.</p><Link className="btn btn-primary mt-6" href={`/order/${id}?placed=1`}>View order</Link></div>}
      {phase === "failure" && <div className="py-6 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-700 text-2xl text-paper">!</div><h2 className="mt-4 text-2xl">Payment failed</h2><p className="mt-1 text-sm text-ink/60">{msg || res?.failureReason || "Please try again."}</p><div className="mt-6 flex justify-center gap-2"><button className="btn btn-primary" onClick={() => { setPhase("choose"); setOutcome("success"); }}>Retry payment</button><Link className="btn btn-ghost" href={`/order/${id}`}>View order</Link></div></div>}
      {phase === "cancelled" && <div className="py-6 text-center"><h2 className="text-2xl">Payment cancelled</h2><p className="mt-1 text-sm text-ink/60">Your order is saved. You can pay later from your order page or cancel it there.</p><div className="mt-6 flex justify-center gap-2"><button className="btn btn-primary" onClick={() => setPhase("choose")}>Try again</button><Link className="btn btn-ghost" href={`/order/${id}`}>View order</Link></div></div>}
    </div></div>);
}
