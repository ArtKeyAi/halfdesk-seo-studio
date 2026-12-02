import { Button, proposeSchedule, useSchedules } from '@dashagent/dashboard';
import { useState, type ReactNode } from 'react';

/**
 * Proposes a schedule for an action or a workflow, once: the app asks the person to turn it on. When one exists for
 * the same target, the button says so instead of stacking another proposal.
 */
export function ScheduleButton({ action, workflow, inputs = {}, cron, title, children }: { action?: string; workflow?: string; inputs?: Record<string, string | number | boolean>; cron: string; title: string; children: ReactNode }) {
  const schedules = useSchedules().data ?? [];
  const [state, setState] = useState<'idle' | 'busy' | 'proposed' | 'failed'>('idle');
  const existing = schedules.find((schedule) => {
    const target = schedule.target as { kind?: string; name?: string; workflow?: string };
    return action ? target.kind === 'action' && target.name === action : target.workflow === workflow;
  });
  if (existing || state === 'proposed')
    return (
      <Button variant="ghost" disabled>
        {existing?.on ? 'Scheduled' : 'Schedule proposed'}
      </Button>
    );
  return (
    <Button
      title={state === 'failed' ? "Couldn't propose the schedule." : undefined}
      disabled={state === 'busy'}
      onClick={() => {
        setState('busy');
        const target = action ? ({ kind: 'action', name: action, inputs } as const) : { workflow: workflow ?? 'default', inputs };
        proposeSchedule({ title, cron, target })
          .then(() => setState('proposed'))
          .catch(() => setState('failed'));
      }}
    >
      {children}
    </Button>
  );
}
