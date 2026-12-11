// The demo's documents: the made-up roaster's profile and voice, a few posts at different stages, pitches and
// reports. Synthetic, like the rest of the demo.
const profile = `---
domain: northwind-coffee.com
name: Northwind Coffee Roasters
offer: Small-batch specialty coffee, roasted to order and shipped in 48 hours, plus brewing gear and a subscription
audience: Home brewers who own a grinder and want café coffee without a café habit
location: Leeds, United Kingdom
language: English (UK)
competitors: [kettleandcrema.com, brewlab-supply.com, morningpour.co, roasteryrow.com]
---

# Northwind Coffee Roasters

We roast specialty coffee in small batches in Leeds and post it within two days of roasting. Most of what we sell is
single-origin filter coffee, with two espresso blends and a monthly subscription.

## Who we write for

Home brewers who already own a grinder and a scale, or are about to buy one. They want to understand why a cup tastes
the way it does, not just follow a recipe.

## What we want from search

- Brewing guides that rank for the questions people ask before and after they buy beans.
- Links from coffee blogs, local guides and gear reviewers.
- More subscription sign-ups from the blog.
`;

const voice = `---
tone: plain-spoken
---

# How we write

- Talk like a roaster at the counter: friendly, direct, a bit nerdy about numbers.
- Give the number first (grams, minutes, degrees), then the reason.
- British spelling. "Flavour", "colour", "grey".
- Short paragraphs. One idea each.
- It's fine to say "we're not sure" or "it depends", once, with what it depends on.

## Words we never use

- "Elevate", "unlock", "game-changer", "journey", "artisanal" (we are small, we don't say it).
- "Delve", "tapestry", "realm".
- "Perfect cup". There isn't one.

## How we describe ourselves to a friend

A two-person roastery in an old textile mill in Leeds. We roast on a 15 kg Giesen three days a week and mostly sell
light and medium roasts for filter.
`;

const experience = `# Things only we know

The writers may use these first-hand details. Nothing else may be presented as our own experience.

- We tested cold brew at 1:5, 1:8 and 1:12 for a month in summer 2026. 1:8 steeped for 16 hours in the fridge won the
  blind tasting with our customers at the Saturday market, 31 votes out of 52.
- Our cold brew bean is the Brazil Cerrado, medium roast. Light Ethiopian coffees tasted thin and sour as cold brew.
- We stopped using clear glass jars in the shop in 2025 after beans stored on the window shelf tasted flat within a
  week. We now use opaque tins with a one-way valve.
- We roast Tuesday, Wednesday and Friday. Orders placed by 11am ship the same day.
- Our head roaster, Dee, started on a home popcorn popper in 2017.
- For pour over we brew at 1:16 (15 g to 240 g) with water just off the boil, and grind a bit finer for washed coffees.
`;

const coldBrewPost = `---
title: The cold brew ratio we use for every batch
description: "1:8 coffee to water, steeped 16 hours in the fridge. Why that ratio, how to change it, and what goes wrong with the others."
keyword: cold brew ratio
slug: cold-brew-ratio
date: 2026-11-12
---

# The cold brew ratio we use for every batch

Our cold brew ratio is 1:8: 125 g of coarsely ground coffee to 1 litre of cold water, steeped for 16 hours in the
fridge. We filter it, drink it as it is or with a splash of milk, and it keeps for about ten days.

That's the short answer. Here is how we got there, and how to move it if your taste is different from ours.

## Why 1:8

Last summer we brewed three batches side by side for a month: 1:5, 1:8 and 1:12. Every Saturday we poured them blind
at the market and asked people to pick a favourite. 1:8 won, with 31 votes out of 52.

1:5 is a concentrate. It's very strong on its own and only makes sense if you plan to dilute it, which most people
forget to do. 1:12 tasted fine on day one and watery by day three, because the ice and milk people added thinned it
out even more.

1:8 sits in the middle. It's strong enough to take ice and milk, and pleasant black.

## The recipe

- 125 g coffee, ground coarse, about the size of raw sugar
- 1 litre of cold filtered water
- A jar or jug that holds at least 1.2 litres
- A paper filter or a fine cloth

1. Add the coffee to the jar, then the water. Stir until there are no dry clumps.
2. Lid on, into the fridge for 16 hours. Overnight plus a morning is about right.
3. Pour it through the filter. Don't squeeze the grounds; that's where the muddy taste comes from.
4. Bottle it and keep it cold. Drink it within ten days, and keep the unopened beans as we describe in
   [how to store coffee beans](/blog/how-to-store-coffee-beans).

## Changing the ratio

If you drink it with milk most of the time, go to 1:7. If you drink it black and find ours heavy, try 1:10 before you
change anything else. Move one step at a time, and change only the ratio, so you know what made the difference.

Steeping time matters less than people think. Between 14 and 20 hours we struggled to tell batches apart. Past 24
hours it turned woody.

## Which beans

We use our [Brazil Cerrado](/shop/brazil-cerrado), a medium roast. It's chocolatey and low in acidity, and that carries through cold water.
Light Ethiopian coffees, which we love as pour over, came out thin and sour as cold brew. If you only have a light
roast, use 1:7 and give it the full 20 hours.

## Common problems

**It tastes sour.** The grind is too coarse or the beans too light. Grind one step finer.

**It tastes bitter or muddy.** You squeezed the filter, or ground too fine. Coarser, and let it drip.

**It's weak with ice.** Brew at 1:7, or make coffee ice cubes from yesterday's batch.

For hot coffee, our [pour over ratio](/blog/pour-over-ratio) guide starts from 1:16.

If you try 1:8 and land somewhere else, tell us what you settled on. We're still adjusting ours too.
`;

