import { headers } from "next/headers";
import { auth } from "./auth";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Central authentication gate. Every protected route handler and server action calls this first. */
export async function requireUser() {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s?.user) throw new HttpError(401, "Please sign in.");
  return s.user;
}

/** Like requireUser, but returns null for visitors who are not signed in. For public pages only. */
export async function getOptionalUser() {
  try { const s = await auth.api.getSession({ headers: await headers() }); return s?.user ?? null; } catch { return null; }
}

export function toResponse(e: unknown): Response {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error("unhandled", e instanceof Error ? e.name : "unknown"); // no payloads in logs
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
