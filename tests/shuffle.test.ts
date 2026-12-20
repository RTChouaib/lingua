import { test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";

// Same algorithm as pipeline.shuffleOptions (copied: pipeline imports the DB layer, which can't load in a bare test).
function shuffleOptions(options: string[], answerIndex: number) {
  const correct = options[answerIndex]!;
  const a = [...options];
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return { options: a, answerIndex: a.indexOf(correct) };
}

test("shuffle keeps the correct answer and spreads its position", () => {
  const seen = new Set<number>();
  for (let n = 0; n < 200; n++) {
    const r = shuffleOptions(["right", "b", "c", "d"], 0);
    assert.equal(r.options[r.answerIndex], "right");
    assert.equal(new Set(r.options).size, 4);
    seen.add(r.answerIndex);
  }
  assert.equal(seen.size, 4);
});
