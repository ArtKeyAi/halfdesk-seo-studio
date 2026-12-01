# Third-party code, rules and text in SEO Studio

SEO Studio is Apache-2.0. These parts come from other projects under permissive licences. Each project's licence text
is in `third_party/<project>/` (packed into the suite as `suite/third_party/`). Commits are the shallow clones read
on 2026-12-01 (`suites/_sources/seo-studio/`); nothing from a clone was run.

## Code

| What | Where in the suite | Source | Commit | Licence | Copyright | What changed |
|---|---|---|---|---|---|---|
| marked 15.0.12 (Markdown to HTML) | `vendor/marked.mjs` | [markedjs/marked](https://github.com/markedjs/marked), npm `marked@15.0.12` `lib/marked.esm.js` | v15.0.12 | MIT | (c) 2018+ MarkedJS; (c) 2011-2018 Christopher Jeffrey; Markdown.pl (c) 2004 John Gruber (BSD-style) | Renamed to `.mjs`; otherwise unchanged |
| nodemailer 9.1.1 `lib/` (SMTP) | `vendor/nodemailer/lib/` | [nodemailer/nodemailer](https://github.com/nodemailer/nodemailer) | v9.1.1 `ad4513f` | MIT-0 | (c) 2011-2023 Andris Reinman | Unchanged; a minimal `package.json` (`type: commonjs`) added. Its `lib/punycode` is from mathiasbynens/punycode.js (MIT, (c) Mathias Bynens), as nodemailer ships it |
| Readability formulas | `lib/readability.mjs` | [cgiffard/TextStatistics.js](https://github.com/cgiffard/TextStatistics.js) `index.js`, a port of [DaveChild/Text-Statistics](https://github.com/DaveChild/Text-Statistics) | `0a7e31c` | MIT; BSD-2-Clause | (c) 2013 Christopher Giffard; (c) 2014 Dave Child | Ported to an ES module of functions; SMOG and ARI left out |
| Crawl queue and retry approach | `lib/http.mjs` (`pool`), `scripts/audit-site.mjs` | [JustinBeckwith/linkinator](https://github.com/JustinBeckwith/linkinator) `src/queue.ts`, `src/index.ts` | `14f3c10` | MIT | (c) Justin Beckwith | Not copied verbatim: a small dependency-free pool and crawl loop written after its queue and Retry-After handling; its parsers not used |
| Page parsing, crawl, backlink verification, sitemap discovery, autocomplete sources, URL safety | `lib/html.mjs`, `lib/sitemap.mjs`, `scripts/audit-site.mjs`, `scripts/check-links.mjs`, `scripts/keyword-ideas.mjs`, `lib/http.mjs` | [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) `scripts/parse_html.py`, `crawl_site.py`, `verify_backlinks.py`, `sitemap_discovery.py`, `keyword_discover.py`, `url_safety.py` | `b209a09` | MIT | (c) 2026 agricidaniel | Not copied verbatim: re-implemented in dependency-free Node, following the originals' fields, link statuses, autocomplete endpoints, request caps and private-address refusal |
| On-page thresholds and generic link texts | `lib/seo.mjs` | claude-seo `scripts/page_checks.py`; [iannuttall/seo](https://github.com/iannuttall/seo) `packages/core/src/lint/rules-seo.ts`; [GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse) `core/audits/seo/link-text.js` | `b209a09`; `75ae215`; `1eec615` | MIT; Apache-2.0; Apache-2.0 | (c) 2026 agricidaniel; Copyright 2026 Ian Nuttall; Copyright Google LLC | Not copied verbatim: the length thresholds and an English generic link-text list in the spirit of Lighthouse's, re-implemented for Markdown posts |

## Rules and text

| What | Where in the suite | Source | Commit | Licence | Copyright | What changed |
|---|---|---|---|---|---|---|
| AI-tell patterns | `style/ai-tells.json` (built by `tools/build-ai-tells.mjs`) | [tbhb/vale-ai-tells](https://github.com/tbhb/vale-ai-tells) `styles/ai-tells/{OverusedVocabulary,OverusedVocabularyVerbs,AICompoundPhrases,AIAdjectiveNounPairs,OpeningCliches,ConclusionMarkers,ClosingPleasantries,SycophancyMarkers,HedgingPhrases,StackedHedges,PromotionalPuffery,VagueAttributions,ContrastiveFormulas,ContrastiveNegation,FillerPhrases,Metacommentary,UrgencyInflation,VerbTricolon}.yml` | `51f646e` | MIT | (c) 2025-2026 Tony Burns | Tokens joined into one JS regex per rule; grouped under our rule ids, weights and fixes |
| AI word lists, rhythm and em-dash thresholds | `style/ai-tells.json`, `lib/humanlint.mjs` | [eric-tramel/slop-guard](https://github.com/eric-tramel/slop-guard) `src/slop_guard/rules/word/slop_word.py`, `passage/rhythm.py`, `passage/em_dash_density.py` | `7ef2113` | MIT | (c) 2026 Eric W. Tramel | Words not already in vale's list added; thresholds re-implemented in JS |
| Site health checks: title, why it matters, how to fix | `style/audit-rules.json` (built by `tools/build-audit-rules.mjs`) | [iannuttall/seo](https://github.com/iannuttall/seo) `packages/core/src/rules.ts` (21 rules) | `75ae215` | Apache-2.0 | Copyright 2026 Ian Nuttall | Picked the rules our crawler checks and mapped them to our ids; five checks have our own text. The name "seo", its tagline and logo aren't used (its TRADEMARKS.md) |

## Skills

Each copied skill file starts with a comment naming its source, licence, copyright, commit and what changed.

### Sources

| Repo | Licence | Copyright line | Commit | Licence copy |
|---|---|---|---|---|
| https://github.com/blader/humanizer | MIT | Copyright (c) 2025 Siqi Chen | a32f24407364c74c812b43c15926d638bee1e072 | `third_party/humanizer/LICENSE` |
| https://github.com/hardikpandya/stop-slop | MIT | Copyright (c) 2025 Hardik Pandya | 8da1f030185bdfe8471220585162991eaeb970e9 | `third_party/stop-slop/LICENSE` |
| https://github.com/AgriciDaniel/claude-seo | MIT | Copyright (c) 2026 agricidaniel (and, for `skills/seo-content-brief/`, its own LICENSE.txt: Copyright (c) 2026 puneetindersingh) | b209a0976b2bf5b1363c537c2505a53c2680316f | `third_party/claude-seo/LICENSE`, `third_party/claude-seo/skills-seo-content-brief-LICENSE.txt` |
| https://github.com/AgriciDaniel/claude-blog | MIT | Copyright (c) 2025-2026 AgriciDaniel | 4f9c2cb8fd17f594e868d6c2ce0e8fb2c971f987 | `third_party/claude-blog/LICENSE`, `third_party/claude-blog/NOTICE` |
| https://github.com/coreyhaines31/marketingskills | MIT | Copyright (c) 2025 Corey Haines | 68882ca594fc09dccb6385118df4b06ded66a26e | `third_party/marketingskills/LICENSE` |
| https://github.com/anthropics/knowledge-work-plugins | Apache-2.0 | none stated in its LICENSE | 0f9465302d18cc503f46846404d270678dc2e971 | `third_party/knowledge-work-plugins/LICENSE` (from `marketing/LICENSE`) |

### Copied files

| Destination | Source repo | Path in repo | Commit | Licence | Copyright | What changed |
|---|---|---|---|---|---|---|
| `suite/skills/humanizer/SKILL.md` | https://github.com/blader/humanizer | `SKILL.md` | a32f244 | MIT | Copyright (c) 2025 Siqi Chen | SEO Studio description; "In SEO Studio" section (check-text/check-post after each pass, the reads-human bar, brand/voice.md as the sample, never change facts, links or quotes, never invent, no detector tricks); "add a specific detail you know to be true" and "a reaction where the writer would" limited to brand/experience.md, the brief's cited sources or the user's words; file mode reads draft.md and writes post.md; every Wikipedia-derived or encyclopedic example replaced with an original one (list below); a References section |
| `suite/skills/humanizer/references/stop-slop-short-form.md` | https://github.com/hardikpandya/stop-slop | `SKILL.md` | 8da1f03 | MIT | Copyright (c) 2025 Hardik Pandya | Front matter removed; framed as the short form for emails and pitches with check-text and the never-invent rule; "all adverbs" to empty adverbs, "no passive" to prefer active, "no em dashes" to rarely and never as a habit, Wh- openers limited; links to sibling files |
| `suite/skills/humanizer/references/phrases.md` | https://github.com/hardikpandya/stop-slop | `references/phrases.md` | 8da1f03 | MIT | Copyright (c) 2025 Hardik Pandya | "Kill all adverbs" softened to cutting empty adverbs |
| `suite/skills/humanizer/references/structures.md` | https://github.com/hardikpandya/stop-slop | `references/structures.md` | 8da1f03 | MIT | Copyright (c) 2025 Hardik Pandya | Passive voice, Wh- openers, three-item lists, em dashes and adverbs softened from bans to limits |
| `suite/skills/humanizer/references/examples.md` | https://github.com/hardikpandya/stop-slop | `references/examples.md` | 8da1f03 | MIT | Copyright (c) 2025 Hardik Pandya | Example 2 keeps "most" (cutting it changed the claim); Example 4 uses a colon instead of an em dash |
| `suite/skills/content-brief/SKILL.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-content-brief/SKILL.md` | b209a09 | MIT | Copyright (c) 2026 agricidaniel; skill LICENSE.txt: Copyright (c) 2026 puneetindersingh | Output to posts/<slug>/brief.md with front matter, Sources and "Ask the user" sections; inputs from brand/ and the collections; post-length setting; never-invent rule; information gain and E-E-A-T bound to brand/experience.md and cited sources; title/description targets aligned with check-post; one FAQ rule; DataForSEO and Ahrefs MCP sections and the quality-gates.md pointer removed |
| `suite/skills/content-brief/references/page-type-templates.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-content-brief/references/page-type-templates.md` | b209a09 | MIT | as above | Never-invent rule for testimonials, reviews, figures, credentials, media mentions; seo-schema pointer now on-page-seo |
| `suite/skills/content-brief/references/keyword-density.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-content-brief/references/keyword-density.md` | b209a09 | MIT | as above | One line on check-post's 3% stuffing warning |
| `suite/skills/content-brief/references/excluded-domains.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-content-brief/references/excluded-domains.md` | b209a09 | MIT | as above | Attribution comment only (it lists SEO-tool domains as exclusions, not recommendations) |
| `suite/skills/topic-clusters/SKILL.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-cluster/SKILL.md` | b209a09 | MIT | Copyright (c) 2026 agricidaniel (skill credits Lutfiya Miller as original author) | Works on the keywords collection (cluster, intent, priority, status; pillar = the row whose term equals its cluster); plan file in reports/clusters/; web search with a search budget; no-volume fallbacks for pillar and order; audit mode, cluster map, strategy import, claude-blog execution, output-files and cross-skill tables, /seo commands, PDF and FLOW sections removed; template names aligned with blog-writing; scorecard from the posts collection |
| `suite/skills/topic-clusters/references/serp-overlap-methodology.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-cluster/references/serp-overlap-methodology.md` | b209a09 | MIT | Copyright (c) 2026 agricidaniel | Web search only (DataForSEO removed); no-volume fallbacks; matrix kept in the plan file |
| `suite/skills/topic-clusters/references/hub-spoke-architecture.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-cluster/references/hub-spoke-architecture.md` | b209a09 | MIT | Copyright (c) 2026 agricidaniel | Word counts follow the post-length setting; template names aligned with blog-writing; cluster-plan.json schema replaced by the collection fields and a Markdown plan-file format |
| `suite/skills/topic-clusters/references/content-strategy.md` | https://github.com/coreyhaines31/marketingskills | `skills/content-strategy/SKILL.md` | 68882ca | MIT | Copyright (c) 2025 Corey Haines | Now a reference; context from brand/ files and collections; vendor/product mentions stripped (Foundation Inc. study table and figures, unsourced Facebook reach figure, Atlassian, Asana/Trello/Monday/Basecamp, Ahrefs/SEMrush exports, headless CMS guide); video, podcast and ORB distribution trimmed; pointers to other marketingskills skills replaced; never-invent notes; priority mapping to the keywords collection |
| `suite/skills/keyword-research/SKILL.md` | https://github.com/anthropics/knowledge-work-plugins | `marketing/skills/seo-audit/SKILL.md` (Keyword Research, Content Gap Analysis, Keyword Opportunity Table) | 0f94653 | Apache-2.0 | none stated | Rewritten as its own skill: free sources (keyword-ideas, web search, competitor-pages), a numeric difficulty estimate from the results and Domain Rating (check-dr, with fallback), volume only from Search Console or the gated buy-data, the keywords collection's fields and enums, a research note in reports/keywords/; "~~" connectors and the Ahrefs/Semrush suggestion removed; Ahrefs DR attribution |
| `suite/skills/blog-writing/SKILL.md` | https://github.com/AgriciDaniel/claude-blog | `skills/blog-write/SKILL.md` and `skills/blog-write/references/drafting-reference.md` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | Reads brief.md and brand/ files; writes outline.md then draft.md with the seven front-matter keys; post-length and tone settings; never-invent rule; shared marker convention ([INTERNAL-LINK], [IMAGE], resolved by the seo-editor); images left to find-images; Phase 0 (FLOW), personas, charts, video, NotebookLM, Python gates, rendering, hero generation, the information-gain HTML-comment markers (now notes in outline.md) and the ai-slop-detection.md pointer removed |
| `suite/skills/blog-writing/references/outline.md` | https://github.com/AgriciDaniel/claude-blog | `skills/blog-outline/SKILL.md` plus the outline skeleton of `skills/blog-write/references/drafting-reference.md` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | Now a reference; starts from the brief; saves posts/<slug>/outline.md; "key statistic to find" became the section's source; chart suggestions, AI Mode steps and /blog flow removed |
| `suite/skills/blog-writing/references/content-templates.md` | https://github.com/AgriciDaniel/claude-blog | `skills/blog/references/content-templates.md` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | Structures are the templates; post-length setting wins; sourced [STAT]s; [VISUAL] becomes [IMAGE] or a table; evidence templates bound to brand/experience.md; /blog commands, scoring map and customization removed |
| `suite/skills/blog-writing/references/internal-linking.md` | https://github.com/AgriciDaniel/claude-blog | `skills/blog/references/internal-linking.md` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | Vendor case-study figure (seoClarity) and crawler product names removed; link minimum only to pages that exist; orphan and cannibalization checks via the collections, audit-site and gsc; marker convention |
| `suite/skills/on-page-seo/SKILL.md` | https://github.com/AgriciDaniel/claude-blog | `skills/blog-seo-check/SKILL.md` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | The seo-editor applies fixes in post.md; checks follow check-post's contract; markers resolved; find-images with alt text and the credit in the caption; schema.json; status editing/review; OG, Twitter Card, canonical, PageSpeed, blog-google and flow-alignment.md removed; the long report format replaced by a short report after check-post |
| `suite/skills/on-page-seo/references/schema.md` | https://github.com/AgriciDaniel/claude-blog | `skills/blog-schema/SKILL.md` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | Now a reference; plain JSON in posts/<slug>/schema.json (publish-post embeds it); the site's own URL pattern; Organization as author when no person is named; blog_render.py and blog-google notes removed |
| `suite/skills/on-page-seo/references/schema-stack.md` | https://github.com/AgriciDaniel/claude-blog | `skills/blog/references/schema-stack.md` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | An SEO Studio note (placeholders, never invent an author or profile); hero-size remark points at find-images |
| `suite/skills/on-page-seo/references/schema-examples.md` | https://github.com/coreyhaines31/marketingskills | `skills/schema/references/schema-examples.md` | 68882ca | MIT | Copyright (c) 2025 Corey Haines | SEO Studio note (never invent ratings or reviews); Next.js example removed |
| `suite/skills/link-prospecting/SKILL.md` | https://github.com/coreyhaines31/marketingskills | `skills/link-building/SKILL.md` | 68882ca | MIT | Copyright (c) 2025 Corey Haines | The prospects collection (six kinds, statuses), find-contacts, find-broken-links, check-dr and search operators per kind; firmer risk rules (no paid followed links, PBNs, link schemes; sponsored placements only as the user's own purchase with rel="sponsored"); DR to sort plus the find-prospects threshold, always credited to Ahrefs; Step 4 judges a page before find-contacts (which auto-qualifies) and sets the final status; tools table, marketplaces and vendors, product-marketing file, Resources/Tools questions, the AI-citation targeting section (folded into the "best X" tactic), AI-mention and referral metrics and marketing-loops removed |
| `suite/skills/link-prospecting/references/tactics.md` | https://github.com/coreyhaines31/marketingskills | `skills/link-building/references/tactics.md` | 68882ca | MIT | Copyright (c) 2025 Corey Haines | Each tactic names its prospects kind and action; Ahrefs/Semrush reports and AI-prompt runs removed; handoffs replaced by a digital PR section and a "not prospects here" note; no paying for inclusion |
| `suite/skills/link-prospecting/references/risk-policy.md` | https://github.com/coreyhaines31/marketingskills | `skills/link-building/references/risk-policy.md` | 68882ca | MIT | Copyright (c) 2025 Corey Haines | Firmer stance; "If the User Decides to Buy Followed Links" became "Judging a Site"; disclosure note rewritten (no vendor recommendations) |
| `suite/skills/link-prospecting/references/backlink-quality.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo/references/backlink-quality.md` | b209a09 | MIT | Copyright (c) 2026 agricidaniel | SEO Studio note (heuristics, disavow per risk-policy.md, the user decides); disavow comment no longer names Claude SEO |
| `suite/skills/link-prospecting/references/free-backlink-sources.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo/references/free-backlink-sources.md` | b209a09 | MIT | Copyright (c) 2026 agricidaniel | Mostly rewritten: Moz, Bing Webmaster, Common Crawl, DataForSEO and script sections dropped; kept the source table idea, the don't-score rule, the five biases and the qualitative reality check (its link-count figures dropped) |
| `suite/skills/link-prospecting/references/backlink-profile.md` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-backlinks/SKILL.md` | b209a09 | MIT | Copyright (c) 2026 agricidaniel | Now a reference; sources are the backlinks/domains collections, check-links, check-dr and gsc; check-links' statuses; six-factor health score with a sufficiency gate; competitor gap from mentions; validator became a manual checklist; DR attribution; /seo commands and PDF offers removed |
| `suite/skills/outreach/SKILL.md` | https://github.com/coreyhaines31/marketingskills | `skills/link-building/references/prospecting-and-outreach.md` | 68882ca | MIT | Copyright (c) 2025 Corey Haines | Made a skill; three steps (day 0, 4, 10) instead of one follow-up; about 150 words instead of 100; pitches/<id>-<step>.md front matter and outreach rows; check-text; sending only via the gated send-email; contact-form-only handling (one file, no outreach rows); never-invent rule; follow-up patterns added; Ahrefs/Semrush/DataForSEO, cold-email and marketing-loops removed; tracking via the collections |
| `suite/skills/seo-reporting/SKILL.md` | https://github.com/anthropics/knowledge-work-plugins | `marketing/skills/seo-audit/SKILL.md` | 0f94653 | Apache-2.0 | none stated | Rewritten for the analyst: monthly report and fix plan from the collections and their history, Search Console import; output tables kept; "~~" placeholders, Ahrefs/Semrush suggestion and the follow-up menu removed; "no data" instead of estimates; Domain Rating by Ahrefs (https://ahrefs.com/) on every DR |
| `third_party/humanizer/LICENSE` | https://github.com/blader/humanizer | `LICENSE` | a32f244 | MIT | Copyright (c) 2025 Siqi Chen | Verbatim |
| `third_party/stop-slop/LICENSE` | https://github.com/hardikpandya/stop-slop | `LICENSE` | 8da1f03 | MIT | Copyright (c) 2025 Hardik Pandya | Verbatim |
| `third_party/claude-seo/LICENSE` | https://github.com/AgriciDaniel/claude-seo | `LICENSE` | b209a09 | MIT | Copyright (c) 2026 agricidaniel | Verbatim |
| `third_party/claude-seo/skills-seo-content-brief-LICENSE.txt` | https://github.com/AgriciDaniel/claude-seo | `skills/seo-content-brief/LICENSE.txt` | b209a09 | MIT | Copyright (c) 2026 puneetindersingh | Verbatim |
| `third_party/claude-blog/LICENSE` | https://github.com/AgriciDaniel/claude-blog | `LICENSE` | 4f9c2cb | MIT | Copyright (c) 2025-2026 AgriciDaniel | Verbatim |
| `third_party/claude-blog/NOTICE` | https://github.com/AgriciDaniel/claude-blog | `NOTICE` | 4f9c2cb | MIT (lists Apache-2.0 and other upstreams) | Copyright (c) 2025-2026 AgriciDaniel | Verbatim. Copied because the repo has one; none of the copied files is one of those it marks as adapted from impeccable or last30days-skill |
| `third_party/marketingskills/LICENSE` | https://github.com/coreyhaines31/marketingskills | `LICENSE` | 68882ca | MIT | Copyright (c) 2025 Corey Haines | Verbatim |
| `third_party/knowledge-work-plugins/LICENSE` | https://github.com/anthropics/knowledge-work-plugins | `marketing/LICENSE` | 0f94653 | Apache-2.0 | none stated | Verbatim |

Not copied: claude-seo `skills/seo-flow`, `scripts/content_quality.py`, `content_humanize.py`, `seo-cluster/references/execution-workflow.md` and `templates/cluster-map.html` (not applicable); claude-blog `skills/blog-flow`, `references/flow-alignment.md`, `ai-slop-detection.md`, `templates/`, `blog-write/references/delivery.md`; marketingskills `copywriting/references/ai-tells.md`, `partners.json`, `content-strategy/references/*`; the humanizer README; stop-slop README.

### Humanizer: Wikipedia-derived examples replaced

Confirmed against the current wikitext of Wikipedia's "Signs of AI writing" (CC BY-SA) where marked (WP); the others were
replaced as a precaution because they are encyclopedic or about real places, people or events.

- §1 "Not just the beat riding under the vocals... not merely a song, it's a statement" → "Not just the beans sitting in the grinder... not merely a cup of coffee" / "Grinding the beans is part of the morning ritual."
- §12 Somali cuisine, camel meat, Italian-colonial pasta (WP) → cold brew's "crucial... meticulous grind size... intricate interplay" / "Cold brew also needs a coarse grind, which keeps the cup sweet and full-bodied."
- §13 Statistical Institute of Catalonia established 1989 (WP) → a roastery switching to a larger drum roaster in 2021, "pivotal moment".
- §13 stock section: Korattur, Chennai, traffic and water scarcity (WP) → a blog with slow page loads and thin category pages that "continues to thrive".
- §14 Rajhans Orchestra, Pakistan's 50th anniversary (WP) → a Saturday brewing club and a shop's tenth birthday.
- §15 problem text "Roger Ebert highlighted the lasting influence" (WP) → "the review highlighted the lasting influence".
- §15 temple colours, Texas bluebonnets, Gulf of Mexico (WP) → café walls in green and copper "symbolizing the farms".
- §16 Alamata Raya Kobo, Gonder region of Ethiopia (WP) → a roastery "nestled in the heart of the old mill district".
- §17 Haolai River and its experts (WP) → "experts believe water temperature plays a crucial role in extraction" / name the study or cut.
- §17 prestige list: NYT, BBC, Financial Times, The Hindu, 500,000 followers (WP) → brewing guides "cited in several food magazines", 50,000 followers / name the one article or cut.
- §18 Gallery 825, LAAA, 3,000 square feet (WP) → a tasting room that "serves as" the cupping space and "boasts" seating for twenty.
- §19 bold OKRs, KPIs, Business Model Canvas, Balanced Scorecard → bold TDS, EY, brew ratio calculator, grind size chart.
- §20 "Strategic Negotiations And Global Partnerships" → "Choosing The Right Grind Size For Every Brewer".
- §22 French Revolution overview → a pour-over method overview wrapped in chatbot residue.
- §23 company founding "sometime in the 1990s" → a grinder's release "around 2015"; her early life, middle-class household, education reform → a roaster's early career, café training, light roasts.

### Notes for the merge

- `skills/seo-content-brief/` in claude-seo carries its own `LICENSE.txt` naming "Copyright (c) 2026 puneetindersingh"
  (MIT, pointing at the root licence), so the content-brief files credit both lines.
- claude-blog's `NOTICE` is copied because the repo has one; it also lists FLOW (CC BY 4.0) and fonts, none of which
  SEO Studio uses.
- Domain Rating: every skill that mentions it carries "Domain Rating by Ahrefs (https://ahrefs.com/)" and tells the
  agents to put it beside every Domain Rating in their output (reports, notes, tables).
- Search volume: `volume` is filled only from buy-data, or from Search Console as monthly impressions (a floor of real
  demand, said so in the run); never estimated.
- Wikipedia check: only the current wikitext of "Signs of AI writing" was compared; the precautionary replacements cover
  examples that may have come from older revisions.


## Data and services (not code)

- **Domain Rating by [Ahrefs](https://ahrefs.com/)** through Ahrefs' free API, under the
  [Domain Rating licence](https://ahrefs.com/legal/domain-rating-license): attribution beside every DR shown, in the
  dashboard and in reports.
- **Images from [Openverse](https://openverse.org/)**: each image keeps its own licence (CC0, public domain or CC BY)
  and credit, saved in `images/credits.json` beside it and shown in its caption.

## Considered and not used

Detector-evasion rewriters, AGPL anti-slop repos, CC BY-SA "unslop" repos that adapt Wikipedia's "Signs of AI
writing", CC BY tropes.fyi lists, and repos without a licence. See `PLAN.md`, "Sources".
