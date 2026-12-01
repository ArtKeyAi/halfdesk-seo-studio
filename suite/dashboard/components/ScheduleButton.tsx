import { Button, proposeSchedule, useSchedules } from '@dashagent/dashboard';
import { useState, type ReactNode } from 'react';

/**
 * Proposes a schedule for a workflow, once: the app asks the person to turn it on. When one exists for the workflow,
 * the button says so instead of stacking another proposal.
 */
export function ScheduleButton({ workflow, cron, title, children }: { workflow: string; cron: string; title: string; children: ReactNode }) {
  const schedules = useSchedules().data ?? [];
  const [state, setState] = useState<'idle' | 'busy' | 'proposed' | 'failed'>('idle');
  const existing = schedules.find((schedule) => 'workflow' in schedule.target && schedule.target.workflow === workflow);
  if (existing || state === 'proposed')
    return (
      <Button size="md" variant="ghost" disabled>
        {existing?.on ? 'Scheduled' : 'Schedule proposed'}
      </Button>
    );
  return (
    <Button
      title={state === 'failed' ? "Couldn't propose the schedule." : undefined}
      disabled={state === 'busy'}
      onClick={() => {
        setState('busy');
        proposeSchedule({ title, cron, target: { workflow } })
          .then(() => setState('proposed'))
          .catch(() => setState('failed'));
      }}
    >
      {children}
    </Button>
  );
}
