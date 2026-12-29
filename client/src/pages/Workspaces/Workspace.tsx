import { useRef, useState } from 'react';
import type { Workspace as WorkspaceItem } from '../../hooks/useWorkspaces';
import type { LibraryDocument } from '../../hooks/useDocuments';
import WorkspaceHeader from './components/WorkspaceHeader';
import WorkspaceCard from './components/WorkspaceCard';
import WorkspaceActionDialog, { type WorkspaceAction } from './components/WorkspaceActionDialog';
import { useNavigate } from 'react-router';

type WorkspaceProps = {
    workspaces: WorkspaceItem[];
    documents: LibraryDocument[];
    onCreateWorkspace: () => void;
    onSelectWorkspace: (id: string) => void;
    onRenameWorkspace: (id: string, name: string) => Promise<void>;
    onDeleteWorkspace: (id: string) => Promise<void>;
};

const Workspace = ({ workspaces, documents, onCreateWorkspace, onSelectWorkspace, onRenameWorkspace, onDeleteWorkspace }: WorkspaceProps) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const [action, setAction] = useState<WorkspaceAction | null>(null);
    const openAction = (type: 'rename' | 'delete', workspace: WorkspaceItem) => {
        setAction({ type, workspace });
        dialog.current?.showModal();
    };
    const navigate = useNavigate();
    return (
        <div className="flex min-h-[calc(100dvh-2rem)] w-full items-start justify-center py-4">
            <div className="flex w-full min-w-0 max-w-5xl flex-col gap-4">
                <WorkspaceHeader onCreateWorkspace={onCreateWorkspace} />
                <section aria-label="Your workspaces" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {workspaces.map(workspace => (
                        <WorkspaceCard
                            key={workspace.id}
                            workspace={workspace}
                            documentCount={documents.filter(document => document.status === 'ready' && document.workspaceIds.includes(workspace.id)).length}
                            onOpen={() => { onSelectWorkspace(workspace.id); navigate('/'); }}
                            onRename={() => openAction('rename', workspace)}
                            onDelete={() => openAction('delete', workspace)}
                        />
                    ))}
                </section>
                <WorkspaceActionDialog
                    dialogRef={dialog}
                    action={action}
                    onRenameWorkspace={onRenameWorkspace}
                    onDeleteWorkspace={onDeleteWorkspace}
                />
            </div>
        </div>
    );
};

export default Workspace;
