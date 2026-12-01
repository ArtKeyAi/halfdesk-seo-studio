<!-- Adapted from https://github.com/hardikpandya/stop-slop (MIT, Copyright (c) 2025 Hardik Pandya), SKILL.md at 8da1f030185bdfe8471220585162991eaeb970e9. Changed: front matter removed (this is a reference of the humanizer skill, not a skill of its own); framed as the short form for outreach emails and pitches; absolutes softened ("all adverbs" to empty adverbs, "no passive" to prefer active, "no em dashes" to rarely and never as a habit, Wh- openers and three-item lists limited instead of banned); links point at the sibling files; an "In SEO Studio" note (check-text, never invent) added. -->

# Stop Slop: the short form for emails and pitches

Remove predictable AI writing patterns from short prose. In SEO Studio this is the quick pass for outreach emails in `pitches/`, subject lines, and any other short text; long posts get the full humanizer skill.

**In SEO Studio:** after each pass, run `action_check-text` on the file. Emails are judged more strictly than posts (no emoji, no bold or headings, about 150 words at most) and must reach the user's reads-human bar before `send-email` will send them. Never invent a fact, number, quote, compliment or shared experience to sound personal; anything first-hand comes from `brand/experience.md`, and anything about the recipient comes from their actual page.

## Core Rules

1. **Cut filler phrases.** Remove throat-clearing openers, emphasis crutches, and empty adverbs (the ones that only intensify or soften). See [phrases.md](phrases.md).

2. **Break formulaic structures.** Avoid binary contrasts, negative listings, dramatic fragmentation, rhetorical setups, false agency. See [structures.md](structures.md).

3. **Prefer active voice.** Most sentences should have a human subject doing something. Use the passive only when the actor is unknown or doesn't matter. Avoid inanimate objects performing human actions ("the complaint becomes a fix").

4. **Be specific.** No vague declaratives ("The reasons are structural"). Name the specific thing. No lazy extremes ("every," "always," "never") doing vague work.

5. **Put the reader in the room.** No narrator-from-a-distance voice. "You" beats "People." Specifics beat abstractions.

6. **Vary rhythm.** Mix sentence lengths. Two items often beat three. End paragraphs differently. Em dashes rarely, and never as a habit.

7. **Trust readers.** State facts directly. Skip softening, justification, hand-holding.

8. **Cut quotables.** If it sounds like a pull-quote, rewrite it.

## Quick Checks

Before delivering prose:

- Empty adverbs ("really," "just," "truly")? Cut them.
- Passive voice that hides who acted? Find the actor, make them the subject.
- Inanimate thing doing a human verb ("the decision emerges")? Name the person.
- Several sentences opening with a Wh- word? Restructure some of them.
- Any "here's what/this/that" throat-clearing? Cut to the point.
- Any "not X, it's Y" contrasts? State Y directly.
- Three consecutive sentences match length? Break one.
- Paragraph ends with punchy one-liner? Vary it.
- Em dashes? Rarely, and never as a habit. Most become a comma, a colon or a period.
- Vague declarative ("The implications are significant")? Name the specific implication.
- Narrator-from-a-distance ("Nobody designed this")? Put the reader in the scene.
- Meta-joiners ("The rest of this essay...")? Delete. Let the essay move.

## Scoring

Rate 1-10 on each dimension:

| Dimension | Question |
|-----------|----------|
| Directness | Statements or announcements? |
| Rhythm | Varied or metronomic? |
| Trust | Respects reader intelligence? |
| Authenticity | Sounds human? |
| Density | Anything cuttable? |

Below 35/50: revise. This is your own read; `check-text` is the score that gates sending.

## Examples

See [examples.md](examples.md) for before/after transformations.

## License

MIT (Copyright (c) 2025 Hardik Pandya). The full licence text ships with SEO Studio's third-party notices.
