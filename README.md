# SEO Studio (project)

The project that builds **SEO Studio**, a Dashagent AI Suite. The suite itself is `suite/` (what's validated, packed
and imported); its user guide is [`suite/README.md`](suite/README.md).

```sh
npm install                      # the dashagent CLI (from the local dev kit tarball)
npm test                         # the scripts' tests: fixtures, a fake SMTP server, temp folders; no network, no keys
npx dashagent validate           # suite.yaml, scripts, gates, keys, the dashboard
npx dashagent dev                # the dashboard on demo data (node tools/make-demo.mjs rebuilds it)
bash tools/screenshots.sh        # every page, light and dark, 1024/1280/1920, demo/empty/worst
node tools/pack.mjs              # copies the licence notices into suite/, then dashagent pack
```

- `PLAN.md`, `DECISIONS.md`, `STATUS.md`: the plan, the decisions made and where it stands.
- `THIRD_PARTY.md` and `third_party/`: every copied file and its licence.
- `tools/`: the demo data, the AI-tell and audit rule builders (from the cloned sources), screenshots, pack.
- `test/`: the scripts' tests.
- `screenshots/`: the screenshot review.
