import { after } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { lesson, article } from "@/db/schema";
import { requireUser, toResponse, HttpError } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { ownedArticle } from "@/lib/dal";
import { canStartLesson, getPlan } from "@/lib/entitlements";
import { runLesson } from "@/lib/pipeline";

export const maxDuration = 300;

const Body = z.object({
  articleId: z.uuid(),
  level: z.enum(["B1", "B2", "C1", "C2"]),
  focus: z.enum(["general", "vocabulary", "grammar", "comprehension", "idioms"]).default("general"),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await rateLimit(`lesson:${user.id}`, 10, 3600);
    await rateLimit(`lesson-global`, 300, 60);
    const body = Body.parse(await req.json());
    await ownedArticle(user.id, body.articleId);

    // "Advanced learning options" (non-general focus) are a Pro feature, enforced server-side.
    if (body.focus !== "general" && (await getPlan(user.id)) !== "pro") {
      throw new HttpError(402, "Choosing a learning focus is part of Pro.");
    }

    const requestKey = createHash("sha256").update(`${body.articleId}|${body.level}|${body.focus}`).digest("hex");

    // Duplicate request => return the existing lesson (and let a failed one be retried via /retry).
    const [existing] = await db.select({ id: lesson.id, status: lesson.status }).from(lesson)
      .where(and(eq(lesson.userId, user.id), eq(lesson.requestKey, requestKey)));
    if (existing) return Response.json({ lessonId: existing.id, status: existing.status, reused: true });

    const [{ n } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(lesson)
      .where(and(eq(lesson.userId, user.id), inArray(lesson.status, ["queued", "generating"])));
    if (n >= 2) throw new HttpError(429, "You already have lessons being prepared. Please wait for them to finish.");

    const gate = await canStartLesson(user.id, n);
    if (!gate.ok) {
      throw new HttpError(402, gate.entitlements.plan === "free"
        ? "You've used your 2 free lessons this week. Upgrade to Pro for 50 per month."
        : "You've reached this month's lesson limit.");
    }

    const [row] = await db.insert(lesson).values({
      userId: user.id, articleId: body.articleId, level: body.level, focus: body.focus, requestKey,
    }).onConflictDoNothing().returning({ id: lesson.id });
    if (!row) throw new HttpError(409, "That lesson is already being created.");

    after(() => runLesson(row.id)); // runs after the response is sent, within maxDuration
    return Response.json({ lessonId: row.id, status: "queued" }, { status: 202 });
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "Invalid request." }, { status: 400 });
    return toResponse(e);
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.select({
      id: lesson.id, status: lesson.status, level: lesson.level, score: lesson.score,
      createdAt: lesson.createdAt, completedAt: lesson.completedAt, title: article.title,
    }).from(lesson).innerJoin(article, eq(article.id, lesson.articleId))
      .where(eq(lesson.userId, user.id)).orderBy(desc(lesson.createdAt)).limit(100);
    return Response.json({ lessons: rows });
  } catch (e) {
    return toResponse(e);
  }
}