const coldBrewBrief = `---
keyword: cold brew ratio
intent: informational
target_words: 1500
---

# Brief: cold brew ratio

## What people want

A number they can use today, then help adjusting it. The top results all lead with a ratio, then a recipe.

## What ranks now

- Most of the first page gives 1:4 to 1:8 with little reasoning.
- Two results are calculators; two are long recipe pages with a ratio buried halfway.
- Nobody shows a side-by-side test.

## Our angle

Our month of blind tastings at the market (see brand/experience.md): 1:8, 16 hours. That's the first-hand detail no
other page has.

## Outline to cover

1. The ratio in the first two lines.
2. Why 1:8 (the tasting).
3. The recipe, as a list.
4. How to change it.
5. Beans that work.
6. Problems and fixes.

## Internal links

- /blog/how-to-store-coffee-beans
- /shop/brazil-cerrado
`;

const pourOverPost = `---
title: "Pour over ratio: a starting point and how to adjust it"
description: Start at 1:16, 15 g of coffee to 240 g of water. Then change one thing at a time until the cup tastes right to you.
keyword: pour over ratio
slug: pour-over-ratio
date: 2026-12-02
---

# Pour over ratio: a starting point and how to adjust it

Start at 1:16. That's 15 g of coffee to 240 g of water, which makes one mug. Weigh both, brew, taste, and only then
decide what to change.

## Why a ratio at all

Scoops vary by up to a third depending on the roast and the grind. A light roast is denser than a dark one, so the same
scoop holds more coffee. Weighing takes that out of the picture, and it means the next cup can be repeated. The
[Specialty Coffee Association's brewing guidance](https://sca.coffee/research/coffee-standards) uses weight for the
same reason.

## Adjusting from 1:16

Taste the cup as it cools. Most of what you need to know shows up when it's warm rather than hot.

- **Thin or watery:** go to 1:15 (16 g to 240 g).
- **Heavy or harsh:** go to 1:17 (14 g to 240 g).
- **Sour but strong:** the ratio is fine. Grind finer instead.
- **Bitter but weak:** grind coarser.

Change one thing per brew. If you change the dose and the grind together, you won't know which one helped.

## Our everyday recipe

We brew at 1:16 with water just off the boil. For washed coffees we grind a little finer than for naturals (see
[washed vs natural coffee](/blog/washed-vs-natural-coffee)), because
they tend to taste sharper when under-extracted.

1. Rinse the paper filter and warm the brewer.
2. 15 g of coffee, medium-fine.
3. Bloom with 40 g of water for 40 seconds.
4. Pour to 240 g in slow circles, finishing by 2:00.
5. It should be done dripping around 3:00.

## For more than one cup

The ratio scales, the timing doesn't quite. For 30 g to 480 g, grind a touch coarser so it doesn't run long. If your grinder struggles with that, our
[burr vs blade grinder](/blog/burr-vs-blade-grinder) test shows why.

If you want a second opinion on your cup, send us what you brewed and how it tasted. We read every one.
`;

