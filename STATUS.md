# Status

**1.1.0, the browser and TinyFish, 2026-12-11.** Three checks the person starts use their own browser (M12), reading
only: Check live results (Keywords: a keyword's Google results as they see them, into the new `results` collection),
Check a page in your browser (Site health and Authority: a page once it has loaded, notes in `reports/pages/`) and
Read Search Console in your browser (Rankings). Screenshots go to `reports/captures/` with a `captures` row and show
as galleries; the browser feature is off by default and no other run opens it. TinyFish (sign-in) is optional
research: `search` and `fetch_content` read, automation behind a money gate. `validate` clean (new CLI), typecheck
clean, 23 tests pass. One app issue reported (DECISIONS 27): a `browser:` suite's every run waits for the browser
at its start until it's connected or set to Run without it.

**1.1.0, the new setup format (M11), 2026-12-10.** Setup now happens in Halfdesk's setup chat: `suite.yaml` declares
the profile (business, voice, audience, brand), five features (Domain Rating → Ahrefs; publish → WordPress or Ghost;
outreach → Gmail, Resend or a mail server; rankings → Search Console and paid keyword data → DataForSEO, both
optional), the services (Ahrefs, Resend and DataForSEO with MCP sign-in), four questions (site, posts a week, length,
tone) and a first win (Audit site). The dashboard's own onboarding and `data/onboarding.json` are gone; Home has
`<SetupChecklist/>` and Settings' Connect buttons open the setup chat. Scripts reach services through
`lib/connections.mjs` (the kit's `services.mjs`): Resend and DataForSEO work by sign-in, Check DR asks for the free
Ahrefs key. `validate` clean, typecheck clean, 23 tests pass. Not yet checked in a test app.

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
  set" in the frame's console). `halfdesk dev` didn't show it, and AUTHORING.md doesn't say it. Worked around: no
  `<form>`, buttons with onClick and Enter handling. Not reported to the orchestrator yet.

- **`proposeSchedule` drops action targets** (reported to the orchestrator 2026-12-01). `packages/dashboard/src/react/
  actions.ts:84` destructures `target: { workflow, inputs, record }`, so an action target as AUTHORING.md documents it
  is sent as a workflow target with no workflow; `ScheduleTarget` itself accepts actions, and `ProposeScheduleButton`
  takes only `workflow`. Worked around with one-step workflows, now removed: fixed on `main` (`5566454`), schedules target actions directly,
  which cost an agent turn per scheduled run.
