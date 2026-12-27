import { Logo } from "@/components/logo";
import Link from "next/link";
import { getOptionalUser } from "@/lib/session";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

export const metadata = {
  ...pageMetadata({ title: "Lingua: German Reading Practice with Real Articles", description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: "Lingua: German Reading Practice with Real Articles" },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/logo-mark.svg`, email: "chouaib@by-rtc.com" },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: "en", publisher: { "@id": `${SITE_URL}/#org` } },
    {
      "@type": "WebApplication", name: SITE_NAME, url: SITE_URL, description: SITE_DESCRIPTION,
      applicationCategory: "EducationalApplication", operatingSystem: "Web", publisher: { "@id": `${SITE_URL}/#org` },
      offers: [
        { "@type": "Offer", name: "Free", price: "0", priceCurrency: "EUR" },
        { "@type": "Offer", name: "Pro monthly", price: "5.99", priceCurrency: "EUR" },
        { "@type": "Offer", name: "Pro yearly", price: "49", priceCurrency: "EUR" },
      ],
    },
  ],
};

const FAQ: [string, string][] = [
  ["Which languages and levels are supported?", "German at B1, B2, C1 and C2 for now. More languages may follow."],
  ["Is this a translator or summariser?", "No. You read the full original article, then practise the language in it: comprehension, expressions, and writing your own sentences."],
  ["Can I use any article?", "Most public German articles work. If a site can't be read automatically, paste the text instead. Your articles are private to you."],
  ["What does the free plan include?", "Two complete lessons a week, the whole workflow, and up to 100 saved expressions."],
  ["Will this make me C1?", "No tool can promise that. It gives you structured practice with the German you actually read."],
];

const TRUST: [string, string][] = [
  ["The article stays the original", "You read the full German text, not a summary or a rewrite."],
  ["Answers point back to the text", "Quotes and context sentences in a lesson are checked against the article, so explanations refer to what you actually read."],
  ["Private by default", "Articles you import are visible only to your account."],
  ["No charge for failures", "A lesson only counts against your quota once it has been generated successfully."],
  ["Cancel from Settings", "Pro stays active until the end of the period you paid for."],
];

function Cta({ signedIn, className = "" }: { signedIn: boolean; className?: string }) {
  return <Link href={signedIn ? "/app/new" : "/signup"} className={`btn btn-lg ${className}`}>{signedIn ? "Create a lesson" : "Create your first lesson"}</Link>;
}

