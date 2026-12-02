# SEO Studio: plan

*Written 2026-12-01 by the SEO Studio session. The rules are `..\SUITE-RULES.md`; the decisions behind this plan are
in `DECISIONS.md`.*

## The product

**SEO Studio is the SEO tool a small business runs its whole organic growth from**: keywords and a content calendar,
blog posts written end to end, link building with outreach, backlink and Domain Rating tracking, rankings and site
health. The agents are invisible: every verb is a button on the page where its work is, and their runs show in the
RunPanel and on Activity.

What the user asked for, word by word, and where it lives:

| The user's words | Where |
|---|---|
| "seo fully" | Keywords, Content, Rankings, Site health, Home |
| "backlinks and everything" | Link building (prospects, outreach, pipeline) |
| "backlinks traking" | Backlinks (each won link checked live or lost on a schedule: anchor, rel) |
| "dr traking use the free ahref api" | Authority (DR history for you, competitors and prospects), `check-dr` |
| "writing blog posts too" | Content (brief → outline → draft → reads-human → SEO check → images → publish gate) |
| "avoid ai detection for all of this things" | Voice page, the `humanizer` skill and agent, `check-text`, and the publish and send scripts refuse text under the bar |
| "find already built skills and apps on github and copy code" | `third_party/`, `THIRD_PARTY.md`, the sources table below |

### Pages

The sidebar, in order. Every page has loading, error and empty states, works with the demo data and with none, and
has at most one primary button.

| Page | Icon | What's on it | Primary verb |
|---|---|---|---|
| **Home** | Home | First run: the onboarding (below). After: 5 KPIs (Domain Rating with its sparkline and "Domain Rating by Ahrefs", links won, posts published, keywords in the top 10, waiting for you); quick actions; "Needs you" (gates waiting, lost links, follow-ups due, site errors); "Next to write" | Write a post |
| **Keywords** | Search | Keywords table (term, cluster, intent, volume, difficulty, source, status) with search and filters; a Clusters view (Segmented: Keywords / Clusters), each cluster with its count, pillar and coverage; row verbs Write brief / Write post; Plan calendar | Find keywords |
| **Content** | Newspaper | Segmented: Library / Calendar. "Ready to publish" gate cards. Library: posts (title, keyword, status, SEO score, reads-human score, words, date) whose row opens the post sheet (Tabs: Post, Brief, Checks, Images) with `BundleView`'s parts. Calendar: a month grid of planned and published posts, with Previous / Next | Write a post |
| **Link building** | Users | Segmented: Prospects / Outreach. A pipeline strip (found → contacted → replied → won / lost with counts). "Emails to send" gate cards. Prospects: table (site, page, kind, DR, contact, status, next follow-up), row verbs Find contact / Write pitch / Mark replied / Won / Lost. Outreach: every email (to, subject, step, status, reads-human score, send after) opening its text | Find prospects |
| **Backlinks** | Link | Won links (linking page, target, anchor, rel, DR, status live / lost / changed, last checked); a chart of live links over time; a "Lost this week" notice; schedule proposal for a daily check | Check links |
| **Authority** | TrendingUp | DR over time for your site (LineChart) and competitors (up to 4 series), a compare table (domain, role, DR, change in 30 days, last checked), the prospects' DR spread; the Ahrefs attribution beside every DR; Add competitor | Check DR |
| **Rankings** | Chart | Tracked keywords (position, change, best, URL, source, checked); a row opens its position chart; where the data comes from (Search Console via MCP when linked, DataForSEO behind a money gate, or typed in) | Check rankings |
| **Site health** | Clipboard | Health score and its chart over audits; issues by severity (Segmented: errors / warnings / notices), each with its pages and the fix in plain words; the latest audit report | Audit site |
| **Voice** | Pen | The brand profile, voice and "things only you know", each read in `DocumentView` with Edit; the reads-human rules; Check text: paste any text, see its score and every flagged line | Check text |
| Activity (secondary) | Activity | `Approvals`, `History` | – |
| Settings (secondary) | Settings | Your site and competitors, connections (Check connections), schedules (propose: links daily, DR weekly, rankings weekly, audit monthly, follow-ups daily), `Parameters` | – |

