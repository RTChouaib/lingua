import { z } from "zod";

const schema = z.object({
  APP_URL: z.url(),
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  DEEPSEEK_API_KEY: z.string().min(1),
  AI_BASE_URL: z.url().default("https://api.deepseek.com"),
  AI_PRICE_FAST: z.string().default("0,0"),   // USD per 1M tokens: "input,output" (set from DeepSeek pricing)
  AI_PRICE_STRONG: z.string().default("0,0"),
  AI_MODEL_FAST: z.string().min(1),
  AI_MODEL_STRONG: z.string().min(1),
  POLAR_ENV: z.enum(["sandbox", "production"]),
  POLAR_ACCESS_TOKEN: z.string().min(1),
  POLAR_WEBHOOK_SECRET: z.string().min(1),
  POLAR_PRODUCT_MONTHLY_ID: z.string().min(1),
  POLAR_PRODUCT_YEARLY_ID: z.string().min(1),
  CRON_SECRET: z.string().min(16),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().min(3).default("Lingua <chouaib@by-rtc.com>"), // by-rtc.com must be verified in Resend
  ADMIN_EMAILS: z.string().default("rtchouaib@gmail.com"), // comma-separated
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validates lazily on first use and throws a message naming the bad keys (never values). */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${keys}`);
  }
  if (parsed.data.POLAR_ENV === "production" && !parsed.data.APP_URL.startsWith("https://")) {
    throw new Error("APP_URL must be https in production");
  }
  cached = parsed.data;
  return cached;
}
