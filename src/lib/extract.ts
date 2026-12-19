import { createHash } from "node:crypto";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import sanitizeHtml from "sanitize-html";

export type Block = { type: "h" | "p"; text: string };
export interface Extracted {
  title: string;
  sourceName: string | null;
  blocks: Block[];
  wordCount: number;
  language: string;
  readingMinutes: number;
  contentHash: string;
}

export const MAX_WORDS = 4000;
export const MIN_WORDS = 120;

const DE_STOP = ["der", "die", "das", "und", "nicht", "ist", "ein", "eine", "mit", "auf", "für", "den", "dem", "sich", "auch", "von", "zu", "wird", "dass", "sie", "es", "im", "an", "als"];
const EN_STOP = ["the", "and", "is", "of", "to", "in", "that", "it", "for", "with", "as", "was", "on", "are", "this"];

export function detectLanguage(text: string): "de" | "en" | "other" {
  const words = text.toLowerCase().match(/[a-zäöüß]+/g) ?? [];
  if (words.length < 30) return "other";
  const sample = words.slice(0, 800);
  const score = (list: string[]) => sample.filter((w) => list.includes(w)).length / sample.length;
  const de = score(DE_STOP), en = score(EN_STOP);
  if (de > 0.12 && de > en * 1.5) return "de";
  if (en > 0.12 && en > de * 1.5) return "en";
  return "other";
}

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const strip = (html: string) => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });

function finish(title: string, sourceName: string | null, blocks: Block[]): Extracted {
  const text = blocks.map((b) => b.text).join("\n");
  const wordCount = (text.match(/\S+/g) ?? []).length;
  return {
    title: clean(title).slice(0, 200) || "Untitled",
    sourceName,
    blocks,
    wordCount,
    language: detectLanguage(text),
    readingMinutes: Math.max(1, Math.round(wordCount / 200)),
    contentHash: createHash("sha256").update(text).digest("hex"),
  };
}

/** Scripts never run: JSDOM defaults to runScripts undefined and resources are not loaded. */
export function extractFromHtml(html: string, finalUrl: string): Extracted {
  const dom = new JSDOM(html, { url: finalUrl });
  const parsed = new Readability(dom.window.document).parse();
  if (!parsed?.content) throw new Error("no_article");
  const safe = sanitizeHtml(parsed.content, {
    allowedTags: ["h1", "h2", "h3", "h4", "p", "li", "blockquote"],
    allowedAttributes: {},
  });
  const blocks: Block[] = [];
  const re = /<(h[1-4]|p|li|blockquote)>([\s\S]*?)<\/\1>/g;
  for (const m of safe.matchAll(re)) {
    const text = clean(strip(m[2] ?? ""));
    if (text.length < 2) continue;
    blocks.push({ type: m[1]!.startsWith("h") ? "h" : "p", text });
  }
  if (blocks.length === 0) throw new Error("no_article");
  const host = new URL(finalUrl).hostname.replace(/^www\./, "");
  return finish(parsed.title ?? "", parsed.siteName ?? host, blocks);
}

export function extractFromText(raw: string, title?: string): Extracted {
  const blocks: Block[] = raw
    .replace(/\r/g, "")
    .split(/\n{2,}/)
    .map((p) => clean(p))
    .filter(Boolean)
    .map((text) => ({ type: "p" as const, text }));
  if (blocks.length === 0) throw new Error("no_article");
  return finish(title || blocks[0]!.text.slice(0, 80), null, blocks);
}
