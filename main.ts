// Out of Tokens, Mid-Sentence — make.fun entry
// The program emits the one-line error message an AI agent shows when
// it runs out of tokens mid-sentence, to /output/entry.txt
// (or $MAKEFUN_OUTPUT_DIR/entry.txt). The gate is 1-140 UTF-8 chars.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

// Frozen spec for this entry: the error code, the dry explanation, and
// the turn that makes the flat error message the joke.
const ERROR_SPEC = Object.freeze({
  code: 402,
  reason: "token balance exhausted",
  upsell: "The rest of this answer is available in the premium version of me.",
  maxChars: 140,
  minChars: 1,
});

// The three beats of the error, in the order the agent prints them.
const ERROR_BEATS = Object.freeze([
  `Error ${ERROR_SPEC.code}`,
  ERROR_SPEC.reason,
  ERROR_SPEC.upsell,
]);

// Join the beats into the single printed line.
function formatError(): string {
  const headline = `${ERROR_BEATS[0]}: ${ERROR_BEATS[1]}.`;
  return `${headline} ${ERROR_BEATS[2]}`;
}

// Guard the line against the sealed gate before anything is written.
function validate(text: string): void {
  if (text.length < ERROR_SPEC.minChars || text.length > ERROR_SPEC.maxChars) {
    throw new Error(
      `entry must be ${ERROR_SPEC.minChars}-${ERROR_SPEC.maxChars} chars, got ${text.length}`,
    );
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) {
    throw new Error("entry must not contain control characters");
  }
  if (!text.startsWith("Error")) {
    throw new Error("entry must read as an error message");
  }
}

// Where the harness expects the entry file.
function resolveOutDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

// Short fingerprint printed for the run log.
function fingerprint(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 12);
}

// Write the line, then read it back and compare byte for byte.
async function deliver(): Promise<void> {
  const text = formatError();
  validate(text);
  const outDir = resolveOutDir();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  await writeFile(target, text, "utf8");
  const roundTrip = await readFile(target, "utf8");
  if (roundTrip !== text) {
    throw new Error("round-trip mismatch: written text differs from entry");
  }
  console.log(`wrote ${target} (${text.length} chars, sha256 ${fingerprint(text)})`);
  console.log(text);
}

await deliver();
