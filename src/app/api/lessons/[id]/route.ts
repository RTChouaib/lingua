import { after } from "next/server";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { exercise, userAnswer } from "@/db/schema";
import { requireUser, toResponse } from "@/lib/session";
import { articleDto, exerciseDto, ownedArticle, ownedLesson } from "@/lib/dal";
import { rateLimit } from "@/lib/rate-limit";
import { runLesson } from "@/lib/pipeline";

export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const l = await ownedLesson(user.id, id);
    const art = await ownedArticle(user.id, l.articleId);
    const exercises = l.status === "ready"
      ? await db.select().from(exercise).where(eq(exercise.lessonId, l.id)).orderBy(asc(exercise.position))
      : [];
    const answers = exercises.length
      ? await db.select().from(userAnswer).where(and(
          eq(userAnswer.userId, user.id),
          inArray(userAnswer.exerciseId, exercises.map((e) => e.id))))
      : [];
    const answered = new Map(answers.map((a) => [a.exerciseId, a]));
    return Response.json({
      lesson: { id: l.id, status: l.status, level: l.level, focus: l.focus, stage: l.stage, error: l.status === "failed" ? l.error : null,
        score: l.score, completedAt: l.completedAt },
      article: { ...articleDto(art), content: art.content },
      expressions: l.status === "ready" ? l.expressions : null,
      exercises: exercises.map((e) => ({ ...exerciseDto(e),
        answer: answered.get(e.id) ? { correctness: Number(answered.get(e.id)!.correctness), feedback: answered.get(e.id)!.feedback, submitted: answered.get(e.id)!.submitted } : null })),
    });
  } catch (e) {
    return toResponse(e);
  }
}

/** Retry a failed generation. Resumes from the last completed stage; quota is only charged on success. */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await rateLimit(`retry:${user.id}`, 10, 3600);
    const l = await ownedLesson(user.id, id);
    if (l.status !== "failed") return Response.json({ status: l.status });
    if (l.attempts >= 4) return Response.json({ error: "This lesson failed repeatedly. Please try a different article." }, { status: 422 });
    after(() => runLesson(l.id));
    return Response.json({ status: "generating" }, { status: 202 });
  } catch (e) {
    return toResponse(e);
  }
}
