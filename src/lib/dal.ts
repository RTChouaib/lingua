import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { article, exercise, lesson, vocabularyItem } from "@/db/schema";
import { HttpError } from "./session";

/**
 * Data access layer: every read/write of private rows goes through a function that takes userId
 * and scopes the query by it. A wrong-owner id is indistinguishable from a missing one (404), so
 * IDs can't be probed. Route handlers must not query these tables directly.
 */
export async function ownedArticle(userId: string, id: string) {
  const [row] = await db.select().from(article).where(and(eq(article.id, id), eq(article.userId, userId)));
  if (!row) throw new HttpError(404, "Not found.");
  return row;
}

export async function ownedLesson(userId: string, id: string) {
  const [row] = await db.select().from(lesson).where(and(eq(lesson.id, id), eq(lesson.userId, userId)));
  if (!row) throw new HttpError(404, "Not found.");
  return row;
}

/** Exercise ownership is resolved through its lesson. */
export async function ownedExercise(userId: string, id: string) {
  const [row] = await db.select({ ex: exercise, lessonUserId: lesson.userId })
    .from(exercise).innerJoin(lesson, eq(lesson.id, exercise.lessonId))
    .where(and(eq(exercise.id, id), eq(lesson.userId, userId)));
  if (!row) throw new HttpError(404, "Not found.");
  return row.ex;
}

export async function ownedVocab(userId: string, id: string) {
  const [row] = await db.select().from(vocabularyItem)
    .where(and(eq(vocabularyItem.id, id), eq(vocabularyItem.userId, userId)));
  if (!row) throw new HttpError(404, "Not found.");
  return row;
}

/* ---------- DTOs: explicit shapes, never raw rows ---------- */
export const articleDto = (a: typeof article.$inferSelect) => ({
  id: a.id, title: a.title, source: a.sourceName, sourceUrl: a.sourceUrl, language: a.language,
  wordCount: a.wordCount, readingMinutes: Math.max(1, Math.round(a.wordCount / 200)),
});

/** Strips answers/rubrics: the client only learns them via the answer endpoint. */
export const exerciseDto = (e: typeof exercise.$inferSelect) => ({
  id: e.id, section: e.section, type: e.type, position: e.position, prompt: e.prompt, options: e.options,
});

export const vocabDto = (v: typeof vocabularyItem.$inferSelect) => ({
  id: v.id, expression: v.expression, meaning: v.meaning, context: v.context, example: v.example,
  grammar: v.grammar, register: v.register, level: v.level, topic: v.topic, notes: v.notes,
  mastered: v.mastered, box: v.box, nextReviewAt: v.nextReviewAt, createdAt: v.createdAt, articleId: v.articleId,
});
