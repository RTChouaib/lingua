import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { article } from "@/db/schema";
import { requireUser, toResponse, HttpError } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { fetchArticleHtml } from "@/lib/fetch-article";
import { extractFromHtml, extractFromText, MAX_WORDS, MIN_WORDS } from "@/lib/extract";
import { UrlRejected } from "@/lib/ssrf";
import { articleDto } from "@/lib/dal";

export const maxDuration = 30;

const Body = z.union([
  z.object({ url: z.string().min(8).max(2048) }),
  z.object({ text: z.string().min(200).max(60_000), title: z.string().max(200).optional() }),
]);

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await rateLimit(`import:${user.id}`, 15, 3600);
    await rateLimit(`import-global`, 600, 60);
    if (Number(req.headers.get("content-length") ?? 0) > 100_000) throw new HttpError(413, "That is too much text.");
    const body = Body.parse(await req.json());

    let extracted;
    let sourceUrl: string | null = null;
    try {
      if ("url" in body) {
        const page = await fetchArticleHtml(body.url);
        sourceUrl = page.finalUrl;
        extracted = extractFromHtml(page.html, page.finalUrl);
      } else {
        extracted = extractFromText(body.text, body.title);
      }
    } catch (e) {
      if (e instanceof UrlRejected) throw new HttpError(422, e.message);
      if (e instanceof Error && e.message === "no_article") {
        throw new HttpError(422, "We couldn't find readable article text there. Try pasting the text instead.");
      }
      throw e;
    }

    if (extracted.wordCount < MIN_WORDS) throw new HttpError(422, `That text is too short for a lesson (minimum ${MIN_WORDS} words).`);
    if (extracted.wordCount > MAX_WORDS) throw new HttpError(422, `That article is too long (maximum ${MAX_WORDS} words). Paste a section instead.`);
    if (extracted.language !== "de") throw new HttpError(422, "This looks like it isn't German. Only German articles are supported for now.");

    // Reuse an identical article this user already imported.
    const [dupe] = await db.select().from(article)
      .where(and(eq(article.userId, user.id), eq(article.contentHash, extracted.contentHash))).limit(1);
    const row = dupe ?? (await db.insert(article).values({
      userId: user.id, title: extracted.title, sourceUrl, sourceName: extracted.sourceName,
      content: extracted.blocks, contentHash: extracted.contentHash, language: extracted.language,
      wordCount: extracted.wordCount,
    }).returning())[0]!;

    return Response.json({ article: articleDto(row) });
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "Please provide a URL or at least 200 characters of text." }, { status: 400 });
    return toResponse(e);
  }
}
