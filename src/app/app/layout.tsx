import { Logo } from "@/components/logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HttpError, requireUser } from "@/lib/session";
import { isAdminEmail } from "@/lib/admin";
import { SignOut } from "./sign-out";

export const metadata = { robots: { index: false, follow: false } };

const NAV = [
  ["/app", "Home"], ["/app/new", "New lesson"], ["/app/vocabulary", "My vocabulary"],
  ["/app/history", "History"], ["/app/settings", "Settings"],
] as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let admin = false;
  try { const u = await requireUser(); admin = isAdminEmail(u.email, u.emailVerified); } catch (e) { if (e instanceof HttpError) redirect("/login"); throw e; }
  return (
    <div className="mx-auto max-w-5xl px-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-4">
        <Logo href="/app" />
        <nav aria-label="Main" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {NAV.map(([href, label]) => <Link key={href} href={href} className="py-1 hover:text-forest">{label}</Link>)}
          {admin && <Link href="/admin" className="py-1 text-ink-2 hover:text-forest">Admin</Link>}
          <SignOut />
        </nav>
      </header>
      <div className="py-8">{children}</div>
    </div>
  );
}
