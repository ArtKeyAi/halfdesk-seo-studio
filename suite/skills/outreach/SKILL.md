---
name: outreach
description: >
  Write a personal three-email outreach sequence for one qualified link prospect in
  SEO Studio: step 1 today, step 2 four days later, step 3 ten days after the first,
  each under about 150 words, plain text, with one specific reason this person and
  page. Writes pitches/<id>-<step>.md with front matter and an outreach row per email,
  checks each with check-text, and sends only through the gated send-email action.
  Use for the outreach-writer in the pitch workflow, for follow-ups, and when the
  user asks for a pitch, a reply draft or a better subject line.
license: MIT
---

<!-- Adapted from https://github.com/coreyhaines31/marketingskills (MIT, Copyright (c) 2025 Corey Haines), skills/link-building/references/prospecting-and-outreach.md at 68882ca594fc09dccb6385118df4b06ded66a26e. Changed: made the base of a skill; a three-step sequence (day 0, day 4, day 10) instead of "one follow-up, about a week later"; "under 100 words" relaxed to about 150 (under 100 still preferred); files in pitches/<id>-<step>.md with to, subject, step and sendAfter, rows in the outreach collection, check-text after each email and sending only through the gated send-email action; never-invent rule and the reads-human short form; list building and qualifying point at the link-prospecting skill; Ahrefs Link Intersect, Semrush Backlink Gap, DataForSEO, AI-prompt tracking and the cold-email and marketing-loops pointers removed; the tracking sheet became the prospects and outreach collections; follow-up patterns for steps 2 and 3 added; a contact-form-only case (one file, no outreach rows). -->

# Outreach

How to write link outreach people answer, as a short personal sequence, and track it so nobody gets pitched twice.

## In SEO Studio

