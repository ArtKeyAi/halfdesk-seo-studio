import { Button, ChevronLeftIcon, ChevronRightIcon, StatusDot, type RecordRow } from '@dashagent/dashboard';
import { useState } from 'react';
import { str, today } from './util';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const monthName = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

/** The day a post sits on: its publish date once published, else its planned date. */
const dayOf = (row: RecordRow) => (str(row.fields.status) === 'published' ? str(row.fields.publishedAt).slice(0, 10) : str(row.fields.planned).slice(0, 10));

/** The content calendar: a month of weeks, each post on its day, published ones with the green dot. */
export function Calendar({ posts, onOpen }: { posts: RecordRow[]; onOpen: (row: RecordRow) => void }) {
  const now = new Date();
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  const days = Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  const weeks = days[35]!.getMonth() !== month.getMonth() ? 5 : 6;
  const byDay = new Map<string, RecordRow[]>();
  for (const row of posts) {
    const day = dayOf(row);
    if (day) byDay.set(day, [...(byDay.get(day) ?? []), row]);
  }
  const todayKey = today();
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const inMonth = posts.filter((row) => dayOf(row).startsWith(today(month).slice(0, 7))).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" aria-label="Previous month" onClick={() => shift(-1)}>
          <ChevronLeftIcon />
        </Button>
        <Button variant="ghost" size="sm" aria-label="Next month" onClick={() => shift(1)}>
          <ChevronRightIcon />
        </Button>
        <span className="text-title-sm">{monthName.format(month)}</span>
        <span className="text-caption text-fg-tertiary">{inMonth === 0 ? 'Nothing planned' : `${inMonth} ${inMonth === 1 ? 'post' : 'posts'}`}</span>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setMonth(new Date(now.getFullYear(), now.getMonth(), 1))}>
          Today
        </Button>
      </div>
      <div className="overflow-x-auto rounded-md border border-border">
        <div className="grid divide-x divide-border border-b border-border bg-bg-subtle" style={{ minWidth: 720, gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
          {WEEKDAYS.map((day) => (
            <span key={day} className="px-2 py-1.5 text-caption text-fg-tertiary">
              {day}
            </span>
          ))}
        </div>
        <div className="grid" style={{ minWidth: 720, gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
          {days.slice(0, weeks * 7).map((day, index) => {
            const key = today(day);
            const items = byDay.get(key) ?? [];
            const outside = day.getMonth() !== month.getMonth();
            return (
              <div key={key} className={`flex h-28 min-w-0 flex-col gap-1 p-1.5 ${index % 7 !== 6 ? 'border-r border-border' : ''} ${index < (weeks - 1) * 7 ? 'border-b border-border' : ''} ${outside ? 'bg-bg-subtle' : 'bg-bg'}`}>
                <span
                  className={`inline-flex size-6 items-center justify-center rounded-sm text-caption tabular-nums ${outside ? 'text-fg-disabled' : 'text-fg-secondary'}`}
                  style={key === todayKey ? { background: 'var(--inverse-bg)', color: 'var(--inverse-fg)' } : undefined}
                  aria-current={key === todayKey ? 'date' : undefined}
                >
                  {day.getDate()}
                </span>
                <div className="flex min-w-0 flex-col gap-1 overflow-y-auto">
                  {items.slice(0, 3).map((row) => {
                    const status = str(row.fields.status);
                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => onOpen(row)}
                        title={str(row.fields.title) || row.id}
                        className="flex min-w-0 items-center gap-1.5 rounded-xs border border-border bg-bg px-1.5 py-0.5 text-left text-caption text-fg transition-colors duration-120 ease-out hover:bg-bg-muted"
                      >
                        {status === 'published' ? <StatusDot tone="running" /> : status === 'review' ? <StatusDot tone="waiting" /> : <StatusDot tone="idle" />}
                        <span className="truncate">{str(row.fields.title) || row.id}</span>
                      </button>
                    );
                  })}
                  {items.length > 3 && <span className="px-1 text-caption text-fg-tertiary">{items.length - 3} more</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
