import dns from "node:dns";
import { Agent, request } from "undici";
import { assertPublicAddresses, UrlRejected, validateUrlSyntax } from "./ssrf";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 4;
const ALLOWED_TYPES = ["text/html", "application/xhtml+xml", "text/plain"];

/**
 * DNS pinning: the address we validate is the address we connect to, so a hostname that
 * re-resolves to a private IP between check and connect (DNS rebinding) cannot slip through.
 */
const pinnedAgent = new Agent({
  connect: {
    lookup(hostname, options, cb) {
      dns.lookup(hostname, { all: true, verbatim: true }, (err, results) => {
        if (err) return cb(err, "", 4);
        try {
          assertPublicAddresses(results.map((r) => r.address));
        } catch (e) {
          return cb(e as Error, "", 4);
        }
        const first = results[0]!;
        if ((options as { all?: boolean }).all) {
          // @ts-expect-error undici passes the `all` variant through node's lookup contract
          return cb(null, results);
        }
        cb(null, first.address, first.family);
      });
    },
  },
  headersTimeout: 8_000,
  bodyTimeout: 10_000,
  maxRedirections: 0,
});

export interface FetchedPage { finalUrl: string; html: string }

export async function fetchArticleHtml(rawUrl: string): Promise<FetchedPage> {
  let url = validateUrlSyntax(rawUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let res;
    try {
      res = await request(url, {
        method: "GET",
        dispatcher: pinnedAgent,
        headers: {
          "user-agent": "LinguaBot/1.0 (+reader import; contact via site)",
          accept: "text/html,application/xhtml+xml,text/plain;q=0.8",
          "accept-language": "de,en;q=0.5",
        },
      });
    } catch (e) {
      if (e instanceof UrlRejected) throw e;
      const msg = (e as Error)?.message ?? "";
      if (/private|can't be imported/i.test(msg)) throw new UrlRejected("private_ip", "That address can't be imported.");
      throw new UrlRejected("fetch_failed", "We couldn't reach that page. Try pasting the text instead.");
    }

    if (res.statusCode >= 300 && res.statusCode < 400) {
      const loc = res.headers.location;
      await res.body.dump();
      if (!loc || typeof loc !== "string") throw new UrlRejected("redirect", "The page redirected somewhere invalid.");
      // Revalidate EVERY hop: syntax here, resolved addresses at connect time via the pinned lookup.
      url = validateUrlSyntax(new URL(loc, url).toString());
      continue;
    }

    if (res.statusCode >= 400) {
      await res.body.dump();
      const hint = res.statusCode === 401 || res.statusCode === 403 ? " It may be behind a paywall or login." : "";
      throw new UrlRejected("http_status", `The site returned an error (${res.statusCode}).${hint} Try pasting the text instead.`);
    }

    const type = String(res.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();
    if (!ALLOWED_TYPES.includes(type)) {
      await res.body.dump();
      throw new UrlRejected("content_type", "That link isn't a web page we can read (PDFs and files aren't supported yet).");
    }
    const declared = Number(res.headers["content-length"] ?? 0);
    if (declared > MAX_BYTES) {
      await res.body.dump();
      throw new UrlRejected("too_large", "That page is too large to import.");
    }

    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of res.body) {
      total += (chunk as Buffer).length;
      if (total > MAX_BYTES) {
        res.body.destroy();
        throw new UrlRejected("too_large", "That page is too large to import.");
      }
      chunks.push(chunk as Buffer);
    }
    return { finalUrl: url.toString(), html: Buffer.concat(chunks).toString("utf8") };
  }
  throw new UrlRejected("redirect", "Too many redirects.");
}
