import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getOptionalUser } from "@/lib/session";
import { AuthForm } from "../auth-form";

export const metadata = { title: "Create your account", robots: { index: false, follow: true } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  // Already signed in: go straight to the app (or the page they were heading to).
  if (await getOptionalUser()) {
    const { next } = await searchParams;
    redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/app");
  }
  return <Suspense><AuthForm mode="signup" /></Suspense>;
}
