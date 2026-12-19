import { z } from "zod";
import { db } from "@/db";
import { user as userTable, userAnswer } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser, toResponse, HttpError } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { ownedExercise, ownedLesson } from "@/lib/dal";
import { evaluateOpenAnswer, type Feedback } from "@/lib/evaluate";

export const maxDuration = 60;

const Body = z.object({ answer: z.string().trim().min(1).max(1500) });
type Ctx = { params: Promise<{ id: string }> };

type Ref = { answerIndex?: number; rubric?: string[]; evidence?: string; modelAnswer?: string };

export async function POST(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    await rateLimit(`answer:${user.id}`, 120, 3600);
    const { id } = await params;
    const { answer } = Body.parse(await req.json());
    const ex = await ownedExercise(user.id, id);
    const lesson = await ownedLesson(user.id, ex.lessonId);
    const ref = ex.reference as Ref;

    const [existing] = await db.select().from(userAnswer).where(eq(userAnswer.exerciseId, ex.id));
    if (existing && existing.userId === user.id) throw new HttpError(409, "You already answered this exercise.");

    let correctness: number;
    let feedback: Feedback | { verdict: string; summary: string; correctAnswer?: string; evidence?: string; explanation: string };

    if (ex.options && typeof ref.answerIndex === "number") {
      const chosen = ex.options.indexOf(answer);
      if (chosen === -1) throw new HttpError(400, "Please choose one of the options.");
      const right = chosen === ref.answerIndex;
      correctness = right ? 1 : 0;
      feedback = {
        verdict: right ? "correct" : "incorrect",
        summary: right ? "Correct." : "Not quite.",
        correctAnswer: ex.options[ref.answerIndex],
        evidence: ref.evidence,
        explanation: ex.explanation,
      };
    } else {
      const [u] = await db.select({ lang: userTable.explanationLanguage }).from(userTable).where(eq(userTable.id, user.id));
      const fb = await evaluateOpenAnswer({
        userId: user.id, lessonId: lesson.id, level: lesson.level, explainLang: u?.lang ?? "en",
        prompt: ex.prompt, rubric: ref.rubric ?? [], reference: ref.modelAnswer ?? null,
        evidence: ref.evidence ?? null, answer,
      });
      correctness = fb.correctness;
      feedback = fb;
    }

    await db.insert(userAnswer).values({
      userId: user.id, exerciseId: ex.id, submitted: answer, correctness: correctness.toFixed(3), feedback,
    }).onConflictDoNothing();

    return Response.json({ correctness, feedback, explanation: ex.explanation,
      modelAnswer: ex.section === "production" ? ref.modelAnswer ?? null : null });
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "Please enter an answer (max 1500 characters)." }, { status: 400 });
    return toResponse(e);
  }
}
