"use client";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import Field from "./Field";
const blank = { label: "Home", fullName: "", phone: "", house: "", street: "", landmark: "", city: "", state: "", pincode: "" };
export default function AddressForm({ onSaved, onCancel }: { onSaved: (a: any) => void; onCancel?: () => void }) {
  const [f, setF] = useState(blank), [err, setErr] = useState<Record<string, string>>({}), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr({}); setMsg("");
    try { const body: any = { ...f }; if (!body.landmark) delete body.landmark; onSaved((await api("/addresses", { body })).data); setF(blank); }
    catch (x) { if (x instanceof ApiError) { setErr(x.fields); setMsg(x.message); } }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label="Full name" value={f.fullName} onChange={set("fullName")} error={err.fullName} autoComplete="name" />
      <Field label="Mobile number" value={f.phone} onChange={set("phone")} error={err.phone} inputMode="numeric" maxLength={10} autoComplete="tel-national" />
      <Field label="House / flat number" value={f.house} onChange={set("house")} error={err.house} />
      <Field label="Street / locality" value={f.street} onChange={set("street")} error={err.street} />
      <Field label="Landmark (optional)" value={f.landmark} onChange={set("landmark")} error={err.landmark} />
      <Field label="Pincode" value={f.pincode} onChange={set("pincode")} error={err.pincode} inputMode="numeric" maxLength={6} autoComplete="postal-code" />
      <Field label="City" value={f.city} onChange={set("city")} error={err.city} />
      <Field label="State" value={f.state} onChange={set("state")} error={err.state} />
      {msg && <p className="err sm:col-span-2" role="alert">{msg}</p>}
      <div className="flex gap-2 sm:col-span-2"><button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save address"}</button>{onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}</div>
    </form>
  );
}
