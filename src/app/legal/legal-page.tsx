import { Logo } from "@/components/logo";
import Link from "next/link";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main lang="de" className="mx-auto max-w-2xl px-5 py-12">
      <Logo />
      <h1 className="mt-10 text-step-3 font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-ink-2">Stand: {updated}</p>
      <div className="mt-8 space-y-4 leading-relaxed [&_h2]:mt-8 [&_h2]:text-step-1 [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_a]:text-forest [&_a]:underline">{children}</div>
      <LegalNav />
    </main>
  );
}

export function LegalNav() {
  return (
    <nav aria-label="Rechtliches" className="mt-12 flex flex-wrap gap-x-5 gap-y-1 border-t border-rule pt-5 text-sm">
      <Link href="/legal/impressum">Impressum</Link><Link href="/legal/datenschutz">Datenschutz</Link>
      <Link href="/legal/agb">AGB</Link><Link href="/legal/refund">Rückerstattung</Link>
    </nav>
  );
}
