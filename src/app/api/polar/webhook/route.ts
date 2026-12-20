import { validateEvent, WebhookVerificationError } from "@polar-sh/sdk/webhooks";
import { env } from "@/lib/env";
import { applySubscriptionEvent, type PolarSubscriptionData } from "@/lib/subscription-sync";

export const runtime = "nodejs";

export async function POST(req: Request) {
  // Raw body is required for signature verification; never parse before validating.
  const body = await req.text();
  if (body.length > 1_000_000) return new Response("too large", { status: 413 });
  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => (headers[k] = v));

  let event: { type: string; data: unknown };
  try {
    event = validateEvent(body, headers, env().POLAR_WEBHOOK_SECRET) as typeof event;
  } catch (e) {
    if (e instanceof WebhookVerificationError) { console.error("polar_webhook_bad_signature"); return new Response("invalid signature", { status: 403 }); }
    console.error("webhook_validate_error");
    return new Response("bad request", { status: 400 });
  }

  const eventId = headers["webhook-id"];
  if (!eventId) { console.error("polar_webhook_missing_id"); return new Response("missing id", { status: 400 }); }

  console.log("polar_webhook_received", event.type);
  if (event.type.startsWith("subscription.")) {
    try {
      const result = await applySubscriptionEvent(eventId, event.type, event.data as PolarSubscriptionData);
      return Response.json({ ok: true, result });
    } catch (e) {
      console.error("webhook_apply_failed", event.type, e instanceof Error ? e.message.slice(0, 300) : ""); // no payload logged
      return new Response("retry", { status: 500 }); // Polar retries on non-2xx
    }
  }
  return Response.json({ ok: true, result: "ignored" });
}
