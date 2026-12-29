"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, MapPin, Package, User as UserIcon, Plus, LogOut } from "lucide-react";
import { rupees } from "@ricoz/shared";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { LABEL, payPill, statusPill, useGuard, when } from "@/components/useGuard";
import AddressForm from "@/components/AddressForm";
import Field from "@/components/Field";
import ProductArt from "@/components/ProductArt";

const TABS = [["Profile", UserIcon], ["Addresses", MapPin], ["Orders", Package], ["Wishlist", Heart]] as const;
export default function Account() {
  const { user, ready } = useGuard(), { logout, setUser } = useAuth(), { refresh, setOpen } = useCart();
  const [tab, setTab] = useState<string>("Orders");
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [msg, setMsg] = useState(""), [err, setErr] = useState<Record<string, string>>({});
  const [addrs, setAddrs] = useState<any[]>([]), [adding, setAdding] = useState(false), [orders, setOrders] = useState<any[] | null>(null), [wish, setWish] = useState<any[]>([]);
  useEffect(() => { if (user) { setName(user.fullName); setPhone(user.phone); } }, [user]);
  useEffect(() => { if (!ready) return; api("/orders").then((r) => setOrders(r.data)).catch(() => setOrders([])); api("/addresses").then((r) => setAddrs(r.data)).catch(() => {}); api("/wishlist").then((r) => setWish(r.data)).catch(() => {}); }, [ready]);
  if (!ready) return <p className="section">Loading…</p>;
  async function save(e: React.FormEvent) { e.preventDefault(); setMsg(""); setErr({});
    try { setUser((await api("/auth/profile", { method: "PATCH", body: { fullName: name, phone } })).data); setMsg("Profile updated."); } catch (x) { if (x instanceof ApiError) { setErr(x.fields); setMsg(x.message); } } }
  const reorder = async (id: string) => { await api(`/orders/${id}/reorder`, { body: {} }); await refresh(); setOpen(true); };
  const initials = user!.fullName.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const stats: [string, number][] = [["Orders", orders?.length ?? 0], ["Saved addresses", addrs.length], ["Wishlist", wish.length]];
  return (<div>
    <div className="band"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10">
      <div className="flex items-center gap-5"><div className="grid h-16 w-16 place-items-center rounded-full bg-forest font-serif text-2xl text-paper">{initials}</div>
        <div><p className="eyebrow">My account</p><h1 className="text-3xl md:text-4xl">Hello, {user!.fullName.split(" ")[0]}</h1><p className="text-sm text-ink/60">{user!.email}</p></div></div>
      <button className="btn btn-ghost" onClick={logout}><LogOut size={16} />Log out</button></div></div>
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="grid gap-4 sm:grid-cols-3">{stats.map(([k, v]) => <div key={k} className="card p-5"><p className="eyebrow">{k}</p><p className="mt-1 font-serif text-4xl text-forest">{v}</p></div>)}</div>
      <div role="tablist" className="mt-10 flex gap-2 overflow-x-auto pb-1">{TABS.map(([t, Icon]) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-semibold transition ${tab === t ? "border-forest bg-forest text-paper" : "border-sand hover:bg-cream"}`}><Icon size={16} />{t}</button>)}</div>
      <div className="mt-8">
        {tab === "Profile" && <form onSubmit={save} className="card max-w-lg space-y-4 p-7"><h2 className="text-2xl">Your details</h2><Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={err.fullName} />
          <Field label="Email" value={user!.email} disabled /><Field label="Mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} error={err.phone} maxLength={10} />
          {msg && <p className="text-sm font-medium text-forest" role="status">{msg}</p>}<button className="btn btn-primary">Save changes</button></form>}
        {tab === "Addresses" && <div className="space-y-5"><div className="grid gap-4 md:grid-cols-2">{addrs.map((a) => <div key={a._id} className="card p-6 text-sm"><div className="flex items-center justify-between"><p className="flex items-center gap-2 font-semibold"><MapPin size={16} className="text-forest" />{a.label ?? "Address"}</p>{a.isDefault && <span className="pill pill-ok">Default</span>}</div>
          <p className="mt-3 font-medium">{a.fullName}</p><p className="mt-1 text-ink/65">{a.house}, {a.street}{a.landmark ? `, ${a.landmark}` : ""}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
          <div className="mt-4 flex gap-4 text-xs font-semibold text-forest">{!a.isDefault && <button className="underline" onClick={async () => { await api(`/addresses/${a._id}`, { method: "PATCH", body: { isDefault: true } }); setAddrs((await api("/addresses")).data); }}>Make default</button>}
            <button className="underline" onClick={async () => { await api(`/addresses/${a._id}`, { method: "DELETE" }); setAddrs((await api("/addresses")).data); }}>Delete</button></div></div>)}
          {addrs.length === 0 && !adding && <div className="card col-span-full p-10 text-center text-ink/60">No saved addresses yet.</div>}</div>
          {adding ? <div className="card p-7"><h2 className="mb-4 text-2xl">New address</h2><AddressForm onSaved={async () => { setAdding(false); setAddrs((await api("/addresses")).data); }} onCancel={() => setAdding(false)} /></div> : <button className="btn btn-ghost" onClick={() => setAdding(true)}><Plus size={16} />Add new address</button>}</div>}
        {tab === "Orders" && (orders === null ? <p>Loading…</p> : orders.length === 0 ? <div className="card p-12 text-center"><Package className="mx-auto text-sage" size={36} /><p className="mt-3 text-lg">No orders yet</p><Link href="/shop" className="btn btn-primary mt-5">Start shopping</Link></div> :
          <div className="space-y-4">{orders.map((o) => <div key={o.id} className="card flex flex-wrap items-center gap-5 p-5 transition hover:shadow-md">
            <div className="flex -space-x-4">{o.items.slice(0, 3).map((i: any) => <ProductArt key={i.id} art={i.art} name={i.title} className="h-20 w-16 rounded-xl bg-cream p-1 ring-2 ring-milk" />)}</div>
            <div className="min-w-[200px] flex-1"><p className="font-semibold">{o.publicId}</p><p className="text-sm text-ink/60">{when(o.createdAt)} · {o.items.length} item{o.items.length > 1 ? "s" : ""} · <b className="text-ink">{rupees(o.totals.totalPaise)}</b></p>
              <p className="mt-2 flex flex-wrap gap-2"><span className={statusPill(o.status)}>{LABEL[o.status]}</span><span className={payPill(o.paymentStatus)}>{o.paymentMethod} · payment {o.paymentStatus.toLowerCase()}</span></p></div>
            <div className="flex gap-2"><Link className="btn btn-primary !px-5 !py-2.5" href={`/order/${o.publicId}`}>Track</Link><button className="btn btn-ghost !px-5 !py-2.5" onClick={() => reorder(o.publicId)}>Reorder</button></div></div>)}</div>)}
        {tab === "Wishlist" && (wish.length === 0 ? <div className="card p-12 text-center"><Heart className="mx-auto text-sage" size={36} /><p className="mt-3 text-lg">Your wishlist is empty</p></div> :
          <div className="grid gap-4 sm:grid-cols-3">{wish.map((p) => <div key={p.id} className="card p-5"><Link href={`/product/${p.slug}`}><div className="grid place-items-center rounded-xl bg-cream py-4"><ProductArt art={p.art} name={p.title} className="w-1/2" /></div><p className="mt-3 font-medium">{p.title}</p></Link><p className="text-sm text-ink/60">From {rupees(p.fromPricePaise)}</p>
            <button className="mt-2 text-xs font-semibold text-forest underline" onClick={async () => { await api(`/wishlist/${p.id}`, { method: "DELETE" }); setWish((w) => w.filter((x) => x.id !== p.id)); }}>Remove</button></div>)}</div>)}
      </div></div></div>);
}
