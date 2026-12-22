import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { article, lesson } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { getPlan } from "@/lib/entitlements";

export const metadata = { title: "History" };
const FREE_HISTORY = 10;

export default async function History() {
  const user = await requireUser();
  const plan = await getPlan(user.id);
  const rows = await db.select({ id: lesson.id, title: article.title, level: lesson.level, status: lesson.status,
    score: lesson.score, createdAt: lesson.createdAt }).from(lesson).innerJoin(article, eq(article.id, lesson.articleId))
    .where(eq(lesson.userId, user.id)).orderBy(desc(lesson.createdAt)).limit(plan === "pro" ? 500 : FREE_HISTORY);
  return (
    <div>
      <h1 className="mb-6 text-step-2 font-semibold">History</h1>
      {rows.length === 0 ? <p className="text-ink-2">Your lessons will appear here once you create one. <Link href="/app/new" className="text-forest underline">Create a lesson</Link></p> : (
        <ul className="divide-y divide-rule border-y border-rule">
          {rows.map((l) => (
            <li key={l.id}><Link href={`/app/lesson/${l.id}`} className="flex justify-between gap-4 py-3 hover:text-forest">
              <span><span className="font-serif">{l.title}</span><span className="block text-sm text-ink-2">{l.level} · {l.createdAt.toLocaleDateString("en-GB")}</span></span>
              <span className="shrink-0 text-sm text-ink-2">{l.score ? `${Math.round(Number(l.score))}%` : l.status}</span>
            </Link></li>
          ))}
        </ul>
      )}
      {plan !== "pro" && <p className="mt-4 text-sm text-ink-2">The free plan shows your latest {FREE_HISTORY} lessons. <Link className="text-forest underline" href="/pricing">Pro keeps your full history.</Link></p>}
    </div>
  );
}
