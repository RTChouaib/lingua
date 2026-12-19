import { sql } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { env } from "@/lib/env";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const rows = async <T,>(q: ReturnType<typeof sql>) => (await db.execute(q)) as unknown as T[];
const eur = (n: number) => `€${n.toFixed(2)}`;
const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(2)}`;

export default async function Admin() {
  await requireAdmin();

  const [t] = await rows<{ users: number; users7: number; lessons: number; ready: number; completed: number; failed: number; vocab: number; articles: number }>(sql`
    select
      (select count(*) from "user")::int as users,
      (select count(*) from "user" where created_at > now() - interval '7 days')::int as users7,
      (select count(*) from lesson)::int as lessons,
      (select count(*) from lesson where status = 'ready')::int as ready,
      (select count(*) from lesson where completed_at is not null)::int as completed,
      (select count(*) from lesson where status = 'failed')::int as failed,
      (select count(*) from vocabulary_item)::int as vocab,
      (select count(*) from article)::int as articles`);

  const [subs] = await rows<{ monthly: number; yearly: number; active: number; canceling: number; past_due: number }>(sql`
    select
      count(*) filter (where status in ('active','trialing') and product_id = ${env().POLAR_PRODUCT_MONTHLY_ID})::int as monthly,
      count(*) filter (where status in ('active','trialing') and product_id = ${env().POLAR_PRODUCT_YEARLY_ID})::int as yearly,
      count(*) filter (where status in ('active','trialing'))::int as active,
      count(*) filter (where status in ('active','trialing') and cancel_at_period_end)::int as canceling,
      count(*) filter (where status = 'past_due')::int as past_due
    from subscription`);

  const [ai] = await rows<{ cost30: number; tokens30: number; costAll: number; wau: number }>(sql`
    select
      coalesce((select sum(cost_micro_usd) from usage_record where action = 'ai_tokens' and created_at > now() - interval '30 days'), 0)::bigint as "cost30",
      coalesce((select sum(quantity) from usage_record where action = 'ai_tokens' and created_at > now() - interval '30 days'), 0)::bigint as "tokens30",
      coalesce((select sum(cost_micro_usd) from usage_record where action = 'ai_tokens'), 0)::bigint as "costAll",
      (select count(distinct user_id) from lesson where created_at > now() - interval '7 days')::int as wau`);

  const users = await rows<{ email: string; created_at: Date; plan_status: string | null; lessons: number; vocab: number; last_lesson: Date | null }>(sql`
    select u.email, u.created_at,
      (select s.status from subscription s where s.user_id = u.id order by s.provider_modified_at desc limit 1) as plan_status,
      (select count(*) from lesson l where l.user_id = u.id)::int as lessons,
      (select count(*) from vocabulary_item v where v.user_id = u.id)::int as vocab,
      (select max(l.created_at) from lesson l where l.user_id = u.id) as last_lesson
    from "user" u order by u.created_at desc limit 100`);

  const failures = await rows<{ created_at: Date; error: string | null; attempts: number }>(sql`
    select created_at, error, attempts from lesson where status = 'failed' order by created_at desc limit 10`);

  const events = await rows<{ event_type: string; processed_at: Date }>(sql`
    select event_type, processed_at from polar_webhook_event order by processed_at desc limit 10`);

  const mrr = Number(subs?.monthly ?? 0) * 5.99 + Number(subs?.yearly ?? 0) * (49 / 12);
  const completed = Number(t?.completed ?? 0);
  const costPerCompleted = completed > 0 ? Number(ai?.costAll ?? 0) / completed : 0;
  const fmt = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 16).replace("T", " ") : "—");

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <header className="mb-8 flex items-baseline justify-between">
        <h1 className="text-step-2 font-semibold">Admin</h1>
        <Link href="/app" className="text-sm text-forest underline">Back to app</Link>
      </header>

      <section className="grid gap-6 border-y border-rule py-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Users" value={t?.users} note={`${t?.users7 ?? 0} in the last 7 days`} />
        <Stat label="Active this week" value={ai?.wau} note="users who started a lesson" />
        <Stat label="Lessons" value={t?.lessons} note={`${completed} completed · ${t?.failed ?? 0} failed`} />
        <Stat label="Saved expressions" value={t?.vocab} note={`${t?.articles ?? 0} articles imported`} />
      </section>

      <section className="grid gap-6 border-b border-rule py-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pro subscribers" value={subs?.active} note={`${subs?.monthly ?? 0} monthly · ${subs?.yearly ?? 0} yearly`} />
        <Stat label="Est. monthly recurring revenue" value={eur(mrr)} note="list prices, before fees and tax" />
        <Stat label="AI cost, last 30 days" value={usd(Number(ai?.cost30 ?? 0))} note={`${Number(ai?.tokens30 ?? 0).toLocaleString("en")} tokens (estimated rates)`} />
        <Stat label="AI cost per completed lesson" value={usd(costPerCompleted)} note="all time" />
      </section>
      <p className="mt-2 text-xs text-ink-2">Cancelling at period end: {subs?.canceling ?? 0} · Past due: {subs?.past_due ?? 0}. Revenue is an estimate from active subscriptions; Polar is the source of truth for payouts.</p>

      <section className="mt-10">
        <h2 className="mb-3 text-step-1 font-semibold">Users (latest 100)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule text-ink-2"><tr><th className="py-2 pr-4">Email</th><th className="pr-4">Joined</th><th className="pr-4">Plan</th><th className="pr-4">Lessons</th><th className="pr-4">Saved</th><th>Last lesson</th></tr></thead>
            <tbody className="divide-y divide-rule">
              {users.map((u) => (
                <tr key={u.email}><td className="py-2 pr-4">{u.email}</td><td className="pr-4 whitespace-nowrap">{fmt(u.created_at).slice(0, 10)}</td>
                  <td className="pr-4">{u.plan_status ?? "free"}</td><td className="pr-4">{u.lessons}</td><td className="pr-4">{u.vocab}</td><td className="whitespace-nowrap">{fmt(u.last_lesson)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-step-1 font-semibold">Recent failed generations</h2>
          {failures.length === 0 ? <p className="text-sm text-ink-2">None.</p> : (
            <ul className="divide-y divide-rule text-sm">{failures.map((f, i) => (
              <li key={i} className="py-2"><span className="text-ink-2">{fmt(f.created_at)} · attempts {f.attempts}</span><br />{f.error ?? "unknown"}</li>))}</ul>)}
        </section>
        <section>
          <h2 className="mb-3 text-step-1 font-semibold">Recent Polar webhooks</h2>
          {events.length === 0 ? <p className="text-sm text-ink-2">None received yet.</p> : (
            <ul className="divide-y divide-rule text-sm">{events.map((e, i) => (
              <li key={i} className="flex justify-between py-2"><span>{e.event_type}</span><span className="text-ink-2">{fmt(e.processed_at)}</span></li>))}</ul>)}
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value, note }: { label: string; value: string | number | undefined; note?: string }) {
  return <div><p className="text-ink-2">{label}</p><p className="text-step-2">{value ?? 0}</p>{note && <p className="text-xs text-ink-2">{note}</p>}</div>;
}
