import { and, eq, sql } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { article, exercise, lesson, user } from "@/db/schema";
import { articleBlock, callJson } from "./ai";
import { consumeLessonQuota } from "./entitlements";

const Level = z.enum(["B1", "B2", "C1", "C2"]);

const Analysis = z.object({
  mainIdea: z.string().min(10),
  structure: z.array(z.string()).min(2).max(8),
  keyClaims: z.array(z.string()).min(2).max(8),
  topic: z.string().min(2).max(60),
});

const Expression = z.object({
  expression: z.string().min(2).max(80),
  contextSentence: z.string().min(10),          // must appear verbatim in the article
  meaning: z.string().min(3),
  example: z.string().min(8),
  register: z.string().min(2),
  patterns: z.array(z.string()).max(5),
  level: Level,
  grammar: z.string().min(2),                   // article+plural, separability, preposition, ...
  kind: z.enum(["idiom", "collocation", "noun_verb", "verb_prep", "adj_noun", "connector", "vocabulary"]),
});
const Expressions = z.object({ expressions: z.array(Expression).min(6).max(12) });

const Mcq = z.object({
  type: z.string(),
  prompt: z.string().min(8),
  options: z.array(z.string().min(1)).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(8),
});
const Comprehension = z.object({
  questions: z.array(z.discriminatedUnion("format", [
    Mcq.extend({ format: z.literal("mcq"), evidence: z.string().min(10), basis: z.enum(["stated", "interpretation"]) }),
    z.object({
      format: z.literal("open"), type: z.string(), prompt: z.string().min(8), explanation: z.string().min(8),
      evidence: z.string().min(10), basis: z.enum(["stated", "interpretation"]),
      rubric: z.array(z.string()).min(2).max(5),
    }),
  ])).min(4).max(6),
});
const VocabExercises = z.object({
  exercises: z.array(Mcq.extend({
    type: z.enum(["fill_blank", "choose_expression", "match_meaning", "distinguish", "collocation"]),
    expression: z.string(),
  })).min(4).max(6),
});
const Production = z.object({
  exercises: z.array(z.object({
    type: z.enum(["write_sentence", "reformulate", "respond", "argue"]),
    prompt: z.string().min(10),
    targetExpressions: z.array(z.string()).max(3),
    rubric: z.array(z.string()).min(3).max(6),
    modelAnswer: z.string().min(5),
    explanation: z.string().min(8),
  })).min(2).max(4),
});

/** Models tend to put the correct option first. Shuffle server-side and recompute the index. */
export function shuffleOptions(options: string[], answerIndex: number): { options: string[]; answerIndex: number } {
  const correct = options[answerIndex]!;
  const a = [...options];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return { options: a, answerIndex: a.indexOf(correct) };
}

