import Link from "next/link";
import { and, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { article, lesson, vocabularyItem } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { getEntitlements } from "@/lib/entitlements";

export const metadata = { title: "Home" };

export default async function Home() {
  const user = await requireUser();
  const [recent, due, saved, ent] = await Promise.all([
    db.select({ id: lesson.id, status: lesson.status, title: article.title, completedAt: lesson.completedAt, level: lesson.level })
      .from(lesson).innerJoin(article, eq(article.id, lesson.articleId))
      .where(eq(lesson.userId, user.id)).orderBy(desc(lesson.createdAt)).limit(5),
    db.select({ n: sql<number>`count(*)::int` }).from(vocabularyItem)
      .where(and(eq(vocabularyItem.userId, user.id), eq(vocabularyItem.mastered, false), lte(vocabularyItem.nextReviewAt, new Date()))),
    db.select({ n: sql<number>`count(*)::int` }).from(vocabularyItem).where(eq(vocabularyItem.userId, user.id)),
    getEntitlements(user.id),
  ]);
  const unfinished = recent.find((l) => l.status === "ready" && !l.completedAt);

  return (
    <div className="space-y-10">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-step-2 font-semibold">Hallo{(user.name || "").trim() ? `, ${user.name.trim().split(" ")[0]}` : ""}</h1>
          <p className="text-ink-2">German · {(user as { level?: string }).level ?? "B2"}</p>
        </div>
        <Link href="/app/new" className="btn">Create a lesson</Link>
      </section>

      {unfinished && (
        <section>
          <h2 className="mb-2 text-step-1 font-semibold">Continue learning</h2>
          <Link href={`/app/lesson/${unfinished.id}`} className="block border-l-2 border-forest pl-4 hover:bg-paper-2">
            <span className="font-serif text-lg">{unfinished.title}</span>
            <span className="block text-sm text-ink-2">{unfinished.level} · not finished</span>
          </Link>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-step-1 font-semibold">Recent lessons</h2>
        {recent.length === 0 ? (
          <p className="text-ink-2">No lessons yet. <Link href="/app/new" className="text-forest underline">Paste an article you want to read</Link> and your first lesson will be ready in about a minute.</p>
        ) : (
          <ul className="divide-y divide-rule border-y border-rule">
            {recent.map((l) => (
              <li key={l.id}><Link href={`/app/lesson/${l.id}`} className="flex justify-between gap-4 py-3 hover:text-forest">
                <span className="font-serif">{l.title}</span>
                <span className="shrink-0 text-sm text-ink-2">{l.status === "ready" ? (l.completedAt ? "Completed" : "In progress") : l.status}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-4 text-sm sm:grid-cols-3">
        <div className="panel p-4"><p className="eyebrow">Due for review</p>
          <p className="text-step-1">{due[0]?.n ?? 0}{(due[0]?.n ?? 0) > 0 && <> · <Link href="/app/vocabulary?review=1" className="text-forest underline">Review now</Link></>}</p></div>
        <div className="panel p-4"><p className="eyebrow">Saved expressions</p><p className="text-step-1">{saved[0]?.n ?? 0}</p></div>
        <div className="panel p-4"><p className="eyebrow">Plan</p>
          <p className="text-step-1">{ent.plan === "pro" ? "Pro" : "Free"} · {ent.lessonsRemaining} of {ent.lessonsLimit} lessons left {ent.plan === "pro" ? "this month" : "this week"}</p></div>
      </section>
    </div>
  );
}
