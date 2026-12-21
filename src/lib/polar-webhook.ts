import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Standard Webhooks signature check for Polar, with no SDK dependency.
 * Polar secrets created on/after 2026-09-08 use the whsec_ part as base64 key material (Standard Webhooks);
 * older ones use the UTF-8 bytes of the whole "whsec_..." string. We accept either, so a reset or old secret both work.
 */
export function verifyPolarSignature(
  body: string,
  headers: { id?: string | null; timestamp?: string | null; signature?: string | null },
  secret: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): boolean {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > 300) return false; // replay window: 5 minutes

  const keys: Buffer[] = [Buffer.from(secret, "utf8")];
  if (secret.startsWith("whsec_")) {
    const decoded = Buffer.from(secret.slice(6), "base64");
    if (decoded.length > 0) keys.unshift(decoded);
  }

  const signed = `${id}.${timestamp}.${body}`;
  const provided = signature.split(" ").map((p) => p.trim()).filter((p) => p.startsWith("v1,")).map((p) => p.slice(3));
  for (const key of keys) {
    const expected = createHmac("sha256", key).update(signed).digest();
    for (const p of provided) {
      const got = Buffer.from(p, "base64");
      if (got.length === expected.length && timingSafeEqual(got, expected)) return true;
    }
  }
  return false;
}

/** Raw webhook payloads are snake_case; map the subscription fields we use. */
export function normalizeSubscription(d: Record<string, any>) {
  return {
    id: String(d.id),
    status: String(d.status),
    customerId: String(d.customer_id ?? d.customer?.id ?? ""),
    productId: String(d.product_id ?? d.product?.id ?? ""),
    currentPeriodEnd: d.current_period_end ?? null,
    cancelAtPeriodEnd: Boolean(d.cancel_at_period_end),
    modifiedAt: d.modified_at ?? null,
    createdAt: d.created_at ?? new Date().toISOString(),
    customer: { externalId: d.customer?.external_id ?? null },
  };
}
