# Status

**Phase 3 done, 2026-12-02 ~03:00, final report sent.** `validate` green; 16 tests pass (`npm test`); 88 screenshots
(every page, light and dark, 1024/1280/1920, demo/empty/worst) in `screenshots/`, plus `screenshots/app-*.png` from
the test app. **Test app (`c92de75` build):** the `.dsuite` imports cleanly (14 scripts, 15 optional keys, no Setup
blocker), opens on the onboarding, and all four steps work (profile, competitors, voice, first checks: the audit ran;
Check DR stopped with "connect your free Ahrefs key"). A dashboard-started paid action waited at its money gate
($0.15 at most) and was rejected. **Real agent:** Codex (GPT-6-Luna) took a short write-check-publish task from the
chat and started run 3; in Manual mode it stopped at its first permission prompt (reading `brand/` files), which I
did not approve on the user's behalf, so the run was stopped there and the publish gate wasn't reached by an agent.
`seo-studio-1.0.0.dsuite` is packed. Blockers: none.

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
