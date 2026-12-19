import { test } from "node:test";
import assert from "node:assert/strict";
import { assertPublicAddresses, isPrivateAddress, UrlRejected, validateUrlSyntax } from "../src/lib/ssrf.ts";

const blockedIps = [
  "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254",
  "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "198.18.0.1",
  "::1", "::", "fe80::1", "fc00::1", "fd12:3456::1", "ff02::1",
  "::ffff:127.0.0.1", "::ffff:169.254.169.254", "::ffff:7f00:1", "64:ff9b::7f00:1", "2002:7f00:1::1",
  "2001:db8::1",
];
const allowedIps = ["8.8.8.8", "1.1.1.1", "93.184.216.34", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"];

test("private/internal IPs are blocked", () => {
  for (const ip of blockedIps) assert.equal(isPrivateAddress(ip), true, ip);
});

test("public IPs are allowed", () => {
  for (const ip of allowedIps) assert.equal(isPrivateAddress(ip), false, ip);
});

test("garbage is treated as unsafe", () => {
  assert.equal(isPrivateAddress("not-an-ip"), true);
  assert.equal(isPrivateAddress("999.1.1.1"), true);
});

test("URL syntax: rejects bad schemes, creds, ports, internal hosts", () => {
  const bad = [
    "file:///etc/passwd", "ftp://example.com/x", "javascript:alert(1)", "gopher://example.com",
    "http://user:pw@example.com/", "http://example.com:8080/", "http://example.com:22/",
    "http://localhost/", "http://LOCALHOST./", "http://foo.local/", "http://metadata.google.internal/",
    "http://127.0.0.1/", "http://2130706433/", "http://0x7f000001/", "http://0177.0.0.1/",
    "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://169.254.169.254/latest/meta-data/",
    "http://intranet/", "not a url", "",
  ];
  for (const u of bad) assert.throws(() => validateUrlSyntax(u), UrlRejected, u);
});

test("URL syntax: accepts normal public article URLs", () => {
  for (const u of ["https://www.zeit.de/politik/artikel", "http://example.com/a?b=1", "https://example.com:443/x"]) {
    assert.doesNotThrow(() => validateUrlSyntax(u), u);
  }
});

test("DNS answers: any private address rejects the host (rebinding)", () => {
  assert.doesNotThrow(() => assertPublicAddresses(["93.184.216.34"]));
  assert.throws(() => assertPublicAddresses(["93.184.216.34", "127.0.0.1"]), UrlRejected);
  assert.throws(() => assertPublicAddresses(["::1"]), UrlRejected);
  assert.throws(() => assertPublicAddresses([]), UrlRejected);
});
