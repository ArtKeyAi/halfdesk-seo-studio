# Third-party code, rules and text in SEO Studio

SEO Studio is Apache-2.0. These parts come from other projects under permissive licences. Each project's licence text
is in `third_party/<project>/` (packed into the suite as `suite/third_party/`). Commits are the shallow clones read
on 2026-12-01 (`suites/_sources/seo-studio/`); nothing from a clone was run.

## Code

| What | Where in the suite | Source | Commit | Licence | Copyright | What changed |
|---|---|---|---|---|---|---|
| marked 15.0.12 (Markdown to HTML) | `scripts/vendor/marked.mjs` | [markedjs/marked](https://github.com/markedjs/marked), npm `marked@15.0.12` `lib/marked.esm.js` | v15.0.12 | MIT | (c) 2018+ MarkedJS; (c) 2011-2018 Christopher Jeffrey; Markdown.pl (c) 2004 John Gruber (BSD-style) | Renamed to `.mjs`; otherwise unchanged |
| nodemailer 9.1.1 `lib/` (SMTP) | `scripts/vendor/nodemailer/lib/` | [nodemailer/nodemailer](https://github.com/nodemailer/nodemailer) | v9.1.1 `ad4513f` | MIT-0 | (c) 2011-2023 Andris Reinman | Unchanged; a minimal `package.json` (`type: commonjs`) added. Its `lib/punycode` is from mathiasbynens/punycode.js (MIT, (c) Mathias Bynens), as nodemailer ships it |
| Readability formulas | `scripts/lib/readability.mjs` | [cgiffard/TextStatistics.js](https://github.com/cgiffard/TextStatistics.js) `index.js`, a port of [DaveChild/Text-Statistics](https://github.com/DaveChild/Text-Statistics) | `0a7e31c` | MIT; BSD-2-Clause | (c) 2013 Christopher Giffard; (c) 2014 Dave Child | Ported to an ES module of functions; SMOG and ARI left out |
| Crawl queue and retry approach | `scripts/lib/http.mjs` (`pool`), `scripts/audit-site.mjs` | [JustinBeckwith/linkinator](https://github.com/JustinBeckwith/linkinator) `src/queue.ts`, `src/index.ts` | `14f3c10` | MIT | (c) Justin Beckwith | Not copied verbatim: a small dependency-free pool and crawl loop written after its queue and Retry-After handling; its parsers not used |
| Page parsing, crawl, backlink verification, sitemap discovery, autocomplete sources, URL safety | `scripts/lib/html.mjs`, `scripts/lib/sitemap.mjs`, `scripts/audit-site.mjs`, `scripts/check-links.mjs`, `scripts/keyword-ideas.mjs`, `scripts/lib/http.mjs` | [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) `scripts/parse_html.py`, `crawl_site.py`, `verify_backlinks.py`, `sitemap_discovery.py`, `keyword_discover.py`, `url_safety.py` | `b209a09` | MIT | (c) 2026 agricidaniel | Not copied verbatim: re-implemented in dependency-free Node, following the originals' fields, link statuses, autocomplete endpoints, request caps and private-address refusal |
| On-page thresholds and generic link texts | `scripts/lib/seo.mjs` | claude-seo `scripts/page_checks.py`; [iannuttall/seo](https://github.com/iannuttall/seo) `packages/core/src/lint/rules-seo.ts`; [GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse) `core/audits/seo/link-text.js` | `b209a09`; `75ae215`; `1eec615` | MIT; Apache-2.0; Apache-2.0 | (c) 2026 agricidaniel; Copyright 2026 Ian Nuttall; Copyright Google LLC | Not copied verbatim: the length thresholds and an English generic link-text list in the spirit of Lighthouse's, re-implemented for Markdown posts |

## Rules and text

| What | Where in the suite | Source | Commit | Licence | Copyright | What changed |
|---|---|---|---|---|---|---|
| AI-tell patterns | `style/ai-tells.json` (built by `tools/build-ai-tells.mjs`) | [tbhb/vale-ai-tells](https://github.com/tbhb/vale-ai-tells) `styles/ai-tells/{OverusedVocabulary,OverusedVocabularyVerbs,AICompoundPhrases,AIAdjectiveNounPairs,OpeningCliches,ConclusionMarkers,ClosingPleasantries,SycophancyMarkers,HedgingPhrases,StackedHedges,PromotionalPuffery,VagueAttributions,ContrastiveFormulas,ContrastiveNegation,FillerPhrases,Metacommentary,UrgencyInflation,VerbTricolon}.yml` | `51f646e` | MIT | (c) 2025-2026 Tony Burns | Tokens joined into one JS regex per rule; grouped under our rule ids, weights and fixes |
| AI word lists, rhythm and em-dash thresholds | `style/ai-tells.json`, `scripts/lib/humanlint.mjs` | [eric-tramel/slop-guard](https://github.com/eric-tramel/slop-guard) `src/slop_guard/rules/word/slop_word.py`, `passage/rhythm.py`, `passage/em_dash_density.py` | `7ef2113` | MIT | (c) 2026 Eric W. Tramel | Words not already in vale's list added; thresholds re-implemented in JS |
| Site health checks: title, why it matters, how to fix | `style/audit-rules.json` (built by `tools/build-audit-rules.mjs`) | [iannuttall/seo](https://github.com/iannuttall/seo) `packages/core/src/rules.ts` (21 rules) | `75ae215` | Apache-2.0 | Copyright 2026 Ian Nuttall | Picked the rules our crawler checks and mapped them to our ids; five checks have our own text. The name "seo", its tagline and logo aren't used (its TRADEMARKS.md) |

## Skills

*Merged from `SKILLS-COPIED.md` below.*

## Data and services (not code)

- **Domain Rating by [Ahrefs](https://ahrefs.com/)** through Ahrefs' free API, under the
  [Domain Rating licence](https://ahrefs.com/legal/domain-rating-license): attribution beside every DR shown, in the
  dashboard and in reports.
- **Images from [Openverse](https://openverse.org/)**: each image keeps its own licence (CC0, public domain or CC BY)
  and credit, saved in `images/credits.json` beside it and shown in its caption.

## Considered and not used

Detector-evasion rewriters, AGPL anti-slop repos, CC BY-SA "unslop" repos that adapt Wikipedia's "Signs of AI
writing", CC BY tropes.fyi lists, and repos without a licence. See `PLAN.md`, "Sources".
