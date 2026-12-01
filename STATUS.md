# Status

**Phase 2 (build), 2026-12-01 late.** On the dev kit template (`suite/`), `validate` green. Done: `suite.yaml` (9
collections, the posts bundle, 14 actions with publish, send and money gates, 13 workflows), the script library and
all 14 actions with 13 tests passing (`npm test`), the reads-human checker with rules built from vale-ai-tells and
slop-guard, audit rules from iannuttall/seo, vendored marked and nodemailer, demo data (`tools/make-demo.mjs`), and
the Authority page. Next: agents, skills and SOP; the other dashboard pages and the onboarding; screenshots; README,
THIRD_PARTY, pack. Blockers: none.

## App issues

- **`proposeSchedule` drops action targets** (reported to the orchestrator 2026-12-01). `packages/dashboard/src/react/
  actions.ts:84` destructures `target: { workflow, inputs, record }`, so an action target as AUTHORING.md documents it
  is sent as a workflow target with no workflow; `ScheduleTarget` itself accepts actions, and `ProposeScheduleButton`
  takes only `workflow`. Worked around with one-step workflows (`track-links`, `track-authority`, `weekly-audit`),
  which cost an agent turn per scheduled run.
