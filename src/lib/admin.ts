import { notFound } from "next/navigation";
import { HttpError, requireUser } from "./session";
import { env } from "./env";

export function isAdminEmail(email: string, verified: boolean): boolean {
  if (!verified) return false; // the address must have been proven via an emailed code
  const list = env().ADMIN_EMAILS.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

/** Server-side gate for every admin page. Non-admins get a plain 404, not a hint that /admin exists. */
export async function requireAdmin() {
  let user;
  try { user = await requireUser(); } catch (e) { if (e instanceof HttpError) notFound(); throw e; }
  if (!isAdminEmail(user.email, user.emailVerified)) notFound();
  return user;
}
