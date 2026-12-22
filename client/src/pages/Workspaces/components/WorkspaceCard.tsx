import WhiteBox from '../../../components/WhiteBox/WhiteBox';
import * as Icons from '../../../util/icons';
import type { Workspace } from '../../../hooks/useWorkspaces';

type WorkspaceCardProps = {
    workspace: Workspace;
    documentCount: number;
    onOpen: () => void;
    onRename: () => void;
    onDelete: () => void;
};

const WorkspaceCard = ({ workspace, documentCount, onOpen, onRename, onDelete }: WorkspaceCardProps) => (
    <WhiteBox as="article" padding="none" className="flex flex-col overflow-hidden">
        <button
            type="button"
            onClick={onOpen}
            aria-label={`Open ${workspace.name}`}
            className="flex flex-1 cursor-pointer flex-col items-start gap-5 p-5 text-left hover:bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-hover"
        >
            <span className="rounded-lg bg-highlight p-3 text-accent-hover">
                <Icons.Folder size={24} strokeWidth={1.6} aria-hidden="true" />
            </span>
            <div className="flex w-full min-w-0 flex-col gap-3">
                <h2 className="wrap-break-word font-professional text-xl font-medium leading-snug text-foreground">{workspace.name}</h2>
                <div className="flex flex-wrap gap-x-4 gap-y-2 font-casual text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5"><Icons.FileText size={15} aria-hidden="true" />{documentCount} {documentCount === 1 ? 'document' : 'documents'}</span>
                    <span className="inline-flex items-center gap-1.5"><Icons.MessageCircle size={15} aria-hidden="true" />0 chats</span>
                </div>
            </div>
        </button>
        <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2 font-casual text-sm">
            <button type="button" onClick={() => onRename()} aria-label={`Rename ${workspace.name}`} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-muted hover:bg-background-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent-hover">
                <Icons.PencilSparkles size={15} aria-hidden="true" />Rename
            </button>
            <button type="button" onClick={() => onDelete()} aria-label={`Delete ${workspace.name}`} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-muted hover:bg-error-subtle hover:text-error focus-visible:outline-2 focus-visible:outline-error">
                <Icons.Trash2 size={15} aria-hidden="true" />Delete
            </button>
        </div>
    </WhiteBox>
);

export default WorkspaceCard;
