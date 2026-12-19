import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { exercise, lesson, userAnswer } from "@/db/schema";
import { requireUser, toResponse, HttpError } from "@/lib/session";
import { ownedLesson } from "@/lib/dal";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const l = await ownedLesson(user.id, id);
    if (l.status !== "ready") throw new HttpError(409, "This lesson isn't ready yet.");

    const exs = await db.select({ id: exercise.id, section: exercise.section }).from(exercise).where(eq(exercise.lessonId, l.id));
    const ans = await db.select().from(userAnswer).where(and(eq(userAnswer.userId, user.id),
      inArray(userAnswer.exerciseId, exs.map((e) => e.id))));
    const byEx = new Map(ans.map((a) => [a.exerciseId, a]));

    const section = (name: string) => {
      const ids = exs.filter((e) => e.section === name).map((e) => e.id);
      const got = ids.map((i) => Number(byEx.get(i)?.correctness ?? 0));
      return { total: ids.length, answered: ids.filter((i) => byEx.has(i)).length,
        score: ids.length ? got.reduce((a, b) => a + b, 0) / ids.length : 0 };
    };
    const comprehension = section("comprehension"), vocabulary = section("vocabulary"), production = section("production");
    const all = exs.length ? ans.reduce((s, a) => s + Number(a.correctness), 0) / exs.length : 0;

    await db.update(lesson).set({ score: (all * 100).toFixed(2), completedAt: sql`coalesce(${lesson.completedAt}, now())` })
      .where(and(eq(lesson.id, l.id), eq(lesson.userId, user.id)));

    const toReview = exs.filter((e) => (byEx.get(e.id) ? Number(byEx.get(e.id)!.correctness) < 0.7 : false)).map((e) => e.id);
    return Response.json({
      score: Math.round(all * 100), comprehension, vocabulary, production,
      reviewExerciseIds: toReview,
      expressions: l.expressions,
    });
  } catch (e) {
    return toResponse(e);
  }
}
