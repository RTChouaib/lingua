"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

type Block = { type: "h" | "p"; text: string };
interface Expr { expression: string; contextSentence: string; meaning: string; example: string; register: string; patterns: string[]; level: string; grammar: string; kind: string }
interface Ex { id: string; section: "comprehension" | "vocabulary" | "production"; type: string; prompt: string; options: string[] | null;
  answer: { correctness: number; feedback: any; submitted: string } | null }
interface Data {
  lesson: { id: string; status: string; error: string | null; completedAt: string | null; stage: string | null };
  article: { id: string; title: string; source: string | null; sourceUrl: string | null; readingMinutes: number; content: Block[] };
  expressions: Expr[] | null; exercises: Ex[];
}
type Step = "reading" | "comprehension" | "expressions" | "vocabulary" | "production" | "results";
const STEPS: Step[] = ["reading", "comprehension", "expressions", "vocabulary", "production", "results"];
const LABEL: Record<Step, string> = { reading: "Read", comprehension: "Understand", expressions: "Expressions", vocabulary: "Recall", production: "Use", results: "Review" };

export default function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("reading");

  const load = useCallback(async () => {
    const res = await fetch(`/api/lessons/${id}`);
    if (!res.ok) { setError(res.status === 404 ? "We couldn't find that lesson." : "Could not load the lesson."); return null; }
    const d: Data = await res.json(); setData(d); return d;
  }, [id]);

  // Poll while generating.
  useEffect(() => {
    let stop = false;
    (async () => {
      let d = await load();
      while (!stop && d && (d.lesson.status === "queued" || d.lesson.status === "generating")) {
        await new Promise((r) => setTimeout(r, 2500));
        d = await load();
      }
    })();
    return () => { stop = true; };
  }, [load]);

  async function retry() { await fetch(`/api/lessons/${id}`, { method: "POST" }); setData(null); location.reload(); }

  if (error) return <p role="alert" className="text-bad">{error} <Link href="/app" className="underline">Back home</Link></p>;
  if (!data) return <div aria-busy="true" aria-label="Loading lesson" className="max-w-xl space-y-4"><div className="skeleton h-9" /><div className="skeleton h-40" /></div>;

  const { lesson, article } = data;
  if (lesson.status === "queued" || lesson.status === "generating") {
    const done = (lesson.stage ?? "").split(",").filter(Boolean).length;
    return (
      <div aria-live="polite" className="max-w-xl">
        <h1 className="font-serif text-step-2">{article.title}</h1>
        <ol className="mt-6 space-y-2 text-sm">
          {["Reading the article", "Finding expressions", "Writing comprehension questions", "Building vocabulary exercises", "Preparing writing tasks"].map((t, k) => (
            <li key={t} className={k < done ? "text-ink-2" : k === done ? "font-medium" : "text-ink-2"}>
              <span aria-hidden className="mr-2 inline-block w-4">{k < done ? "✓" : k === done ? "›" : "·"}</span>{t}{k === done && "…"}
            </li>
          ))}
        </ol>
        <p className="mt-1 text-sm text-ink-2">This usually takes under a minute. You can leave this page; the lesson will be here when you return.</p>
      </div>
    );
  }
  if (lesson.status === "failed") {
    return (
      <div role="alert" className="max-w-xl">
        <h1 className="font-serif text-step-2">{article.title}</h1>
        <p className="mt-4 text-bad">{lesson.error === "quota_exhausted" ? "You've used all your lessons for this period." : "The lesson couldn't be generated."}</p>
        <p className="mt-1 text-sm text-ink-2">You haven't been charged for this attempt.</p>
        {lesson.error !== "quota_exhausted" && <button className="btn mt-4" onClick={retry}>Try again</button>}
      </div>
    );
  }

  return (
    <div>
      <nav aria-label="Lesson progress" className="sticky top-0 z-10 -mx-5 mb-8 border-b border-rule bg-paper/95 px-5 py-3 backdrop-blur">
        <ol className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {STEPS.map((s, k) => {
            const cur = STEPS.indexOf(step);
            return (
              <li key={s} aria-current={s === step ? "step" : undefined}
                className={s === step ? "font-medium text-forest" : k < cur ? "text-ink-2" : "text-ink-2"}>
                <span aria-hidden className="mr-1.5 inline-block w-3 text-center">{k < cur ? "✓" : k + 1}</span>{LABEL[s]}
              </li>
            );
          })}
        </ol>
        <div className="mt-2 h-0.5 bg-rule" aria-hidden><div className="h-full bg-forest transition-[width]" style={{ width: `${(STEPS.indexOf(step) / (STEPS.length - 1)) * 100}%` }} /></div>
      </nav>
      {step === "reading" && <Reading data={data} onDone={() => setStep("comprehension")} />}
      {step === "comprehension" && <Exercises key="c" section="comprehension" data={data} reload={load} onDone={() => setStep("expressions")} />}
      {step === "expressions" && <Expressions data={data} onDone={() => setStep("vocabulary")} />}
      {step === "vocabulary" && <Exercises key="v" section="vocabulary" data={data} reload={load} onDone={() => setStep("production")} />}
      {step === "production" && <Exercises key="p" section="production" data={data} reload={load} onDone={() => setStep("results")} />}
      {step === "results" && <Results data={data} />}
    </div>
  );
}

