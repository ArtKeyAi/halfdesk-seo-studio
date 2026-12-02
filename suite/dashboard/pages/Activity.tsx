import { Approvals, History, Page, Section, useApprovals } from '@halfdesk/dashboard';

/** The agents' side, for when you want to look under the hood: what waits for you and what ran. */
export function Activity() {
  const waiting = useApprovals();
  const count = waiting.data?.length ?? 0;
  return (
    <Page title="Activity" description="What waits for you, and every run of the studio's team, newest first.">
      <Section title="Waiting for you" count={count || undefined}>
        {waiting.data !== undefined && count === 0 ? <p className="text-body text-fg-secondary">Nothing waits for your decision. Posts to publish, emails to send and purchases show up here.</p> : <Approvals />}
      </Section>
      <Section title="Runs">
        <History />
      </Section>
    </Page>
  );
}
