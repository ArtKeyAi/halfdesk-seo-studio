import { Button, Notice, Page, Parameters, runAction, Schedules, Section, showConnect, Spinner, StatusDot, usePages, useSetup } from '@halfdesk/dashboard';
import { useEffect, useState } from 'react';
import { ScheduleButton } from '../components/ScheduleButton';
import { str, useMine } from '../components/util';

interface Connection {
  id: string;
  title: string;
  ready: boolean;
  detail: string;
  /** A service connects in the app's setup chat; a setting (`key`) in the app's Connect. */
  service?: string;
  key?: string;
}

export function Settings() {
  const mine = useMine();
  const setup = useSetup();
  const { go } = usePages();
  const [connections, setConnections] = useState<Connection[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const check = () => {
    setConnections(null);
    runAction('check-connections')
      .then((result) => {
        if (result.kind === 'quick' && result.output && typeof result.output === 'object' && 'connections' in result.output) setConnections((result.output as { connections: Connection[] }).connections);
        else setProblem(result.kind === 'quick' ? (result.error ?? 'The check gave no answer.') : 'The check gave no answer.');
      })
      .catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)));
  };
  // Again when the setup changes, so a service connected in the app shows here.
  const left = setup.data?.left.length;
  useEffect(check, [left]);
  // The browser connects in the app's setup chat. Connected when its feature is on and the checklist doesn't list it.
  const browserOn = setup.data?.features.some((feature) => feature.id === 'live-checks' && feature.on) ?? false;
  const browserLeft = setup.data?.left.some((item) => (item.kind as string) === 'browser') ?? false;
  const browserReady = browserOn && !browserLeft;
  const connect = (connection: Connection) => void (connection.service ? setup.open(`service:${connection.service}`) : showConnect({ key: connection.key })).catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)));

  return (
    <Page title="Settings" description="Your site, your connections, what runs on a schedule, and how the writing sounds.">
      <Section title="Your site">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-body">{mine.domain ? `${str(mine.row?.fields.name) || 'Your site'} · ${mine.domain}` : 'Not set up yet: add it under Preferences.'}</span>
          <Button size="sm" onClick={() => go('voice')}>
            Edit profile
          </Button>
          <Button size="sm" onClick={() => go('authority')}>
            Competitors
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void setup.open()}>
            Open setup
          </Button>
        </div>
      </Section>
      <Section title="Connections" description="All optional. Connect opens the app's setup, where keys go in; passwords and keys never reach this page." actions={<Button size="sm" onClick={check}>Check again</Button>}>
        {problem && <Notice tone="failed">{problem}</Notice>}
        {connections === null ? (
          <span className="inline-flex items-center gap-2 text-caption text-fg-tertiary">
            <Spinner /> Checking
          </span>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {connections.map((connection) => (
              <li key={connection.id} className="flex items-start gap-3 px-3 py-2.5">
                <span className="mt-1.5 inline-flex">{connection.ready ? <StatusDot tone="running" /> : <StatusDot tone="idle" />}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body text-fg">{connection.title}</span>
                  <span className="text-caption text-fg-secondary">{connection.detail}</span>
                </span>
                {(connection.service || connection.key) && (
                  <Button size="sm" variant="ghost" className="shrink-0" onClick={() => connect(connection)}>
                    {connection.ready ? 'Change' : connection.key ? 'Set' : 'Connect'}
                  </Button>
                )}
              </li>
            ))}
            <li className="flex items-start gap-3 px-3 py-2.5">
              <span className="mt-1.5 inline-flex">{browserReady ? <StatusDot tone="running" /> : <StatusDot tone="idle" />}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body text-fg">Your browser</span>
                <span className="text-caption text-fg-secondary">
                  {browserReady
                    ? "Connected. Check live results, Check a page and Read Search Console use it, only when you start them."
                    : "Optional. Your own Chrome, Edge or Brave for live results as you see them, pages once they've loaded, Search Console where you're signed in, and screenshots."}
                </span>
              </span>
              <Button size="sm" variant="ghost" className="shrink-0" onClick={() => void setup.open('browser').catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)))}>
                {browserReady ? 'Change' : 'Connect'}
              </Button>
            </li>
          </ul>
        )}
      </Section>
      <Section title="On a schedule" description="Proposed schedules run only once you turn them on in the app.">
        <div className="mb-3 flex flex-wrap gap-2">
          <ScheduleButton action="check-links" cron="0 7 * * *" title="Check backlinks every day">
            Check links every day
          </ScheduleButton>
          <ScheduleButton action="check-dr" inputs={{ domain: "" }} cron="0 8 * * 1" title="Check Domain Rating every Monday">
            Check DR every week
          </ScheduleButton>
          <ScheduleButton action="audit-site" inputs={{ pages: 200 }} cron="0 6 * * 1" title="Audit the site every Monday">
            Audit every week
          </ScheduleButton>
          <ScheduleButton workflow="follow-ups" cron="0 9 * * 1-5" title="Send due follow-ups on weekdays">
            Follow-ups on weekdays
          </ScheduleButton>
        </div>
        <Schedules propose={false} />
      </Section>
      <Section title="Preferences" description="Your site, tone, length, posts a week and the reads-human bar every post and email must reach.">
        <Parameters />
      </Section>
    </Page>
  );
}
