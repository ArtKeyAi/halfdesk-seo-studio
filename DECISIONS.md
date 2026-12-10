# Decisions

*Made by the SEO Studio session without asking, as `SUITE-RULES.md` says. Newest last.*

1. **Onboarding lives in the dashboard, not in `setup:`.** A dashboard can't read setup values (`useSuite()` has no
   setup answers), so the profile the onboarding collects is `brand/profile.md` plus the `domains` collection, which
   both the agents and the dashboard read. `setup:` stays empty, so Setup never blocks the first run.
2. **Every key is optional.** The suite is useful on free sources (autocomplete, Openverse, a local crawl, public
   pages) and local data. Each key unlocks one thing: Ahrefs (DR), WordPress or Ghost or a folder (publish), SMTP or
   Resend (send), DataForSEO (paid data), and the optional `gsc` MCP server (rankings).
3. **DR from Ahrefs' free endpoint only.** `GET https://api.ahrefs.com/v3/public/domain-rating-free?target=<domain>&version=dr4`
   with `Authorization: Bearer <AHREFS_API_KEY>`; the response is `{ "domain_rating": { "domain_rating": <float>,
   "license": <url> } }` (docs checked 2026-12-01). Its licence (checked the same day) requires "Domain Rating by
   Ahrefs" with a link to https://ahrefs.com/ next to any DR shown, and forbids bulk harvesting, so every DR on the
   dashboard carries the attribution, and `check-dr` sends about one request a second, at most 200 a run, only for
   domains the user tracks. The key isn't reserved: it's free and spends nothing, so no gate is needed.
4. **No `dr3`.** `version=dr4` (the new model) is used for every request, so a domain's history never mixes models.
5. **Rankings: no scraping of Google.** Free rankings come from Search Console through an MCP server the user links
   (optional); paid ones from DataForSEO behind a `money` gate; or typed in. Scraping search results breaks the engines'
   terms and gets blocked.
6. **One DataForSEO action.** A key has one owner, so rankings and volumes share `buy-data` (input `task`). Its gate
   states the most a run can cost, $0.15 (live SERP at $0.002 per 10 results, depth 30, at most 25 keywords; or one
   search-volume task at $0.09), and the script enforces that cap.
7. **Publishing and sending are actions, not agents.** `publish-post` and `send-email` are scripts behind `publish` and
   `send` gates, with the passwords reserved to them. A script is deterministic and re-checks the text before it leaves.
8. **The reads-human bar is enforced in code.** `publish-post` and `send-email` run the same checker the agents use
   and refuse text under the bar (parameter, default 80), so no unreviewed AI-sounding text is published or sent.
9. **Honest "avoid AI detection".** It means better writing in the user's voice: specific details, varied rhythm, no AI
   tells. It never means invented facts, quotes, reviews, statistics or experiences, and never tricks such as
   homoglyphs or invisible characters. First-hand angles come only from `brand/experience.md`, which the user writes.
10. **Email by SMTP with vendored nodemailer** (MIT-0, `nodemailer/nodemailer`, no dependencies), or Resend's HTTPS API.
    Replies aren't read (no mailbox access); the user marks a prospect Replied, Won or Lost on Link building.
11. **Images from Openverse** (free, no key): only CC0, public-domain and CC BY images, saved with their credit, which
    goes into the caption. No image generation (it would need a paid key).
12. **Demo data isn't packed.** `data/` holds a synthetic business for `halfdesk dev` and screenshots; the `.dsuite`
    ships without data (as `pack` does), so a new install starts on the onboarding.
13. **The DR response shape is confirmed second-hand.** A shared lesson (bhived, 2026-11) reports a live 200 of
    `{"domain_rating":{"domain_rating":92.0,"license":"http://ahrefs.com/legal/domain-rating-license"}}`, zero API
    units, one target a call, errors explained only in the body (for example a 403's JSON `error`). The client is
    written for that shape and tolerant of `license` at the top; no real key is used here.
14. **The onboarding trigger is a collection row** (`domains` with role `mine`), not a file, and its progress is
    `data/onboarding.json`, where AUTHORING says lasting dashboard state goes.
15. **`check-connections` sees only unreserved keys.** Reserved passwords and tokens reach only their gated action, so
    the check reports each connection by its unreserved partner (address, user, sender) and says the secret is checked
    when it's used.
16. **The reads-human bar is 86**, from calibration on 12 human texts (pre-2021 posts, essays and outreach emails) and
    8 unedited model texts (`test/calibration.md`). Pattern deductions are counted per 600 words, and four noisy
    pattern groups (pronoun tricolons, bare "of course"/"absolutely"/"certainly", spaced en dashes, ", no …") were
    dropped after they fired on human prose.
17. **Library and vendored code live in `lib/` and `vendor/`, not `scripts/`.** The importer lists every file under
    `scripts/` as a script; keeping only the 14 actions there makes the import review show 14 scripts, not 61.
18. **No `<form>` in the dashboard.** The app's frame blocks form submissions (no `allow-forms`); inputs use a button
    and an Enter handler. Recorded in `SUITE-RULES.md` for every suite.
19. **Schedules target actions directly** since the kit fix (`5566454`); the one-step workflows are gone. Only
    `follow-ups` is a scheduled workflow, because it needs judgement.
20. **The licence notices travel inside the `.dsuite`.** `tools/pack.mjs` copies `THIRD_PARTY.md` and `third_party/`
    into `suite/` before `halfdesk pack`; the masters stay at the top, as the rules say.
21. **The setup chat replaces the dashboard's onboarding (1.1.0, M11), superseding 1 and 14.** The profile comes from
    "About you" (business, voice, audience, brand); the site's address is also asked as the `site` parameter, because
    scripts and the dashboard don't see About you. Installs from before 1.1.0 keep working: without `site`, the
    `domains` row with role `mine` is the site, and a site set only as the parameter is added as that row.
22. **Gmail is offered for outreach** because `send-email` can send through smtp.gmail.com (port 465) with the
    address and an app password, the same vendored nodemailer path as a mail server. The order is Resend, Gmail, then
    the mail server.
23. **Sign-in where a script can use it.** Resend's MCP `send-email` tool and DataForSEO's `api_request` tool are
    called by Send email and Buy SEO data. Ahrefs' MCP tools aren't documented for scripts, so Check DR stops with one
    line asking for the free API key; agents may still use `mcp__ahrefs__` tools when asked for Ahrefs data.
24. **No key renamed:** the suite's names already matched the catalog's. Gmail's keys (`GMAIL_ADDRESS`,
    `GMAIL_APP_PASSWORD`) are new.