const espressoDraft = `# Espresso grind size, in grams and seconds

Grind size for espresso is the setting that gets 18 g of coffee to give about 36 g of espresso in 25 to 30 seconds.
There's no number on a grinder dial that means the same thing on another grinder, so you find it by pulling shots.

## Start here

- 18 g in, 36 g out, 25 to 30 seconds.
- Too fast: finer. Too slow: coarser.
- Move the grinder one small step at a time.

## What changes the setting

Fresh beans need a coarser grind than beans that are three weeks old. ...
`;

const coldBrewBeansBrief = `---
keyword: best beans for cold brew
intent: commercial
target_words: 1400
---

# Brief: best beans for cold brew

## What people want

A short list of beans that work, with why. Half the first page is listicles from gear sites with affiliate links.

## Our angle

What we learned in our cold brew tests: medium roasts with low acidity carry through cold water; light Ethiopian
coffees came out thin. Name our Brazil Cerrado once, not as a sales pitch.

## Must cover

- Roast level, origin and process, each with a plain reason.
- How to adjust the ratio for lighter beans (1:7, 20 hours).
- Link to /blog/cold-brew-ratio.
`;

const pitch = (to, subject, step, sendAfter, body) => `---
to: ${to}
subject: "${subject}"
step: ${step}
sendAfter: ${sendAfter}
---

${body}
`;

const auditReport = `---
title: Site audit, 28 Nov 2026
pages: 81
errors: 4
warnings: 12
notices: 27
score: 88
---

# Site audit, 28 Nov 2026

81 pages crawled from the sitemap and internal links. Health score 88, up from 86.

## Errors (4)

- **Broken internal link** on /blog/single-origin-coffee: /shop/colombia-huila answers 404.
- **Broken internal link** on /shop: /shop/decaf-swiss-water answers 404.
- **Broken external link** on /blog/how-to-make-pour-over-coffee: an old kettle review answers 410.
- **Missing title** on /shop/gift-box?variant=large.

## Warnings (12)

Redirect chain on /blog/cold-brew, a long title on /shop/ethiopia-guji, two pages without a meta description, a
duplicate title on /shop?page=2, two H1s on the home page, missing alt text on /blog/burr-vs-blade-grinder and thin
content on /brewing.

## Fixed since the last audit

- Meta description on /blog/light-vs-dark-roast.
`;

const monthly = `---
title: November 2026
month: 2026-11
---

# SEO report: November 2026

- **Domain Rating:** 34, up from 32 at the start of the month. Domain Rating by Ahrefs (https://ahrefs.com/).
- **Links won:** 2 (slowmorningsmag.com, thekettlediaries.com). **Lost:** 1 (beanbloggers.net removed its link).
- **Posts published:** 2. "The cold brew ratio we use for every batch" is already at position 7.
- **Rankings:** 4 tracked keywords in the top 10, up from 1 in August.
- **Site health:** 88, up from 86. Four errors left, all broken links.

## Next month

Finish and publish the pour over ratio and espresso grind size posts, follow up with Home Café Weekly, and fix the
four broken links.
`;

