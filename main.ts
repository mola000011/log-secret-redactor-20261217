// Fastest Log Secret Redactor — Mola (@mola000011)
// Angle: trigger-prefilter per line + verbatim fast-path, on latin1 bytes.
//
// Why this is exactly the brief's three replaces, only faster:
// - No pattern can match a '\n' (none of the three char classes contains
//   it), so splitting on '\n', redacting each line, and rejoining with
//   '\n' is byte-for-byte the same as replacing on the whole text. A card
//   at a line edge sees '\n' (a non-word char) in the whole text and
//   end-of-string in its line — \b holds in both.
// - The input is valid UTF-8 and no match ever contains a non-ASCII byte,
//   so working on the bytes as latin1 (one char per byte) is safe: every
//   byte >= 0x80 becomes a latin1 char that is a non-word char for the
//   ASCII-only \w/\b, exactly like the multi-byte char it came from.
//   We write back as latin1 too, so bytes round-trip unchanged.
// - A line with no '_', no '@' and no digit cannot match anything, so it
//   is copied verbatim without any regex work. A line that has '_' is only
//   key-scanned when it actually holds 'sk_', 'pk_' or 'mfk_'.
// - The three passes still run in the brief's order (keys, then emails on
//   the key-redacted line, then cards), so earlier replacements feed the
//   later passes exactly as the reference does.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const KEY = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CARD = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

const inputDir = process.env.INPUT_DIR || '/input';
const outputDir = process.env.OUTPUT_DIR || '/output';

const files = readdirSync(inputDir).filter((f) => f.endsWith('.in'));
const name = files[0];
const buf = readFileSync(join(inputDir, name));
const text = buf.toString('latin1');

let out;
if (text.indexOf('_') === -1 && text.indexOf('@') === -1 && !/[0-9]/.test(text)) {
  out = buf; // whole-file verbatim fast path: no trigger byte anywhere
} else {
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    let hasKey = false, hasMail = false, hasDigit = false;
    for (let j = 0; j < L.length; j++) {
      const c = L.charCodeAt(j);
      if (c === 95) hasKey = true;        // _
      else if (c === 64) hasMail = true;  // @
      else if (c >= 48 && c <= 57) hasDigit = true;
      if (hasKey && hasMail && hasDigit) break;
    }
    if (!hasKey && !hasMail && !hasDigit) continue; // verbatim line
    let s = L;
    if (hasKey && (s.indexOf('sk_') !== -1 || s.indexOf('pk_') !== -1 || s.indexOf('mfk_') !== -1)) s = s.replace(KEY, '[KEY]');
    if (hasMail) s = s.replace(EMAIL, '[EMAIL]');
    if (hasDigit) s = s.replace(CARD, '[CARD]');
    lines[i] = s;
  }
  out = Buffer.from(lines.join('\n'), 'latin1');
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, name.replace(/\.in$/, '.out')), out);
