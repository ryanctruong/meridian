import { useRef, useState } from 'react';
import * as Icons from '../../util/icons';
import type { Workspace } from '../../hooks/useWorkspaces';
import type { DocumentSession, LibraryDocument } from '../../hooks/useDocuments';
import DocumentUpload from './components/DocumentUpload';
import DocumentLibrary from './components/DocumentLibrary';
import DeleteDocumentDialog from './components/DeleteDocumentDialog';

type DocumentsProps = { workspace?: Workspace; session: DocumentSession };

const Documents = ({ workspace, session }: DocumentsProps) => {
    const deleteDialog = useRef<HTMLDialogElement>(null);
    const [view, setView] = useState<'workspace' | 'library'>(workspace ? 'workspace' : 'library');
    const [removal, setRemoval] = useState<{ document: LibraryDocument; mode: 'detach' | 'delete' } | null>(null);
    const attached = session.documents.filter(document => workspace && document.workspaceIds.includes(workspace.id));
    const visible = view === 'workspace' ? attached : session.documents;
    return (
        <div className="flex h-[calc(100dvh-2rem)] min-h-0 w-full justify-center overflow-hidden">
            <div className="flex h-full min-h-0 w-full min-w-0 max-w-5xl flex-col gap-3 font-casual">
                <header className="flex shrink-0 flex-col gap-2 border-b border-border pb-3">
                    <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
                        <Icons.Layers size={16} className="shrink-0 text-accent-hover" aria-hidden="true" />
                        <span className="truncate">{workspace?.name ?? 'Your library'}</span>
                    </div>
                    <h1 className="font-professional text-3xl leading-tight font-medium text-foreground md:text-4xl">Documents</h1>
                    <p className="hidden max-w-lg text-sm leading-relaxed text-muted sm:block">Upload once. Use your documents across workspaces.</p>
                </header>
                <div className="flex shrink-0 gap-2" role="group" aria-label="Document view">
                    {workspace && <button type="button" aria-pressed={view === 'workspace'} onClick={() => setView('workspace')}
                        className={`min-h-11 cursor-pointer rounded-lg px-3 text-sm focus-visible:outline-2 focus-visible:outline-accent-hover ${view === 'workspace' ? 'bg-primary text-white' : 'bg-background-secondary text-foreground'}`}>
                        This workspace ({attached.length})
                    </button>}
                    <button type="button" aria-pressed={view === 'library'} onClick={() => setView('library')}
                        className={`min-h-11 cursor-pointer rounded-lg px-3 text-sm focus-visible:outline-2 focus-visible:outline-accent-hover ${view === 'library' ? 'bg-primary text-white' : 'bg-background-secondary text-foreground'}`}>
                        All documents ({session.documents.length})
                    </button>
                </div>
                {session.loading ? <p role="status" className="p-4 text-sm text-muted">Loading your documents…</p>
                : session.error ? <div role="alert" className="rounded-xl border border-error/20 bg-error-subtle p-4 text-sm text-error">
                    <p>{session.error}</p>
                    <button type="button" onClick={session.retry} className="mt-2 min-h-11 cursor-pointer rounded-lg px-3 underline focus-visible:outline-2 focus-visible:outline-error">Try again</button>
                </div> : <>
                    <DocumentUpload disabled={session.busy} workspaceName={view === 'workspace' ? workspace?.name : undefined}
                        onAddDocuments={files => session.addDocuments(view === 'workspace' ? workspace?.id : undefined, files)} />
                    <DocumentLibrary documents={visible} busy={session.busy} workspaceId={workspace?.id} view={view}
                        onAttach={document => workspace ? session.attachDocument(workspace.id, document.id) : Promise.resolve()}
                        onDownload={session.download}
                        onRequestRemove={(document, mode) => { setRemoval({ document, mode }); deleteDialog.current?.showModal(); }} />
                </>}
            </div>
            <DeleteDocumentDialog dialogRef={deleteDialog} document={removal?.document ?? null} mode={removal?.mode ?? 'delete'}
                onClose={() => setRemoval(null)}
                onConfirm={id => removal?.mode === 'detach' && workspace ? session.detachDocument(workspace.id, id) : session.deleteDocument(id)} />
        </div>
    );
};

export default Documents;
