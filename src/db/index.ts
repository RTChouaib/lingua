import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { env } from "@/lib/env";

const g = globalThis as unknown as { __sql?: ReturnType<typeof postgres> };
const client = g.__sql ?? postgres(env().DATABASE_URL, { max: 5, prepare: false });
if (process.env.NODE_ENV !== "production") g.__sql = client;

export const db = drizzle(client, { schema });
export type DB = typeof db;