### Onboarding (first run, inside Home)

Home shows the onboarding while the `domains` collection has no row with role `mine` (a collection, not a file, so
the trigger can't be fooled by files outside `data/`), as a calm stepper in one panel (Back, Continue, Skip).

Four short steps, "about two minutes", each but the first skippable (only the domain is required; everything else
can be filled in later on Voice and Settings), with "Step N of 4" and the real work happening in the steps:

1. **Your site.** One line on what SEO Studio does, then the domain (required), business name, what you sell and who
   it's for (optional). Writes `brand/profile.md` and the `domains` row with role `mine`.
2. **Competitors.** Up to five domains ("sites that rank for what you sell"). Writes `domains` rows with role
   `competitor`. Skip.
3. **Your voice.** Tone (Segmented), how you'd describe the business to a friend, words you never use, and "things
   only you know" (real stories, numbers, opinions). Writes `brand/voice.md` and `brand/experience.md`; the writers
   draw first-hand angles only from there, so nothing is invented. Skip.
4. **First checks.** "Run first checks" (primary) starts Check DR, a 50-page Audit site and Find keywords from the
   profile; the RunPanel shows them and the step ticks each one off as it ends. Beside it, a compact "What's
   connected" list: what each connection unlocks and Check connections (a quick action that reports the keys it can
   see, never their values). A reserved key (a password or token) reaches only its gated action, so the check
   reports its unreserved partner instead ("WordPress address and user set; the password is checked when you
   publish"). Ahrefs (DR, free), WordPress, Ghost or a folder (publishing), email (outreach), Search Console
   (rankings) and DataForSEO (paid) are all optional; "Connect in the app" says where. "Go to Home" ends it.

The onboarding's state is `data/onboarding.json` (step and answers so far), so a reload resumes it.

### Data (`suite.yaml`)

**Collections** (key first; every status is a `choice`):

| Collection | Key | Fields |
|---|---|---|
| `domains` | `domain` | role (mine, competitor, prospect), name, dr, checkedAt, note |
| `keywords` | `term` | cluster, intent (informational, commercial, transactional, navigational), volume, difficulty, source (autocomplete, questions, competitor, search-console, dataforseo, manual), status (new, planned, brief, writing, published, skipped), post, priority |
| `posts` | `slug` | title, keyword, cluster, status (planned, brief, drafting, editing, review, published), planned (date), publishedAt, url, words, seoScore, humanScore, target (wordpress, ghost, folder) |
| `prospects` | `url` | domain, kind (guest post, resource page, broken link, unlinked mention, competitor gap, digital pr), dr, contact, contactName, contactPage, status (found, qualified, contacted, replied, won, lost), step, nextFollowUp, target, note |
| `outreach` | `id` | prospect, to, subject, step, status (draft, approved, sent, replied, bounced), humanScore, sendAfter, sentAt, file |
| `backlinks` | `url` | domain, target, anchor, rel (follow, nofollow, ugc, sponsored), status (pending, live, changed, lost), dr, firstSeen, checkedAt, source (outreach, found, manual), note |
| `rankings` | `keyword` | position, previous, best, url, source (search-console, dataforseo, manual), checkedAt |
| `audits` | `id` | pages, errors, warnings, notices, score, finishedAt, report |
| `issues` | `id` | check, severity (error, warning, notice), url, detail, fix, status (open, fixed, ignored), firstSeen, lastSeen |

Charts come from each row's history (`seriesFromHistory`): DR per domain, position per keyword, link status.

**Bundle** `posts` at `posts/{slug}`, collection `posts`, primary `post.md`, parts: `brief.md` (strategist),
`outline.md` (writer), `draft.md` (writer), `post.md` (humanizer), `checks/seo.json`, `checks/human.json`,
`images/*` (optional), `schema.json` (seo-editor).

**Outputs:** `pitches/**`, `reports/**`, `audits/**`, `brand/**`.

### Agents (`agents/*.md`)

| Agent | Job | Skills |
|---|---|---|
| `strategist` | keyword research, clusters, intent, SERP analysis, briefs, the calendar, competitor gaps | keyword-research, content-brief, topic-clusters |
| `writer` | outline and draft from the brief, in the voice | blog-writing |
| `humanizer` | the reads-human pass on any text, until `check-text` passes; never adds facts | humanizer |
| `seo-editor` | on-page SEO: title, meta, headings, internal links, schema JSON-LD, alt text, images | on-page-seo, schema |
| `prospector` | link prospects of each kind, contact discovery, qualifying by DR | link-prospecting |
| `outreach-writer` | personalised three-step sequences, humanized and checked | outreach |
| `analyst` | rankings from Search Console, the monthly report, fixes for site issues | seo-reporting |

### Actions (scripts, Node 22, no npm dependencies)

| Action | Gate | Keys | What it does |
|---|---|---|---|
| `check-dr` | – | `AHREFS_API_KEY` | Ahrefs' free `GET /v3/public/domain-rating-free` (`version=dr4`) for every domain row (or one domain); writes `dr`, `checkedAt`; also fills prospects' `dr`. ~1 request a second, at most 200 a run |
| `check-links` | – | – | Fetches each won link's page, finds links to your domain, records anchor, rel and live / changed / lost |
| `audit-site` | – | – | Local crawl of your site (robots.txt, sitemap.xml, up to N pages, same host): status codes, redirects, titles, meta descriptions, H1s, canonicals, noindex, broken internal and external links, missing alt, thin pages, sitemap coverage; writes `audits`, `issues` and `audits/<date>.md` |
| `keyword-ideas` | – | – | Free autocomplete expansion (Google suggest, DuckDuckGo) of a seed with question and letter modifiers; adds `keywords` rows with status new |
| `competitor-pages` | – | – | Reads a competitor's sitemap and lists its pages and titles to `reports/gaps/<domain>.json` |
| `check-post` | – | – | On-page SEO score and reads-human score of `posts/<slug>/post.md`: writes `checks/seo.json`, `checks/human.json` and the post's scores |
| `check-text` (quick) | – | – | The reads-human check of a file: score and findings, inline. Inputs reach a script only as arguments, so the Voice page writes pasted text to `data/scratch/check.md` first and passes the path |
| `find-contacts` | – | – | Reads a prospect's page and its contact, about and write-for-us pages for emails, forms and the author |
| `find-broken-links` | – | – | Checks a resource page's outbound links and lists the dead ones (broken-link building) |
| `find-images` | – | – | Openverse (free, no key) images for a post, CC0 / public domain / CC BY only, saved with their credit for the alt text and caption |
| `check-connections` (quick) | – | – | Which connections are set (key names only, never values) |
| `publish-post` | **publish** "Publish the post on your site" | `WORDPRESS_APP_PASSWORD`, `GHOST_ADMIN_API_KEY` (reserved) | WordPress REST, Ghost Admin API or Markdown to a folder (optional git commit). Refuses a post under the reads-human bar or with SEO errors |
| `send-email` | **send** "Send the outreach email" | `SMTP_PASSWORD`, `RESEND_API_KEY` (reserved) | SMTP (vendored nodemailer, MIT-0) or Resend. Refuses an email under the reads-human bar; marks the outreach row sent and schedules the follow-up |
| `buy-data` | **money** "Buy data from DataForSEO" · at most $0.15 a run | `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD` (reserved) | Rankings (Google organic, live, depth 30, ≤25 keywords) or search volumes (one task, ≤1,000 keywords) |

Every script reads rows from `DASHAGENT_RECORDS_IN`, writes changes to `DASHAGENT_RECORDS_OUT`, prints a `RESULT:`
line, and makes every request through one module (`lib/http.mjs`) that the tests replace with fixtures. No
test-only key goes into `suite.yaml`. Script tests run against a local test site (port 9611), a fake WordPress (9612)
and a fake SMTP server (9613), all under the dev project's `test/`, never in the suite.

The Ahrefs fixture is built from the docs and a shared lesson (`{"domain_rating":{"domain_rating":92.0,"license":…}}`,
zero units, one target a call), not recorded with a real key. The client parses `license` nested or at the top,
reads the reason from the body on 401, 403 and 429, backs off on 429, and the final report says it's untested live.

Every place DR shows, the dashboard and the Markdown reports included, carries "Domain Rating by Ahrefs" linked to
https://ahrefs.com/.

### Workflows

| Workflow | Inputs | Does |
|---|---|---|
| `onboard` | domain | Reads the homepage, fills gaps in `brand/profile.md`, runs Check DR, a 50-page Audit site and Find keywords |
| `find-keywords` | seed | `keyword-ideas`, then the strategist clusters, sets intent and difficulty from the SERP, adds rows (status new) |
| `plan-calendar` | weeks | Picks keywords by priority and cluster, adds `posts` rows (status planned, dated by the cadence parameter) |
| `write-brief` | keyword (slug optional) | SERP analysis and `posts/<slug>/brief.md` |
| `write-post` | slug, keyword | brief (if missing) → outline → draft → humanize → `check-post` until both scores pass → images and alt → status review → the `publish-post` action, which waits at its gate |
| `refresh-post` | slug | Updates an older post against today's SERP, then the same checks and gate |
| `find-prospects` | kind, topic | Prospects of one kind, contacts, DR; status found or qualified |
| `pitch` | url | A three-step sequence in `pitches/<id>.md` and `outreach` rows, humanized and checked; sends step 1 with `send-email` (gate) |
| `follow-ups` | – | Sends the follow-ups that are due, through the send gate; stops a sequence on a reply |
| `competitor-gap` | competitor | Their pages (`competitor-pages`) against your keywords and posts: gap keywords added |
| `import-search-console` | – | With the `gsc` MCP server: queries and pages into `rankings` and `keywords` |
| `fix-plan` | – | The open site issues as a prioritised fix list, `reports/fix-plan-<date>.md` |
| `monthly-report` | month | `reports/<yyyy-mm>.md`: DR, links won and lost, posts, rankings, health |

### Keys (all optional: the suite runs on local data and free sources without any)

Keys and MCP needs default to `required: true`, so every one is written `required: false`.

`AHREFS_API_KEY`; `WORDPRESS_URL`, `WORDPRESS_USER` (not secret), `WORDPRESS_APP_PASSWORD`; `GHOST_URL` (not
secret), `GHOST_ADMIN_API_KEY`; `PUBLISH_DIR` (not secret); `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `EMAIL_FROM` (not
secret), `SMTP_PASSWORD`, `RESEND_API_KEY`; `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`.

**MCP:** `gsc` (Google Search Console), optional, every tool `read`. The user links a shared server (for example
`AminForou/mcp-gsc`, MIT); the suite ships none.

**Parameters:** tone, post length, posts a week, reads-human bar (default 80), outreach sender name.

### "Reads human" (the user's "avoid ai detection")

1. **Voice files** from the onboarding: `brand/voice.md` and `brand/experience.md` ("things only you know").
2. **The `humanizer` skill** (copied and adapted from the best MIT humanizer skill), with the rules: specific
   details, varied sentence rhythm, first-hand angles only from `experience.md`, no AI vocabulary, no em-dash habit,
   no formulaic intros and outros, no rule-of-three reflex, no sycophancy, plain headings.
3. **The checker** `lib/humanlint.mjs` with `rules/ai-tells.json` (word and phrase lists copied from
   permissive sources): AI vocabulary density, banned phrases, em dashes per 1,000 words, sentence-length variation,
   paragraph uniformity, triads, "not X but Y", hedges, openers and closers, emoji and bold in emails. A 0–100 score
   with every finding's line and a suggestion.
4. **Enforced:** `publish-post` and `send-email` refuse text under the bar, so nothing leaves without passing. The
   default bar is set only after calibration: the checker runs over a corpus of human prose (permissively licensed or
   public-domain essays and posts) and of typical unedited model output, and the bar sits where the human texts pass
   and the raw model texts don't. The calibration and its numbers go in `test/calibration.md`.
5. **Honest:** it is about quality and voice. The rules forbid invented facts, quotes, reviews, statistics and
   experiences; numbers need a source.

## Sources (licences checked)

*From the GitHub research of 2026-12-01. Licences verified with `gh api …/license` and the LICENSE text; clones in
`..\_sources\seo-studio\` (shallow, never run). Every copy goes into `THIRD_PARTY.md` with its notice in
`third_party/<repo>/LICENSE`.*

### "Reads human"

| Source | Licence, commit | What we copy | Into | Care |
|---|---|---|---|---|
| [blader/humanizer](https://github.com/blader/humanizer) (75.8k ★) | MIT, © 2025 Siqi Chen, `a32f244` | `SKILL.md` v4: 26 patterns in 6 groups, the 4-step method (mark, draft, check no fact changed, final), voice matching, "when not to act" | `skills/humanizer/SKILL.md` | It paraphrases Wikipedia's CC BY-SA "Signs of AI writing": the example sentences at lines 258, 270, 276, 306, 318, 330, 348 are Wikipedia's words and are replaced with our own. Its "add a specific detail you know to be true" is replaced with "only from `brand/experience.md` or the brief's sources". README not copied |
| [hardikpandya/stop-slop](https://github.com/hardikpandya/stop-slop) (19.4k ★) | MIT, © 2025 Hardik Pandya, `8da1f03` | `SKILL.md` (8 rules, quick checks, 5-part score), `references/{phrases,structures,examples}.md` | `skills/humanizer/references/` (the short form for emails and pitches) | Softened: em dashes, adverbs and passive voice are limited, not banned |
| [tbhb/vale-ai-tells](https://github.com/tbhb/vale-ai-tells) (149 ★) | MIT, © 2025-2026 Tony Burns, `51f646e` | Tokens and patterns of 17 rules (OverusedVocabulary, OverusedVocabularyVerbs, OpeningCliches, ConclusionMarkers, ClosingPleasantries, SycophancyMarkers, HedgingPhrases, StackedHedges, PromotionalPuffery, VagueAttributions, ContrastiveFormulas, ContrastiveNegation, FillerPhrases, Metacommentary, UrgencyInflation, VerbTricolon, EmDashUsage) | `rules/ai-tells.json` | Regexes ported to JS (inline `(?i)` and lookaheads); en dashes in number ranges not flagged; developer-doc rules skipped |
| [eric-tramel/slop-guard](https://github.com/eric-tramel/slop-guard) (172 ★) | MIT, © 2026 Eric W. Tramel, `7ef2113` | Word lists (`rules/word/slop_word.py`), phrase, contrast-pair, tone, weasel and AI-disclosure rules, rhythm (std/mean < 0.3 over ≥ 5 sentences), em-dash density (> 1 per 150 words), penalty weights (`rules/assets/default.jsonl`) | `rules/ai-tells.json`, `lib/humanlint.mjs` (ported from Python) | Lists merged and de-duplicated with vale-ai-tells' |
| [cgiffard/TextStatistics.js](https://github.com/cgiffard/TextStatistics.js) (194 ★) | MIT, © 2013 Christopher Giffard (a port of DaveChild/Text-Statistics, BSD-2-Clause, © 2014 Dave Child), `0a7e31c` | `index.js`: Flesch reading ease, Flesch-Kincaid, Gunning Fog, SMOG, syllables | `lib/readability.mjs` (ESM) | Both notices kept |

Not copied: detector-evasion rewriters (numen-tech/slopornot, johnakande/AI-Humanizer-Skill, lynote-ai/humanize-text:
out of scope), AGPL (illien-dev/quiron, peakoss/anti-slop, alexgreensh/attention-span), CC BY-SA
(badmuriss/unslop, jobieri/menschlich-skill), CC BY (gencharitaci/humanize-skills), no licence
(sam-paech/auto-antislop, realrossmanngroup/no_ai_slop_writing_rules, crabin/paper-humanizer-skill), custom
(Turnitout-Humanizer).

### SEO skills and scripts

| Source | Licence, commit | What we copy | Into | Care |
|---|---|---|---|---|
| [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) (37.5k ★) | Apache-2.0 (no copyright line; `marketing/LICENSE` is the clean copy), `0f94653` | `marketing/skills/seo-audit/SKILL.md`, `marketing/skills/content-creation/SKILL.md`, `small-business/skills/seo-ai-visibility/` (with `reference/`) | `skills/seo-audit/`, `skills/blog-writing/` (parts), `skills/ai-visibility/` | Not `partner-built/` |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) (63.8k ★) | MIT, © 2025 Corey Haines, `68882ca` | `skills/link-building/` (with `references/prospecting-and-outreach.md`, `tactics.md`, `risk-policy.md`), `skills/schema/` (with `schema-examples.md`), `skills/content-strategy/`, `skills/site-architecture/`, `skills/public-relations/`, `skills/seo-audit/references/title-tags.md` | `skills/link-prospecting/`, `skills/outreach/`, `skills/schema/`, `skills/topic-clusters/`, `skills/internal-linking/` | Vendor recommendations and `partners.json` stripped; `copywriting/references/ai-tells.md` not copied (cites tropes.fyi) |
| [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) (33.9k ★) | MIT, © 2026 agricidaniel, `b209a09` | Agents `seo-technical`, `seo-backlinks`, `seo-cluster`, `seo-content`, `seo-schema` (as starting text); skills `seo-content-brief` (with `page-type-templates.md`), `seo-cluster`, `seo-backlinks`, `skills/seo/references/backlink-quality.md`, `free-backlink-sources.md`; the logic of `crawl_site.py`, `parse_html.py`, `page_checks.py` (thresholds), `verify_backlinks.py`, `sitemap_discovery.py`, `keyword_discover.py` (autocomplete endpoints and caps), `url_safety.py`, ported to Node | `agents/`, `skills/content-brief/`, `skills/topic-clusters/`, `skills/link-prospecting/references/`, `lib/{crawl,html,sitemap,urlsafety}.mjs`, `scripts/check-links.mjs`, `scripts/keyword-ideas.mjs` | Not `seo-flow` (CC BY), not `content_quality.py` or `content_humanize.py` (Wikipedia, CC BY-SA) |
| [iannuttall/seo](https://github.com/iannuttall/seo) (659 ★) | Apache-2.0, © 2026 Ian Nuttall, `75ae215` | `packages/core/src/rules.ts` (73 audit rules: why, fix, verify: the text of every Site health issue), `analyze/title-width.ts`, `lint/rules-seo.ts` (draft scoring), `robots-directives.ts`, the attribution in `commands/domain-rating.ts` | `rules/audit-rules.json`, `lib/seo.mjs`, `lib/robots.mjs` | Its trademark: never the name "seo", its tagline or logo as our identity. Not `rules-contrast.ts` or `rules-rhythm.ts` (tropes.fyi, CC BY) |
| [JustinBeckwith/linkinator](https://github.com/JustinBeckwith/linkinator) (1.3k ★) | MIT, © Justin Beckwith, `14f3c10` | `src/queue.ts` (concurrency queue), the crawl loop's retry and `Retry-After` handling, the `linksAttribute` map | `lib/queue.mjs`, `lib/crawl.mjs` | Its parsers (htmlparser2, undici, saxes) not used: our own small HTML scanner instead |
| [AgriciDaniel/claude-blog](https://github.com/AgriciDaniel/claude-blog) (2.9k ★) | MIT, © 2025-2026 AgriciDaniel, `4f9c2cb` | Agents `blog-researcher`, `blog-writer`, `blog-seo`, `blog-reviewer` (as starting text); skills `blog-brief`, `blog-outline`, `blog-cluster`, `blog-seo-check`, `blog-schema`, `blog-write`; `references/internal-linking.md`, `schema-stack.md`, `content-templates.md`, `quality-scoring.md` | `agents/writer.md`, `agents/seo-editor.md`, `skills/blog-writing/`, `skills/on-page-seo/` | Not `blog-flow` (CC BY), not `ai-slop-detection.md`; files it adapted from impeccable or last30days-skill carry its `NOTICE` |
| [nodemailer/nodemailer](https://github.com/nodemailer/nodemailer) (17.7k ★) | MIT-0 (`package.json` at the tag), © 2011-2023 Andris Reinman, v9.1.1 `ad4513f` | `lib/` (plain JS, 36 files, 608 KB, no dependencies) | `vendor/nodemailer/` | v10 ships TypeScript built to `dist/`, so v9.1.1, the last plain-JS release, is vendored |
| [GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse) | Apache-2.0, © 2017-2018 Google LLC, `1eec615` | Logic only of `core/audits/seo/{robots-txt,link-text,canonical,meta-description,is-crawlable,http-status-code}.js`, and its generic link-text lists | `lib/seo.mjs`, `rules/link-text.json` | Read from the GitHub web view; not cloned |

**Write ourselves** (no permissive source exists): contact discovery from public pages (mailto, plain and obfuscated
addresses, contact forms, authors), the Openverse client, WordPress REST and Ghost Admin (JWT) publishing, the DR
client and the dashboard.

**The Ahrefs key is needed.** The docs say to send `Authorization: Bearer <key>`, and calls without one get a 403
(`["Error","Forbidden"]`). The free endpoint spends no units with a key.

Rejected (licence): `irinabuht12-oss/marketing-skills`, `danpoletaev/backlink-outreach-js`,
`LARIkoz/ahrefs-api-knowledge-base`, `Bomx/god-mode-seo` (no licence); `GateNLP/ultimate-sitemap-parser`,
`AmirMoghtader/onwebs-seo-geo` (GPL-3.0); `sethblack/black-seo-analyzer` (proprietary); unverified "Other" licences.

## Tasks

Phase 1 (now): research, sources, this plan. Phase 2 starts when the dev kit is READY.

**Order: one vertical slice first** (`suite.yaml` → `check-dr` → the Authority page → a screenshot), then widen.

**Must ship** (the user's own words): blog writing end to end, the reads-human layer, backlink tracking, DR tracking,
link building with outreach, Home with the onboarding.

**Cut line:** if time runs short, these go first, in this order, and the plan and README say so: `buy-data`,
`refresh-post`, `monthly-report`, `fix-plan`, `find-broken-links`, `competitor-pages` (and `competitor-gap`).

- [x] T1. `dashagent new` the project; `suite.yaml` with keys, domains, collections, bundle, actions, workflows,
      parameters, MCP; `validate` green.
- [x] T2. SOP (`AGENTS.md`), seven agents, skills (copied and adapted), `rules/ai-tells.json`.
- [x] T3. Script library: `lib/{records,http,html,humanlint,seo}.mjs`, with tests (`node --test`).
- [x] T4. Actions: check-dr, check-links, audit-site, keyword-ideas, competitor-pages, check-post, check-text,
      find-contacts, find-broken-links, find-images, check-connections, publish-post, send-email, buy-data; fixtures
      and a local test site; tests.
- [x] T5. Demo data (`data/`): a realistic synthetic business with months of history, generated by a script.
- [x] T6. Dashboard: App, Home with onboarding, Keywords, Content, Link building, Backlinks, Authority, Rankings,
      Site health, Voice, Activity, Settings; shared components.
- [ ] T7. Screenshots: every page, light and dark, 1024 / 1280 / 1920, demo, empty and worst data; fix what they show.
- [ ] T8. Test instance import: Setup and Connect show only real blockers; the onboarding works.
- [ ] T9. One real end-to-end run on a free or fake path with Codex or OpenCode, gates holding: Write a post for one
      keyword on the test instance, publishing to a folder (`PUBLISH_DIR` under `.test\`), with the publish gate
      rejected once and approved once; plus Pitch with `send-email` to the fake SMTP server, the send gate held.
- [x] T10. `README.md`, `THIRD_PARTY.md`, `dashagent pack`, final report to the orchestrator.
