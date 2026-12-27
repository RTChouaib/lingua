import { Logo } from "@/components/logo";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { getOptionalUser } from "@/lib/session";
import { Checkout } from "./checkout";

export const metadata = pageMetadata({
  title: "Pricing",
  description: "Start free with 2 German lessons a week. Pro gives 50 lessons a month and full spaced-repetition review for €5.99 a month or €49 a year.",
  path: "/pricing",
});

export default async function Pricing() {
  const signedIn = !!(await getOptionalUser());
  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <div className="flex items-center justify-between"><Logo />{signedIn && <Link href="/app" className="text-sm text-forest underline">Open app</Link>}</div>
      <h1 className="mt-10 text-step-3 font-semibold">Simple pricing</h1>
      <p className="mt-2 text-ink-2">Start free. Upgrade when you want more lessons.</p>
      <div className="mt-10 grid gap-10 md:grid-cols-2 md:divide-x md:divide-rule">
        <section>
          <h2 className="text-step-1 font-semibold">Free</h2>
          <p className="text-step-2">€0</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>2 complete lessons per week</li><li>The full reading and exercise workflow</li>
            <li>Save up to 100 expressions</li><li>Limited review (5 at a time)</li><li>Latest 10 lessons in history</li>
          </ul>
          <Link href="/signup" className="btn btn-quiet mt-6">Create your first lesson</Link>
        </section>
        <section className="md:pl-10">
          <h2 className="text-step-1 font-semibold">Pro</h2>
          <Checkout />
          <ul className="mt-4 space-y-2 text-sm">
            <li>50 complete lessons per month</li><li>Full vocabulary library</li><li>Spaced-repetition review</li>
            <li>Full lesson history</li><li>Advanced learning options</li>
          </ul>
        </section>
      </div>
      <p className="mt-12 text-sm text-ink-2">Prices include applicable taxes where shown at checkout. Cancel any time from Settings; Pro stays active until the end of the period you paid for. See the <Link className="underline" href="/legal/agb">Terms</Link> and <Link className="underline" href="/legal/refund">refund policy</Link>.</p>
    </main>
  );
}
