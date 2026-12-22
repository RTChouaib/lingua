import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { subscription } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { getEntitlements } from "@/lib/entitlements";
import { syncSubscriptionFromPolar } from "@/lib/subscription-sync";
import { SettingsActions } from "./actions";

export const metadata = { title: "Settings" };

export default async function Settings({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const user = await requireUser();
  const { checkout } = await searchParams;
  if (checkout === "success") await syncSubscriptionFromPolar(user.id);
  const ent = await getEntitlements(user.id);
  const [sub] = await db.select().from(subscription)
    .where(eq(subscription.userId, user.id))
    .orderBy(desc(subscription.providerModifiedAt)).limit(1);
  const fmt = (d: Date | null) => d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
  const end = fmt(sub?.currentPeriodEnd ?? null);
  let subStatus: string | null = null;
  if (sub) {
    if (sub.status === "active" || sub.status === "trialing") {
      subStatus = sub.cancelAtPeriodEnd
        ? `Canceled. Pro stays active until ${end ?? "the end of the period"}, then your plan returns to Free.`
        : `Active. Renews on ${end ?? "the next billing date"}.`;
    } else if (sub.status === "past_due") {
      subStatus = "Payment failed. Update your payment method in the billing portal to keep Pro.";
    } else if (sub.status === "canceled" || sub.status === "revoked") {
      subStatus = `Subscription ended${end ? ` on ${end}` : ""}. You are on the Free plan.`;
    } else {
      subStatus = `Status: ${sub.status}.`;
    }
  }
  return (
    <div className="max-w-xl space-y-10">
      <h1 className="text-step-2 font-semibold">Settings</h1>
      {checkout === "success" && ent.plan !== "pro" && (
        <p aria-live="polite" className="text-sm text-ink-2">Thanks. We're confirming your payment; Pro unlocks as soon as it's verified (usually seconds). Refresh in a moment.</p>
      )}
      <section className="panel p-5">
        <h2 className="eyebrow">Account</h2>
        <p className="mt-2">{user.email}</p>
      </section>
      <section className="panel p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="eyebrow">Plan</h2>
          <span className={`pill ${ent.plan === "pro" ? "!border-forest !text-forest" : ""}`}>{ent.plan === "pro" ? "Pro" : "Free"}</span>
        </div>
        <p className="mt-2 text-step-1">{ent.lessonsRemaining} of {ent.lessonsLimit} lessons left {ent.plan === "pro" ? "this month" : "this week"}</p>
        {subStatus && <p className="mt-2 text-sm text-ink-2" data-testid="subscription-status">{subStatus}</p>}
        <div className="mt-4"><SettingsActions pro={ent.plan === "pro"} /></div>
      </section>
    </div>
  );
}
