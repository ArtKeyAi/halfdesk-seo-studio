import {
  Button,
  CheckIcon,
  Field,
  Input,
  LoadingButton,
  Notice,
  Segmented,
  Spinner,
  StatusDot,
  Textarea,
  runAction,
  startRun,
  upsertRecord,
  useActiveRuns,
  useRuns,
  usePages,
  writeFile,
  writeJsonFile,
  type RunInfo,
} from '@halfdesk/dashboard';
import { useEffect, useState, type ReactNode } from 'react';
import { domainOf, onEnter } from './util';

export interface OnboardingState {
  step: number;
  done: boolean;
  domain?: string;
  seed?: string;
  started?: string[];
}

const TONES = [
  { value: 'plain-spoken', label: 'Plain-spoken' },
  { value: 'expert', label: 'Expert' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'playful', label: 'Playful' },
] as const;

const yamlText = (value: string) => JSON.stringify(value.trim());
const save = (state: OnboardingState) => writeJsonFile({ path: 'data/onboarding.json', data: state });

/**
 * The first run, inside Home: four short steps, each but the first skippable, with the real work done in the steps.
 * 1 your site (writes brand/profile.md and the `mine` domain), 2 competitors, 3 your voice (brand/voice.md and
 * brand/experience.md), 4 the first checks. Its progress is data/onboarding.json, so a reload resumes it.
 */
export function Onboarding({ state }: { state: OnboardingState | null }) {
  const step = Math.min(4, Math.max(1, state?.step ?? 1));
  const go = (next: Partial<OnboardingState>) => save({ step, done: false, ...state, ...next });
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-8 py-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-display">Set up SEO Studio</h1>
        <p className="text-body text-fg-secondary">
          Keywords, blog posts that read human, link building, and your backlinks, Domain Rating and rankings tracked in one place. Four short steps, about two minutes.
        </p>
        <Steps step={step} />
      </div>
      <div className="rounded-md border border-border bg-bg p-6">
        {step === 1 && <SiteStep state={state} onDone={(domain, seed) => go({ step: 2, domain, seed })} />}
        {step === 2 && <CompetitorsStep onBack={() => go({ step: 1 })} onDone={() => go({ step: 3 })} />}
        {step === 3 && <VoiceStep onBack={() => go({ step: 2 })} onDone={() => go({ step: 4 })} />}
        {step === 4 && <ChecksStep state={state} onBack={() => go({ step: 3 })} onStarted={(started) => go({ started })} onDone={() => go({ done: true })} />}
      </div>
    </div>
  );
}

function Steps({ step }: { step: number }) {
  const names = ['Your site', 'Competitors', 'Your voice', 'First checks'];
  return (
    <ol className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label={`Step ${step} of 4`}>
      {names.map((name, index) => {
        const number = index + 1;
        const done = number < step;
        return (
          <li key={name} className={`inline-flex items-center gap-2 text-label ${number === step ? 'text-fg' : 'text-fg-tertiary'}`} aria-current={number === step ? 'step' : undefined}>
            <span className={`inline-flex size-5 items-center justify-center rounded-full border text-caption ${number === step ? 'border-border-strong' : 'border-border'}`}>
              {done ? <CheckIcon className="size-3" /> : number}
            </span>
            {name}
          </li>
        );
      })}
    </ol>
  );
}