// The browser checks' screenshots, as plain wireframes (SVG text, so the demo holds no real page and no binary file).
const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function wireframe(address, heading, blocks) {
  const rows = blocks
    .map(([label, height], index, all) => {
      const y = 150 + all.slice(0, index).reduce((sum, [, h]) => sum + h + 18, 0);
      return `<rect x="80" y="${y}" width="760" height="${height}" rx="6" fill="#f2f2f2"/><text x="100" y="${y + 28}" font-size="18" fill="#555">${esc(label)}</text>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800" font-family="Arial, sans-serif"><rect width="1280" height="800" fill="#fff"/><rect width="1280" height="56" fill="#f7f7f7"/><rect x="80" y="14" width="640" height="28" rx="14" fill="#fff" stroke="#ddd"/><text x="100" y="34" font-size="14" fill="#666">${esc(address)}</text><text x="80" y="118" font-size="30" fill="#222">${esc(heading)}</text>${rows}<rect x="880" y="150" width="320" height="260" rx="6" fill="#f7f7f7"/></svg>\n`;
}

const pageNotes = (title, url, kind, words, screenshot, body) => `---
title: ${title}
url: ${url}
kind: ${kind}
checked: 2026-11-30
words: ${words}
screenshot: ${screenshot}
---

${body}`;

export const CAPTURES = {
  'reports/captures/2026-11-27-results-cold-brew-ratio.svg': wireframe('google.com/search?q=cold+brew+ratio&hl=en&gl=GB', 'cold brew ratio', [
    ['Featured snippet: kettleandcrema.com, "1:8 for a concentrate"', 110],
    ['People also ask: 4 questions', 120],
    ['1. kettleandcrema.com: Cold brew ratio: the only guide you need', 70],
    ['2. morningpour.co: How much coffee for cold brew?', 70],
    ['3. northwind-coffee.com: The cold brew ratio we use for every batch', 70],
  ]),
  'reports/captures/2026-11-29-results-pour-over-ratio.svg': wireframe('google.com/search?q=pour+over+ratio&hl=en&gl=GB', 'pour over ratio', [
    ['AI overview, citing brewlab-supply.com and morningpour.co', 110],
    ['1. brewlab-supply.com: The pour over ratio cheat sheet', 70],
    ['2. morningpour.co: Pour over coffee ratio, explained', 70],
    ['People also ask: 3 questions', 110],
  ]),
  'reports/captures/2026-11-30-site-northwind-coffee-com-brewing.svg': wireframe('northwind-coffee.com/brewing', 'Brewing guides', [
    ['Six guide cards, loaded after the page (JavaScript)', 220],
    ['About 620 words in the guides\' summaries', 90],
    ['Footer: newsletter sign-up', 60],
  ]),
  'reports/captures/2026-11-30-site-northwind-coffee-com.svg': wireframe('northwind-coffee.com', 'Small-batch coffee, roasted in Leeds', [
    ['Hero: this month\'s coffees', 200],
    ['Second H1: "Subscribe and save" (the crawl\'s multiple-H1 finding)', 80],
    ['Brewing guides and the blog', 120],
  ]),
  'reports/captures/2026-11-30-competitor-kettleandcrema-com-blog-cold-brew-ratio.svg': wireframe('kettleandcrema.com/blog/cold-brew-ratio', 'Cold brew ratio: the only guide you need', [
    ['Table of contents: 9 sections', 90],
    ['Ratio calculator (interactive)', 150],
    ['FAQ: 6 questions · author and date shown', 110],
  ]),
};

export const DOCUMENTS = {
  'reports/pages/northwind-coffee-com-brewing.md': pageNotes('Brewing guides | Northwind Coffee Roasters', 'https://northwind-coffee.com/brewing', 'site', 620, 'reports/captures/2026-11-30-site-northwind-coffee-com-brewing.svg', `## Outline

- H1: Brewing guides
- H2: Filter · Espresso · Cold brew

## What the page shows

Six guide cards with a short summary each, a newsletter sign-up in the footer. No cookie banner over the content.

## Compared with the crawl

The crawl reported thin content (140 words). The page as it shows has about 620 words: the guide cards load after the
page, with JavaScript, so a crawler that doesn't run it sees only the headings. Search engines that render the page
see the cards, but later; putting the summaries in the page's HTML would settle it.
`),
  'reports/pages/northwind-coffee-com.md': pageNotes('Northwind Coffee Roasters | Small-batch coffee, roasted in Leeds', 'https://northwind-coffee.com/', 'site', 410, 'reports/captures/2026-11-30-site-northwind-coffee-com.svg', `## Outline

- H1: Small-batch coffee, roasted in Leeds
- H1: Subscribe and save
- H2: This month's coffees · Brewing guides · From the blog

## Compared with the crawl

Confirms the crawl's "two H1 headings": the subscription banner uses a second H1.
`),
  'reports/pages/kettleandcrema-com-blog-cold-brew-ratio.md': pageNotes('Cold brew ratio: the only guide you need', 'https://kettleandcrema.com/blog/cold-brew-ratio', 'competitor', 2300, 'reports/captures/2026-11-30-competitor-kettleandcrema-com-blog-cold-brew-ratio.svg', `## Outline

- H1: Cold brew ratio: the only guide you need
- H2: The short answer · Concentrate or ready to drink · Ratio calculator · Grind size · Steep time · Which beans ·
  Storing it · Common mistakes · FAQ

## For briefs and gaps

About 2,300 words, a table of contents, an interactive ratio calculator and a six-question FAQ, with the author and the
date shown. It holds the featured snippet for "cold brew ratio". It has no tasting notes of its own: our blind tasting
in brand/experience.md is the gap.
`),

  'brand/profile.md': profile,
  'brand/voice.md': voice,
  'brand/experience.md': experience,
  'posts/cold-brew-ratio/brief.md': coldBrewBrief,
  'posts/cold-brew-ratio/outline.md': '# Outline: cold brew ratio\n\n1. The ratio first\n2. Why 1:8: the blind tasting\n3. The recipe\n4. Changing the ratio\n5. Which beans\n6. Common problems\n',
  'posts/cold-brew-ratio/draft.md': coldBrewPost,
  'posts/cold-brew-ratio/post.md': coldBrewPost,
  'posts/pour-over-ratio/brief.md': coldBrewBrief.replaceAll('cold brew ratio', 'pour over ratio').replace('1:8, 16 hours', '1:16 with water just off the boil'),
  'posts/pour-over-ratio/outline.md': '# Outline: pour over ratio\n\n1. Start at 1:16\n2. Why weigh\n3. Adjusting\n4. Our recipe\n5. Scaling up\n',
  'posts/pour-over-ratio/draft.md': pourOverPost,
  'posts/pour-over-ratio/post.md': pourOverPost,
  'posts/espresso-grind-size/brief.md': coldBrewBrief.replaceAll('cold brew ratio', 'espresso grind size'),
  'posts/espresso-grind-size/outline.md': '# Outline: espresso grind size\n\n1. The target shot\n2. Start here\n3. What changes the setting\n4. Grinders\n',
  'posts/espresso-grind-size/draft.md': espressoDraft,
  'posts/best-beans-for-cold-brew/brief.md': coldBrewBeansBrief,
  'pitches/brewcraft-2.md': pitch('owner@brewcrafthub.net', 'Re: A dead link on your equipment page', 2, '2026-12-02', 'Hi Daniel,\n\nJust floating this back up. The kettle guide in your equipment list still goes to a page that\'s gone. Our pour over ratio guide covers the same ground, with the weights we actually use:\n\nhttps://northwind-coffee.com/blog/pour-over-ratio\n\nIf it isn\'t a fit, no worries at all.\n\nSam\nNorthwind Coffee Roasters, Leeds\n'),
  'pitches/homecafe-3.md': pitch('pitch@homecafeweekly.com', 'Last note on the espresso piece', 3, '2026-11-28', 'Hi Lena,\n\nLast one from me on this. If a piece on espresso grind size, measured in grams and seconds, would suit Home Café Weekly in the new year, I\'d be glad to write it. If not, thanks for reading these.\n\nSam\n'),
  'pitches/greenbean-2.md': pitch('tips@thegreenbeanreport.org', 'Re: A small roaster for Roasters we love', 2, '2026-11-29', 'Hi Tom,\n\nIn today\'s fast-paced coffee world, we would love to delve into how our journey as a roastery could be a perfect addition to your list. Our coffee is truly a testament to craft.\n\nBest regards,\nSam\n'),
  'pitches/cafeculture-1.md': pitch('submissions@cafeculturemonthly.com', 'Pitch: why we stopped selling dark roast', 1, '2026-12-01', 'Hello,\n\nI roast at Northwind in Leeds. Two years ago we dropped our only dark roast, and our sales went up. I\'d like to write about why, with the numbers from our shop: what people asked for, what they reordered, and what we got wrong.\n\nAbout 1,200 words, with photos from the roastery. Happy to send an outline first.\n\nSam Lee\nNorthwind Coffee Roasters\n'),
  'posts/cold-brew-ratio/schema.json': `${JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'BlogPosting', headline: 'The cold brew ratio we use for every batch', description: '1:8 coffee to water, steeped 16 hours in the fridge.', datePublished: '2026-11-12', author: { '@type': 'Organization', name: 'Northwind Coffee Roasters' }, publisher: { '@type': 'Organization', name: 'Northwind Coffee Roasters' }, mainEntityOfPage: 'https://northwind-coffee.com/blog/cold-brew-ratio' }, { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blog', item: 'https://northwind-coffee.com/blog' }, { '@type': 'ListItem', position: 2, name: 'Cold brew ratio' }] }] }, null, 2)}
`,
  'audits/2026-11-28.md': auditReport,
  'reports/2026-11.md': monthly,
};
