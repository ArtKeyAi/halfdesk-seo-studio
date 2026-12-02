import { Button, proposeSchedule, useSchedules } from '@halfdesk/dashboard';
import { useState, type ReactNode } from 'react';

/**
 * Proposes a schedule for an action or a workflow, once: the app asks the person to turn it on. When one exists for
 * the same target, the button says so instead of stacking another proposal. When the app refuses, the reason shows
 * under the button, and the button stays to try again.
 */
export function ScheduleButton({ action, workflow, inputs = {}, cron, title, children }: { action?: string; workflow?: string; inputs?: Record<string, string | number | boolean>; cron: string; title: string; children: ReactNode }) {
  const schedules = useSchedules().data ?? [];
  const [state, setState] = useState<'idle' | 'busy' | 'proposed'>('idle');
  const [problem, setProblem] = useState<string | null>(null);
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
    <span className="inline-flex flex-col items-end gap-1">
      <Button
        disabled={state === 'busy'}
        aria-describedby={problem ? `schedule-problem-${action ?? workflow}` : undefined}
        onClick={() => {
          setState('busy');
          setProblem(null);
          const target = action ? ({ kind: 'action', name: action, inputs } as const) : { workflow: workflow ?? 'default', inputs };
          proposeSchedule({ title, cron, target })
            .then(() => setState('proposed'))
            .catch((error: unknown) => {
              setState('idle');
              setProblem(`Couldn't propose the schedule: ${error instanceof Error ? error.message : String(error)}`);
            });
        }}
      >
        {children}
      </Button>
      {problem && (
        <span id={`schedule-problem-${action ?? workflow}`} role="alert" className="text-right text-caption text-fg-secondary" style={{ maxWidth: 260 }}>
          {problem}
        </span>
      )}
    </span>
  );
}
