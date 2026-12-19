import { z } from "zod";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { vocabularyItem } from "@/db/schema";
import { requireUser, toResponse, HttpError } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { ownedArticle, vocabDto } from "@/lib/dal";
import { LIMITS } from "@/lib/plans";
import { getPlan } from "@/lib/entitlements";

const Create = z.object({
  articleId: z.uuid().optional(),
  expression: z.string().trim().min(2).max(120),
  meaning: z.string().trim().min(1).max(500),
  context: z.string().max(800).optional(),
  example: z.string().max(500).optional(),
  grammar: z.string().max(300).optional(),
  register: z.string().max(100).optional(),
  level: z.enum(["B1", "B2", "C1", "C2"]).optional(),
  topic: z.string().max(60).optional(),
});

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const u = new URL(req.url);
    const q = u.searchParams.get("q")?.trim().slice(0, 80);
    const level = u.searchParams.get("level");
    const topic = u.searchParams.get("topic")?.slice(0, 60);
    const conds = [eq(vocabularyItem.userId, user.id)];
    if (q) {
      const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
      conds.push(or(ilike(vocabularyItem.expression, like), ilike(vocabularyItem.meaning, like))!);
    }
    if (level && ["B1", "B2", "C1", "C2"].includes(level)) conds.push(eq(vocabularyItem.level, level));
    if (topic) conds.push(eq(vocabularyItem.topic, topic));
    const rows = await db.select().from(vocabularyItem).where(and(...conds)).orderBy(desc(vocabularyItem.createdAt)).limit(500);
    return Response.json({ items: rows.map(vocabDto) });
  } catch (e) {
    return toResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await rateLimit(`vocab:${user.id}`, 200, 3600);
    const body = Create.parse(await req.json());
    if (body.articleId) await ownedArticle(user.id, body.articleId);

    const plan = await getPlan(user.id);
    const cap = LIMITS[plan].vocabCap;
    if (Number.isFinite(cap)) {
      const [{ n } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(vocabularyItem).where(eq(vocabularyItem.userId, user.id));
      if (n >= cap) throw new HttpError(402, `The free plan holds up to ${cap} saved expressions. Upgrade to Pro for an unlimited library.`);
    }
    const [row] = await db.insert(vocabularyItem).values({ ...body, userId: user.id, language: "de" })
      .onConflictDoNothing().returning();
    if (!row) return Response.json({ error: "You've already saved this expression." }, { status: 409 });
    return Response.json({ item: vocabDto(row) }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "Invalid expression data." }, { status: 400 });
    return toResponse(e);
  }
}
