import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "./env";
import { sendLoginCode } from "./email";
import { rateLimit } from "./rate-limit";
import { HttpError } from "./session";

export const auth = betterAuth({
  baseURL: env().APP_URL,
  secret: env().BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // Passwordless: no password sign-in at all. Signing in with a mailed code also verifies the address.
  emailAndPassword: { enabled: false },
  user: {
    additionalFields: {
      level: { type: "string", required: false, defaultValue: "B2", input: true },
      explanationLanguage: { type: "string", required: false, defaultValue: "en", input: true },
    },
    deleteUser: { enabled: true },
  },
  session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
  advanced: {
    useSecureCookies: env().APP_URL.startsWith("https://"),
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
  },
  rateLimit: {
    enabled: true, storage: "database", window: 60, max: 30,
    customRules: {
      "/email-otp/send-verification-otp": { window: 60, max: 3 },
      "/sign-in/email-otp": { window: 60, max: 8 },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,        // 10 minutes
      allowedAttempts: 5,    // code is invalidated after 5 wrong guesses (brute-force protection)
      async sendVerificationOTP({ email, otp }) {
        const e = email.trim().toLowerCase();
        try {
          await rateLimit(`otp-email:${e}`, 5, 3600); // cap mails per address
        } catch (err) {
          if (err instanceof HttpError) return;       // over the cap: stay silent
          console.error("otp_ratelimit_check_failed", err instanceof Error ? err.message : "unknown"); // a DB problem must not block login
        }
        await sendLoginCode(e, otp);
      },
    }),
    nextCookies(),
  ],
});
