"use client";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import Field, { Shell } from "@/components/Field";
export default function Forgot() {
  const [step, setStep] = useState(1), [email, setEmail] = useState(""), [dev, setDev] = useState(""), [code, setCode] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [err, setErr] = useState<Record<string, string>>({}), [msg, setMsg] = useState("");
  const fail = (x: any) => { if (x instanceof ApiError) { setErr(x.fields); setMsg(x.message); } };
  async function send(e: React.FormEvent) { e.preventDefault(); setMsg(""); try { const r = await api("/auth/forgot-password", { body: { email } }); setDev(r.devCode ?? ""); setStep(2); } catch (x) { fail(x); } }
  async function reset(e: React.FormEvent) { e.preventDefault(); setMsg(""); setErr({}); try { await api("/auth/reset-password", { body: { email, code, password: pw, confirmPassword: pw2 } }); setStep(3); } catch (x) { fail(x); } }
  return (<Shell title="Reset password" sub="Development mode: no email or SMS is sent.">
    {step === 1 && <form onSubmit={send} className="space-y-4"><Field label="Account email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />{msg && <p className="err">{msg}</p>}<button className="btn btn-primary w-full">Get verification code</button></form>}
    {step === 2 && <form onSubmit={reset} className="space-y-4">
      <p className="rounded-lg bg-sand px-3 py-2 text-xs">{dev ? <>DEV MOCK: your verification code is <b>{dev}</b>. Real delivery is not connected.</> : "If this email is registered, a code was generated. (Mock flow: nothing is sent.)"}</p>
      <Field label="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} error={err.code} />
      <Field label="New password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} error={err.password} />
      <Field label="Confirm new password" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} error={err.confirmPassword} />
      {msg && <p className="err" role="alert">{msg}</p>}<button className="btn btn-primary w-full">Set new password</button></form>}
    {step === 3 && <p>Password updated. <Link href="/login" className="underline">Log in</Link></p>}</Shell>);
}
