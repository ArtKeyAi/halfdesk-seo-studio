# Status

**Phase 2/3, 2026-12-01 ~23:00, stopped at a usage limit.** Done and committed: `suite.yaml` (9 collections, posts
bundle, 14 actions with publish/send/money gates, 16 workflows), all actions with 16 passing tests (`npm test`), SOP,
7 agents, 9 skills (copied and adapted, attributed), the reads-human checker recalibrated on real human text (default
bar 86, `test/calibration.md`), 11 dashboard pages plus the onboarding, demo data, README, THIRD_PARTY, `.dsuite`
packing. `validate` green. Screenshot matrix taken once (`screenshots/`, 83 of 88; reran nothing yet after fixes).
Test instance: the packed suite imports cleanly (14 scripts, 15 optional keys, no Setup blocker) and opens on the
onboarding. **Next:** repack, re-import, finish the onboarding in the test instance (forms were just replaced, see
App issues), rerun `bash tools/screenshots.sh` and review, one real end-to-end run (folder publish), final report.

## App issues

- **Dashboard forms are dead in the app** (found 2026-12-01 in the test instance): the dashboard frame is sandboxed
  without `allow-forms`, so `<form onSubmit>` never fires ("Blocked form submission … 'allow-forms' permission is not
  set" in the frame's console). `dashagent dev` didn't show it, and AUTHORING.md doesn't say it. Worked around: no
  `<form>`, buttons with onClick and Enter handling. Not reported to the orchestrator yet.

- **`proposeSchedule` drops action targets** (reported to the orchestrator 2026-12-01). `packages/dashboard/src/react/
  actions.ts:84` destructures `target: { workflow, inputs, record }`, so an action target as AUTHORING.md documents it
  is sent as a workflow target with no workflow; `ScheduleTarget` itself accepts actions, and `ProposeScheduleButton`
  takes only `workflow`. Worked around with one-step workflows, now removed: fixed on `main` (`5566454`), schedules target actions directly,
  which cost an agent turn per scheduled run.
