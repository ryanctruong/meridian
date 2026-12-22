import * as Icons from '../../util/icons';
import BlueButton from '../../components/BlueButton/BlueButton';
import type { Workspace } from '../../hooks/useWorkspaces';

const features = [
    {
        title: 'Start a conversation',
        description: 'Ask questions across your sources and explore the ideas that connect them.',
        Icon: Icons.MessageCircle,
    },
    {
        title: 'Add documents',
        description: 'Bring papers, notes, and reference material together in one place.',
        Icon: Icons.FileText,
    },
    {
        title: 'Run deep research',
        description: 'Follow a question through to a report grounded in your sources.',
        Icon: Icons.Compass,
    },
];

const Overview = ({ workspace }: { workspace: Workspace }) => (
    <div className="flex min-h-[calc(100dvh-2rem)] w-full items-center justify-center py-8 lg:py-12">
        <div className="flex w-full min-w-0 max-w-4xl flex-col gap-8 lg:gap-10">
            <header className="flex flex-col gap-6 border-b border-border pb-8">
                <div className="flex items-center gap-2 font-casual text-sm text-muted">
                    <Icons.Layers size={16} className="text-accent-hover" aria-hidden="true" />
                    <p>Your research hub</p>
                </div>
                <h1 className="wrap-break-word font-professional text-3xl leading-tight font-medium text-foreground md:text-4xl lg:text-5xl">
                    {workspace.name}
                </h1>
                <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
                    <p className="max-w-lg font-casual text-base leading-relaxed text-muted">
                        Your workspace is ready. Add a document to start asking questions about your sources.
                    </p>
                    <BlueButton className="w-full shrink-0 justify-center sm:w-auto">
                        <Icons.Upload size={16} className="shrink-0" aria-hidden="true" />
                        Add Documents
                    </BlueButton>
                </div>
            </header>

            <section aria-labelledby="workspace-features" className="flex flex-col gap-4">
                <h2 id="workspace-features" className="font-casual text-sm font-medium text-foreground">Make this workspace your own</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {features.map(({ title, description, Icon }) => (
                        <article key={title} className="flex min-w-0 flex-col items-start gap-5 rounded-xl border border-border bg-surface p-5 lg:p-6">
                            <div className="rounded-lg bg-highlight p-2.5 text-accent-hover">
                                <Icon size={20} aria-hidden="true" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <h3 className="font-professional text-lg leading-snug font-medium text-foreground">{title}</h3>
                                <p className="font-casual text-sm leading-relaxed text-muted">{description}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </section>
        </div>
    </div>
);

export default Overview;
