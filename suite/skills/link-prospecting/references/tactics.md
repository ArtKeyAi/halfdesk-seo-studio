<!-- Adapted from https://github.com/coreyhaines31/marketingskills (MIT, Copyright (c) 2025 Corey Haines), skills/link-building/references/tactics.md at 68882ca594fc09dccb6385118df4b06ded66a26e. Changed: each tactic names its prospects kind and SEO Studio action (find-contacts, find-broken-links, check-links); Ahrefs/Semrush reports, AI-assistant prompt runs and the handoffs to other marketingskills skills removed (digital PR and podcasts kept as the digital pr kind); outreach templates live in the outreach skill. -->

# Link Building Tactics

Playbooks for each tactic in the SKILL.md table: how to find targets, what to ask, and what to watch for. The emails themselves are the outreach skill's job.

## Contents
- Unlinked mention reclamation
- Partner, integration, customer, and vendor pages
- Moved, broken, and redirected links
- "Best X" list inclusion
- Resource and tools pages
- Broken link replacement
- Expert contributions and guest articles
- Digital PR and podcasts; what is not a prospect here

---

## Unlinked Mention Reclamation

Kind: `unlinked mention`.

Sites that already name your brand, product, founder, or data without linking. The writer has already decided you're relevant, so the ask is small.

**Find them:**
- Search for the brand in quotes, minus your own domain: `"brand name" -site:yourdomain.com`
- Repeat for the product names, the founder's name, and the titles of your data studies
- Check the `backlinks` collection for links `check-links` marked `lost` where the page still names you
- Search the category's main questions and check whether the pages that rank or are quoted mention you without a link

**Qualify:** skip forum posts, scraped copies, and pages that mention you negatively (those need a response decision before any outreach).

**Ask:** one line thanking them for the mention, the exact sentence that mentions you, and the URL that would help their reader most. That's often a specific page rather than the homepage.

Mentions on AI-cited pages count even if the writer declines to add a link. Log them as wins for AI visibility.

## Partner, Integration, Customer, and Vendor Pages

Kind: `resource page` (a partners, stockists, suppliers or "built with" page).

The most relevant links you can get, and the easiest, because there's a business relationship already.

- **Integration partners:** most have an integrations directory or marketplace listing. Ask for the listing, a partner page, and a mention in their docs where the integration is set up.
- **Technology vendors:** many tools feature customers in case studies or "built with" pages. Offer a case study.
- **Customers:** customers who publish their stack, or write about how they work, may link to you. Ask the happy ones, and only ask once.
- **Agencies and consultants** who implement the product often keep a tools or partners page.
- **Events you sponsor or speak at** list sponsors and speakers. Check that the link goes to a useful page.

Reciprocal links between real partners are normal. A partner page built only to swap links isn't (see [risk-policy.md](risk-policy.md)).

## Moved, Broken, and Redirected Links

Mostly a fix on the user's own site (redirects). A page that still names you but dropped the link is an `unlinked mention` prospect.

Links you already earned but are losing.

1. Check the `backlinks` collection for links pointing at URLs that now return 404 or redirect chains (the latest audit in `audits/` lists the site's broken pages).
2. Redirect each dead URL (301) to the closest live equivalent. This recovers most of the value without outreach.
3. For high-value links pointing at redirects, ask the site to update the URL directly.
4. After any site migration or URL change, rerun this check. Migrations lose more links than most outreach campaigns earn.

## "Best X" List Inclusion

Kind: `resource page`.

The listicles and comparison articles that rank for "best [category]" queries, and that AI engines cite when asked the same question. For AI shortlists, these are the most valuable pages in the category.

**Find them:**
- Search the category's "best X," "top X," "X alternatives," and "X vs Y" queries, plus variants by use case and audience ("best X for agencies")
- Note which articles AI Overviews and other answer boxes in the results quote for the same questions
- Check which lists name two or more of your competitors but not you

**Qualify:** prefer lists that are updated, rank or get cited, and evaluate products with some evidence. A list that sells every slot is advertising; any placement there needs a `sponsored` link and a disclosure.

**Ask:** offer what the writer needs to evaluate you honestly: a short product summary, who it's best for, pricing, and photos (a free sample sent for review counts as payment: the link then needs a qualifying attribute and the review a disclosure). Don't ask to be ranked first. Lists that rank the category leader first and explain where alternatives win tend to be the ones engines trust.

**Watch for:** writers who want payment for inclusion. SEO Studio never pays for a link. A paid placement is only inside Google's policy with a `sponsored` or `nofollow` link and a disclosure; that is the user's own decision and purchase, outside SEO Studio. Mark the prospect `lost` with the reason.

## Resource and Tools Pages

Kind: `resource page`. Run `action_find-broken-links` on each one too: a dead link on it is a better opening.

Curated pages that list tools, guides, or templates in a niche: university resource pages, association member resources, "tools we use" pages, and curated GitHub "awesome" lists.

**Find them:** `"[topic]" inurl:resources`, `"[topic]" "useful links"`, `"[topic]" intitle:tools`, `awesome-[topic]` on GitHub.

**Ask:** point to the one asset that fits the list. Product homepages rarely belong on resource pages; free tools, templates, and guides do.

## Broken Link Replacement

Kind: `broken link`.

A dead link on someone else's page that your asset could replace.

1. Find resource pages in your niche and run `action_find-broken-links` on each: it lists the outbound links that return 404 or 410 or whose domain is gone. The Wayback Machine shows what the dead page contained.
2. Pick dead resources that many pages linked to. One dead study with 50 linking pages is 50 prospects.
3. Make sure your replacement covers what the dead page did. If it doesn't, build it first or skip it.
4. Tell the site owner which link is broken and where (they get a fix), then offer your page as one replacement.

## Expert Contributions and Guest Articles

Kind: `guest post`. Find them with `"<topic>" intitle:"write for us"`, `"<topic>" "guest post guidelines"` or `"<topic>" "contribute"`, then qualify hard: most "write for us" pages are on sites that publish anything.

Writing for editorial sites your buyers read. The point is reach and credibility with that audience; the link is a side effect.

- Pitch topics where the author has real expertise and the site has a gap.
- Write for sites with editorial standards, where an editor reviews submissions. Skip sites with a "write for us" page that accepts anything on any topic, and anyone selling guest-post slots.
- Use a branded or plain-language link in the author bio and at most one contextual link where it helps the reader. Keyword-rich anchors in guest posts are a named example of link spam.
- Expert quote requests and roundup contributions are lighter-weight versions of the same tactic (kind `digital pr`).

## Digital PR and Podcasts

Kind: `digital pr`. The highest ceiling and the most effort: editorial links from news, trade and local press, and show-notes links from podcasts.

- **Data-led stories:** a finding from `brand/experience.md` (a blind tasting, a year of orders) that a journalist or trade blog would cover. Never inflate or invent the data.
- **Journalist requests:** answer requests on the topic with one useful, specific quote from the user's real expertise.
- **Local press and events:** local news, "best of the city" guides, events the business takes part in.
- **Podcasts:** niche shows that interview practitioners; find them with `"<topic>" podcast "guests"`.

## Not prospects here

Directories (list only relevant, editorial ones, as `resource page`; never bulk submissions), review platforms and community threads (Reddit, forums, Discord) are outside this skill. In communities the user participates as themselves and discloses their affiliation; planted posts and sockpuppet accounts break platform rules.
