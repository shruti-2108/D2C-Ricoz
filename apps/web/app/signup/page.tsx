"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import Field, { Shell } from "@/components/Field";
export default function Signup() {
  const { signup } = useAuth(), router = useRouter(), [f, setF] = useState({ fullName: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [err, setErr] = useState<Record<string, string>>({}), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr({}); setMsg("");
    try { await signup(f); router.replace("/account"); }
    catch (x) { if (x instanceof ApiError) { const k = x.code === "EMAIL_TAKEN" ? "email" : x.code === "PHONE_TAKEN" ? "phone" : ""; setErr(k ? { [k]: x.message } : x.fields); setMsg(k ? "" : x.message); } setBusy(false); }
  }
  return (<Shell title="Create your account" sub="Save addresses, track orders and reorder in one tap.">
    <form onSubmit={go} className="space-y-4">
      <Field label="Full name" value={f.fullName} onChange={set("fullName")} error={err.fullName} autoComplete="name" />
      <Field label="Email" type="email" value={f.email} onChange={set("email")} error={err.email} autoComplete="email" />
      <Field label="Mobile number" value={f.phone} onChange={set("phone")} error={err.phone} inputMode="numeric" maxLength={10} autoComplete="tel-national" />
      <Field label="Password" type="password" value={f.password} onChange={set("password")} error={err.password} autoComplete="new-password" />
      <Field label="Confirm password" type="password" value={f.confirmPassword} onChange={set("confirmPassword")} error={err.confirmPassword} autoComplete="new-password" />
      {msg && <p className="err" role="alert">{msg}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Creating…" : "Sign up"}</button></form>
    <p className="mt-5 text-sm">Already registered? <Link href="/login" className="underline">Log in</Link></p></Shell>);
}
