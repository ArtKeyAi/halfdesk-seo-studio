import {
  Button,
  deleteFile,
  DocumentView,
  LoadingButton,
  Notice,
  Page,
  runAction,
  Section,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useFile,
  useJsonFile,
  writeFile,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { HumanFindings, type HumanCheck } from '../components/Findings';

const DOCS = [
  { id: 'profile', path: 'brand/profile.md', title: 'Profile', empty: "Notes for the writers beyond About you: what you sell, who it's for, where (country and language), competitors." },
  { id: 'voice', path: 'brand/voice.md', title: 'Voice', empty: 'How you write and the words you never use. Every post and email follows it.' },
  { id: 'experience', path: 'brand/experience.md', title: 'Things only you know', empty: 'Your own tests, numbers and stories. The only first-hand details writers may use: nothing is invented.' },
];

export function Voice() {
  return (
    <Page title="Voice" description="How your posts and emails sound, the details only you can give them, and the check every text must pass before it's published or sent." actions={null}>
      <Section title="Your brand">
        <Tabs defaultValue="profile" className="flex flex-col gap-4">
          <TabsList>
            {DOCS.map((doc) => (
              <TabsTrigger key={doc.id} value={doc.id}>
                {doc.title}
              </TabsTrigger>
            ))}
          </TabsList>
          {DOCS.map((doc) => (
            <TabsContent key={doc.id} value={doc.id}>
              <BrandDoc path={doc.path} empty={doc.empty} />
            </TabsContent>
          ))}
        </Tabs>
      </Section>
      <CheckText />
      <Rules />
    </Page>
  );
}

function BrandDoc({ path, empty }: { path: string; empty: string }) {
  const file = useFile(path);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const exists = typeof file.data === 'string';
  if (file.loading && file.data === undefined) return <Skeleton className="h-32 w-full" />;
  if (draft !== null)
    return (
      <div className="flex max-w-[640px] flex-col gap-3">
        <Textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={16} className="font-mono" aria-label="Edit the document" />
        {problem && <Notice tone="failed">{problem}</Notice>}
        <div className="flex items-center gap-2">
          <LoadingButton
            variant="primary"
            loading={busy}
            onClick={() => {
              setBusy(true);
              setProblem(null);
              writeFile({ path, text: draft })
                .then(() => setDraft(null))
                .catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)))
                .finally(() => setBusy(false));
            }}
          >
            Save
          </LoadingButton>
          <Button
            variant="ghost"
            onClick={() => {
              setDraft(null);
              setProblem(null);
            }}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  return (
    <div className="flex flex-col gap-3">
      {exists ? <DocumentView path={path} /> : <p className="max-w-[640px] text-body text-fg-secondary">{empty}</p>}
      <Button className="w-fit" onClick={() => setDraft(exists ? (file.data as string) : '')}>
        {exists ? 'Edit' : 'Write it'}
      </Button>
    </div>
  );
}

function CheckText() {
  const [text, setText] = useState('');
  const [kind, setKind] = useState<'post' | 'email'>('email');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<HumanCheck | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const check = async () => {
    setBusy(true);
    setProblem(null);
    try {
      // The check runs on a file: actions get their inputs as arguments, and a whole post is too long for one. The file
      // is gone again before the app records the dashboard's writes (a minute after the last one), so a check leaves
      // nothing in History.
      const path = kind === 'email' ? 'pitches/.check-text.md' : 'data/.check-text.md';
      await writeFile({ path, text });
      let answer: Awaited<ReturnType<typeof runAction>>;
      try {
        answer = await runAction('check-text', { file: path });
      } finally {
        await deleteFile({ path }).catch(() => undefined);
      }
      if (answer.kind === 'quick' && answer.ok && answer.output && typeof answer.output === 'object') setResult(answer.output as HumanCheck);
      else setProblem(answer.kind === 'quick' ? (answer.error ?? answer.summary ?? "The check didn't answer.") : "The check didn't answer.");
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title="Check text" description="Paste any text to see how human it reads and what gives it away, line by line. Posts and emails are checked the same way before they go out.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="sticky flex flex-col gap-3 self-start" style={{ top: 16 }}>
          <Textarea value={text} onChange={(event) => setText(event.target.value)} rows={12} placeholder="Paste a draft, an email or a pitch." aria-label="Text to check" />
          <div className="flex items-center gap-2">
            <Button variant={kind === 'email' ? 'secondary' : 'ghost'} size="sm" onClick={() => setKind('email')} aria-pressed={kind === 'email'}>
              It's an email
            </Button>
            <Button variant={kind === 'post' ? 'secondary' : 'ghost'} size="sm" onClick={() => setKind('post')} aria-pressed={kind === 'post'}>
              It's a post
            </Button>
            <LoadingButton variant="primary" className="ml-auto" loading={busy} disabled={!text.trim()} onClick={() => void check()}>
              Check text
            </LoadingButton>
          </div>
          {problem && <Notice tone="failed">{problem}</Notice>}
        </div>
        <div className="min-w-0">{result ? <HumanFindings check={result} /> : <p className="text-body text-fg-secondary">The score, the numbers behind it and every tell show here.</p>}</div>
      </div>
    </Section>
  );
}

interface TellRule {
  id: string;
  label: string;
  fix: string;
}

const MEASURES = [
  { label: 'Em-dash habit', fix: 'More than about one dash per 250 words reads as a habit; use full stops, commas or brackets.' },
  { label: 'Flat rhythm', fix: 'Sentences all about the same length; mix short ones with long ones.' },
  { label: 'Uniform paragraphs', fix: 'Every paragraph the same size; let one be a single line.' },
  { label: 'Repeated opener', fix: 'Too many sentences start with the same word.' },
  { label: 'Emails: emoji, formatting and length', fix: 'Plain sentences under about 150 words; no emoji, bold or headings.' },
];

function Rules() {
  const tells = useJsonFile<{ rules: TellRule[] }>('style/ai-tells.json');
  return (
    <Section title="What the check looks for" description="Patterns from open rule sets (vale-ai-tells and slop-guard), plus measures of rhythm. It scores writing; it never invents or changes facts.">
      {tells.error && <Notice tone="failed">{tells.error}</Notice>}
      <ul className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
        {[...(tells.data?.rules ?? []).map((rule) => ({ label: rule.label, fix: rule.fix })), ...MEASURES].map((rule) => (
          <li key={rule.label} className="flex flex-col">
            <span className="text-body text-fg">{rule.label}</span>
            <span className="text-caption text-fg-secondary">{rule.fix}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

