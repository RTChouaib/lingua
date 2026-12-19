import { z } from "zod";
import { and, asc, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { vocabularyItem } from "@/db/schema";
import { requireUser, toResponse, HttpError } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { ownedVocab, vocabDto } from "@/lib/dal";
import { getPlan } from "@/lib/entitlements";
import { nextState } from "@/lib/srs";

/** Free plan: limited review (5 due items per request). Pro: full queue. Enforced here, not in the UI. */
const FREE_REVIEW_BATCH = 5;

export async function GET() {
  try {
    const user = await requireUser();
    const plan = await getPlan(user.id);
    const rows = await db.select().from(vocabularyItem)
      .where(and(eq(vocabularyItem.userId, user.id), eq(vocabularyItem.mastered, false), lte(vocabularyItem.nextReviewAt, new Date())))
      .orderBy(asc(vocabularyItem.nextReviewAt)).limit(plan === "pro" ? 50 : FREE_REVIEW_BATCH);
    return Response.json({ items: rows.map(vocabDto), limited: plan !== "pro" });
  } catch (e) {
    return toResponse(e);
  }
}

const Body = z.object({ id: z.uuid(), grade: z.enum(["again", "hard", "good", "easy"]) });

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await rateLimit(`review:${user.id}`, 600, 3600);
    const { id, grade } = Body.parse(await req.json());
    const item = await ownedVocab(user.id, id);
    if (item.nextReviewAt.getTime() > Date.now() + 60_000) throw new HttpError(409, "This item isn't due yet.");
    const s = nextState({ box: item.box, lapses: item.lapses }, grade);
    await db.update(vocabularyItem).set({
      box: s.box, lapses: s.lapses, nextReviewAt: s.nextReviewAt, mastered: s.mastered, lastReviewedAt: new Date(),
    }).where(and(eq(vocabularyItem.id, id), eq(vocabularyItem.userId, user.id)));
    return Response.json({ nextReviewAt: s.nextReviewAt, mastered: s.mastered });
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "Invalid review." }, { status: 400 });
    return toResponse(e);
  }
}
