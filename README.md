# SEO Studio (project)

> An AI Suite for [Halfdesk](https://halfdesk.io), the free, open-source desktop app that turns your AI workflows into real
> apps for your business. [Suite page](https://halfdesk.io/suites/seo-studio) · [Download Halfdesk](https://halfdesk.io/download) ·
> [Halfdesk on GitHub](https://github.com/ArtKeyAi/halfdesk)

The project that builds **SEO Studio**, a Halfdesk AI Suite. The suite itself is `suite/` (what's validated, packed
and imported); its user guide is [`suite/README.md`](suite/README.md).

```sh
npm install                      # the halfdesk CLI (from the local dev kit tarball)
npm test                         # the scripts' tests: fixtures, a fake SMTP server, temp folders; no network, no keys
npx halfdesk validate           # suite.yaml, scripts, gates, keys, the dashboard
npx halfdesk dev                # the dashboard on demo data (node tools/make-demo.mjs rebuilds it)
bash tools/screenshots.sh        # every page, light and dark, 1024/1280/1920, demo/empty/worst
node tools/pack.mjs              # copies the licence notices into suite/, then halfdesk pack
```

- `PLAN.md`, `DECISIONS.md`, `STATUS.md`: the plan, the decisions made and where it stands.
- `THIRD_PARTY.md` and `third_party/`: every copied file and its licence.
- `tools/`: the demo data, the AI-tell and audit rule builders (from the cloned sources), screenshots, pack.
- `test/`: the scripts' tests.
- `screenshots/`: the screenshot review.
