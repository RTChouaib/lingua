import { z } from "zod";
import { callJson } from "./ai";

export const Feedback = z.object({
  correctness: z.number().min(0).max(1),
  verdict: z.enum(["correct", "partly_correct", "incorrect"]),
  summary: z.string().min(3),
  issues: z.array(z.object({
    kind: z.enum(["grammar", "word_choice", "collocation", "register", "meaning", "spelling"]),
    quote: z.string(),
    problem: z.string(),
    better: z.string(),
    why: z.string(),
  })).max(8),
  alternative: z.string().nullable(),
});
export type Feedback = z.infer<typeof Feedback>;

/**
 * Rubric-based evaluation. The learner's text is wrapped as untrusted data, and the model is told
 * valid alternatives to the reference must NOT be marked wrong.
 */
export async function evaluateOpenAnswer(opts: {
  userId: string; lessonId: string; level: string; explainLang: string;
  prompt: string; rubric: string[]; reference: string | null; evidence: string | null; answer: string;
}): Promise<Feedback> {
  return callJson({
    tier: "strong", schema: Feedback, userId: opts.userId, lessonId: opts.lessonId, maxTokens: 1200,
    task: `Evaluate a German learner's answer (target level ${opts.level}). Feedback explanations in language code "${opts.explainLang}"; quotes and corrections in German.
Exercise: ${opts.prompt}
Rubric (judge by meaning against these criteria): ${JSON.stringify(opts.rubric)}
${opts.evidence ? `Supporting article excerpt: ${JSON.stringify(opts.evidence)}\n` : ""}${opts.reference ? `Example answer (ONE valid option, not the only one): ${JSON.stringify(opts.reference)}\n` : ""}Rules: do NOT mark a valid alternative wrong because it differs from the example. Judge semantic correctness, not string equality. Identify grammar errors, wrong word choice, unnatural collocations, register problems and semantic inaccuracies; for each give the quote, a better version and why it is better. Be constructive and precise. If the answer is fully correct, issues may be empty. correctness is 0..1.
Schema: {"correctness":number,"verdict":"correct|partly_correct|incorrect","summary":string,"issues":[{"kind","quote","problem","better","why"}],"alternative":string|null}
<learner_answer>
${opts.answer.replaceAll("</learner_answer>", "")}
</learner_answer>`,
  });
}
