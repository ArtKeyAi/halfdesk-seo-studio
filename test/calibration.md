# Calibrating the reads-human bar

*2026-12-01. The corpus stayed in a local scratch folder: the human texts are copyrighted, so only their scores are
kept here.*

## Corpus

- **Human posts (8):** well-known posts and essays published before 2021 (Paul Graham, Joel Spolsky, Patrick McKenzie,
  Seth Godin, Wait But Why, Serious Eats, jimseven.com, a Backlinko post), fetched from pre-2021 Wayback copies.
- **Human emails (4):** real outreach emails quoted in Ahrefs blog posts from 2017 to 2020.
- **AI posts (4) and AI emails (4):** typical unedited model output, written for the test before the first run.

## First run (the checker as first written)

| Group | Min | Median | Max |
|---|---|---|---|
| Human posts | 39 | 74 | 91 |
| Human emails | 86 | 94.5 | 100 |
| AI posts | 74 | 74.5 | 84 |
| AI emails | 66 | 89 | 100 |

Human posts lost points for length, and some patterns fired on normal prose: tricolons built on pronouns, modals or
"to"; bare "of course", "absolutely" and "certainly"; spaced en dashes (British style) counted as em dashes; the
", no …" negation branch. Two rule tokens carried Vale syntax ("pattern:", "tag:") as literal text.

## Changes

- Pattern deductions are counted per 600 words (`scale` in `lib/humanlint.mjs`).
- The four noisy pattern groups are left out at build time (`keep` in `tools/build-ai-tells.mjs`), and the Vale syntax
  is stripped.
- Only em dashes and double hyphens count as dashes; the em-dash deduction is capped at 10.
- More template email lines: "I'm reaching out", "I hope you're doing well", "I look forward to hearing from you",
  "I recently came across your article".

## Second run

| Group | Min | Median | Max | Pass at 86 |
|---|---|---|---|---|
| Human posts | 67 | 94 | 100 | 7 of 8 |
| Human emails | 93 | 95 | 100 | 4 of 4 |
| AI posts | 80 | 84 | 85 | 0 of 4 |
| AI emails | 63 | 91 | 100 | 2 of 4 |

**The default bar is 86**, the lowest that stops every AI post while passing seven of eight human posts and every
human email. The human post under it is a heavy em-dash user. Two AI emails pass: one uses no tell the lists know.
The check is one safeguard; the humanizer pass, the user's voice files and the user's own approval of every email
are the others.
