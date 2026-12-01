import { Button, Notice, Page, Parameters, runAction, Schedules, Section, Spinner, StatusDot, usePages, writeJsonFile } from '@dashagent/dashboard';
import { useEffect, useState } from 'react';
import { ScheduleButton } from '../components/ScheduleButton';
import { str, useMine } from '../components/util';

interface Connection {
  id: string;
  title: string;
  ready: boolean | null;
  detail: string;
}

export function Settings() {
  const mine = useMine();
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
  useEffect(check, []);

  return (
    <Page title="Settings" description="Your site, your connections, what runs on a schedule, and how the writing sounds.">
      <Section title="Your site">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-body">{mine.row ? `${str(mine.row.fields.name) || 'Your site'} · ${str(mine.row.fields.domain) || mine.row.id}` : 'Not set up yet.'}</span>
          <Button size="sm" onClick={() => go('voice')}>
            Edit profile
          </Button>
          <Button size="sm" onClick={() => go('authority')}>
            Competitors
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              void writeJsonFile({ path: 'data/onboarding.json', data: { step: 1, done: false } }).then(() => go('home'));
            }}
          >
            Run setup again
          </Button>
        </div>
      </Section>
      <Section title="Connections" description="All optional. Add or change them in the app's Connect; passwords and tokens never reach this page." actions={<Button size="sm" onClick={check}>Check again</Button>}>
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
                <span className="flex min-w-0 flex-col">
                  <span className="text-body text-fg">{connection.title}</span>
                  <span className="text-caption text-fg-secondary">{connection.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="On a schedule" description="Proposed schedules run only once you turn them on in the app.">
        <div className="mb-3 flex flex-wrap gap-2">
          <ScheduleButton workflow="track-links" cron="0 7 * * *" title="Check backlinks every day">
            Check links every day
          </ScheduleButton>
          <ScheduleButton workflow="track-authority" cron="0 8 * * 1" title="Check Domain Rating every Monday">
            Check DR every week
          </ScheduleButton>
          <ScheduleButton workflow="weekly-audit" cron="0 6 * * 1" title="Audit the site every Monday">
            Audit every week
          </ScheduleButton>
          <ScheduleButton workflow="follow-ups" cron="0 9 * * 1-5" title="Send due follow-ups on weekdays">
            Follow-ups on weekdays
          </ScheduleButton>
        </div>
        <Schedules propose={false} />
      </Section>
      <Section title="Writing" description="Tone, length, posts a week and the reads-human bar every post and email must reach.">
        <Parameters />
      </Section>
    </Page>
  );
}
