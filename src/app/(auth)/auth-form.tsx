"use client";
import { Logo } from "@/components/logo";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rawNext = params.get("next") ?? "/app";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/app"; // no open redirects

  async function sendCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await authClient.emailOtp.sendVerificationOtp({ email: email.trim().toLowerCase(), type: "sign-in" });
    setBusy(false);
    if (res.error) { setError(res.error.message ?? "We couldn't send the code. Please try again."); return; }
    setSent(true);
  }

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null);
    const otp = String(new FormData(e.currentTarget).get("code") ?? "").trim();
    const res = await authClient.signIn.emailOtp({ email: email.trim().toLowerCase(), otp });
    setBusy(false);
    if (res.error) { setError("That code is wrong or has expired. Check the email, or request a new code."); return; }
    router.push(next); router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <Logo size={32} className="mb-10 font-serif text-2xl" />
      <h1 className="mb-2 text-step-2 font-semibold">{mode === "signup" ? "Create your account" : "Sign in"}</h1>
      <p className="mb-6 text-sm text-ink-2">No password needed. We'll email you a 6-digit code{mode === "signup" ? "; new addresses get an account automatically" : ""}.</p>

      {!sent ? (
        <form onSubmit={sendCode} className="space-y-4">
          <label className="block text-sm">Email
            <input name="email" type="email" required autoComplete="email" className="field mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4" aria-live="polite">
          <p className="text-sm">We sent a code to <strong>{email}</strong>.</p>
          <label className="block text-sm">6-digit code
            <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required className="field mt-1 text-center text-step-1 tracking-[0.4em]" autoFocus />
          </label>
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
          <button type="button" className="text-sm text-forest underline" onClick={() => { setSent(false); setError(null); }}>Use a different email or resend</button>
        </form>
      )}

      <p className="mt-8 text-xs text-ink-2">By continuing you agree to the <Link className="underline" href="/legal/agb">Terms</Link> and acknowledge the <Link className="underline" href="/legal/datenschutz">Privacy Policy</Link>.</p>
    </main>
  );
}