export default async function Landing() {
  const signedIn = !!(await getOptionalUser());
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-6 text-sm">
          <a href="#how" className="hidden sm:inline">How it works</a>
          <Link href="/pricing">Pricing</Link>
          {signedIn ? <Link href="/app" className="btn">Open app</Link> : <Link href="/login">Sign in</Link>}
        </nav>
      </header>

      {/* Hero: what it is, who it is for, and the real shape of the product. */}
      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-12 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div>
          <p className="eyebrow">German reading practice · B1 to C2</p>
          <h1 className="mt-4 text-[clamp(2.25rem,5.5vw,3.5rem)] font-semibold leading-[1.06]">Read real German. Keep the words you meet.</h1>
          <p className="mt-6 max-w-lg text-step-1 text-ink-2">Paste any German article. Lingua keeps the original text and builds a lesson around it: questions on what you read, the expressions worth reusing, and exercises that make you use them.</p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Cta signedIn={signedIn} />
            <a href="#how" className="text-sm text-forest underline">See what a lesson contains</a>
          </div>
          <p className="mt-4 text-sm text-ink-2">Free plan: 2 lessons a week. Sign in with an email code, no password.</p>
        </div>

        <figure aria-label="Example of the lesson reader" className="panel p-6 sm:p-8">
          <figcaption className="eyebrow mb-4">Example lesson · reader</figcaption>
          <p className="font-serif text-[1.1875rem] leading-[1.75]">
            Nach monatelangen Verhandlungen <span className="mark">zieht</span> die Stadt nun <span className="mark">in Betracht</span>, den Radverkehr im Zentrum stärker zu fördern. Ob das Vorhaben umgesetzt wird, <span className="mark">hängt</span> allerdings von der Finanzierung <span className="mark">ab</span>.
          </p>
          <div className="mt-5 border-l-2 border-forest bg-paper-2 p-4 text-sm">
            <p className="font-serif text-step-1">in Betracht ziehen <span className="pill ml-1">C1</span></p>
            <p className="mt-1">to consider, to take into account</p>
            <p className="mt-2 text-ink-2">Nomen-Verb-Verbindung · etwas (Akk.) in Betracht ziehen · formal</p>
            <p className="mt-3 text-forest">Save to vocabulary</p>
          </div>
        </figure>
      </section>

      {/* Why not just read: the honest contrast. */}
      <section className="border-y border-rule bg-paper-2">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1fr_1.4fr]">
          <h2 className="text-step-3 font-semibold leading-tight">Reading alone is good. It just doesn’t make you use the language.</h2>
          <dl className="grid gap-px overflow-hidden border border-rule bg-rule sm:grid-cols-2">
            <div className="bg-paper p-6"><dt className="eyebrow">Reading an article</dt>
              <dd className="mt-3 space-y-2 text-ink-2"><p>You meet useful phrases and forget most of them.</p><p>You look up words, but not the patterns around them.</p><p>Nobody checks whether you understood.</p></dd></div>
            <div className="bg-white p-6"><dt className="eyebrow text-forest">Reading with Lingua</dt>
              <dd className="mt-3 space-y-2"><p>The expressions are picked out, with grammar and register.</p><p>You answer questions that point back to the text.</p><p>You write your own sentences and get precise corrections, then review on a schedule.</p></dd></div>
          </dl>
        </div>
      </section>

      {/* What happens after you paste: three real moments of a lesson. */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-20">
        <p className="eyebrow">What happens when you paste an article</p>
        <h2 className="mt-3 max-w-2xl text-step-3 font-semibold leading-tight">A lesson in six steps, about a minute after you paste.</h2>
        <ol className="mt-10 flex flex-wrap gap-x-8 gap-y-2 border-b border-rule pb-4 text-sm">
          {["Read", "Understand", "Expressions", "Recall", "Use", "Review"].map((t, i) => <li key={t}><span className="text-ink-2">{i + 1}</span> <span className="font-medium">{t}</span></li>)}
        </ol>

        <div className="mt-12 grid gap-10 lg:grid-cols-3">
          <figure>
            <figcaption className="eyebrow mb-3">2 · Understand</figcaption>
            <div className="panel p-5">
              <p className="font-serif text-step-1 leading-snug">Wovon hängt die Umsetzung des Vorhabens laut Text ab?</p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="rounded-[var(--radius-control)] border border-rule p-3">Von den Verhandlungen</li>
                <li className="rounded-[var(--radius-control)] border border-forest bg-forest-soft p-3">Von der Finanzierung</li>
                <li className="rounded-[var(--radius-control)] border border-rule p-3">Vom Radverkehr</li>
              </ul>
              <p className="mt-4 border-l-2 border-forest pl-3 text-sm text-ink-2">From the article: “…hängt allerdings von der Finanzierung ab.”</p>
            </div>
            <p className="mt-3 text-sm text-ink-2">Questions are in German and each answer quotes the passage it comes from.</p>
          </figure>

          <figure>
            <figcaption className="eyebrow mb-3">3 · Expressions</figcaption>
            <div className="panel p-5">
              <p className="font-serif text-step-1">abhängen von <span className="pill ml-1">B2</span></p>
              <p className="mt-1 text-sm">to depend on</p>
              <p className="mt-3 font-serif text-ink-2">„Das hängt von der Finanzierung ab.“</p>
              <p className="mt-3 text-sm text-ink-2">trennbares Verb · hängt … ab · Dativ nach „von“ · neutral</p>
            </div>
            <p className="mt-3 text-sm text-ink-2">Each expression comes with grammar, register and its sentence from your article. Save the ones you want.</p>
          </figure>

          <figure>
            <figcaption className="eyebrow mb-3">5 · Use</figcaption>
            <div className="panel p-5 text-sm">
              <p className="text-ink-2">Your sentence</p>
              <p className="mt-1 font-serif text-base">Ich ziehe in Betracht, nach Berlin <span className="underline decoration-bad decoration-wavy">zu umziehen</span>.</p>
              <p className="mt-4"><span className="text-ink-2">Correction:</span> <strong>umzuziehen</strong></p>
              <p className="mt-1 text-ink-2">With separable verbs, <em>zu</em> sits between prefix and verb.</p>
            </div>
            <p className="mt-3 text-sm text-ink-2">You write your own sentences with the new expressions and get specific feedback.</p>
          </figure>
        </div>
        <p className="mt-8 text-xs text-ink-2">The screens above use an invented sample text to show the format.</p>
      </section>

      {/* What you learn. */}
      <section className="border-t border-rule">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[1fr_1.4fr]">
          <h2 className="text-step-3 font-semibold leading-tight">What you actually take away</h2>
          <ul className="divide-y divide-rule border-y border-rule">
            {[["Word combinations, not single words", "Collocations and fixed expressions as they are used in real articles."],
              ["Grammar attached to the phrase", "The case, the pattern and whether the word is separable, stored with each expression."],
              ["Register", "Whether a phrase is neutral, formal or colloquial, so you know where to use it."],
              ["A library that resurfaces", "Saved expressions come back on a spaced-repetition schedule."]].map(([t, d]) => (
              <li key={t} className="py-4"><p className="font-semibold">{t}</p><p className="mt-1 text-ink-2">{d}</p></li>))}
          </ul>
        </div>
      </section>

      {/* Trust. */}
      <section className="border-t border-rule bg-paper-2">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-step-3 font-semibold">How Lingua treats your reading and your data</h2>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {TRUST.map(([t, d]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="mt-1 text-ink-2">{d}</dd></div>)}
          </dl>
          <p className="mt-10 text-sm text-ink-2">Lessons are generated with an AI model (DeepSeek). Details are in the <Link className="underline" href="/legal/datenschutz">privacy policy</Link>.</p>
        </div>
      </section>

      {/* Plans. */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-step-3 font-semibold">Start free. Upgrade when you read more.</h2>
        <div className="mt-10 grid gap-px overflow-hidden border border-rule bg-rule md:grid-cols-2">
          <div className="bg-white p-7">
            <p className="eyebrow">Free</p><p className="mt-2 font-serif text-step-3">€0</p>
            <ul className="mt-5 space-y-2 text-sm"><li>2 complete lessons a week</li><li>The full reading and exercise workflow</li><li>Save up to 100 expressions</li><li>Review 5 expressions at a time</li></ul>
            <Link href="/signup" className="btn btn-quiet mt-7">Create your first lesson</Link>
          </div>
          <div className="bg-white p-7">
            <p className="eyebrow text-forest">Pro</p><p className="mt-2 font-serif text-step-3">€5.99 <span className="font-sans text-base text-ink-2">a month</span></p>
            <p className="text-sm text-ink-2">or €49 a year</p>
            <ul className="mt-4 space-y-2 text-sm"><li>50 lessons a month</li><li>Unlimited saved expressions and full spaced-repetition review</li><li>Full lesson history and advanced learning options</li></ul>
            <Link href="/pricing" className="btn mt-7">See Pro</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl border-t border-rule px-5 py-20">
        <h2 className="text-step-2 font-semibold">Questions</h2>
        <div className="mt-6 divide-y divide-rule border-y border-rule">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4"><summary className="cursor-pointer list-none font-semibold marker:hidden">{q}</summary><p className="mt-2 text-ink-2">{a}</p></details>
          ))}
        </div>
      </section>

      <section className="bg-forest py-20 text-center text-forest-ink">
        <h2 className="mx-auto max-w-xl px-5 text-step-3 font-semibold leading-tight">Start with an article you already want to read.</h2>
        <Link href="/signup" className="btn btn-lg mt-8 !border-white !bg-white !text-forest hover:!bg-paper-2">Create your first lesson</Link>
      </section>
      <footer className="px-5 py-10 text-center text-sm text-ink-2">
        <p>Your imported articles stay private to your account.</p>
        <p className="mt-2 space-x-4"><Link href="/legal/impressum">Impressum</Link><Link href="/legal/datenschutz">Datenschutz</Link><Link href="/legal/agb">AGB</Link><Link href="/legal/refund">Rückerstattung</Link></p>
      </footer>
    </main>
  );
}
