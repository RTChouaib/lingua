import { sql } from "drizzle-orm";
import { db } from "@/db";
import { HttpError } from "./session";

/** Fixed-window limiter in Postgres, so limits hold across serverless instances. */
export async function rateLimit(key: string, max: number, windowSec: number): Promise<void> {
  const bucket = Math.floor(Date.now() / (windowSec * 1000)) * windowSec * 1000;
  const windowStart = new Date(bucket).toISOString(); // raw SQL: pass a string, the driver can't serialise Date here
  const rows = await db.execute<{ count: number }>(sql`
    insert into app_rate_limit (key, window_start, count) values (${key}, ${windowStart}::timestamptz, 1)
    on conflict (key, window_start) do update set count = app_rate_limit.count + 1
    returning count`);
  const count = Number((rows as unknown as { count: number }[])[0]?.count ?? 1);
  if (count > max) throw new HttpError(429, "Too many requests. Please wait a moment and try again.");
}
