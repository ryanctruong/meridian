import { useState } from 'react';
import type { Workspace } from '../../hooks/useWorkspaces';
import type { LibraryDocument } from '../../hooks/useDocuments';
import { useResearch, type ResearchPlan, type ResearchRun, type SourceMode } from '../../hooks/useResearch';
import * as Icons from '../../util/icons';

const inputClass = 'w-full min-w-0 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm leading-6 text-foreground focus-visible:outline-2 focus-visible:outline-accent-hover disabled:opacity-60 read-only:bg-background';
const buttonClass = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover';
const modes: { id: SourceMode; label: string; description: string }[] = [
    { id: 'external', label: 'External', description: 'Public websites, publications, and academic sources.' },
    { id: 'workspace', label: 'Workspace', description: 'Only documents attached to this workspace.' },
    { id: 'combined', label: 'Combined', description: 'Outside research informed by workspace documents.' },
];
const modeLabel = (mode: SourceMode) => modes.find(item => item.id === mode)?.label;

function PlanEditor({ run, busy, onReview }: { run: ResearchRun; busy: boolean; onReview: (plan: ResearchPlan, approve: boolean) => void }) {
    const [plan, setPlan] = useState<ResearchPlan>(() => structuredClone(run.plan));
    const approved = run.status === 'approved';
    const stepChange = (index: number, field: 'title' | 'question' | 'approach', value: string) => setPlan(current => ({
        ...current, steps: current.steps.map((step, i) => i === index ? { ...step, [field]: value } : step),
    }));
    return <section aria-labelledby="plan-heading" className="min-w-0 rounded-xl border border-border bg-surface">
        <header className="border-b border-border p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="plan-heading" className="font-professional text-2xl font-medium">{approved ? 'Approved research plan' : 'Review your research plan'}</h2>
                <span className={`inline-flex items-center gap-1.5 text-xs ${approved ? 'text-success' : 'text-muted'}`}>
                    {approved && <Icons.Check size={14} aria-hidden="true" />}{approved ? 'Approved' : 'Awaiting approval'}
                </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-foreground wrap-anywhere">{run.question}</p>
            <p className="mt-2 text-xs text-muted">{modeLabel(run.source_mode)} sources{run.source_documents.length > 0 ? ` · ${run.source_documents.length} workspace ${run.source_documents.length === 1 ? 'document' : 'documents'} selected` : ''}</p>
            {run.source_documents.length > 0 && <details className="mt-3 text-xs text-muted">
                <summary className="cursor-pointer py-1 focus-visible:outline-2 focus-visible:outline-accent-hover">View selected workspace documents</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">{run.source_documents.map(source => <li key={source.id} className="wrap-anywhere">{source.name}</li>)}</ul>
                <p className="mt-2 leading-5">These documents were selected when this plan was generated. New attachments are not added automatically.</p>
            </details>}
        </header>
        <form onSubmit={event => { event.preventDefault(); onReview(plan, true); }} className="p-5 sm:p-6">
            <fieldset disabled={busy} className="min-w-0 space-y-5">
                <label className="block text-xs font-medium">Plan title
                    <input required maxLength={160} readOnly={approved} value={plan.title} onChange={event => setPlan({ ...plan, title: event.target.value })} className={`${inputClass} mt-2 font-medium`} />
                </label>
                <label className="block text-xs font-medium">Research objective
                    <textarea required rows={3} maxLength={1800} readOnly={approved} value={plan.overview} onChange={event => setPlan({ ...plan, overview: event.target.value })} className={`${inputClass} mt-2 resize-y`} />
                </label>
                <div>
                    <h3 className="font-professional text-lg font-medium">Investigation steps</h3>
                    <ol className="mt-4 divide-y divide-border">{plan.steps.map((step, index) => <li key={index} className="flex min-w-0 gap-3 py-5 first:pt-0 sm:gap-4">
                        <span className="mt-2 flex size-7 shrink-0 items-center justify-center rounded-full bg-highlight text-xs font-medium text-primary" aria-hidden="true">{index + 1}</span>
                        <div className="min-w-0 flex-1 space-y-3">
                            <label className="block text-xs text-muted">Step {index + 1} title<input required maxLength={160} readOnly={approved} value={step.title} onChange={event => stepChange(index, 'title', event.target.value)} className={`${inputClass} mt-1`} /></label>
                            <label className="block text-xs text-muted">Subquestion<textarea required rows={2} maxLength={800} readOnly={approved} value={step.question} onChange={event => stepChange(index, 'question', event.target.value)} className={`${inputClass} mt-1 resize-y`} /></label>
                            <label className="block text-xs text-muted">Approach<textarea required rows={3} maxLength={1200} readOnly={approved} value={step.approach} onChange={event => stepChange(index, 'approach', event.target.value)} className={`${inputClass} mt-1 resize-y`} /></label>
                        </div>
                    </li>)}</ol>
                </div>
                <div>
                    <h3 className="font-professional text-lg font-medium">Proposed report structure</h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">{plan.report_sections.map((section, index) => <label key={index} className="block text-xs text-muted">Section {index + 1}
                        <input required maxLength={160} readOnly={approved} value={section} onChange={event => setPlan({ ...plan, report_sections: plan.report_sections.map((value, i) => i === index ? event.target.value : value) })} className={`${inputClass} mt-1`} />
                    </label>)}</div>
                </div>
                {!approved && <div className="border-t border-border pt-5">
                    <p className="max-w-xl text-xs leading-5 text-muted">Approval saves and locks this plan. Source gathering and report generation are coming next; approving does not start an investigation.</p>
                    <div className="mt-4 flex flex-wrap justify-end gap-3">
                        <button type="button" onClick={() => onReview(plan, false)} className={`${buttonClass} border border-border text-foreground`}>Save changes</button>
                        <button type="submit" className={`${buttonClass} bg-primary text-white hover:bg-primary-hover`}><Icons.Check size={16} aria-hidden="true" />Approve plan</button>
                    </div>
                </div>}
            </fieldset>
            {approved && <p role="status" className="mt-6 border-t border-border pt-4 text-sm leading-6 text-primary">Your approved plan is saved. Research execution is not available yet.</p>}
        </form>
    </section>;
}

