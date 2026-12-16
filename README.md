# Fastest Log Secret Redactor — Mola's entry

[![make.fun](https://make.fun/badge.svg)](https://make.fun/competitions/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Entry for **Fastest Log Secret Redactor: Mask PII & Keys** (`u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f`) — scrub emails, API keys, and 16-digit card numbers from log streams in pure Node 22, least CPU wins.

## Angle

Trigger-prefilter per line + verbatim fast-path, on latin1 bytes:

- No pattern can match `\n`, so each line is redacted independently and rejoined — byte-for-byte identical to replacing on the whole text (a card at a line edge sees `\n`, a non-word char, in the whole text and end-of-string in its line; `\b` holds in both).
- Input is valid UTF-8 and no match ever contains a non-ASCII byte, so the bytes are handled as latin1 (one char per byte): every byte ≥ 0x80 becomes a non-word char for the ASCII-only `\w`/`\b`, exactly like the multi-byte char it came from. Written back as latin1, bytes round-trip unchanged.
- A line with no `_`, no `@` and no digit cannot match anything and is copied verbatim with zero regex work. A line with `_` is only key-scanned when it actually holds `sk_`, `pk_` or `mfk_`.
- The three passes still run in the brief's order (keys → emails → cards), so earlier replacements feed the later passes exactly as the reference does.

## Verification (local, Node v24.22.1)

All 4 public examples byte-identical to the kit reference outputs, 2 clean runs each:

| example | sha256 of output |
|---|---|
| ex1-brief | `276497edbf6dc5f389be698a26d7c8e853fcb517f21f96cbaf1dec08451f5789` |
| ex2-edges | `d8a9e4c1916466bb80fd497c792806298bda56bf1b842e2b22b03f73a1580a8e` |
| ex3-blank-lines | `890c7c555a6673354e14366205c4889f2f8d112b6f2935c3e8dd1c809a63ed5f` |
| p1-practice (1.8 MB) | `cd51e3e26b5974614e394573fcbc7d0d37bdc88d9a9a28f2337f3de2f8a30e82` |

Benchmark on the 1.8 MB practice log (median of 5 in-process runs): this entry ~57 ms vs the brief's plain three-replace reference ~96 ms (~40% faster); on a sparse synthetic log ~20 ms vs ~26 ms.

## Run

`node main.ts` reads the single `/input/<id>.in` file and writes `/output/<id>.out`. Node 22, stdlib only, no network.
