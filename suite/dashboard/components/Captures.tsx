import { Button, DocumentView, fileUrl, Notice, openFile, Sheet, Skeleton, useCollection, type RecordRow } from '@halfdesk/dashboard';
import { useState, type CSSProperties } from 'react';
import { DASH, formatDay, shortUrl, str } from './util';

/** A screenshot as the gallery shows it: the image from the suite folder, what it shows and the page's address. */
export function Shot({ file, alt, className = '', style }: { file: string; alt: string; className?: string; style?: CSSProperties }) {
  const [broken, setBroken] = useState(false);
  if (!file || broken) return <div className={`flex items-center justify-center bg-bg-subtle text-caption text-fg-tertiary ${className}`} style={style}>{file ? 'Image not found' : 'No screenshot'}</div>;
  return <img src={fileUrl(file)} alt={alt} loading="lazy" onError={() => setBroken(true)} className={`bg-bg-subtle object-cover object-top ${className}`} style={style} />;
}

/** One screenshot in a sheet: the image, the page it shows, when, the note and the notes file the check wrote. */
export function ShotDetails({ file, url, when, note, report }: { file: string; url: string; when: string; note?: string; report?: string }) {
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4">
      {file && (
        <div className="overflow-hidden rounded-md border border-border">
          <Shot file={file} alt={`Screenshot of ${url || file}`} className="w-full" style={{ maxHeight: 480 }} />
        </div>
      )}
      <dl className="grid gap-x-3 gap-y-1 text-body" style={{ gridTemplateColumns: '96px 1fr' }}>
        <dt className="text-fg-secondary">Page</dt>
        <dd className="min-w-0" style={{ userSelect: 'all', wordBreak: 'break-all' }}>{url || DASH}</dd>
        <dt className="text-fg-secondary">Taken</dt>
        <dd>{formatDay(when)}</dd>
        {note && (
          <>
            <dt className="text-fg-secondary">Note</dt>
            <dd>{note}</dd>
          </>
        )}
      </dl>
      {file && (
        <div>
          <Button size="sm" onClick={() => void openFile({ path: file }).catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)))}>
            Open image
          </Button>
        </div>
      )}
      {problem && <Notice tone="failed">{problem}</Notice>}
      {report && <DocumentView path={report} />}
    </div>
  );
}

/** The screenshots of one kind the browser checks saved (`captures`), newest first, as a gallery that opens each in a sheet. */
export function Captures({ kind, empty }: { kind: 'results' | 'site' | 'competitor'; empty: string }) {
  const captures = useCollection('captures', { where: { kind }, limit: 200 });
  const [shownId, setShownId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const rows = [...(captures.data ?? [])].sort((a, b) => str(b.fields.takenAt).localeCompare(str(a.fields.takenAt)));
  const shown = rows.find((row) => row.id === shownId) ?? null;
  const title = (row: RecordRow) => str(row.fields.subject) || shortUrl(row.fields.url) || row.id;

  if (captures.error) return <Notice tone="failed">{captures.error}</Notice>;
  if (captures.loading && captures.data === undefined) return <Skeleton className="h-40 w-full" />;
  if (rows.length === 0) return <p className="max-w-[640px] text-body text-fg-secondary">{empty}</p>;
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        {rows.slice(0, 12).map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => {
                setShownId(row.id);
                setOpen(true);
              }}
              className="flex w-full flex-col overflow-hidden rounded-md border border-border text-left hover:bg-bg-muted"
            >
              <Shot file={str(row.fields.file) || row.id} alt={`Screenshot of ${title(row)}`} className="w-full" style={{ aspectRatio: '16 / 10' }} />
              <span className="flex min-w-0 flex-col gap-0.5 px-3 py-2">
                <span className="truncate text-body text-fg" title={title(row)}>
                  {title(row)}
                </span>
                <span className="truncate text-caption text-fg-secondary" title={str(row.fields.url)}>
                  {shortUrl(row.fields.url) || DASH} · {formatDay(row.fields.takenAt, true)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {rows.length > 12 && <p className="mt-2 text-caption text-fg-tertiary">{`The 12 newest of ${rows.length}. Every screenshot is in reports/captures/.`}</p>}
      <Sheet open={open && shown !== null} onOpenChange={setOpen} title={shown ? title(shown) : ''} size="lg">
        {shown && <ShotDetails file={str(shown.fields.file) || shown.id} url={str(shown.fields.url)} when={str(shown.fields.takenAt)} note={str(shown.fields.note)} report={str(shown.fields.report)} />}
      </Sheet>
    </>
  );
}
