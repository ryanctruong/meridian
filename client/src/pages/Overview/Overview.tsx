import { Link, useNavigate } from 'react-router';
import * as Icons from '../../util/icons';
import BlueButton from '../../components/BlueButton/BlueButton';
import WhiteBox from '../../components/WhiteBox/WhiteBox';
import type { Workspace } from '../../hooks/useWorkspaces';
import type { LibraryDocument } from '../../hooks/useDocuments';

const features = [
    {
        title: 'Start a conversation',
        description: 'Ask questions across your sources and explore the ideas that connect them.',
        Icon: Icons.MessageCircle,
        to: '/chat',
    },
    {
        title: 'Add documents',
        description: 'Bring papers, notes, and reference material together in one place.',
        Icon: Icons.FileText,
        to: '/documents',
    },
    {
        title: 'Run deep research',
        description: 'Follow a question through to a report grounded in your sources.',
        Icon: Icons.Compass,
        to: '/research',
    },
];

type OverviewProps = {
    workspace: Workspace;
    workspaces: Workspace[];
    onSelectWorkspace: (id: string) => void;
    documents: LibraryDocument[];
};

const Overview = ({ workspace, workspaces, onSelectWorkspace, documents }: OverviewProps) => {
    const navigate = useNavigate();

    return (
    <div className="flex min-h-[calc(100dvh-2rem)] w-full items-center justify-center py-4">
        <div className="flex w-full min-w-0 max-w-5xl flex-col gap-4">
            <header className="flex flex-col gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-2 font-casual text-sm text-muted">
                    <Icons.Layers size={16} className="text-accent-hover" aria-hidden="true" />
                    <p>Your research hub</p>
                </div>
                <h1 className="wrap-break-word font-professional text-3xl leading-tight font-medium text-foreground md:text-4xl">
                    {workspace.name}
                </h1>
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    <p className="max-w-lg font-casual text-sm leading-relaxed text-muted">
                        Your workspace is ready. Add a document to start asking questions about your sources.
                    </p>
                    <BlueButton onClick={() => navigate('/documents')} className="w-full shrink-0 justify-center sm:w-auto">
                        <Icons.Upload size={16} className="shrink-0" aria-hidden="true" />
                        Add Documents
                    </BlueButton>
                </div>
            </header>

            <section aria-label="Workspace features" className="flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {features.map(({ title, description, Icon, to }) => (
                        <Link key={title} to={to} className="group min-w-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover">
                        <WhiteBox as="article" className="flex h-full flex-col items-start gap-3 transition-colors group-hover:border-accent-hover">
                            <div className="flex w-full items-center justify-between gap-2">
                            <div className="rounded-lg bg-highlight p-2 text-accent-hover">
                                <Icon size={18} aria-hidden="true" />
                            </div>
                            <Icons.MoveRight size={16} className="text-muted group-hover:text-primary" aria-hidden="true" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <h3 className="font-professional text-lg leading-snug font-medium text-foreground">{title}</h3>
                                <p className="font-casual text-sm leading-relaxed text-muted">{description}</p>
                            </div>
                        </WhiteBox>
                        </Link>
                    ))}
                </div>
            </section>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <WhiteBox as="section" aria-labelledby="recent-conversations">
                    <h2 id="recent-conversations" className="font-professional text-lg font-medium text-foreground">Recent conversations</h2>
                    <p className="mt-2 font-casual text-sm leading-relaxed text-muted">No conversations in this workspace yet.</p>
                </WhiteBox>
                <WhiteBox as="section" aria-labelledby="recent-documents">
                    <h2 id="recent-documents" className="font-professional text-lg font-medium text-foreground">Recent documents</h2>
                    {documents.length ? <ul className="mt-2 space-y-2 font-casual text-sm">
                        {documents.slice(0, 3).map(document => <li key={document.id}><Link to="/documents" className="block truncate text-primary underline underline-offset-4" title={document.name}>{document.name}</Link></li>)}
                    </ul> : <p className="mt-2 font-casual text-sm leading-relaxed text-muted">No documents in this workspace yet.</p>}
                </WhiteBox>
            </div>
            <WhiteBox as="section" aria-labelledby="your-workspaces">
                <h2 id="your-workspaces" className="font-professional text-lg font-medium text-foreground">Your workspaces</h2>
                <ul className="mt-3 grid max-h-36 grid-cols-1 gap-2 overflow-y-auto p-1 sm:grid-cols-2 lg:grid-cols-3">
                    {workspaces.map(item => (
                        <li key={item.id} className="min-w-0">
                            <button
                                type="button"
                                onClick={() => onSelectWorkspace(item.id)}
                                aria-pressed={item.id === workspace.id}
                                className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left font-casual text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover ${item.id === workspace.id
                                    ? 'border-accent/30 bg-highlight/60 text-primary'
                                    : 'border-border text-foreground hover:bg-background-secondary'}`}
                            >
                                <Icons.Layers size={16} className="shrink-0" aria-hidden="true" />
                                <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
                                {item.id === workspace.id && <Icons.Check size={16} className="shrink-0" aria-hidden="true" />}
                            </button>
                        </li>
                    ))}
                </ul>
            </WhiteBox>
        </div>
    </div>
    );
};

export default Overview;
