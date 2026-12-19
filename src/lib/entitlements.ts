import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { subscription, usageRecord } from "@/db/schema";
import { dayKey, isProEntitled, LIMITS, periodKey, type Plan } from "./plans";

export interface Entitlements {
  plan: Plan;
  lessonsLimit: number;
  lessonsUsed: number;
  lessonsRemaining: number;
  period: string;
  canUseFullReview: boolean;
  canExceedVocabCap: boolean;
  advancedOptions: boolean;
}

export async function getPlan(userId: string): Promise<Plan> {
  const [sub] = await db.select().from(subscription)
    .where(eq(subscription.userId, userId))
    .orderBy(desc(subscription.providerModifiedAt)).limit(1);
  return isProEntitled(sub ?? null) ? "pro" : "free";
}

export async function getEntitlements(userId: string): Promise<Entitlements> {
  const plan = await getPlan(userId);
  const period = periodKey(plan);
  const [row] = await db.select({ n: sql<number>`coalesce(sum(${usageRecord.quantity}), 0)::int` })
    .from(usageRecord)
    .where(and(eq(usageRecord.userId, userId), eq(usageRecord.action, "lesson"), eq(usageRecord.period, period)));
  const used = row?.n ?? 0;
  const limit = LIMITS[plan].lessons;
  return {
    plan, period,
    lessonsLimit: limit, lessonsUsed: used, lessonsRemaining: Math.max(0, limit - used),
    canUseFullReview: plan === "pro",
    canExceedVocabCap: plan === "pro",
    advancedOptions: plan === "pro",
  };
}

/**
 * Consume one lesson of quota, atomically and at most once per lesson.
 *
 * A per-user advisory lock serialises concurrent requests, so two simultaneous requests cannot
 * both observe "1 remaining". The unique index (lesson_id, action='lesson') makes the charge
 * idempotent across retries. Call this only when generation has SUCCEEDED, so failed attempts
 * never cost the user anything. Returns false if the quota is exhausted.
 */
export async function consumeLessonQuota(userId: string, lessonId: string): Promise<boolean> {
  const plan = await getPlan(userId);
  const period = periodKey(plan);
  const limit = LIMITS[plan].lessons;
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"quota:" + userId}))`);
    const [existing] = await tx.select({ id: usageRecord.id }).from(usageRecord)
      .where(and(eq(usageRecord.lessonId, lessonId), eq(usageRecord.action, "lesson"))).limit(1);
    if (existing) return true;
    const [row] = await tx.select({ n: sql<number>`coalesce(sum(${usageRecord.quantity}), 0)::int` })
      .from(usageRecord)
      .where(and(eq(usageRecord.userId, userId), eq(usageRecord.action, "lesson"), eq(usageRecord.period, period)));
    if ((row?.n ?? 0) >= limit) return false;
    await tx.insert(usageRecord).values({ userId, action: "lesson", quantity: 1, period, lessonId });
    return true;
  });
}

/**
 * Admission check + reservation when a lesson is REQUESTED. We count lessons already
 * generating for this user against the limit so parallel requests can't overshoot it,
 * but nothing is charged until success (consumeLessonQuota).
 */
export async function canStartLesson(userId: string, pendingInFlight: number): Promise<{ ok: boolean; entitlements: Entitlements }> {
  const e = await getEntitlements(userId);
  return { ok: e.lessonsRemaining - pendingInFlight > 0, entitlements: e };
}

export async function recordAiCost(userId: string, lessonId: string | null, tokens: number, costMicroUsd: number) {
  await db.insert(usageRecord).values({
    userId, action: "ai_tokens", quantity: tokens, period: dayKey(), lessonId, costMicroUsd,
  });
}
