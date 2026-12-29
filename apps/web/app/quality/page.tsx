"use client";
import { useState } from "react";
import { API_URL } from "@/lib/api";

type Result = { isDemo?: boolean; status: "NOT_FOUND" | "PENDING" | "RECALLED" | "PUBLISHED"; message?: string; batchNumber?: string; lab?: { name: string }; testedOn?: string;
  results?: { id: string; parameter: string; specification: string; resultValue: string; unit?: string; outcome: string }[] };

export default function Quality() {
  const [batch, setBatch] = useState(""); const [res, setRes] = useState<Result | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(""); setRes(null);
    try {
      const r = await fetch(`${API_URL}/api/v1/quality/verify?batch=${encodeURIComponent(batch.trim())}`);
      setRes(await r.json());
    } catch { setErr("We couldn't reach the verification service. Please try again."); }
    setBusy(false);
  }
  return (
    <div className="section max-w-3xl">
      <h1 className="text-4xl">Parent Trust Centre</h1>
      <p className="mt-3 text-ink/70">Enter the batch number printed on your RICOZ box.</p>
      <form onSubmit={verify} className="mt-6 flex gap-3">
        <input value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="Batch number" aria-label="Batch number" minLength={3} required
          className="flex-1 rounded-full border border-sand bg-white px-5 py-3 outline-none focus:border-forest" />
        <button className="btn btn-primary" disabled={busy}>{busy ? "Checking…" : "Verify"}</button>
      </form>
      {err && <p className="mt-6 text-sm text-red-700">{err}</p>}
      {res && (
        <div className="card mt-8 p-6" aria-live="polite">
          {res.status === "NOT_FOUND" && <p>{res.message}</p>}
          {res.status === "PENDING" && <p>{res.message}</p>}
          {res.status === "RECALLED" && <p>This batch has been recalled. Please contact support.</p>}
          {res.status === "PUBLISHED" && (
            <>
              {res.isDemo && <p className="mb-3 rounded-lg bg-sand px-3 py-2 text-xs">Demonstration record for development. This is not a real laboratory report.</p>}
              <h2 className="text-xl">Batch {res.batchNumber}</h2>
              <p className="text-sm text-ink/60">{res.lab?.name}</p>
              <table className="mt-4 w-full text-sm"><thead><tr className="text-left text-ink/60"><th>Test</th><th>Specification</th><th>Result</th><th>Status</th></tr></thead>
                <tbody>{res.results?.map((t) => (<tr key={t.id} className="border-t border-sand"><td className="py-2">{t.parameter}</td><td>{t.specification}</td><td>{t.resultValue} {t.unit}</td><td>{t.outcome}</td></tr>))}</tbody></table>
            </>
          )}
        </div>
      )}
    </div>
  );
}
