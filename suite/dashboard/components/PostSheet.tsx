import {
  ActionButton,
  BundleView,
  Button,
  DocumentView,
  LoadingButton,
  Notice,
  Sheet,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useFile,
  useFiles,
  useJsonFile,
  WorkflowButton,
  writeFile,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { HumanFindings, SeoFindings, type HumanCheck, type SeoCheck } from './Findings';
import { Status } from './Status';
import { formatDay, reason, str } from './util';

/** One post: the text as it reads, its checks, its brief and its files, with the verb for where it stands. */
export function PostSheet({ row, open, onOpenChange }: { row: RecordRow | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const slug = row ? str(row.fields.slug) || row.id : '';
  const status = row ? str(row.fields.status) : '';
  return (
    <Sheet
      open={open && row !== null}
      onOpenChange={onOpenChange}
      title={row ? str(row.fields.title) || slug : ''}
      description={
        row ? (
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <Status value={status} />
            <span>{str(row.fields.keyword) || 'No keyword'}</span>
            <span>{status === 'published' ? `Published ${formatDay(row.fields.publishedAt)}` : `Planned for ${formatDay(row.fields.planned)}`}</span>
          </span>
        ) : undefined
      }
      size="lg"
      actions={row ? <PostVerb row={row} /> : undefined}
    >
      {row && <PostTabs key={slug} slug={slug} status={status} url={str(row.fields.url)} />}
    </Sheet>
  );
}

function PostVerb({ row }: { row: RecordRow }) {
  const status = str(row.fields.status);
  const slug = str(row.fields.slug) || row.id;
  if (status === 'published') return <ActionButton name="check-post" inputs={{ slug }}>Check again</ActionButton>;
  if (status === 'review')
    return (
      <div className="flex items-center gap-2">
        <ActionButton name="check-post" inputs={{ slug }}>Check post</ActionButton>
        <ActionButton name="publish-post" inputs={{ slug }} variant="primary">
          Publish
        </ActionButton>
      </div>
    );
  return (
    <WorkflowButton workflow="write-post" collection="posts" record={row} inputs={{ slug, keyword: str(row.fields.keyword) || str(row.fields.title) || slug }} variant="primary">
      {status === 'planned' || status === 'brief' ? 'Write post' : 'Continue writing'}
    </WorkflowButton>
  );
}

function PostTabs({ slug, status, url }: { slug: string; status: string; url: string }) {
  const files = useFiles(`posts/${slug}/*.md`);
  const [tab, setTab] = useState('post');
  const [editing, setEditing] = useState(false);
  const names = new Set((files.data ?? []).map((file) => file.path.split('/').pop()));
  const text = names.has('post.md') ? `posts/${slug}/post.md` : names.has('draft.md') ? `posts/${slug}/draft.md` : null;
  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-4">
      <TabsList>
        <TabsTrigger value="post">{names.has('post.md') ? 'Post' : 'Draft'}</TabsTrigger>
        <TabsTrigger value="checks">Checks</TabsTrigger>
        <TabsTrigger value="brief">Brief</TabsTrigger>
        <TabsTrigger value="files">Files</TabsTrigger>
      </TabsList>
      <TabsContent value="post">
        {files.loading && files.data === undefined ? (
          <Skeleton className="h-40 w-full" />
        ) : text && editing ? (
          <PostEditor path={text} slug={slug} onDone={() => setEditing(false)} />
        ) : text ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" onClick={() => setEditing(true)}>
                Edit
              </Button>
              {status === 'published' && url && (
                <a href={url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-caption text-fg-secondary underline" title={url}>
                  {url}
                </a>
              )}
            </div>
            <DocumentView path={text} />
          </div>
        ) : (
          <p className="text-body text-fg-secondary">Nothing written yet. Write post starts with the brief, then the outline and the draft.</p>
        )}
      </TabsContent>
      <TabsContent value="checks">
        <PostChecks slug={slug} />
      </TabsContent>
      <TabsContent value="brief">
        {names.has('brief.md') ? <DocumentView path={`posts/${slug}/brief.md`} /> : <p className="text-body text-fg-secondary">No brief yet. Write brief studies what ranks for the keyword and writes one.</p>}
      </TabsContent>
      <TabsContent value="files">
        <BundleView bundle="posts" item={slug} />
      </TabsContent>
    </Tabs>
  );
}

/**
 * The post's Markdown, front matter included, edited in place: add an internal link or fix a line without a run.
 * Saved, it offers Check post, which scores the new text and keeps the post's row current.
 */
function PostEditor({ path, slug, onDone }: { path: string; slug: string; onDone: () => void }) {
  const file = useFile(path);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (file.loading && file.data === undefined) return <Skeleton className="h-40 w-full" />;
  const original = typeof file.data === 'string' ? file.data : '';
  const value = draft ?? original;
  const save = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await writeFile({ path, text: value });
      setDraft(null);
      setSaved(true);
    } catch (error) {
      setProblem(reason(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      {file.truncated && <Notice tone="failed">This file is too long to edit here. Open it from Files instead.</Notice>}
      <Textarea
        value={value}
        onChange={(event) => {
          setDraft(event.target.value);
          setSaved(false);
        }}
        rows={18}
        className="font-mono text-caption"
        aria-label={`Edit ${path.split('/').pop()}`}
        disabled={Boolean(file.truncated)}
      />
      {problem && <Notice tone="failed">{problem}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        <LoadingButton variant="primary" loading={busy} disabled={draft === null || draft === original || Boolean(file.truncated)} onClick={() => void save()}>
          Save
        </LoadingButton>
        <Button
          variant="ghost"
          onClick={() => {
            setDraft(null);
            setProblem(null);
            onDone();
          }}
        >
          {saved ? 'Done' : 'Cancel'}
        </Button>
        {saved && (
          <>
            <span className="text-caption text-fg-secondary">Saved. Check post scores the new text; its findings show under Checks.</span>
            <ActionButton name="check-post" inputs={{ slug }} size="sm">
              Check post
            </ActionButton>
          </>
        )}
      </div>
    </div>
  );
}

function PostChecks({ slug }: { slug: string }) {
  const seo = useJsonFile<SeoCheck>(`posts/${slug}/checks/seo.json`);
  const human = useJsonFile<HumanCheck>(`posts/${slug}/checks/human.json`);
  if ((seo.loading && seo.data === undefined) || (human.loading && human.data === undefined)) return <Skeleton className="h-40 w-full" />;
  if (!seo.data && !human.data) return <p className="text-body text-fg-secondary">Not checked yet. Check post scores its on-page SEO and how human it reads.</p>;
  return (
    <div className="flex flex-col gap-8">
      {human.data ? <HumanFindings check={human.data} /> : human.error && <Notice tone="failed">{human.error}</Notice>}
      {seo.data ? <SeoFindings check={seo.data} /> : seo.error && <Notice tone="failed">{seo.error}</Notice>}
    </div>
  );
}
