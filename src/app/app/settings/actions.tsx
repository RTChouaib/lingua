"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function SettingsActions({ pro }: { pro: boolean }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function portal() {
    const r = await fetch("/api/billing/portal", { method: "POST" }); const d = await r.json().catch(() => ({}));
    if (r.ok && d.url) location.href = d.url; else setErr(d.error ?? "Could not open billing.");
  }
  async function del() {
    const res = await authClient.deleteUser();
    if (res.error) { setErr("For security, please sign out, sign in again with a fresh code, and then delete your account."); return; }
    router.push("/");
  }
  return (
    <div className="mt-3 space-y-8">
      {pro ? <button className="btn btn-quiet" onClick={portal}>Manage billing and cancellation</button>
        : <Link href="/pricing" className="btn">Upgrade to Pro</Link>}
      <div className="border-t border-rule pt-6">
        <h2 className="font-semibold">Delete account</h2>
        <p className="text-sm text-ink-2">Permanently removes your articles, lessons, answers and vocabulary. Cancel Pro first in billing to stop future charges.</p>
        {!confirming ? <button className="mt-3 text-sm text-bad underline" onClick={() => setConfirming(true)}>Delete my account…</button> : (
          <div className="mt-3 space-y-2">
            <p className="text-sm">This cannot be undone.</p>
            <button className="btn" style={{ background: "var(--color-bad)", borderColor: "var(--color-bad)" }} onClick={del}>Delete permanently</button>
          </div>
        )}
      </div>
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
    </div>
  );
}