- **Input:** one prospect from the `prospects` collection, normally `qualified`, with its `url`, `kind`, `contact`, `contactName`, `note` (why it fits, dead links found) and `target` (the user's page it should link to). Also `brand/profile.md`, `brand/voice.md`, `brand/experience.md`, the target post, and the user's name for signing (the "Your name on outreach" setting).
- **Check first:** skip a prospect whose status is `contacted`, `replied`, `won` or `lost`, and any domain already in `backlinks` or with an outreach email in the last 90 days. Nobody gets pitched twice.
- **The id:** a short slug from the prospect's domain and page, such as `cafeculture-brewing-guides`. Each email is `<id>-<step>`.
- **Write three files** in `pitches/`, one per step:

```markdown
---
to: editor@example.com
subject: broken link on your brewing guides page
step: 1
sendAfter: 2026-12-01
---

Hi Alex,

(the email, plain text)

Sam
Northwind Coffee Roasters
```

  `sendAfter` (YYYY-MM-DD): step 1 today, step 2 four days later, step 3 ten days after step 1. `to` is the prospect's `contact`.
- **Add one row per email** to the `outreach` collection with `records_upsert`: `id` (`<id>-<step>`), `prospect` (the prospect's `url`), `to`, `subject`, `step`, `status` `draft`, `sendAfter`, `file` (`pitches/<id>-<step>.md`).
- **Check every email** with `action_check-text` on its file. Emails are judged more strictly than posts: no emoji, no bold, no headings, about 150 words at most, and no template lines ("I hope this email finds you well", "I came across your website", "I wanted to reach out", "touch base", "circle back", "mutually beneficial", "win-win", "Thanks in advance"). Revise until each one passes the user's reads-human bar (the humanizer's short form in its `references/stop-slop-short-form.md`), at most three rounds.
- **Send only through `action_send-email`** with the email's id. It waits for the user's approval every time, checks the text again, refuses an email under the bar, and stops a follow-up when the prospect already replied, won or lost. Never send, forward or submit an email any other way: no other mail tool, no contact form, no social message. Run send-email for step 1 only; the follow-ups workflow runs the later steps when they are due.
- **Contact form only:** when the prospect has a `contactPage` but no address, write only `pitches/<id>-1.md` (with `to` empty) and add no `outreach` rows, so neither send-email nor the follow-ups workflow tries to send it. Say in your last line that the user can paste it into the form at `contactPage` themselves. Never fill in a form yourself.

### Never invent

Never invent facts, statistics, quotes, reviews, testimonials, customer stories, shared history or first-hand experiences, and never fake familiarity ("I've been reading your blog for years", "big fan of your work") unless the user told you so. Anything about the business comes from `brand/experience.md` or `brand/profile.md`; anything about the recipient comes from their actual page, which you read. A number needs a source. "Reads human" means a real, specific note in the user's voice, never tricks (no homoglyphs, invisible characters or deliberate typos). No Domain Rating or other SEO metric goes in an email.

## Building the List

The link-prospecting skill finds and qualifies prospects. The sources it starts from:

1. **Competitor gap.** Pages that mention or list two or more of the user's competitors but not the user are the warmest prospects.
2. **Pages that rank or are quoted** for the category's questions.
3. **Tactic searches.** Unlinked mentions, resource pages, broken links, and "best X" lists.
4. **Relationships.** Partners, suppliers, stockists, customers, and event organizers.

Deduplicate by domain and keep the specific page with each domain, because outreach is about a page.

## Qualifying

Write only to qualified prospects. If one looks wrong when you read the page (off topic, selling links, the dead link already fixed), set it to `lost` with the reason and stop.

| Check | Pass | Fail |
|---|---|---|
| **Relevance** | Readers could plausibly need the product, or the page covers the category | Unrelated topic, whatever its Domain Rating (Domain Rating by Ahrefs, https://ahrefs.com/) |
| **Legitimacy** | Real audience, named authors, editorial standards | Outbound links mostly unrelated commercial anchors, "write for us" on every topic, link prices listed |
| **Value to the target page** | A link here would reach a page that needs authority | Would only link the homepage |
| **Reachability** | A named person owns the page | Only a generic form |

## Writing Outreach

Rules that apply to every tactic and every step:

- **Lead with their page.** Name the page and what you noticed on it: the one specific reason you're writing to this person about this page. If you can't name something specific, the prospect isn't qualified yet.
- **One ask.** Pick one: a link, an update, or an evaluation.
- **Make it easy.** Give the exact URL and, for a fix, the exact location on their page.
- **Offer something real** when you have it: a fixed broken link, a data point from `brand/experience.md` for their article, an expert quote from the user. Never offer money, free products or a link swap for a link (see the link-prospecting skill's risk policy).
- **Keep it short.** Under about 150 words each; under 100 is better. Editors skim.
- **Plain text.** No emoji, no bold, no headings, no bullet lists of benefits, one link (two at most). A plain subject of a few lowercase words that says what the email is about ("broken link on your brewing guides page"), never clickbait or a fake "re:".
- **The user's voice.** Write as the user, from `brand/voice.md`, signed with their name and the business. Not "we at" corporate voice.
- **Three steps, then stop.** Step 1 today, step 2 four days later, step 3 ten days after the first. A reply stops the sequence (the follow-ups workflow and send-email both check). Never a fourth email.

### Unlinked mention

```
Subject: thanks for including [brand] in [article title]

Hi [name],

Thanks for mentioning [brand] in "[article title]". The line about [specific detail] was spot on.

Would you link the mention to [specific URL]? It covers [what the reader gets there], which fits that section.

[sender name]
```

### Broken link

```
Subject: broken link on [page title]

Hi [name],

The link to [dead resource name] in your "[page title]" section on [their page] returns a 404.

If you want a replacement, our [asset name] covers the same [topic], updated for [year]: [URL]. Either way, wanted you to know.

[sender name]
```

### "Best X" evaluation

```
Subject: [product] for your [list title]

Hi [name],

Your "[list title]" is one of the guides people use to choose a [category]. We're [product], made for [specific audience and use case].

If you update it, I can send pricing, photos and details so you can judge it yourself.

[sender name]
```

### Resource page

```
Subject: a resource for your [page title] page

Hi [name],

Your [page title] page lists [type of resources] for [audience]. Our [asset name] ([URL]) is a free [what it is] that [what it does for that audience].

If it fits the list, I'd be glad to see it there.

[sender name]
```

### Follow-ups (steps 2 and 3)

Step 2 is shorter than step 1 and adds one thing: a detail you didn't mention, the exact spot of the dead link, or a simpler ask. Don't write "just following up" or "bumping this". Use the same subject as step 1: send-email sends each step as a new email, so don't add "re:".

```
Subject: broken link on [page title]

Hi [name],

One more detail in case it helps: the dead link is the [n]th item under "[section]". The replacement I mentioned is here: [URL].

[sender name]
```

Step 3 closes the loop politely, in two or three sentences, and says this is the last email.

```
Subject: broken link on [page title]

Hi [name],

I won't keep writing about this. If the [dead resource] link ever gets fixed, the page is better for it either way.

[sender name]
```

Rewrite each draft for the specific page and person. Templates sent unchanged read as templates, and check-text marks the stock lines.

## Tracking

The collections are the sheet, so nobody is contacted twice and results can be measured:

| Where | What goes in it |
|---|---|
| `prospects` | The page, its kind, the target page, the contact (name, address or form), status (found, qualified, contacted, replied, won, lost), emails sent (`step`), next follow-up, the note |
| `outreach` | Each email: id, prospect, to, subject, step, status (draft, sent, replied, bounced, stopped), reads-human score, send after, sent at, file |
| `backlinks` | A won link (source `outreach`), so check-links keeps an eye on it |

send-email sets the email to `sent`, the prospect to `contacted` and its next follow-up date. The user records replies and wins (the "Got a reply" and "Won the link" outcomes); when they do, set later drafts of that sequence to `stopped`.

End a run with one line: which emails you wrote, their reads-human scores, and that step 1 waits for the user's approval.
