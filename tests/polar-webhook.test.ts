import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { normalizeSubscription, verifyPolarSignature } from "../src/lib/polar-webhook.ts";

const secret = "whsec_dW5pdC10ZXN0LW9ubHktbm90LWEtcmVhbC1zZWNyZXQh";
const now = 1_800_000_000;
const body = '{"type":"subscription.created","data":{"id":"s1"}}';
const sign = (key: Buffer, id: string, ts: number, b: string) => "v1," + createHmac("sha256", key).update(`${id}.${ts}.${b}`).digest("base64");

test("accepts Standard Webhooks signature (base64-decoded key)", () => {
  const sig = sign(Buffer.from(secret.slice(6), "base64"), "evt_1", now, body);
  assert.equal(verifyPolarSignature(body, { id: "evt_1", timestamp: String(now), signature: sig }, secret, now), true);
});
test("accepts legacy signature (utf8 key of whole secret)", () => {
  const sig = sign(Buffer.from(secret, "utf8"), "evt_1", now, body);
  assert.equal(verifyPolarSignature(body, { id: "evt_1", timestamp: String(now), signature: sig }, secret, now), true);
});
test("accepts one valid signature among several", () => {
  const good = sign(Buffer.from(secret.slice(6), "base64"), "evt_1", now, body);
  assert.equal(verifyPolarSignature(body, { id: "evt_1", timestamp: String(now), signature: `v1,AAAA ${good}` }, secret, now), true);
});
test("rejects wrong secret, tampered body, bad/missing headers and stale timestamps", () => {
  const sig = sign(Buffer.from(secret.slice(6), "base64"), "evt_1", now, body);
  const h = { id: "evt_1", timestamp: String(now), signature: sig };
  assert.equal(verifyPolarSignature(body, h, "whsec_" + Buffer.from("other").toString("base64"), now), false);
  assert.equal(verifyPolarSignature(body + " ", h, secret, now), false);
  assert.equal(verifyPolarSignature(body, { ...h, id: "evt_2" }, secret, now), false);
  assert.equal(verifyPolarSignature(body, { ...h, signature: null }, secret, now), false);
  assert.equal(verifyPolarSignature(body, h, secret, now + 301), false);
});
test("normalizes a snake_case subscription payload", () => {
  const n = normalizeSubscription({ id: "s1", status: "active", customer_id: "c1", product_id: "p1", current_period_end: "2027-01-20T00:00:00Z",
    cancel_at_period_end: false, modified_at: null, created_at: "2026-12-20T00:00:00Z", customer: { external_id: "u1" } });
  assert.deepEqual([n.customerId, n.productId, n.customer.externalId, n.status], ["c1", "p1", "u1", "active"]);
});