function Footer({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  return (
    <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
      {onBack && (
        <Button variant="ghost" onClick={onBack} className="mr-auto">
          Back
        </Button>
      )}
      {children}
    </div>
  );
}

function SiteStep({ state, onDone }: { state: OnboardingState | null; onDone: (domain: string, seed: string) => void }) {
  const [site, setSite] = useState(state?.domain ?? '');
  const [name, setName] = useState('');
  const [offer, setOffer] = useState('');
  const [audience, setAudience] = useState('');
  const [seed, setSeed] = useState(state?.seed ?? '');
  const [location, setLocation] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const domain = domainOf(site);
    if (!domain) {
      setProblem('Type your site, such as example.com.');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await save({ step: 1, done: false, domain, seed: seed.trim() });
      const lines = [`domain: ${domain}`, name.trim() && `name: ${yamlText(name)}`, offer.trim() && `offer: ${yamlText(offer)}`, audience.trim() && `audience: ${yamlText(audience)}`, location.trim() && `location: ${yamlText(location)}`, seed.trim() && `topic: ${yamlText(seed)}`].filter(Boolean);
      await writeFile({
        path: 'brand/profile.md',
        // The fields hold what was typed; the body starts with the name only, so Voice doesn't show offer and audience
        // twice. The person adds to it on Voice.
        text: `---\n${lines.join('\n')}\n---\n\n# ${name.trim() || domain}\n`,
      });
      await upsertRecord({ collection: 'domains', id: domain, fields: { domain, role: 'mine', ...(name.trim() ? { name: name.trim() } : {}) } });
      onDone(domain, seed.trim());
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4" onKeyDown={onEnter(() => void submit())}>
      <div className="flex flex-col gap-1">
        <h2 className="text-title-sm">Your site</h2>
        <p className="text-body text-fg-secondary">Only the address is needed. The rest helps the writers sound like you; you can change it later on Voice.</p>
      </div>
      <Field id="site" label="Site address" error={problem}>
        <Input id="site" value={site} onChange={(event) => setSite(event.target.value)} placeholder="example.com" autoFocus invalid={Boolean(problem)} aria-required />
      </Field>
      {problem && (
        <span role="alert" className="sr-only">
          {problem}
        </span>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="name" label="Business name">
          <Input id="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Northwind Coffee Roasters" />
        </Field>
        <Field id="seed" label="Your main topic" hint="Your first keyword ideas start here.">
          <Input id="seed" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder="specialty coffee" />
        </Field>
      </div>
      <Field id="offer" label="What you sell or do">
        <Input id="offer" value={offer} onChange={(event) => setOffer(event.target.value)} placeholder="Small-batch coffee, roasted to order" />
      </Field>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="audience" label="Who it's for">
          <Input id="audience" value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="Home brewers with a grinder" />
        </Field>
        <Field id="location" label="Country and language">
          <Input id="location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="United Kingdom, English" />
        </Field>
      </div>
      <Footer>
        <LoadingButton variant="primary" loading={busy} disabled={!site.trim()} onClick={() => void submit()}>
          Continue
        </LoadingButton>
      </Footer>
    </div>
  );
}

function CompetitorsStep({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [values, setValues] = useState(['', '', '']);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async () => {
    const domains = [...new Set(values.map(domainOf).filter(Boolean))];
    if (values.some((value) => value.trim() && !domainOf(value))) {
      setProblem('One of these isn\'t a domain. Type them like competitor.com.');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      for (const domain of domains) await upsertRecord({ collection: 'domains', id: domain, fields: { domain, role: 'competitor' } });
      onDone();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4" onKeyDown={onEnter(() => void submit())}>
      <div className="flex flex-col gap-1">
        <h2 className="text-title-sm">Competitors</h2>
        <p className="text-body text-fg-secondary">Sites that rank for what you sell. Their Domain Rating is tracked beside yours, and their pages show your content gaps.</p>
      </div>
      {values.map((value, index) => (
        <Field key={index} id={`competitor-${index}`} label={`Competitor ${index + 1}`}>
          <Input id={`competitor-${index}`} invalid={Boolean(value.trim()) && !domainOf(value)} value={value} onChange={(event) => setValues(values.map((old, at) => (at === index ? event.target.value : old)))} placeholder="competitor.com" />
        </Field>
      ))}
      {values.length < 5 && (
        <Button variant="ghost" className="w-fit" onClick={() => setValues([...values, ''])}>
          Add another
        </Button>
      )}
      {problem && <Notice tone="failed">{problem}</Notice>}
      <Footer onBack={onBack}>
        <Button variant="ghost" onClick={onDone}>
          Skip
        </Button>
        <LoadingButton variant="primary" loading={busy} onClick={() => void submit()}>
          Continue
        </LoadingButton>
      </Footer>
    </div>
  );
}

function VoiceStep({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [tone, setTone] = useState<(typeof TONES)[number]['value']>('plain-spoken');
  const [friend, setFriend] = useState('');
  const [never, setNever] = useState('');
  const [known, setKnown] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const words = never.split(/[,\n]/).map((word) => word.trim()).filter(Boolean);
      await writeFile({
        path: 'brand/voice.md',
        text: `---\ntone: ${tone}\n---\n\n# How we write\n\nTone: ${tone}.\n\n${friend.trim() ? `## How we describe ourselves to a friend\n\n${friend.trim()}\n\n` : ''}${words.length ? `## Words we never use\n\n${words.map((word) => `- ${word}`).join('\n')}\n` : ''}`,
      });
      if (known.trim()) {
        await writeFile({
          path: 'brand/experience.md',
          text: `# Things only we know\n\nThe writers may use these first-hand details. Nothing else may be presented as our own experience.\n\n${known
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => (line.startsWith('-') ? line : `- ${line}`))
            .join('\n')}\n`,
        });
      }
      onDone();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-3" onKeyDown={onEnter(() => void submit())}>
      <div className="flex flex-col gap-1">
        <h2 className="text-title-sm">Your voice</h2>
        <p className="text-body text-fg-secondary">
          Posts and emails are written in this voice and checked to read human before anything goes out. Writers only use first-hand details you give here: nothing is invented.
        </p>
      </div>
      {/* Tone and the banned words side by side, so the step's buttons stay above the fold at 1280 x 800. */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field id="tone" label="Tone">
          <Segmented value={tone} onValueChange={setTone} options={TONES.map((option) => ({ value: option.value, label: option.label }))} aria-label="Tone" />
        </Field>
        <Field id="never" label="Words you never use" hint="Separate them with commas.">
          <Input id="never" value={never} onChange={(event) => setNever(event.target.value)} placeholder="elevate, game-changer, artisanal" />
        </Field>
      </div>
      <Field id="friend" label="How you'd describe the business to a friend">
        <Textarea id="friend" value={friend} onChange={(event) => setFriend(event.target.value)} rows={2} placeholder="A two-person roastery in an old mill. We roast three days a week, mostly light roasts for filter." />
      </Field>
      <Field id="known" label="Things only you know" hint="Your own tests, numbers, stories and opinions, one per line. The strongest posts are built on these.">
        <Textarea id="known" value={known} onChange={(event) => setKnown(event.target.value)} rows={2} placeholder="We tested three cold brew ratios at the market for a month; 1:8 won 31 of 52 votes." />
      </Field>
      {problem && <Notice tone="failed">{problem}</Notice>}
      <Footer onBack={onBack}>
        <Button variant="ghost" onClick={onDone}>
          Skip
        </Button>
        <LoadingButton variant="primary" loading={busy} onClick={() => void submit()}>
          Continue
        </LoadingButton>
      </Footer>
    </div>
  );
}

interface Connection {
  id: string;
  title: string;
  ready: boolean | null;
  detail: string;
}

const FIRST_CHECKS = [
  { id: 'check-dr', label: 'Your Domain Rating and your competitors\'' },
  { id: 'audit-site', label: 'A 50-page audit of your site' },
  { id: 'find-keywords', label: 'Your first keyword ideas' },
];

function ChecksStep({ state, onBack, onStarted, onDone }: { state: OnboardingState | null; onBack: () => void; onStarted: (started: string[]) => void; onDone: () => void }) {
  const { go } = usePages();
  const active = useActiveRuns().data ?? [];
  const recent = useRuns({ limit: 20 }).data ?? [];
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [connections, setConnections] = useState<Connection[] | null>(null);
  const started = state?.started ?? [];

  useEffect(() => {
    runAction('check-connections')
      .then((result) => {
        if (result.kind === 'quick' && result.output && typeof result.output === 'object' && 'connections' in result.output) setConnections((result.output as { connections: Connection[] }).connections);
      })
      .catch(() => setConnections([]));
  }, []);

  const start = async () => {
    setBusy(true);
    setProblem(null);
    const done: string[] = [];
    const reasons: string[] = [];
    for (const check of FIRST_CHECKS) {
      try {
        if (check.id === 'find-keywords') {
          if (state?.seed) await startRun({ workflow: 'find-keywords', inputs: { seed: state.seed } });
          else continue;
        } else await runAction(check.id, check.id === 'audit-site' ? { pages: 50 } : { domain: '' });
        done.push(check.id);
      } catch (error) {
        reasons.push(error instanceof Error ? error.message : String(error));
      }
    }
    onStarted(done);
    if (reasons.length > 0) setProblem(reasons.join(' '));
    setBusy(false);
  };

  // The newest run of each check, finished ones included, so a failure stays visible after the run panel lets it go.
  const stateOf = (id: string): RunInfo | undefined => [...active, ...recent].filter((run) => run.action?.name === id || run.workflow === id).sort((a, b) => b.startedAt - a.startedAt)[0];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-title-sm">First checks</h2>
        <p className="text-body text-fg-secondary">Three checks to see where your site stands. They run in the background; Home fills in as they finish.</p>
      </div>
      <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
        {FIRST_CHECKS.map((check) => {
          const run = stateOf(check.id);
          const isStarted = started.includes(check.id);
          const skipped = check.id === 'find-keywords' && !state?.seed;
          return (
            <li key={check.id} className="flex items-center gap-3 px-3 py-2.5">
              <span className="inline-flex w-4 justify-center">
                {run && (run.status === 'running' || run.status === 'waiting') ? <Spinner /> : isStarted ? <StatusDot tone={run?.status === 'failed' ? 'failed' : 'running'} /> : <StatusDot tone="idle" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body">{check.label}</span>
                {isStarted && run?.status === 'failed' && run.error && (
                  <span className="line-clamp-2 text-caption text-fg-secondary" title={run.error}>
                    {run.error}
                  </span>
                )}
              </span>
              <span className="shrink-0 text-caption text-fg-tertiary">{skipped ? 'Needs a main topic' : isStarted ? (run?.status === 'failed' ? "Didn't finish" : run?.status === 'completed' ? 'Done' : run ? 'Running' : 'Started') : 'Not started'}</span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col gap-2">
        <span className="text-label">What's connected</span>
        <p className="text-caption text-fg-secondary">Everything is optional. Without a connection SEO Studio uses free sources; add them any time in More → Connect, at the top of this window.</p>
        {connections === null ? (
          <span className="inline-flex items-center gap-2 text-caption text-fg-tertiary">
            <Spinner /> Checking
          </span>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {connections.map((connection) => (
              <li key={connection.id} className="flex items-start gap-2 text-body">
                <span className="mt-1.5 inline-flex">{connection.ready ? <StatusDot tone="running" /> : <StatusDot tone="idle" />}</span>
                <span className="min-w-0">
                  <span className="text-fg">{connection.title}</span>
                  <span className="text-fg-secondary"> · {connection.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {problem && <Notice tone="failed">{problem}</Notice>}
      <Footer onBack={onBack}>
        {started.length > 0 ? (
          <Button
            variant="primary"
            onClick={() => {
              onDone();
              go('home');
            }}
          >
            Go to Home
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onDone}>
              Skip
            </Button>
            <LoadingButton variant="primary" loading={busy} onClick={() => void start()}>
              Run first checks
            </LoadingButton>
          </>
        )}
      </Footer>
    </div>
  );
}
