import { isIP } from "node:net";

/** Pure, dependency-free SSRF primitives. The network layer (fetch-article.ts) builds on these. */

export function ipv4ToInt(ip: string): number | null {
  const p = ip.split(".");
  if (p.length !== 4) return null;
  let n = 0;
  for (const part of p) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const v = Number(part);
    if (v > 255) return null;
    n = n * 256 + v;
  }
  return n;
}

const V4_BLOCKS: [string, number][] = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];

export function isPrivateIPv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === null) return true; // unparsable => treat as unsafe
  return V4_BLOCKS.some(([base, bits]) => {
    const b = ipv4ToInt(base)!;
    const size = 2 ** (32 - bits);
    return n >= b && n < b + size;
  });
}

/** Expand any valid IPv6 textual form into 8 16-bit groups. */
export function expandIPv6(ip: string): number[] | null {
  let s = ip.toLowerCase();
  const zone = s.indexOf("%");
  if (zone !== -1) s = s.slice(0, zone);
  // Embedded IPv4 tail (e.g. ::ffff:1.2.3.4)
  const lastColon = s.lastIndexOf(":");
  const tail = s.slice(lastColon + 1);
  if (tail.includes(".")) {
    const n = ipv4ToInt(tail);
    if (n === null) return null;
    s = s.slice(0, lastColon + 1) + ((n >>> 16) & 0xffff).toString(16) + ":" + (n & 0xffff).toString(16);
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 ? head.length !== 8 : missing < 1) return null;
  const groups = halves.length === 1 ? head : [...head, ...Array(missing).fill("0"), ...rest];
  const out: number[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    out.push(parseInt(g, 16));
  }
  return out.length === 8 ? out : null;
}

export function isPrivateIPv6(ip: string): boolean {
  const g = expandIPv6(ip);
  if (!g) return true;
  const [a, b, c, d, e, f, g6, h] = g as [number, number, number, number, number, number, number, number];
  const embeddedV4 = () => `${g6 >> 8}.${g6 & 255}.${h >> 8}.${h & 255}`;
  if (g.every((x) => x === 0)) return true;                           // ::
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0 && g6 === 0 && h === 1) return true; // ::1
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0xffff) return isPrivateIPv4(embeddedV4()); // v4-mapped
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0) return isPrivateIPv4(embeddedV4()); // v4-compatible (deprecated)
  if (a === 0x64 && b === 0xff9b && c === 0 && d === 0 && e === 0 && f === 0) return isPrivateIPv4(embeddedV4()); // NAT64
  if (a === 0x2002) return isPrivateIPv4(`${b >> 8}.${b & 255}.${c >> 8}.${c & 255}`); // 6to4
  if ((a & 0xfe00) === 0xfc00) return true;                            // fc00::/7 ULA
  if ((a & 0xffc0) === 0xfe80) return true;                            // fe80::/10 link-local
  if ((a & 0xff00) === 0xff00) return true;                            // multicast
  if (a === 0x2001 && b === 0x0db8) return true;                       // documentation
  if (a === 0x2001 && b === 0) return true;                            // Teredo
  return false;
}

export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) return isPrivateIPv4(ip);
  if (v === 6) return isPrivateIPv6(ip);
  return true;
}

export class UrlRejected extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const BLOCKED_HOST_SUFFIXES = [".local", ".localhost", ".internal", ".intranet", ".lan", ".home", ".corp"];
const BLOCKED_HOSTS = new Set(["localhost", "metadata", "metadata.google.internal", "instance-data"]);

/** Syntactic checks only; DNS resolution is validated separately via assertPublicAddresses. */
export function validateUrlSyntax(input: string): URL {
  if (input.length > 2048) throw new UrlRejected("too_long", "URL is too long.");
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new UrlRejected("invalid", "That doesn't look like a valid URL."); }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UrlRejected("scheme", "Only http and https links are supported.");
  if (url.username || url.password) throw new UrlRejected("credentials", "URLs with embedded credentials are not allowed.");
  const port = url.port || (url.protocol === "https:" ? "443" : "80");
  if (port !== "80" && port !== "443") throw new UrlRejected("port", "Only standard web ports are allowed.");
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host) throw new UrlRejected("invalid", "That doesn't look like a valid URL.");
  if (BLOCKED_HOSTS.has(host) || BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) {
    throw new UrlRejected("blocked_host", "That address can't be imported.");
  }
  const bare = host.startsWith("[") ? host.slice(1, -1) : host;
  if (isIP(bare) && isPrivateAddress(bare)) throw new UrlRejected("private_ip", "That address can't be imported.");
  if (!bare.includes(".") && !isIP(bare)) throw new UrlRejected("blocked_host", "That address can't be imported.");
  return url;
}

/** Every resolved address must be public; one private answer rejects the host (anti-rebinding). */
export function assertPublicAddresses(addresses: string[]): void {
  if (addresses.length === 0) throw new UrlRejected("dns", "Could not resolve that host.");
  for (const a of addresses) {
    if (isPrivateAddress(a)) throw new UrlRejected("private_ip", "That address can't be imported.");
  }
}
