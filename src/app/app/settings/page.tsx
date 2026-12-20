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
  return (
    <div className="max-w-xl space-y-10">
      <h1 className="text-step-2 font-semibold">Settings</h1>
      {checkout === "success" && ent.plan !== "pro" && (
        <p aria-live="polite" className="text-sm text-ink-2">Thanks. We're confirming your payment; Pro unlocks as soon as it's verified (usually seconds). Refresh in a moment.</p>
      )}
      <section>
        <h2 className="font-semibold">Account</h2>
        <p className="text-sm text-ink-2">{user.email}</p>
      </section>
      <section>
        <h2 className="font-semibold">Plan</h2>
        <p className="text-sm">{ent.plan === "pro" ? "Pro" : "Free"} · {ent.lessonsRemaining} of {ent.lessonsLimit} lessons left {ent.plan === "pro" ? "this month" : "this week"}</p>
        <SettingsActions pro={ent.plan === "pro"} />
      </section>
    </div>
  );
}
