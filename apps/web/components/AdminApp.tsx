"use client";
// Admin console. Every number comes from authenticated Express APIs backed by MongoDB. Separate cookie and role from customers.
import { useEffect, useState } from "react";
import { rupees } from "@ricoz/shared";
import { api, ApiError } from "@/lib/api";
import { LABEL, when } from "./useGuard";
import Field from "./Field";

const TABS = ["Dashboard", "Customers", "Products", "Orders", "Payments", "Inventory"] as const;
const STATUSES = Object.keys(LABEL);
const Sim = ({ s }: { s: boolean }) => (s ? <span className="demo-badge">Simulated</span> : <span className="pill">Real/COD</span>);
const Table = ({ head, rows }: { head: string[]; rows: (React.ReactNode)[][] }) => (
  <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs uppercase tracking-wider text-ink/50"><tr>{head.map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-sand">{r.map((c, j) => <td key={j} className="p-3 align-top">{c}</td>)}</tr>)}{rows.length === 0 && <tr><td className="p-4 text-ink/50" colSpan={head.length}>Nothing to show yet.</td></tr>}</tbody></table></div>);

export default function AdminApp() {
  const [me, setMe] = useState<any>(null), [ready, setReady] = useState(false), [tab, setTab] = useState<(typeof TABS)[number]>("Dashboard");
  useEffect(() => { api("/admin/auth/me").then((r) => setMe(r.data)).catch(() => {}).finally(() => setReady(true)); }, []);
  if (!ready) return <p className="section">Loading…</p>;
  if (!me) return <AdminLogin onDone={setMe} />;
  return (<div className="mx-auto max-w-6xl px-5 py-8"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-ink/50">Admin · {me.role}</p><h1 className="text-3xl">RICOZ console</h1></div>
    <button className="btn btn-ghost" onClick={async () => { await api("/admin/auth/logout", { body: {} }); setMe(null); }}>Log out</button></div>
    <div role="tablist" className="mt-6 flex gap-2 overflow-x-auto">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full border px-5 py-2 text-sm ${tab === t ? "border-forest bg-forest text-paper" : "border-sand"}`}>{t}</button>)}</div>
    <div className="mt-8">{tab === "Dashboard" ? <Dashboard /> : tab === "Customers" ? <Customers /> : tab === "Products" ? <Products /> : tab === "Orders" ? <Orders /> : tab === "Payments" ? <Payments /> : <Inventory />}</div></div>);
}

function AdminLogin({ onDone }: { onDone: (u: any) => void }) {
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState("");
  return (<div className="mx-auto max-w-sm px-5 py-20"><h1 className="text-3xl">Admin sign in</h1><form className="card mt-6 space-y-4 p-6" onSubmit={async (e) => { e.preventDefault(); setErr(""); try { onDone((await api("/admin/auth/login", { body: { email, password: pw } })).data); } catch (x) { setErr(x instanceof ApiError ? x.message : "Failed"); } }}>
    <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /><Field label="Password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} required />{err && <p className="err" role="alert">{err}</p>}<button className="btn btn-primary w-full">Sign in</button></form></div>);
}

function useLoad<T>(path: string, deps: any[] = []) {
  const [d, setD] = useState<T | null>(null), [err, setErr] = useState("");
  const load = () => api<T>(path).then(setD).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [path, ...deps]);
  return { d, err, reload: load };
}

function Dashboard() {
  const { d, err } = useLoad<{ data: any }>("/admin/dashboard");
  if (err) return <p className="err">{err}</p>; if (!d) return <p>Loading…</p>;
  const x = d.data, max = Math.max(1, ...x.salesByDay.map((s: any) => s.totalPaise));
  return (<div className="space-y-8"><div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">{[["Customers", x.customers], ["Products", x.products], ["Orders", x.orders], ["Pending orders", x.pendingOrders], ["Total sales", rupees(x.salesPaise)]].map(([k, v]) => <div key={k as string} className="card p-4"><p className="text-xs text-ink/50">{k}</p><p className="mt-1 font-serif text-2xl">{v}</p></div>)}</div>
    <div className="card p-5"><h2 className="text-lg">Sales, last 14 days</h2><svg viewBox="0 0 400 120" className="mt-3 w-full" role="img" aria-label="Sales by day">{x.salesByDay.map((s: any, i: number) => { const h = (s.totalPaise / max) * 90, w = 400 / Math.max(14, x.salesByDay.length); return <g key={s.date}><rect x={i * w + 4} y={100 - h} width={w - 8} height={h} rx="3" fill="#234C3A"><title>{s.date}: {rupees(s.totalPaise)} ({s.orders} orders)</title></rect></g>; })}<line x1="0" y1="100" x2="400" y2="100" stroke="#E8E1D4" /></svg>{x.salesByDay.length === 0 && <p className="text-sm text-ink/50">No orders in this period.</p>}</div>
    <div className="grid gap-6 lg:grid-cols-2"><div><h2 className="mb-2 text-lg">Recent orders</h2><Table head={["Order", "Customer", "Total", "Status"]} rows={x.recentOrders.map((o: any) => [o.publicId, o.customerId?.fullName, rupees(o.totalPaise), LABEL[o.status]])} /></div>
      <div><h2 className="mb-2 text-lg">Recent registrations</h2><Table head={["Name", "Email", "Joined"]} rows={x.recentCustomers.map((c: any) => [c.fullName, c.email, when(c.createdAt)])} /></div></div>
    <div><h2 className="mb-2 text-lg">Payment summary</h2><Table head={["Method", "Status", "Kind", "Count", "Amount"]} rows={x.paymentSummary.map((p: any) => [p.method, p.status, <Sim key="s" s={p.isSimulated} />, p.count, rupees(p.amountPaise)])} /></div></div>);
}

function Customers() {
  const [q, setQ] = useState(""), [sel, setSel] = useState<string | null>(null);
  const { d } = useLoad<{ data: any[]; total: number }>(`/admin/customers?q=${encodeURIComponent(q)}`, [q]), det = useLoad<any>(sel ? `/admin/customers/${sel}` : "/admin/auth/me", [sel]);
  return (<div className="space-y-4"><input className="input max-w-sm" placeholder="Search name, email or mobile" value={q} onChange={(e) => setQ(e.target.value)} />
    <Table head={["Name", "Email", "Mobile", "Registered", "Status", ""]} rows={(d?.data ?? []).map((c) => [c.fullName, c.email, c.phone, when(c.createdAt), c.isBlocked ? "Blocked" : "Active", <button key="v" className="underline" onClick={() => setSel(c._id)}>View</button>])} />
    {sel && det.d?.data?.email && <div className="card p-5"><div className="flex justify-between"><h2 className="text-lg">{det.d.data.fullName}</h2><button className="text-sm underline" onClick={() => setSel(null)}>Close</button></div>
      <p className="text-sm text-ink/70">{det.d.data.email} · {det.d.data.phone} · joined {when(det.d.data.createdAt)}</p>
      <div className="mt-4"><Table head={["Order", "Placed", "Total", "Status", "Payment"]} rows={(det.d.orders ?? []).map((o: any) => [o.publicId, when(o.createdAt), rupees(o.totalPaise), LABEL[o.status], `${o.paymentMethod} · ${o.paymentStatus}`])} /></div></div>}</div>);
}

function Orders() {
  const [status, setStatus] = useState(""), [q, setQ] = useState(""), [sel, setSel] = useState<string | null>(null), [msg, setMsg] = useState("");
  const { d, reload } = useLoad<{ data: any[] }>(`/admin/orders?status=${status}&q=${encodeURIComponent(q)}`, [status, q]);
  const det = useLoad<any>(sel ? `/admin/orders/${sel}` : "/admin/auth/me", [sel]);
  const act = async (fn: () => Promise<any>) => { setMsg(""); try { await fn(); await det.reload(); await reload(); } catch (e: any) { setMsg(e.message); } };
  const o = sel ? det.d?.data : null;
  return (<div className="space-y-4"><div className="flex flex-wrap gap-3"><input className="input max-w-xs" placeholder="Search order ID" value={q} onChange={(e) => setQ(e.target.value)} />
    <select className="input max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select></div>
    <Table head={["Order", "Customer", "Total", "Status", "Payment", ""]} rows={(d?.data ?? []).map((r) => [r.publicId, r.customer?.fullName, rupees(r.totalPaise), LABEL[r.status], `${r.paymentMethod} · ${r.paymentStatus}`, <button key="v" className="underline" onClick={() => setSel(r.publicId)}>Open</button>])} />
    {o?.publicId && <div className="card space-y-4 p-5"><div className="flex justify-between"><h2 className="text-lg">{o.publicId}</h2><button className="text-sm underline" onClick={() => setSel(null)}>Close</button></div>
      <p className="text-sm text-ink/70">{o.customer?.fullName} · {o.customer?.email} · {o.customer?.phone}<br />{o.shippingAddress.house}, {o.shippingAddress.street}, {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pincode}</p>
      <ul className="text-sm">{o.items.map((i: any) => <li key={i.id}>{i.title} · {i.variantTitle} × {i.quantity} · {rupees(i.unitPricePaise * i.quantity)}</li>)}</ul>
      <p className="text-sm">Total {rupees(o.totals.totalPaise)} · {o.paymentMethod} · {o.paymentStatus}{o.payments.map((p: any) => <span key={p.paymentId} className="ml-2"><Sim s={p.isSimulated} /></span>)}</p>
      <div className="flex flex-wrap gap-2"><select className="input max-w-[220px]" defaultValue="" onChange={(e) => e.target.value && act(() => api(`/admin/orders/${o.publicId}/status`, { method: "PATCH", body: { status: e.target.value } }))}><option value="">Update status…</option>{STATUSES.filter((s) => s !== "CANCELLED").map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select>
        <button className="btn btn-ghost" onClick={() => confirm("Cancel this order and restock?") && act(() => api(`/admin/orders/${o.publicId}/status`, { method: "PATCH", body: { status: "CANCELLED", note: "Cancelled by admin" } }))}>Cancel order</button></div>
      {msg && <p className="err" role="alert">{msg}</p>}
      {det.d.refunds?.length > 0 && <Table head={["Refund", "Amount", "Status", "Kind", ""]} rows={det.d.refunds.map((r: any) => [r._id.slice(-6), rupees(r.amountPaise), r.status, <Sim key="s" s={r.isSimulated} />, r.status === "REQUESTED" ? <span key="a" className="flex gap-3"><button className="underline" onClick={() => act(() => api(`/admin/refunds/${r._id}`, { method: "PATCH", body: { status: "COMPLETED" } }))}>Mark completed</button><button className="underline" onClick={() => act(() => api(`/admin/refunds/${r._id}`, { method: "PATCH", body: { status: "REJECTED" } }))}>Reject</button></span> : ""])} />}</div>}</div>);
}

function Payments() {
  const [status, setStatus] = useState(""), { d } = useLoad<{ data: any[] }>(`/admin/payments?status=${status}`, [status]);
  return (<div className="space-y-4"><p className="text-sm text-ink/60">Simulated payments move no money. They are labelled so they can never be mistaken for real revenue.</p>
    <select className="input max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{["PENDING", "SUCCESS", "FAILED", "CANCELLED", "REFUNDED"].map((s) => <option key={s}>{s}</option>)}</select>
    <Table head={["Payment ID", "Order", "Customer", "Method", "Amount", "Status", "Txn ref", "Date", "Kind"]} rows={(d?.data ?? []).map((p) => [p.paymentId, p.orderId, p.customerName, p.method, rupees(p.amountPaise), p.status, p.txnRef ?? "—", when(p.createdAt), <Sim key="s" s={p.isSimulated} />])} /></div>);
}

function Inventory() {
  const { d, reload } = useLoad<{ data: any[] }>("/admin/inventory"), b = useLoad<{ data: any[] }>("/admin/batches");
  const [f, setF] = useState({ variantId: "", batchId: "", delta: "", reason: "" }), [nb, setNb] = useState({ batchNumber: "", mfdDate: "", expiryDate: "" }), [msg, setMsg] = useState("");
  const run = async (fn: () => Promise<any>) => { setMsg(""); try { await fn(); await reload(); await b.reload(); setMsg("Saved."); } catch (e: any) { setMsg(e.message); } };
  return (<div className="space-y-6"><Table head={["Product", "Pack", "On hand", "Batches", ""]} rows={(d?.data ?? []).map((r) => [r.product, r.variant, r.onHand, r.batches.map((x: any) => `${x.batchNumber}: ${x.onHand}`).join(", ") || "—", r.low ? <span key="l" className="pill" style={{ background: "#E8D89C" }}>Low stock</span> : ""])} />
    <div className="grid gap-6 md:grid-cols-2"><form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); run(() => api("/admin/inventory/adjust", { body: { ...f, delta: Number(f.delta) } })); }}><h2 className="text-lg">Adjust stock</h2>
      <select className="input" value={f.variantId} onChange={(e) => setF({ ...f, variantId: e.target.value })} required><option value="">Product pack…</option>{(d?.data ?? []).map((r) => <option key={r.variantId} value={r.variantId}>{r.product} · {r.variant}</option>)}</select>
      <select className="input" value={f.batchId} onChange={(e) => setF({ ...f, batchId: e.target.value })} required><option value="">Batch…</option>{(b.d?.data ?? []).map((x: any) => <option key={x._id} value={x._id}>{x.batchNumber}</option>)}</select>
      <input className="input" placeholder="Change (e.g. 50 or -5)" value={f.delta} onChange={(e) => setF({ ...f, delta: e.target.value })} required /><input className="input" placeholder="Reason" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} required /><button className="btn btn-primary">Apply</button></form>
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); run(() => api("/admin/batches", { body: nb })); }}><h2 className="text-lg">New batch</h2>
        <input className="input" placeholder="Batch number" value={nb.batchNumber} onChange={(e) => setNb({ ...nb, batchNumber: e.target.value })} required /><label className="block text-xs text-ink/60">Manufactured<input type="date" className="input mt-1" value={nb.mfdDate} onChange={(e) => setNb({ ...nb, mfdDate: e.target.value })} required /></label>
        <label className="block text-xs text-ink/60">Expiry<input type="date" className="input mt-1" value={nb.expiryDate} onChange={(e) => setNb({ ...nb, expiryDate: e.target.value })} required /></label><button className="btn btn-primary">Create batch</button></form></div>
    {msg && <p className="text-sm" role="status">{msg}</p>}</div>);
}

function Products() {
  const { d, reload } = useLoad<{ data: any[] }>("/admin/products"), cats = useLoad<{ data: any[] }>("/admin/categories"), [msg, setMsg] = useState("");
  const [n, setN] = useState({ title: "", slug: "", sku: "", categoryId: "", variantTitle: "", price: "", image: "" });
  const run = async (fn: () => Promise<any>) => { setMsg(""); try { await fn(); await reload(); } catch (e: any) { setMsg(e.message); } };
  const price = (p: any, v: any, val: string) => run(() => api(`/admin/products/${p._id}`, { method: "PATCH", body: { variants: p.variants.map((x: any) => ({ _id: String(x._id), sku: x.sku, title: x.title, sachetCount: x.sachetCount ?? 0, pricePaise: x._id === v._id ? Math.round(Number(val) * 100) : x.pricePaise, isActive: x.isActive })) } }));
  return (<div className="space-y-6">{msg && <p className="err" role="alert">{msg}</p>}
    <Table head={["Product", "Active", "Variants and prices (₹)", ""]} rows={(d?.data ?? []).map((p) => [<div key="t"><b>{p.title}</b><br /><span className="text-xs text-ink/50">{p.slug}</span></div>,
      <button key="a" className="underline" onClick={() => run(() => api(`/admin/products/${p._id}`, { method: "PATCH", body: { isActive: !p.isActive } }))}>{p.isActive ? "Published" : "Draft"}</button>,
      <div key="v" className="space-y-1">{p.variants.map((v: any) => <div key={v._id} className="flex items-center gap-2"><span className="w-24 text-xs">{v.title}</span><input className="input w-28 py-1" defaultValue={v.pricePaise / 100} onBlur={(e) => Number(e.target.value) * 100 !== v.pricePaise && price(p, v, e.target.value)} aria-label={`Price for ${v.title}`} /></div>)}</div>,
      <button key="d" className="underline" onClick={() => confirm("Archive this product?") && run(() => api(`/admin/products/${p._id}`, { method: "DELETE" }))}>Archive</button>])} />
    <form className="card grid gap-3 p-5 md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); run(() => api("/admin/products", { body: { title: n.title, slug: n.slug, sku: n.sku, categoryId: n.categoryId || undefined, isActive: false, images: n.image ? [{ url: n.image, alt: n.title }] : [], variants: [{ sku: n.sku + "-1", title: n.variantTitle, pricePaise: Math.round(Number(n.price) * 100) }] } })); }}>
      <h2 className="text-lg md:col-span-3">Add product (saved as draft)</h2>
      {([["title", "Title"], ["slug", "Slug (a-z, 0-9, -)"], ["sku", "SKU"], ["variantTitle", "Pack label (e.g. 200 g)"], ["price", "Price ₹"], ["image", "Image URL (optional)"]] as const).map(([k, l]) => <input key={k} className="input" placeholder={l} value={(n as any)[k]} onChange={(e) => setN({ ...n, [k]: e.target.value })} required={k !== "image"} />)}
      <select className="input" value={n.categoryId} onChange={(e) => setN({ ...n, categoryId: e.target.value })}><option value="">Category…</option>{(cats.d?.data ?? []).map((c: any) => <option key={c._id} value={c._id}>{c.name}</option>)}</select><button className="btn btn-primary md:col-span-3 md:w-fit">Create draft</button></form></div>);
}
