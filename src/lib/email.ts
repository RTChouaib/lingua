import { env } from "./env";

/** Sends via the Resend REST API (no SDK). The code is never logged. */
export async function sendLoginCode(to: string, code: string): Promise<void> {
  if (!/^\d{4,8}$/.test(code)) throw new Error("unexpected code format");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env().RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env().EMAIL_FROM,
      to: [to],
      subject: `${code} is your Lingua login code`,
      text: `Your Lingua login code is ${code}\n\nIt expires in 10 minutes. If you didn't request it, you can ignore this email.`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:420px"><p>Your Lingua login code:</p>
<p style="font-size:30px;letter-spacing:6px;font-weight:600">${code}</p>
<p style="color:#555">It expires in 10 minutes. If you didn't request it, you can ignore this email.</p></div>`,
    }),
  });
  if (!res.ok) {
    // Resend returns { name, message } explaining e.g. an unverified domain; the code and key are never logged.
    const body = (await res.json().catch(() => ({}))) as { name?: string; message?: string };
    console.error("email_send_failed", res.status, body.name ?? "", (body.message ?? "").slice(0, 300));
    throw new Error("email_send_failed");
  }
}
