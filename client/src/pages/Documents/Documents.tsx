import { useRef, useState } from 'react';
import * as Icons from '../../util/icons';
import BlueButton from '../../components/BlueButton/BlueButton';
import WhiteBox from '../../components/WhiteBox/WhiteBox';
import type { Workspace } from '../../hooks/useWorkspaces';
import type { DocumentSession, LibraryDocument, UploadSummary } from '../../hooks/useDocuments';
import DocumentUpload from './components/DocumentUpload';
import DocumentLibrary, { type DocumentScope } from './components/DocumentLibrary';
import DeleteDocumentDialog from './components/DeleteDocumentDialog';

type DocumentsProps = { workspace?: Workspace; session: DocumentSession };
type Notice = { text: string; error?: boolean; undo?: () => Promise<void> };

const Documents = ({ workspace, session }: DocumentsProps) => {
    const uploadDialog = useRef<HTMLDialogElement>(null);
    const deleteDialog = useRef<HTMLDialogElement>(null);
    const batchRunning = useRef(false);
    const [scope, setScope] = useState<DocumentScope>('library');
    const [pendingDelete, setPendingDelete] = useState<LibraryDocument | null>(null);
    const [notice, setNotice] = useState<Notice | null>(null);
    const [batchBusy, setBatchBusy] = useState(false);
    const [undoing, setUndoing] = useState(false);
    const [uploadVersion, setUploadVersion] = useState(0);
    const attached = session.documents.filter(document => workspace && document.workspaceIds.includes(workspace.id));
    const available = session.documents.filter(document => document.status === 'ready' && workspace && !document.workspaceIds.includes(workspace.id));
    const visible = scope === 'workspace' ? attached : scope === 'available' ? available : session.documents;
    const busy = session.busy || batchBusy || undoing;
    const canUpload = !busy && !session.loading && !session.error;
    const openUpload = () => { if (canUpload) uploadDialog.current?.showModal(); };

    const attach = async (document: LibraryDocument) => {
        if (!workspace) return;
        await session.attachDocument(workspace.id, document.id);
        setNotice({ text: `“${document.name}” attached to ${workspace.name}.`, undo: () => session.detachDocument(workspace.id, document.id) });
    };
    const detach = async (document: LibraryDocument) => {
        if (!workspace) return;
        await session.detachDocument(workspace.id, document.id);
        setNotice({ text: `“${document.name}” removed from ${workspace.name}. The file is still in your library.`, undo: () => session.attachDocument(workspace.id, document.id) });
    };
    const bulkAction = async (action: 'attach' | 'detach', documents: LibraryDocument[]) => {
        if (!workspace || !documents.length || batchRunning.current) return;
        batchRunning.current = true; setBatchBusy(true); setNotice(null);
        let completed = 0;
        try {
            for (const document of documents) {
                if (action === 'attach') await session.attachDocument(workspace.id, document.id);
                else await session.detachDocument(workspace.id, document.id);
                completed++;
            }
            setNotice({ text: `${completed} ${completed === 1 ? 'document' : 'documents'} ${action === 'attach' ? 'attached to' : 'removed from'} ${workspace.name}.${action === 'detach' ? ' Files remain in your library.' : ''}` });
        } catch (cause) {
            setNotice({ error: true, text: `${completed} of ${documents.length} updated. ${cause instanceof Error ? cause.message : 'Please try again.'}` });
            throw cause;
        } finally { batchRunning.current = false; setBatchBusy(false); }
    };
    const uploaded = (result: UploadSummary, attaching: boolean) => {
        const parts = [];
        if (result.uploaded) parts.push(`${result.uploaded} ${result.uploaded === 1 ? 'document uploaded' : 'documents uploaded'}`);
        if (result.reused) parts.push(`${result.reused} ${result.reused === 1 ? 'existing file reused' : 'existing files reused'}`);
        setNotice({ text: `${parts.join('; ')}.${attaching && workspace ? ` Attached to ${workspace.name}.` : ' Saved in your library.'}` });
        setScope(attaching ? 'workspace' : 'library');
        setUploadVersion(current => current + 1);
    };
    const undo = async () => {
        if (!notice?.undo || busy) return;
        setUndoing(true);
        try { await notice.undo(); setNotice({ text: 'Change undone.' }); }
        catch (cause) { setNotice({ text: cause instanceof Error ? cause.message : 'Unable to undo this change.', error: true }); }
        finally { setUndoing(false); }
    };
    const views: { id: DocumentScope; label: string; compactLabel: string; count: number }[] = [
        { id: 'library', label: 'All documents', compactLabel: 'All files', count: session.documents.length },
        ...(workspace ? [{ id: 'workspace' as const, label: 'This workspace', compactLabel: 'Workspace', count: attached.length }, { id: 'available' as const, label: 'Available to attach', compactLabel: 'To attach', count: available.length }] : []),
    ];

    return (
        <div className="mx-auto flex min-h-[calc(100dvh-2rem)] w-full max-w-7xl flex-col gap-5 py-3 font-casual sm:gap-6 sm:px-2 sm:py-5 lg:px-5">
            <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="font-professional text-3xl leading-tight font-medium text-foreground sm:text-4xl">Documents</h1>
                    <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">Manage your library and choose what each workspace uses.</p>
                </div>
                <BlueButton disabled={!canUpload} onClick={openUpload} className="w-full shrink-0 justify-center gap-2.5 px-4 sm:w-auto">
                    <Icons.Upload size={17} aria-hidden="true" />Upload documents
                </BlueButton>
            </header>
            {session.documents.some(document => document.status === 'ready' && ['pending', 'processing'].includes(document.processingStatus)) && <p role="status" className="text-xs leading-relaxed text-muted">Uploaded documents become ready for chat after processing. Status updates automatically. Keep the local document worker running while testing uploads.</p>}

            {workspace && <section aria-label="Current workspace" className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-accent/15 bg-highlight/25 px-4 py-3.5 sm:gap-4 sm:px-5">
                <span className="shrink-0 rounded-lg border border-accent/15 bg-surface p-2.5 text-primary"><Icons.Folder size={20} strokeWidth={1.5} aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted">Current workspace</p>
                    <h2 className="mt-0.5 truncate text-sm font-semibold text-foreground" title={workspace.name}>{workspace.name}</h2>
                    <p className="mt-1 text-xs text-muted sm:hidden">{session.loading || session.error ? '—' : attached.length} {attached.length === 1 ? 'document attached' : 'documents attached'}</p>
                </div>
                <p className="hidden text-sm text-muted sm:block">{session.loading || session.error ? '—' : attached.length} {attached.length === 1 ? 'document attached' : 'documents attached'}</p>
            </section>}

            {notice && <div role={notice.error ? 'alert' : 'status'} className={`flex items-start gap-2 rounded-xl border px-4 py-2.5 text-sm ${notice.error ? 'border-error/20 bg-error-subtle text-error' : 'border-primary/15 bg-highlight/30 text-primary'}`}>
                {!notice.error && <Icons.Check size={17} className="mt-1 shrink-0" aria-hidden="true" />}
                <p className="min-w-0 flex-1 py-0.5 leading-relaxed wrap-break-word">{notice.text}</p>
                {notice.undo && <button type="button" disabled={busy} onClick={() => void undo()} className="min-h-8 shrink-0 cursor-pointer rounded px-2 font-medium underline underline-offset-4 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">{undoing ? 'Undoing…' : 'Undo'}</button>}
                <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notification" className="flex min-h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center rounded hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-accent-hover"><Icons.X size={15} aria-hidden="true" /></button>
            </div>}

            <WhiteBox padding="none" className="min-w-0">
                {session.updateError && <p role="status" className="px-5 py-3 text-sm text-muted">{session.updateError}</p>}
                <div role="group" aria-label="Document view" className="flex gap-1 overflow-x-auto border-b border-border px-3 sm:gap-4 sm:px-5">
                    {views.map(view => <button key={view.id} type="button" aria-label={`${view.label} (${session.loading || session.error ? 'loading' : view.count})`} aria-pressed={scope === view.id} onClick={() => setScope(view.id)}
                        className={`flex min-h-14 shrink-0 cursor-pointer items-center gap-2 border-b-2 px-2 py-3 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent-hover ${scope === view.id ? 'border-primary font-medium text-primary' : 'border-transparent text-muted hover:text-foreground'}`}>
                        <span className="hidden sm:inline">{view.label}</span><span className="sm:hidden">{view.compactLabel}</span><span className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${scope === view.id ? 'bg-highlight/70 text-primary' : 'bg-background-secondary/60 text-muted'}`}>{session.loading || session.error ? '—' : view.count}</span>
                    </button>)}
                </div>
                {session.loading ? <div role="status" className="flex min-h-72 flex-col items-center justify-center gap-3 p-8 text-sm text-muted">
                    <Icons.LoaderCircle size={24} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Loading your document library…
                </div> : session.error ? <div role="alert" className="flex min-h-72 flex-col items-center justify-center gap-3 p-6 text-center">
                    <Icons.FileText size={28} className="text-muted" aria-hidden="true" /><h2 className="font-professional text-xl text-foreground">Your library couldn't be loaded</h2>
                    <p className="max-w-md text-sm text-muted">{session.error}</p>
                    <button type="button" onClick={session.retry} className="min-h-11 cursor-pointer rounded-lg bg-primary px-4 text-sm text-white focus-visible:outline-2 focus-visible:outline-accent-hover">Try again</button>
                </div> : <DocumentLibrary key={`${scope}:${uploadVersion}`} documents={visible} scope={scope} busy={busy} workspaceId={workspace?.id} workspaceName={workspace?.name}
                    onAttach={attach} onDetach={detach} onDownload={session.download} onBulkAction={bulkAction} onUpload={openUpload} onShowLibrary={() => setScope('library')}
                    onRetryProcessing={document => session.retryProcessing(document.id)}
                    onRequestDelete={document => { setPendingDelete(document); deleteDialog.current?.showModal(); }} />}
            </WhiteBox>
            <p className="px-1 text-xs leading-relaxed text-muted"><Icons.Paperclip size={13} className="mr-1 inline-block align-text-bottom" aria-hidden="true" />Attaching a document adds it to a workspace. Removing it keeps the original in your library.</p>

            <DocumentUpload dialogRef={uploadDialog} disabled={busy} workspace={workspace} onAddDocuments={session.addDocuments} onUploaded={uploaded} />
            <DeleteDocumentDialog dialogRef={deleteDialog} document={pendingDelete} mode="delete" onClose={() => setPendingDelete(null)}
                onConfirm={async id => {
                    await session.deleteDocument(id);
                    setNotice({ text: `“${pendingDelete?.name}” deleted from your library and its workspaces.` });
                }} />
        </div>
    );
};

export default Documents;