type ResearchProps = { workspace: Workspace; documents: LibraryDocument[]; documentsLoading?: boolean };

export const ResearchContent = ({ workspace, documents, documentsLoading = false, session }: ResearchProps & { session: ReturnType<typeof useResearch> }) => {
    const [question, setQuestion] = useState('');
    const [mode, setMode] = useState<SourceMode | null>(null);
    const attached = documents.filter(document => document.status === 'ready' && document.workspaceIds.includes(workspace.id));
    const sourceMode = mode ?? (attached.length ? 'combined' : 'external');
    const pendingCount = attached.filter(document => document.processingStatus !== 'ready').length;
    const [notice, setNotice] = useState('');
    const disabled = session.busy || session.loading;
    return <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-4 font-casual sm:px-2 sm:py-6">
        <header>
            <p className="text-sm text-muted">{workspace.name}</p>
            <h1 className="mt-2 font-professional text-3xl font-medium text-foreground sm:text-4xl">Deep research</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Turn a broad question into a focused investigation. Choose your sources, then review and approve a research plan.</p>
        </header>
        <section aria-labelledby="research-request-heading" className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 id="research-request-heading" className="font-professional text-xl font-medium">What would you like to investigate?</h2>
            <form onSubmit={async event => {
                event.preventDefault(); setNotice('');
                const run = await session.generate(question, sourceMode);
                if (run) setNotice('Your plan is saved. Review the steps below before approving.');
            }} className="mt-4">
                <fieldset disabled={disabled} className="min-w-0 space-y-4">
                    <label htmlFor="research-question" className="block text-xs font-medium">Research question</label>
                    <textarea id="research-question" required maxLength={4000} rows={3} value={question} onChange={event => setQuestion(event.target.value)} placeholder="For example: Compare approaches to evaluating document retrieval and propose an evaluation plan." className={`${inputClass} resize-y`} />
                    <fieldset>
                        <legend className="mb-3 text-xs font-medium">Source scope</legend>
                        <div className="grid gap-3 md:grid-cols-3">{modes.map(item => <label key={item.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${sourceMode === item.id ? 'border-primary/40 bg-highlight/25' : 'border-border'}`}>
                            <input type="radio" name="source-mode" value={item.id} checked={sourceMode === item.id} onChange={() => setMode(item.id)} className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-accent-hover" />
                            <span className="min-w-0"><span className="block text-sm font-medium">{item.label}</span><span className="mt-1 block text-xs leading-5 text-muted">{item.description}</span></span>
                        </label>)}</div>
                    </fieldset>
                    {sourceMode !== 'external' && <p className="text-xs leading-5 text-muted">{documentsLoading ? 'Loading workspace documents…' : `${attached.length} workspace ${attached.length === 1 ? 'document' : 'documents'} will be selected.`} {pendingCount > 0 ? `${pendingCount} ${pendingCount === 1 ? 'is' : 'are'} not ready yet. You can plan now, but approval waits until processing finishes.` : ''}{!documentsLoading && attached.length === 0 ? ' Attach a document or choose external sources.' : ''}</p>}
                    <p className="max-w-3xl text-xs leading-5 text-muted">Generating a plan uses AI, but does not search the web or read your document contents. Private document text is not included in planning or external search queries.</p>
                    <div className="flex justify-end"><button type="submit" disabled={!question.trim() || (sourceMode !== 'external' && (documentsLoading || attached.length === 0))} className={`${buttonClass} bg-primary text-white hover:bg-primary-hover`}>
                        {session.busy ? <Icons.LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Icons.Compass size={17} aria-hidden="true" />}Generate plan
                    </button></div>
                </fieldset>
            </form>
        </section>
        {session.error && <div role="alert" className="rounded-lg border border-error/20 bg-error-subtle p-4 text-sm text-error"><p>{session.error}</p><button type="button" disabled={session.busy} onClick={() => void session.reload()} className="mt-2 min-h-9 cursor-pointer underline underline-offset-4 disabled:opacity-40">Reload saved plans</button></div>}
        {session.busy && <p role="status" className="flex items-center gap-2 text-sm text-muted"><Icons.LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Preparing or saving your research plan…</p>}
        {notice && !session.busy && !session.error && <p role="status" className="text-sm text-primary">{notice}</p>}
        <div className="grid min-w-0 gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <aside aria-label="Saved research plans" className="min-w-0">
                <h2 className="font-professional text-xl font-medium">Saved plans</h2>
                <p className="mt-2 text-xs leading-5 text-muted">The latest 50 plans for this workspace.</p>
                {session.loading ? <p role="status" className="mt-4 text-sm text-muted">Loading plans…</p> : session.runs.length === 0 ? <p className="mt-4 text-sm leading-6 text-muted">Your research plans will appear here after you generate one.</p> : <ul className="mt-4 space-y-2">{session.runs.map(run => <li key={run.id}>
                    <button type="button" disabled={disabled} onClick={() => { setNotice(''); void session.select(run.id); }} aria-current={session.selected?.id === run.id ? 'true' : undefined}
                        className={`w-full cursor-pointer rounded-lg border p-3 text-left disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover ${session.selected?.id === run.id ? 'border-primary/25 bg-highlight/40' : 'border-transparent hover:bg-background-secondary'}`}>
                        <span className="block truncate text-sm font-medium" title={run.plan.title}>{run.plan.title}</span>
                        <span className="mt-1 block text-xs text-muted">{modeLabel(run.source_mode)} · {run.status === 'approved' ? 'Approved' : 'Awaiting approval'}</span>
                        <time dateTime={run.updated_at} className="mt-1 block text-xs text-muted">{new Date(run.updated_at).toLocaleDateString()}</time>
                    </button>
                </li>)}</ul>}
            </aside>
            {session.selected ? <PlanEditor key={`${session.selected.id}:${session.selected.revision}`} run={session.selected} busy={session.busy} onReview={async (plan, approve) => {
                setNotice(''); const run = await session.review(session.selected!, plan, approve);
                if (run) setNotice(approve ? 'Plan approved and saved.' : 'Plan changes saved.');
            }} /> : <section className="flex min-h-64 flex-col justify-center border-t border-border py-10 lg:px-6">
                <h2 className="font-professional text-2xl font-medium">A clear plan before the investigation</h2>
                <p className="mt-3 max-w-lg text-sm leading-6 text-muted">Generate a plan above or reopen a saved one. Review the objective, subquestions, evidence-gathering approach, and proposed report structure before approving.</p>
                <p className="mt-4 max-w-lg text-xs leading-5 text-muted">This milestone covers planning and approval. External source gathering and report generation will follow.</p>
            </section>}
        </div>
    </div>;
};

const Research = (props: ResearchProps) => {
    const session = useResearch(props.workspace.id);
    return <ResearchContent {...props} session={session} />;
};

export default Research;
