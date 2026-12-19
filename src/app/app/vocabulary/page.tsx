"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

interface Item { id: string; expression: string; meaning: string; context: string | null; example: string | null; grammar: string | null;
  register: string | null; level: string | null; notes: string | null; mastered: boolean; box: number }

export default function Page() { return <Suspense><Vocabulary /></Suspense>; }

function Vocabulary() {
  const reviewMode = useSearchParams().get("review") === "1";
  const [q, setQ] = useState(""); const [level, setLevel] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [review, setReview] = useState(reviewMode);

  const load = useCallback(async () => {
    const p = new URLSearchParams(); if (q) p.set("q", q); if (level) p.set("level", level);
    const res = await fetch(`/api/vocab?${p}`); if (res.ok) setItems((await res.json()).items);
  }, [q, level]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);

  async function patch(id: string, body: object) { await fetch(`/api/vocab/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); load(); }
  async function remove(id: string) { if (confirm("Remove this expression?")) { await fetch(`/api/vocab/${id}`, { method: "DELETE" }); load(); } }

  if (review) return <Review onExit={() => { setReview(false); load(); }} />;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-step-2 font-semibold">My vocabulary</h1>
        <button className="btn" onClick={() => setReview(true)}>Start review</button>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <input className="field max-w-xs" type="search" placeholder="Search expressions" aria-label="Search expressions" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field max-w-[8rem]" aria-label="Filter by level" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">All levels</option>{["B1", "B2", "C1", "C2"].map((l) => <option key={l}>{l}</option>)}</select>
      </div>
      {items === null ? <p className="text-ink-2">Loading…</p> : items.length === 0 ? (
        <p className="text-ink-2">{q || level ? "No expressions match." : "Nothing saved yet. Finish a lesson and save the expressions you want to keep."}</p>
      ) : (
        <ul className="divide-y divide-rule border-y border-rule">
          {items.map((v) => (
            <li key={v.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-step-1">{v.expression} <span className="font-sans text-sm text-ink-2">{v.level}</span></h2>
                <span className="space-x-3 text-sm">
                  <button className="text-forest underline" onClick={() => patch(v.id, { mastered: !v.mastered })}>{v.mastered ? "Unmark mastered" : "Mark mastered"}</button>
                  <button className="text-bad underline" onClick={() => remove(v.id)}>Remove</button>
                </span>
              </div>
              <p>{v.meaning}</p>
              {v.example && <p className="mt-1 font-serif text-ink-2">{v.example}</p>}
              <p className="text-sm text-ink-2">{[v.grammar, v.register].filter(Boolean).join(" · ")}</p>
              <label className="mt-2 block text-sm">Notes
                <textarea className="field mt-1" defaultValue={v.notes ?? ""} maxLength={1000} rows={2} onBlur={(e) => e.target.value !== (v.notes ?? "") && patch(v.id, { notes: e.target.value })} />
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Review({ onExit }: { onExit: () => void }) {
  const [queue, setQueue] = useState<Item[] | null>(null); const [limited, setLimited] = useState(false);
  const [shown, setShown] = useState(false); const [guess, setGuess] = useState("");
  useEffect(() => { fetch("/api/review").then((r) => r.json()).then((d) => { setQueue(d.items); setLimited(d.limited); }); }, []);
  if (!queue) return <p className="text-ink-2">Loading…</p>;
  const card = queue[0];
  if (!card) return <div><p>Nothing is due right now.{limited && " The free plan reviews up to 5 expressions at a time."}</p><button className="btn mt-4" onClick={onExit}>Back to library</button></div>;

  async function grade(g: "again" | "hard" | "good" | "easy") {
    await fetch("/api/review", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: card!.id, grade: g }) });
    setQueue(queue!.slice(1)); setShown(false); setGuess("");
  }
  return (
    <div className="max-w-xl">
      <p className="text-sm text-ink-2">{queue.length} left</p>
      <h1 className="mt-2 font-serif text-step-2">{card.expression}</h1>
      {card.context && <p className="mt-1 font-serif text-ink-2">„{card.context.replace(card.expression, "___")}“</p>}
      {!shown ? (
        <div className="mt-6">
          <label className="block text-sm">What does it mean? Try to recall before you reveal.
            <input className="field mt-1" value={guess} onChange={(e) => setGuess(e.target.value)} />
          </label>
          <button className="btn mt-4" onClick={() => setShown(true)}>Show answer</button>
        </div>
      ) : (
        <div className="mt-6" aria-live="polite">
          <p>{card.meaning}</p>{card.example && <p className="mt-1 font-serif text-ink-2">{card.example}</p>}
          <p className="mt-5 text-sm text-ink-2">How well did you know it?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["again", "hard", "good", "easy"] as const).map((g) => <button key={g} className="btn btn-quiet capitalize" onClick={() => grade(g)}>{g}</button>)}
          </div>
        </div>
      )}
      <button className="mt-8 text-sm text-ink-2 underline" onClick={onExit}>End review</button>
    </div>
  );
}