function Reading({ data, onDone }: { data: Data; onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const on = () => { const h = document.documentElement; setProgress(Math.min(100, Math.round((h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100))); };
    on(); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on);
  }, []);
  const a = data.article;
  const [active, setActive] = useState<Expr | null>(null);
  const exprs = (data.expressions ?? []).filter((e) => e.expression.length > 2);
  const esc = (t: string) => t.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
  const pattern = exprs.length ? new RegExp("(" + exprs.map((e) => esc(e.expression)).join("|") + ")", "gi") : null;
  const render = (text: string) => !pattern ? text : text.split(pattern).map((part, k) => {
    const hit = exprs.find((e) => e.expression.toLowerCase() === part.toLowerCase());
    return hit ? <button key={k} type="button" className="mark cursor-pointer text-left" aria-expanded={active === hit} onClick={() => setActive(active === hit ? null : hit)}>{part}</button> : part;
  });
  return (
    <article>
      <div className="fixed inset-x-0 bottom-0 z-10 h-0.5 bg-rule" aria-hidden><div className="h-full bg-sage" style={{ width: `${progress}%` }} /></div>
      <h1 className="max-w-[24ch] font-serif text-step-3 leading-tight">{a.title}</h1>
      <p className="mt-2 text-sm text-ink-2">{a.source ?? "Pasted text"} · {a.readingMinutes} min
        {a.sourceUrl && <> · <a className="underline" href={a.sourceUrl} target="_blank" rel="noopener noreferrer">Original article</a></>}</p>
      <div className="article-body mt-8">
        {a.content.map((b, i) => b.type === "h" ? <h2 key={i}>{b.text}</h2> : <p key={i}>{render(b.text)}</p>)}
      </div>
      {exprs.length > 0 && <p className="mt-2 text-sm text-ink-2">Highlighted phrases are expressions from this lesson. Tap one to see its meaning.</p>}
      {active && (
        <aside role="region" aria-live="polite" aria-label="Expression" className="sticky bottom-4 mt-6 max-w-xl border border-rule border-l-2 border-l-forest bg-white p-4 text-sm shadow-sm">
          <p className="font-serif text-step-1">{active.expression} <span className="pill ml-1">{active.level}</span></p>
          <p className="mt-1">{active.meaning}</p>
          <p className="mt-2 text-ink-2">{active.grammar} · {active.register}</p>
          <button className="mt-2 text-forest underline" onClick={() => setActive(null)}>Close</button>
        </aside>
      )}
      <div className="mt-10 border-t border-rule pt-6">
        <button className="btn" onClick={() => { window.scrollTo(0, 0); onDone(); }}>I've finished reading — start the exercises</button>
      </div>
    </article>
  );
}

