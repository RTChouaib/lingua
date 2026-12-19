/** Pure plan/period logic. Database-backed enforcement lives in entitlements.ts. */
export type Plan = "free" | "pro";

export const LIMITS = {
  free: { lessons: 2, window: "week" as const, vocabCap: 100, review: "limited" as const },
  pro: { lessons: 50, window: "month" as const, vocabCap: Infinity, review: "full" as const },
} satisfies Record<Plan, unknown>;

/** Statuses that still grant Pro. past_due keeps access only until the paid period ends. */
export function isProEntitled(
  sub: { status: string; currentPeriodEnd: Date | null } | null,
  now: Date = new Date(),
): boolean {
  if (!sub) return false;
  const inPeriod = sub.currentPeriodEnd ? sub.currentPeriodEnd.getTime() > now.getTime() : false;
  switch (sub.status) {
    case "active":
    case "trialing":
      return sub.currentPeriodEnd ? inPeriod : true;
    case "past_due":
    case "canceled": // canceled = will not renew; paid period still honoured
      return inPeriod;
    default: // incomplete, unpaid, revoked, incomplete_expired
      return false;
  }
}

function isoWeek(d: Date): { year: number; week: number } {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { year: t.getUTCFullYear(), week: Math.ceil(((t.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7) };
}

export function periodKey(plan: Plan, now: Date = new Date()): string {
  if (plan === "pro") return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const { year, week } = isoWeek(now);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export function dayKey(now: Date = new Date()): string {
  return `day:${now.toISOString().slice(0, 10)}`;
}
