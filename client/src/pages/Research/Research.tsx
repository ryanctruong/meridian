import { useState } from 'react';
import BlueButton from '../../components/BlueButton/BlueButton';
import WhiteBox from '../../components/WhiteBox/WhiteBox';
import type { Workspace } from '../../hooks/useWorkspaces';
import * as Icons from '../../util/icons';

const steps = [
    'Plan the investigation',
    'Retrieve workspace sources',
    'Synthesize the evidence',
    'Compile cited report',
];

const Research = ({ workspace }: { workspace: Workspace }) => {
    const [question, setQuestion] = useState('');
    const [notice, setNotice] = useState('');

    return (
        <div className="flex min-h-[calc(100dvh-2rem)] w-full items-center justify-center py-4">
            <div className="flex w-full min-w-0 max-w-5xl flex-col gap-4">
                <header className="flex flex-col gap-3 border-b border-border pb-4">
                    <div className="flex items-center gap-2 font-casual text-sm text-muted">
                        <Icons.Layers size={16} className="text-accent-hover" aria-hidden="true" />
                        <p>{workspace.name}</p>
                    </div>
                    <h1 className="wrap-break-word font-professional text-3xl leading-tight font-medium text-foreground md:text-4xl">
                        Deep research
                    </h1>
                    <p className="max-w-lg font-casual text-sm leading-relaxed text-muted">
                        Build a traceable report from the sources in your workspace.
                    </p>
                </header>

                <form
                    className="flex flex-col gap-2 font-casual"
                    onSubmit={event => {
                        event.preventDefault();
                        if (question.trim()) setNotice('Research execution is not connected yet. Your question is ready to run once it is available.');
                    }}
                >
                    <label htmlFor="research-question" className="text-sm font-medium text-foreground">Research question</label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                            id="research-question"
                            type="text"
                            required
                            value={question}
                            onChange={event => {
                                setQuestion(event.target.value);
                                setNotice('');
                            }}
                            placeholder="Type your research question…"
                            className="min-h-12 min-w-0 flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover"
                        />
                        <BlueButton type="submit" disabled={!question.trim()} className="shrink-0 justify-center px-5">
                            <Icons.Compass size={18} aria-hidden="true" />
                            Run research
                        </BlueButton>
                    </div>
                    <p role="status" className="text-sm text-muted">{notice}</p>
                </form>

                <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
                    <WhiteBox as="section" aria-labelledby="execution-timeline" className="md:min-h-80">
                        <h2 id="execution-timeline" className="font-professional text-lg font-medium text-foreground">Execution timeline</h2>
                        <ol className="mt-6 flex flex-col font-casual text-sm text-muted">
                            {steps.map((step, index) => (
                                <li key={step} className="relative flex min-h-16 items-start gap-3 last:min-h-0">
                                    {index < steps.length - 1 && <span aria-hidden="true" className="absolute top-8 bottom-0 left-4 border-l border-border" />}
                                    <span className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-highlight font-medium text-accent-hover" aria-hidden="true">{index + 1}</span>
                                    <span className="pt-1.5 leading-5">{step}</span>
                                </li>
                            ))}
                        </ol>
                    </WhiteBox>

                    <WhiteBox as="section" aria-labelledby="research-report" className="flex min-h-64 flex-col md:min-h-80">
                        <h2 id="research-report" className="font-professional text-lg font-medium text-foreground">Research report</h2>
                        <div className="flex flex-1 items-center justify-center px-4 py-10">
                            <p className="max-w-sm text-center font-casual text-sm leading-relaxed text-muted">Run an investigation to see findings and collected sources here.</p>
                        </div>
                    </WhiteBox>
                </div>
            </div>
        </div>
    );
};

export default Research;
