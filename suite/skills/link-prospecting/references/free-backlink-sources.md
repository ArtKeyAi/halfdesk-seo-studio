<!-- Adapted from https://github.com/AgriciDaniel/claude-seo (MIT, Copyright (c) 2026 agricidaniel), skills/seo/references/free-backlink-sources.md at b209a0976b2bf5b1363c537c2505a53c2680316f. Changed: most of the source described Moz, Bing Webmaster, Common Crawl and DataForSEO through Python scripts, which SEO Studio doesn't have; kept are the idea of a source table with confidence, the rule against scoring what wasn't measured, the five biases of free data and the qualitative part of the reality check (its link-count figures dropped as unsourced), rewritten around SEO Studio's own sources. -->

# Free Backlink Data in SEO Studio

Reference for the link-prospecting skill and the analyst. What SEO Studio can know about links without a paid backlink index, and how far to trust it.

## Source Comparison

| Source | Needs | Any domain? | What it gives | Confidence |
|--------|-------|-------------|---------------|------------|
| **`backlinks` collection + `check-links`** | Nothing | Your site only | Links you won or found, verified on the page: live, changed or lost, with anchor and link type | High for what's listed (direct observation); says nothing about links not listed |
| **`check-dr`** | The free Ahrefs key | Yes | Domain Rating per domain, kept over time on the `domains` rows (Domain Rating by Ahrefs, https://ahrefs.com/) | A third-party estimate of site strength; no link lists, no anchors |
| **Search Console** (the `gsc` MCP server, when linked and when it exposes links) | The user's verified property | Your site only | Google's own sample of linking sites and top linked pages | High, but sampled |
| **Web search** | Nothing | Yes | Pages that mention a brand, a product or a page title (`"<brand>" -site:<domain>`), from which links can be checked by reading the page | Low for completeness; good for finding mentions |
| **Reading a page** (web fetch, `find-contacts`, `find-broken-links`) | Nothing | Yes | Whether one page links where you think it does, and its outbound links | High for that page |

## When the Data Is Thin, Don't Score

**Do not produce a backlink health score, or any other number, from data you don't have.** A score built from a short `backlinks` list reads as "this profile is weak" when the truth is "we have no data". Report `Not assessed` in place of the score, list what the sources do support (links won, live and lost; Domain Rating over time), and say "limited to links SEO Studio has recorded". See `backlink-profile.md` for the data-sufficiency gate.

## Five Systematic Biases in Free Data

1. **Popularity bias:** free tools and search engines surface popular sites more, underrepresenting niche sites
2. **Truncation bias:** free samples cap the list, hiding the long tail
3. **Own-site restriction:** Search Console only works for verified properties, so it says nothing about competitors' links
4. **Missing quality metrics:** a found mention carries no authority or spam score until you judge the site yourself
5. **Freshness lag:** lists go stale; `check-links` re-checks what you have, but new links only appear when someone records them

## Data Quality Reality Check

- No free source sees every link. The `backlinks` collection is what SEO Studio has recorded, not the site's whole profile.
- The highest-authority links tend to be the ones that turn up in free samples and mentions, so a short list still covers much of what matters.
- **Referring domain count matters more than raw backlink count** for SEO.
- A site's strongest referring domains carry most of its link authority.
- For competitors' links, SEO Studio has no index: find them through mentions, their press and "featured in" pages, and the pages that rank beside them.
