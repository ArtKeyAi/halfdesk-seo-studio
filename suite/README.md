# SEO Studio

Your whole organic growth in one place: keywords and a content calendar, blog posts written end to end that read
human, link building with outreach, and your backlinks, Domain Rating, rankings and site health tracked over time.
An AI Suite for [Halfdesk](https://github.com/ArtKeyAi/halfdesk): it runs on the agent you already use (Claude Code,
Codex, OpenCode or Antigravity), on your computer.

## What it does

| Page | What you do there |
|---|---|
| **Home** | Where the site stands (Domain Rating, links won, posts published, keywords in the top 10, what waits for you), the main verbs, what needs you and what to write next. Until everything you picked is connected, a setup checklist. |
| **Keywords** | Free keyword ideas from Google's and DuckDuckGo's autocomplete, clustered by topic with intent, difficulty and priority. Add a keyword or change one by hand, brief it or write its post. With your browser, a keyword's live results page as you see it (who ranks, the featured snippet, People also ask, where you show), with a screenshot. |
| **Content** | Every post from planned to published, as a library or a calendar. Each post's text (edit it in place, then check it again), brief, SEO check and reads-human check. Posts wait for your approval before they're published. |
| **Link building** | Prospects of six kinds (guest posts, resource pages, broken links, unlinked mentions, competitor gaps, digital PR), their contacts and Domain Rating, a pipeline from found to won (add a page you already know, or let Find prospects search), and personal three-email sequences that wait for you to send them. |
| **Backlinks** | Every link you've won, checked on its page: live, changed (link type, anchor or target) or lost, with its anchor text and rel. |
| **Authority** | Domain Rating over time for your site and your competitors, from Ahrefs' free API, and how strong your prospects are. With your browser, competitors' pages as visitors see them, with notes and screenshots. |
| **Rankings** | Positions and clicks for the keywords you track, from Search Console (free, when linked, or read in your browser where you're signed in) or DataForSEO (paid, optional). |
| **Site health** | A crawl of your site: broken links, redirects, titles, descriptions, headings, canonicals, images, the sitemap, each with the fix. With your browser, one of your pages as visitors see it, next to what the crawl saw, with a screenshot. |
| **Voice** | Your profile, your voice, the things only you know, and a checker you can paste any text into. It flags the words your voice says you never use. |

## "Reads human"

Every post, email and pitch goes through a humanizer pass in your voice and a local check of the known AI tells (AI
vocabulary, stock phrases, formula openings and closings, "not X but Y", reflex groups of three, hedging, em-dash
habits, flat rhythm). **Publish post and Send email refuse any text under your bar** (Settings, default 86), so
nothing goes out unreviewed.

It is about writing quality and your own voice. The writers never invent facts, statistics, quotes, reviews or
experiences: first-hand detail comes only from "Things only you know" on Voice. No tricks such as odd characters or
planted typos.

## Setup

1. Add the suite in Halfdesk.
2. Open it, and the app's setup chat takes about a minute: drop your website link (your profile goes to About you,
   which every suite shares), pick what SEO Studio should do, connect what those need on each connect card, then your
   site's address, posts a week, post length and tone. It ends with a free check of your site.
3. Skip anything. Home keeps a checklist of what's left, Settings → Connections connects a service later, and an
   action that needs one asks for it when it runs. **Everything is optional**; without connections SEO Studio uses
   free sources (autocomplete, Openverse images, public pages, a local crawl) and its own data.

## Connections

| Service | For | How | Cost |
|---|---|---|---|
| Ahrefs | Domain Rating | A free API key (`AHREFS_API_KEY`). Sign-in needs Ahrefs Lite, and Check DR still uses the key. | Free, no API units |
| WordPress | Publishing | An application password (`WORDPRESS_URL`, `WORDPRESS_USER`, `WORDPRESS_APP_PASSWORD`) | Free |
| Ghost | Publishing | An Admin API key (`GHOST_URL`, `GHOST_ADMIN_API_KEY`) | Free |
| Publish folder | Publishing Markdown to a folder (a static site, or a git repository: it's committed) | A setting (`PUBLISH_DIR`) | Free |
| Gmail | Outreach email | An app password (`GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD`), sent through Gmail's mail server | Free |
| Resend | Outreach email | Sign-in, or an API key (`RESEND_API_KEY`) | Resend's pricing |
| Mail server | Outreach email from any mailbox | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Free |
| DataForSEO | Optional paid rankings and search volumes | Sign-in, or the API login (`DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`) | At most $0.15 a run, approved each time |

"Send outreach as" (`EMAIL_FROM`) is the sender, for Resend and a mail server; Gmail sends as your Gmail address.
Passwords and keys reach only the action that uses them, and only after you approve it. **Search Console** is
optional: link any Search Console MCP server as `gsc` for free rankings and clicks.

**Your browser** (optional, off unless you pick "Checks in your browser"): with Halfdesk's browser extension, three
checks you start yourself work in your own Chrome, Edge or Brave, in a tab group of their own: **Check live results**
(Keywords), **Check a page in your browser** (Site health and Authority) and **Read Search Console in your browser**
(Rankings). They only read pages and save screenshots in `reports/captures/`, each with the page it shows; nothing is
published, submitted or changed there, and no other run uses your browser.

**TinyFish** (optional, sign-in): free web search and page reading (12,000 searches and 1,000 pages a day) that the
agents use for keyword, competitor and link research when it's connected. Its paid automation isn't used unless you
ask, and then it waits for your approval with its cost.

## Costs

- **Your agent:** workflows (writing, prospecting, outreach) run on your own agent and use its plan or API usage.
  The tracking actions (Check DR, Check links, Audit site, Check post, Find contact…) are scripts and use no agent.
- **Paid data:** only Buy SEO data (DataForSEO), at most $0.15 a run, after you approve it.
- Everything else is free.

## What waits for you

- **Publish post** (publish gate): nothing is published until you approve the post.
- **Send email** (send gate): no email is sent until you approve it.
- **Buy SEO data** (money gate): nothing is bought until you approve the cost.

## Data and credits

Domain Rating by [Ahrefs](https://ahrefs.com/), under its Domain Rating licence. Images from
[Openverse](https://openverse.org/), each with its own licence and credit. Code and rule sets adapted from open-source
projects are listed in `THIRD_PARTY.md`.
