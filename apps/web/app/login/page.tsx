"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import Field, { Shell } from "@/components/Field";
export default function Login() {
  const { login } = useAuth(), router = useRouter(), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await login(email, pw); const n = new URLSearchParams(location.search).get("next"); router.replace(n && n.startsWith("/") && !n.startsWith("//") ? n : "/account"); }
    catch (x) { setErr(x instanceof ApiError ? x.message : "Login failed."); setBusy(false); }
  }
  return (<Shell title="Welcome back" sub="Log in to see your orders and check out faster.">
    <form onSubmit={go} className="space-y-4"><Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      <Field label="Password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button></form>
    <div className="mt-5 flex justify-between text-sm"><Link href="/forgot-password" className="underline">Forgot password?</Link><Link href="/signup" className="underline">Create account</Link></div></Shell>);
}
