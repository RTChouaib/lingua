import Link from "next/link";

const FAQ: [string, string][] = [
  ["Which languages and levels are supported?", "German at B1, B2, C1 and C2 for now. More languages may follow."],
  ["Is this a translator or summariser?", "No. You read the full original article, then practise the language in it: comprehension, expressions, and writing your own sentences."],
  ["Can I use any article?", "Most public German articles work. If a site can't be read automatically, paste the text instead. Your articles are private to you."],
  ["What does the free plan include?", "Two complete lessons a week, the whole workflow, and basic vocabulary saving."],
  ["Will this make me C1?", "No tool can promise that. It gives you structured practice with the German you actually read."],
];

export default function Landing() {
  return (
    <main>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <span className="font-serif text-xl">Lingua</span>
        <nav className="flex gap-5 text-sm"><Link href="/pricing">Pricing</Link><Link href="/login">Sign in</Link></nav>
      </header>

      <section className="mx-auto grid max-w-5xl gap-12 px-5 py-14 md:grid-cols-2 md:items-center">
        <div>
          <h1 className="text-step-4 font-semibold leading-[1.08]">Turn the articles you read into language lessons.</h1>
          <p className="mt-5 max-w-md text-step-1 text-ink-2">Read authentic articles in German, practise the vocabulary and expressions that matter, and learn to use them naturally.</p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href="/signup" className="btn">Create your first lesson</Link>
            <a href="#how" className="text-sm text-forest underline">See how it works</a>
          </div>
          <p className="mt-3 text-sm text-ink-2">Free: 2 lessons a week. For German learners, B1–C2.</p>
        </div>

        {/* Illustrative sample of the real expression view, labelled as an example. */}
        <figure aria-label="Example of an expression card" className="border border-rule bg-white p-6">
          <figcaption className="mb-3 text-step--1 uppercase tracking-wide text-ink-2">Example</figcaption>
          <p className="font-serif text-step-1">in Betracht ziehen <span className="font-sans text-sm text-ink-2">C1</span></p>
          <p className="mt-1">to consider; to take into account</p>
          <p className="mt-3 font-serif text-ink-2">„Die Regierung zieht eine Verlängerung der Frist in Betracht.“</p>
          <p className="mt-3 text-sm text-ink-2">Nomen-Verb-Verbindung · etwas (Akk.) in Betracht ziehen · formal</p>
        </figure>
      </section>

      <section id="how" className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-step-2 font-semibold">How a lesson works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 lg:grid-cols-6">
          {[["Read", "The full article, in a clean reader."], ["Understand", "About five questions on the text as a whole."],
            ["Notice", "Expressions worth reusing, with grammar and register."], ["Recall", "Fill-in and choice exercises in context."],
            ["Use", "Write your own sentences and get precise feedback."], ["Review", "Save expressions and revisit them on a schedule."]].map(([t, d], i) => (
            <li key={t}><span className="text-sm text-ink-2">{i + 1}</span><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-ink-2">{d}</p></li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl border-t border-rule px-5 py-14">
        <h2 className="text-step-2 font-semibold">Pricing</h2>
        <p className="mt-3">Free: 2 lessons a week. Pro: €5.99 a month or €49 a year, 50 lessons a month. <Link href="/pricing" className="text-forest underline">Details</Link></p>
      </section>

      <section className="mx-auto max-w-3xl border-t border-rule px-5 py-14">
        <h2 className="text-step-2 font-semibold">Questions</h2>
        <dl className="mt-6 space-y-6">{FAQ.map(([q, a]) => <div key={q}><dt className="font-semibold">{q}</dt><dd className="mt-1 text-ink-2">{a}</dd></div>)}</dl>
      </section>

      <section className="border-t border-rule py-16 text-center">
        <h2 className="text-step-2 font-semibold">Start with an article you already want to read.</h2>
        <Link href="/signup" className="btn mt-6">Create your first lesson</Link>
      </section>
      <footer className="px-5 pb-10 text-center text-sm text-ink-2"><p>Your imported articles stay private to your account.</p><p className="mt-2 space-x-4"><a href="/legal/impressum">Impressum</a><a href="/legal/datenschutz">Datenschutz</a><a href="/legal/agb">AGB</a><a href="/legal/refund">Rückerstattung</a></p></footer>
    </main>
  );
}
