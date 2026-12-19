import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { appRateLimit, article } from "@/db/schema";
import { env } from "@/lib/env";

/** Daily cron (see vercel.json). Retention: imported article text is deleted after 180 days; stale limiter rows are dropped. */
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${env().CRON_SECRET}`) return new Response("forbidden", { status: 403 });
  const cutoff = new Date(Date.now() - 180 * 86_400_000);
  const a = await db.delete(article).where(lt(article.createdAt, cutoff)).returning({ id: article.id });
  await db.delete(appRateLimit).where(lt(appRateLimit.windowStart, sql.raw("now() - interval '2 days'")));
  return Response.json({ purgedArticles: a.length });
}
