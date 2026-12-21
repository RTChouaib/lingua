import { env } from "@/lib/env";
import { applySubscriptionEvent } from "@/lib/subscription-sync";
import { normalizeSubscription, verifyPolarSignature } from "@/lib/polar-webhook";

export const runtime = "nodejs";

export async function POST(req: Request) {
  // Raw body is required for signature verification; never parse before validating.
  const body = await req.text();
  if (body.length > 1_000_000) return new Response("too large", { status: 413 });

  const eventId = req.headers.get("webhook-id");
  const ok = verifyPolarSignature(body, {
    id: eventId, timestamp: req.headers.get("webhook-timestamp"), signature: req.headers.get("webhook-signature"),
  }, env().POLAR_WEBHOOK_SECRET);
  if (!ok || !eventId) {
    console.error("polar_webhook_bad_signature");
    return new Response("invalid signature", { status: 403 });
  }

  let event: { type?: string; data?: Record<string, unknown> };
  try { event = JSON.parse(body); } catch { return new Response("bad request", { status: 400 }); }
  const type = String(event.type ?? "");
  console.log("polar_webhook_received", type);

  if (type.startsWith("subscription.") && event.data) {
    try {
      const result = await applySubscriptionEvent(eventId, type, normalizeSubscription(event.data));
      return Response.json({ ok: true, result });
    } catch (e) {
      console.error("webhook_apply_failed", type, e instanceof Error ? e.message.slice(0, 300) : "");
      return new Response("retry", { status: 500 }); // Polar retries on non-2xx
    }
  }
  return Response.json({ ok: true, result: "ignored" });
}
