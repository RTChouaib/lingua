"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Preview { id: string; title: string; source: string | null; sourceUrl: string | null; language: string; readingMinutes: number; wordCount: number }

const FOCUS = [
  ["general", "General practice"], ["vocabulary", "Vocabulary and expressions"], ["grammar", "Grammar"],
  ["comprehension", "Reading comprehension"], ["idioms", "Idioms and collocations"],
] as const;

export default function NewLesson() {
  const router = useRouter();
  const [mode, setMode] = useState<"url" | "text">("url");
  const [url, setUrl] = useState(""); const [text, setText] = useState("");
  const [level, setLevel] = useState("B2"); const [focus, setFocus] = useState("general");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState<null | "import" | "create">(null);
  const [error, setError] = useState<string | null>(null);

  async function importArticle(e: React.FormEvent) {
    e.preventDefault(); setBusy("import"); setError(null); setPreview(null);
    const res = await fetch("/api/articles/preview", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(mode === "url" ? { url } : { text }) });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) { setError(data.error ?? "Import failed."); if (mode === "url") setError((data.error ?? "Import failed.") + " You can also paste the text."); return; }
    setPreview(data.article);
  }

  async function create() {
    if (!preview) return;
    setBusy("create"); setError(null);
    const res = await fetch("/api/lessons", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ articleId: preview.id, level, focus }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(null); setError(data.error ?? "Could not create the lesson."); return; }
    router.push(`/app/lesson/${data.lessonId}`);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-step-2 font-semibold">New lesson</h1>
      <p className="mb-6 mt-1 text-ink-2">Paste a link or the text of a German article. You'll check it before anything is created or counted.</p>
      <div role="tablist" aria-label="Article source" className="mb-4 flex gap-5 border-b border-rule text-sm">
        {(["url", "text"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={`-mb-px border-b-2 py-2 ${mode === m ? "border-forest font-medium" : "border-transparent text-ink-2"}`}>
            {m === "url" ? "Article link" : "Paste text"}
          </button>
        ))}
      </div>

      <form onSubmit={importArticle} className="space-y-4">
        {mode === "url" ? (
          <label className="block text-sm">Article URL
            <input className="field mt-1" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.zeit.de/…" />
          </label>
        ) : (
          <label className="block text-sm">Article text
            <textarea className="field mt-1 h-56" required minLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a German article (at least about 120 words)." />
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <p className="text-sm"><span className="block text-ink-2">Language</span><span className="mt-1 block py-2.5">German</span></p>
          <label className="block text-sm">Your level <span className="text-ink-2">(sets how demanding the exercises are)</span>
            <select className="field mt-1" value={level} onChange={(e) => setLevel(e.target.value)}>
              {["B1", "B2", "C1", "C2"].map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        </div>
        <button className="btn" disabled={busy !== null}>{busy === "import" ? "Reading the article…" : "Check article"}</button>
      </form>

      {error && <p role="alert" className="mt-4 text-sm text-bad">{error}</p>}

      {preview && (
        <section aria-live="polite" className="mt-8 border-t border-rule pt-6">
          <p className="text-sm text-ink-2">Is this the right article?</p>
          <h2 className="mt-1 font-serif text-step-1">{preview.title}</h2>
          <p className="text-sm text-ink-2">{preview.source ?? "Pasted text"} · German · about {preview.readingMinutes} min read · {preview.wordCount} words</p>
          <label className="mt-5 block max-w-sm text-sm">Learning focus
            <select className="field mt-1" value={focus} onChange={(e) => setFocus(e.target.value)}>
              {FOCUS.map(([v, l]) => <option key={v} value={v}>{l}{v !== "general" ? " (Pro)" : ""}</option>)}
            </select>
          </label>
          <div className="mt-5 flex gap-3">
            <button className="btn" onClick={create} disabled={busy !== null}>{busy === "create" ? "Creating…" : "Create lesson"}</button>
            <button className="btn btn-quiet" onClick={() => setPreview(null)}>Choose another</button>
          </div>
        </section>
      )}
    </div>
  );
}
