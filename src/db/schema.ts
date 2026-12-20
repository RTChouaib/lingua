import { relations, sql } from "drizzle-orm";
import {
  bigint, boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, text,
  timestamp, uniqueIndex, uuid, numeric,
} from "drizzle-orm/pg-core";

/* ---------- Better Auth tables (names/columns follow its drizzle adapter) ---------- */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  // app profile
  explanationLanguage: text("explanation_language").notNull().default("en"),
  targetLanguage: text("target_language").notNull().default("de"),
  level: text("level").notNull().default("B2"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("session_user_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("account_user_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Product tables ---------- */
export const articleStatus = pgEnum("article_status", ["pending", "ready", "failed"]);
export const lessonStatus = pgEnum("lesson_status", ["queued", "generating", "ready", "failed"]);

export const article = pgTable("article", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  sourceUrl: text("source_url"),
  sourceName: text("source_name"),
  // Sanitized plain paragraphs (JSON array of {type:"h"|"p", text}); private to owner.
  content: jsonb("content").$type<{ type: "h" | "p"; text: string }[]>().notNull(),
  contentHash: text("content_hash").notNull(),
  language: text("language").notNull().default("de"),
  wordCount: integer("word_count").notNull(),
  status: articleStatus("status").notNull().default("ready"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("article_user_idx").on(t.userId, t.createdAt)]);

export const lesson = pgTable("lesson", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  level: text("level").notNull(),
  focus: text("focus").notNull().default("general"),
  status: lessonStatus("status").notNull().default("queued"),
  // Dedup: one lesson per (user, article, level, focus)
  requestKey: text("request_key").notNull(),
  stage: text("stage"),                 // last completed pipeline stage, enables resume
  analysis: jsonb("analysis"),          // stage 2 output
  expressions: jsonb("expressions"),    // stage 3-4 output (shown in the Vocabulary step)
  attempts: integer("attempts").notNull().default(0),
  error: text("error"),
  score: numeric("score", { precision: 5, scale: 2 }),
  quotaCounted: boolean("quota_counted").notNull().default(false),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("lesson_request_key_uq").on(t.userId, t.requestKey),
  index("lesson_user_idx").on(t.userId, t.createdAt),
]);

export const exercise = pgTable("exercise", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id").notNull().references(() => lesson.id, { onDelete: "cascade" }),
  section: text("section").notNull(), // comprehension | vocabulary | production
  type: text("type").notNull(),
  position: integer("position").notNull(),
  prompt: text("prompt").notNull(),
  options: jsonb("options").$type<string[] | null>(),
  // Server-only. Never sent to the client before the answer is submitted.
  reference: jsonb("reference").notNull(),   // { answer?, rubric?, evidence? }
  explanation: text("explanation").notNull(),
}, (t) => [uniqueIndex("exercise_pos_uq").on(t.lessonId, t.section, t.position)]);

export const userAnswer = pgTable("user_answer", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  exerciseId: uuid("exercise_id").notNull().references(() => exercise.id, { onDelete: "cascade" }),
  submitted: text("submitted").notNull(),
  correctness: numeric("correctness", { precision: 4, scale: 3 }).notNull(), // 0..1
  feedback: jsonb("feedback").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("answer_once_uq").on(t.userId, t.exerciseId)]);

export const vocabularyItem = pgTable("vocabulary_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  articleId: uuid("article_id").references(() => article.id, { onDelete: "set null" }),
  expression: text("expression").notNull(),
  language: text("language").notNull().default("de"),
  meaning: text("meaning").notNull(),
  context: text("context"),
  example: text("example"),
  grammar: text("grammar"),
  register: text("register"),
  level: text("level"),
  topic: text("topic"),
  notes: text("notes"),
  mastered: boolean("mastered").notNull().default(false),
  box: integer("box").notNull().default(0),          // Leitner box 0..5
  lapses: integer("lapses").notNull().default(0),
  nextReviewAt: timestamp("next_review_at", { withTimezone: true }).notNull().defaultNow(),
  lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("vocab_user_expr_uq").on(t.userId, t.language, t.expression),
  index("vocab_due_idx").on(t.userId, t.nextReviewAt),
]);

export const subscription = pgTable("subscription", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  polarCustomerId: text("polar_customer_id").notNull(),
  polarSubscriptionId: text("polar_subscription_id").notNull().unique(),
  productId: text("product_id").notNull(),
  status: text("status").notNull(), // active | trialing | past_due | canceled | revoked | incomplete ...
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  // Out-of-order protection: only apply events with a newer provider timestamp.
  providerModifiedAt: timestamp("provider_modified_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("subscription_user_idx").on(t.userId)]);

export const usageRecord = pgTable("usage_record", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  action: text("action").notNull(), // lesson | ai_tokens | import
  quantity: integer("quantity").notNull().default(1),
  period: text("period").notNull(), // "2026-W51" (free) or "2026-12" (pro) or "day:2026-12-18"
  lessonId: uuid("lesson_id"),
  costMicroUsd: integer("cost_micro_usd").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("usage_user_period_idx").on(t.userId, t.action, t.period),
  // A lesson consumes quota at most once, even across retries.
  uniqueIndex("usage_lesson_once_uq").on(t.lessonId, t.action).where(sql`${t.action} = 'lesson'`),
  check("usage_qty_pos", sql`${t.quantity} >= 0`),
]);

export const polarWebhookEvent = pgTable("polar_webhook_event", {
  eventId: text("event_id").primaryKey(),
  eventType: text("event_type").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const appRateLimit = pgTable("app_rate_limit", {
  key: text("key").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.key, t.windowStart] })]);

export const lessonRelations = relations(lesson, ({ many, one }) => ({
  exercises: many(exercise),
  article: one(article, { fields: [lesson.articleId], references: [article.id] }),
}));
export const exerciseRelations = relations(exercise, ({ one }) => ({
  lesson: one(lesson, { fields: [exercise.lessonId], references: [lesson.id] }),
}));

/** Table used by Better Auth's database-backed rate limiter (rateLimit.storage = "database"). */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key"),
  count: integer("count"),
  lastRequest: bigint("last_request", { mode: "number" }),
});
