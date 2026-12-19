"use client";
import { useState } from "react";

export function Checkout() {
  const [interval, setInterval] = useState<"monthly" | "yearly">("yearly");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);

  async function go() {
    setBusy(true); setErr(null);
    const r = await fetch("/api/billing/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ interval }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { location.href = "/signup?next=/app/settings"; return; }
    if (r.ok && d.url) { location.href = d.url; return; }
    setBusy(false); setErr(d.error ?? "Could not start checkout.");
  }
  return (
    <div>
      <div role="radiogroup" aria-label="Billing period" className="mt-2 inline-flex gap-4 text-sm">
        {(["yearly", "monthly"] as const).map((v) => (
          <label key={v} className="cursor-pointer"><input type="radio" className="mr-1 accent-[var(--color-forest)]" checked={interval === v} onChange={() => setInterval(v)} />{v === "yearly" ? "Yearly" : "Monthly"}</label>
        ))}
      </div>
      <p className="mt-2 text-step-2">{interval === "yearly" ? "€49" : "€5.99"}<span className="text-base text-ink-2"> / {interval === "yearly" ? "year" : "month"}</span></p>
      <p className="text-sm text-ink-2">{interval === "yearly" ? "About €4.08 a month, billed once a year." : "Billed monthly."}</p>
      <button className="btn mt-4" onClick={go} disabled={busy}>{busy ? "Opening checkout…" : "Upgrade to Pro"}</button>
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
    </div>
  );
}