function Exercises({ section, data, reload, onDone }: { section: Ex["section"]; data: Data; reload: () => Promise<unknown>; onDone: () => void }) {
  const list = data.exercises.filter((e) => e.section === section);
  const firstOpen = list.findIndex((e) => !e.answer);
  const [i, setI] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<any>(list[i]?.answer ? { correctness: list[i]!.answer!.correctness, feedback: list[i]!.answer!.feedback } : null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const ex = list[i];
  const ref = useRef<HTMLDivElement>(null);
  if (!ex) { return <div><p>No exercises in this section.</p><button className="btn mt-4" onClick={onDone}>Continue</button></div>; }

  async function submit() {
    setBusy(true); setErr(null);
    const res = await fetch(`/api/exercises/${ex!.id}/answer`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answer: value }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(d.error ?? "Could not check your answer."); return; }
    setResult(d); await reload(); ref.current?.focus();
  }
  function next() { if (i + 1 >= list.length) onDone(); else { const n = list[i + 1]!; setI(i + 1); setValue(""); setResult(n.answer ? { correctness: n.answer.correctness, feedback: n.answer.feedback } : null); } }
  const fb = result?.feedback;

  return (
    <div className="max-w-2xl">
      <p className="text-sm text-ink-2">{section === "comprehension" ? "Comprehension" : section === "vocabulary" ? "Expressions in context" : "Use what you've learned"} · {i + 1} of {list.length}</p>
      <h2 className="mt-2 font-serif text-step-1 leading-snug">{ex.prompt}</h2>

      {ex.options ? (
        <fieldset className="mt-5 space-y-2" disabled={!!result}>
          <legend className="sr-only">Choose one answer</legend>
          {ex.options.map((o) => (
            <label key={o} className={`flex cursor-pointer gap-3 rounded-[var(--radius-control)] border p-3 ${value === o ? "border-forest bg-forest-soft" : "border-rule"} ${result && fb?.correctAnswer === o ? "border-ok" : ""}`}>
              <input type="radio" name="opt" checked={value === o} onChange={() => setValue(o)} className="mt-1 accent-[var(--color-forest)]" /><span>{o}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <label className="mt-5 block text-sm">Your answer
          <textarea className="field mt-1 h-32" value={value} onChange={(e) => setValue(e.target.value)} maxLength={1500} readOnly={!!result} />
        </label>
      )}

      {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}
      {!result && <button className="btn mt-5" onClick={submit} disabled={busy || !value.trim()}>{busy ? "Checking…" : "Check answer"}</button>}

      {result && (
        <div ref={ref} tabIndex={-1} aria-live="polite" className="mt-6 border-l-2 border-forest pl-4 outline-none">
          <p className={`font-medium ${result.correctness >= 0.7 ? "text-ok" : result.correctness >= 0.4 ? "text-warn" : "text-bad"}`}>{fb?.summary}</p>
          {fb?.correctAnswer && <p className="mt-1 text-sm">Answer: <strong>{fb.correctAnswer}</strong></p>}
          {fb?.evidence && <p className="mt-1 text-sm text-ink-2">From the article: “{fb.evidence}”</p>}
          {fb?.explanation && <p className="mt-2 text-sm">{fb.explanation}</p>}
          {fb?.issues?.map((x: any, k: number) => (
            <div key={k} className="mt-3 text-sm"><p><span className="text-ink-2">{x.kind.replace("_", " ")}:</span> “{x.quote}” → <strong>{x.better}</strong></p><p className="text-ink-2">{x.why}</p></div>
          ))}
          {fb?.alternative && <p className="mt-3 text-sm">More idiomatic: <em>{fb.alternative}</em></p>}
          {result.modelAnswer && <p className="mt-3 text-sm text-ink-2">Example answer: {result.modelAnswer}</p>}
          <button className="btn mt-5" onClick={next}>{i + 1 >= list.length ? "Continue" : "Next"}</button>
        </div>
      )}
    </div>
  );
}

function Expressions({ data, onDone }: { data: Data; onDone: () => void }) {
  const [saved, setSaved] = useState<Record<string, "saved" | "error" | "limit">>({});
  async function save(e: Expr) {
    const res = await fetch("/api/vocab", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ articleId: data.article.id, expression: e.expression, meaning: e.meaning, context: e.contextSentence, example: e.example,
        grammar: e.grammar, register: e.register, level: e.level }) });
    setSaved((s) => ({ ...s, [e.expression]: res.ok || res.status === 409 ? "saved" : res.status === 402 ? "limit" : "error" }));
  }
  return (
    <div className="max-w-2xl">
      <h2 className="text-step-2 font-semibold">Useful expressions</h2>
      <p className="mt-1 text-ink-2">Worth learning from this article. Save the ones you want to keep.</p>
      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {(data.expressions ?? []).map((e) => (
          <li key={e.expression} className="py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-step-1">{e.expression} <span className="font-sans text-sm text-ink-2">{e.level}</span></h3>
              <button className="btn btn-quiet" disabled={saved[e.expression] === "saved"} onClick={() => save(e)}>
                {saved[e.expression] === "saved" ? "Saved" : "Save"}</button>
            </div>
            <p className="mt-1">{e.meaning}</p>
            <p className="mt-2 font-serif text-ink-2">„{e.contextSentence}“</p>
            <p className="mt-1 font-serif">{e.example}</p>
            <p className="mt-2 text-sm text-ink-2">{e.grammar} · {e.register}{e.patterns.length > 0 && <> · {e.patterns.join("; ")}</>}</p>
            {saved[e.expression] === "limit" && <p role="alert" className="mt-1 text-sm text-bad">Free library is full. <Link href="/pricing" className="underline">Upgrade</Link></p>}
            {saved[e.expression] === "error" && <p role="alert" className="mt-1 text-sm text-bad">Couldn't save. Try again.</p>}
          </li>
        ))}
      </ul>
      <button className="btn mt-6" onClick={onDone}>Practise these</button>
    </div>
  );
}

function Results({ data }: { data: Data }) {
  const [r, setR] = useState<any>(null);
  useEffect(() => { fetch(`/api/lessons/${data.lesson.id}/complete`, { method: "POST" }).then((x) => x.json()).then(setR); }, [data.lesson.id]);
  if (!r) return <p className="text-ink-2">Calculating…</p>;
  const pct = (s: { score: number }) => `${Math.round(s.score * 100)}%`;
  const missed = data.exercises.filter((e) => r.reviewExerciseIds.includes(e.id));
  return (
    <div className="max-w-2xl">
      <h2 className="text-step-2 font-semibold">Lesson complete</h2>
      <p className="mt-1 text-ink-2">{data.article.title}</p>
      <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-rule py-4 text-sm">
        <div><dt className="text-ink-2">Comprehension</dt><dd className="text-step-1">{pct(r.comprehension)}</dd></div>
        <div><dt className="text-ink-2">Expressions</dt><dd className="text-step-1">{pct(r.vocabulary)}</dd></div>
        <div><dt className="text-ink-2">Production</dt><dd className="text-step-1">{pct(r.production)}</dd></div>
      </dl>
      {missed.length > 0 && <section className="mt-6"><h3 className="font-semibold">Worth another look</h3>
        <ul className="mt-2 list-disc pl-5 text-sm">{missed.map((m) => <li key={m.id}>{m.prompt}</li>)}</ul></section>}
      <div className="mt-8 flex gap-3"><Link href="/app/vocabulary" className="btn">Review my vocabulary</Link><Link href="/app/new" className="btn btn-quiet">Another article</Link></div>
    </div>
  );
}
