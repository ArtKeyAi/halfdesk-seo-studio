import { Approvals, History, Page, Section } from '@dashagent/dashboard';

/** The agents' side, for when you want to look under the hood: what waits for you and what ran. */
export function Activity() {
  return (
    <Page title="Activity" description="What waits for you, and every run of the studio's team, newest first.">
      <Section title="Waiting for you">
        <Approvals />
      </Section>
      <Section title="Runs">
        <History />
      </Section>
    </Page>
  );
}