const norm = (s: string) => s.toLowerCase().replace(/[„“”"'’‘«»]/g, "").replace(/\s+/g, " ").trim();

type Ctx = { id: string; userId: string; level: string; focus: string; explainLang: string; text: string; blocks: { text: string }[] };

const FOCUS_HINT: Record<string, string> = {
  general: "balanced practice",
  vocabulary: "emphasise vocabulary and expressions",
  grammar: "emphasise grammatical patterns visible in the text",
  comprehension: "emphasise reading comprehension",
  idioms: "emphasise idioms and collocations",
};

async function loadCtx(lessonId: string): Promise<Ctx> {
  const [row] = await db.select({
    id: lesson.id, userId: lesson.userId, level: lesson.level, focus: lesson.focus,
    content: article.content, lang: user.explanationLanguage,
  }).from(lesson)
    .innerJoin(article, eq(article.id, lesson.articleId))
    .innerJoin(user, eq(user.id, lesson.userId))
    .where(eq(lesson.id, lessonId));
  if (!row) throw new Error("lesson not found");
  return { id: row.id, userId: row.userId, level: row.level, focus: row.focus, explainLang: row.lang,
    blocks: row.content, text: norm(row.content.map((b) => b.text).join(" ")) };
}

const header = (c: Ctx) =>
  `Learner: German, target level ${c.level}. Explanations in language code "${c.explainLang}". Focus: ${FOCUS_HINT[c.focus] ?? FOCUS_HINT.general}.`;

/** Stages persisted so a failed run resumes where it stopped instead of regenerating (and re-paying for) earlier work. */
const STAGES = ["analysis", "expressions", "comprehension", "vocabulary", "production"] as const;

export async function runLesson(lessonId: string): Promise<void> {
  // Claim the job: only one worker may move queued/failed -> generating.
  const claimed = await db.update(lesson)
    .set({ status: "generating", attempts: sql`${lesson.attempts} + 1`, error: null })
    .where(and(eq(lesson.id, lessonId), sql`${lesson.status} in ('queued','failed')`, sql`${lesson.attempts} < 4`))
    .returning({ stage: lesson.stage });
  if (claimed.length === 0) return;

  try {
    const c = await loadCtx(lessonId);
    const done = new Set<string>(claimed[0]!.stage ? claimed[0]!.stage.split(",") : []);
    const mark = async (s: string, patch: Partial<typeof lesson.$inferInsert> = {}) => {
      done.add(s);
      await db.update(lesson).set({ stage: [...done].join(","), ...patch }).where(eq(lesson.id, lessonId));
    };
    const [current] = await db.select().from(lesson).where(eq(lesson.id, lessonId));
    let analysis = current!.analysis as z.infer<typeof Analysis> | null;
    let expressions = current!.expressions as z.infer<typeof Expressions>["expressions"] | null;

    if (!done.has("analysis")) {
      analysis = await callJson({
        tier: "fast", schema: Analysis, userId: c.userId, lessonId, maxTokens: 1500,
        task: `${header(c)}\nAnalyse the article's structure and main ideas.\nSchema: {"mainIdea":string,"structure":string[],"keyClaims":string[],"topic":string}\n${articleBlock(c.blocks)}`,
      });
      await mark("analysis", { analysis });
    }

    if (!done.has("expressions")) {
      const out = await callJson({
        tier: "strong", schema: Expressions, userId: c.userId, lessonId, maxTokens: 4000,
        task: `${header(c)}\nPick 8-10 expressions worth learning and reusing (idioms/Redewendungen, collocations, Nomen-Verb-Verbindungen, Verben mit Präpositionen, Adjektiv-Nomen, connectors). Not rare words for show. Level must reflect real difficulty.\n"contextSentence" MUST be copied verbatim from the article. "grammar" must give article+plural for nouns, separability/prepositions for verbs. "meaning"/"register" in the explanation language.\nSchema: {"expressions":[{"expression","contextSentence","meaning","example","register","patterns":[string],"level":"B1|B2|C1|C2","grammar","kind":"idiom|collocation|noun_verb|verb_prep|adj_noun|connector|vocabulary"}]}\n${articleBlock(c.blocks)}`,
      });
      // Grounding validation: drop expressions whose context isn't in the article; dedupe.
      const seen = new Set<string>();
      expressions = out.expressions.filter((e) => {
        const key = norm(e.expression);
        if (seen.has(key) || !c.text.includes(norm(e.contextSentence))) return false;
        seen.add(key);
        return true;
      });
      if (expressions.length < 5) throw new Error("too few grounded expressions");
      await mark("expressions", { expressions });
    }

    const base = (await db.select({ n: sql<number>`count(*)::int` }).from(exercise).where(eq(exercise.lessonId, lessonId)))[0]?.n ?? 0;
    if (base > 0 && done.size < STAGES.length) {
      // Partial exercise rows from a crashed run: clear and rebuild the exercise stages deterministically.
      await db.delete(exercise).where(eq(exercise.lessonId, lessonId));
      for (const s of ["comprehension", "vocabulary", "production"]) done.delete(s);
    }

    const rows: (typeof exercise.$inferInsert)[] = [];
    const exprList = (expressions ?? []).map((e) => e.expression).join(" | ");

    if (!done.has("comprehension")) {
      const out = await callJson({
        tier: "strong", schema: Comprehension, userId: c.userId, lessonId, maxTokens: 3000,
        task: `${header(c)}\nWrite 5 comprehension questions mixing: direct comprehension, the author's argument, relationships between ideas, inference from context, critical interpretation. Each answerable only from the article as a whole, never from one isolated word. Write every question ("prompt") and every answer option in clear German appropriate for the level; keep "explanation" in the explanation language. Mix "mcq" (4 options) and "open" (give 2-5 rubric points). Mark basis "stated" or "interpretation". "evidence" MUST be a verbatim excerpt (10-25 words) of the article supporting the answer.\nSchema mcq: {"format":"mcq","type","prompt","options":[4],"answerIndex","explanation","evidence","basis"}; open: {"format":"open","type","prompt","explanation","evidence","basis","rubric":[string]}\nAnalysis: ${JSON.stringify(analysis)}\n${articleBlock(c.blocks)}`,
      });
      const seen = new Set<string>();
      let pos = 0;
      for (const q of out.questions) {
        const k = norm(q.prompt);
        if (seen.has(k) || !c.text.includes(norm(q.evidence))) continue; // unsupported -> dropped
        seen.add(k);
        const m = q.format === "mcq" ? shuffleOptions(q.options, q.answerIndex) : null;
        rows.push({
          lessonId, section: "comprehension", type: q.type, position: pos++, prompt: q.prompt, explanation: q.explanation,
          options: m ? m.options : null,
          reference: q.format === "mcq"
            ? { answerIndex: m!.answerIndex, evidence: q.evidence, basis: q.basis }
            : { rubric: q.rubric, evidence: q.evidence, basis: q.basis },
        });
      }
      if (rows.length < 3) throw new Error("too few grounded comprehension questions");
      done.add("comprehension");
    }

    if (!done.has("vocabulary")) {
      const out = await callJson({
        tier: "strong", schema: VocabExercises, userId: c.userId, lessonId, maxTokens: 3000,
        task: `${header(c)}\nWrite 5 vocabulary exercises of DIFFERENT types (fill_blank, choose_expression, match_meaning, distinguish, collocation) using ONLY these expressions: ${exprList}.\nTest use in context, not translation. Exactly one option correct; distractors plausible. Write prompts in German (use ___ for blanks); explanations in the explanation language.\nSchema: {"exercises":[{"type","expression","prompt","options":[4],"answerIndex","explanation"}]}\nExpressions detail: ${JSON.stringify(expressions)}`,
      });
      let pos = 0;
      for (const x of out.exercises) {
        const m = shuffleOptions(x.options, x.answerIndex);
        rows.push({ lessonId, section: "vocabulary", type: x.type, position: pos++, prompt: x.prompt, options: m.options,
          reference: { answerIndex: m.answerIndex, expression: x.expression }, explanation: x.explanation });
      }
      done.add("vocabulary");
    }

    if (!done.has("production")) {
      const out = await callJson({
        tier: "strong", schema: Production, userId: c.userId, lessonId, maxTokens: 2500,
        task: `${header(c)}\nWrite 3 production exercises (write_sentence, reformulate, respond, argue) that require the learner to use expressions from: ${exprList}. Give a rubric (3-6 criteria) rather than one fixed answer, plus an example modelAnswer.\nSchema: {"exercises":[{"type","prompt","targetExpressions":[string],"rubric":[string],"modelAnswer","explanation"}]}\nAnalysis: ${JSON.stringify(analysis)}`,
      });
      let pos = 0;
      for (const x of out.exercises) {
        rows.push({ lessonId, section: "production", type: x.type, position: pos++, prompt: x.prompt, options: null,
          reference: { rubric: x.rubric, modelAnswer: x.modelAnswer, targets: x.targetExpressions }, explanation: x.explanation });
      }
      done.add("production");
    }

    await db.transaction(async (tx) => {
      if (rows.length) await tx.insert(exercise).values(rows);
      await tx.update(lesson).set({ stage: [...done].join(",") }).where(eq(lesson.id, lessonId));
    });

    // Charge only on success. Idempotent per lesson, so retries never double-charge.
    const ok = await consumeLessonQuota(c.userId, lessonId);
    if (!ok) {
      await db.update(lesson).set({ status: "failed", error: "quota_exhausted" }).where(eq(lesson.id, lessonId));
      return;
    }
    await db.update(lesson).set({ status: "ready", quotaCounted: true }).where(eq(lesson.id, lessonId));
  } catch (e) {
    console.error("lesson_generation_failed", lessonId, e instanceof Error ? e.name : "unknown");
    await db.update(lesson).set({
      status: "failed",
      error: e instanceof Error ? e.message.slice(0, 300) : "unknown",
    }).where(eq(lesson.id, lessonId));
  }
}
