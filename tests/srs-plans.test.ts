import { test } from "node:test";
import assert from "node:assert/strict";
import { nextState, MAX_BOX } from "../src/lib/srs.ts";
import { isProEntitled, periodKey } from "../src/lib/plans.ts";

const now = new Date("2026-12-18T12:00:00Z");
const day = 86_400_000;

test("srs: good advances box and schedules per interval", () => {
  const r = nextState({ box: 0, lapses: 0 }, "good", now);
  assert.equal(r.box, 1);
  assert.equal(r.nextReviewAt.getTime() - now.getTime(), 1 * day);
  assert.equal(nextState({ box: 2, lapses: 0 }, "good", now).box, 3);
});

test("srs: again resets to box 0, counts a lapse, due in minutes", () => {
  const r = nextState({ box: 4, lapses: 0 }, "again", now);
  assert.equal(r.box, 0);
  assert.equal(r.lapses, 1);
  assert.ok(r.nextReviewAt.getTime() - now.getTime() <= 60 * 60 * 1000);
});

test("srs: box is capped and mastery only at top box", () => {
  const r = nextState({ box: MAX_BOX, lapses: 0 }, "easy", now);
  assert.equal(r.box, MAX_BOX);
  assert.equal(r.mastered, true);
  assert.equal(nextState({ box: 1, lapses: 0 }, "good", now).mastered, false);
});

test("srs: repeated lapses shorten later intervals", () => {
  const fresh = nextState({ box: 2, lapses: 0 }, "good", now).nextReviewAt.getTime();
  const strugglers = nextState({ box: 2, lapses: 6 }, "good", now).nextReviewAt.getTime();
  assert.ok(strugglers < fresh);
});

test("entitlement: active/trialing grant Pro", () => {
  const end = new Date(now.getTime() + 10 * day);
  assert.equal(isProEntitled({ status: "active", currentPeriodEnd: end }, now), true);
  assert.equal(isProEntitled({ status: "trialing", currentPeriodEnd: end }, now), true);
});

test("entitlement: canceled keeps access only until period end", () => {
  assert.equal(isProEntitled({ status: "canceled", currentPeriodEnd: new Date(now.getTime() + day) }, now), true);
  assert.equal(isProEntitled({ status: "canceled", currentPeriodEnd: new Date(now.getTime() - day) }, now), false);
});

test("entitlement: past_due, revoked, incomplete, missing", () => {
  assert.equal(isProEntitled({ status: "past_due", currentPeriodEnd: new Date(now.getTime() - day) }, now), false);
  assert.equal(isProEntitled({ status: "revoked", currentPeriodEnd: new Date(now.getTime() + day) }, now), false);
  assert.equal(isProEntitled({ status: "incomplete", currentPeriodEnd: null }, now), false);
  assert.equal(isProEntitled(null, now), false);
});

test("entitlement: active with expired period is not entitled", () => {
  assert.equal(isProEntitled({ status: "active", currentPeriodEnd: new Date(now.getTime() - day) }, now), false);
});

test("period keys: ISO week for free, calendar month for pro", () => {
  assert.equal(periodKey("pro", now), "2026-12");
  assert.equal(periodKey("free", now), "2026-W51");
  // ISO year boundary: 2026-12-31 is in week 53 of 2026; 2027-01-01 (Fri) is the same ISO week
  assert.equal(periodKey("free", new Date("2027-01-01T00:00:00Z")), "2026-W53");
});
