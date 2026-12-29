import { useState, type RefObject } from 'react';
import type { LibraryDocument } from '../../../hooks/useDocuments';
import { controlClass } from './styles';

type DeleteDocumentDialogProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    document: LibraryDocument | null;
    mode: 'detach' | 'delete';
    onClose: () => void;
    onConfirm: (id: string) => Promise<void>;
};

const DeleteDocumentDialog = ({ dialogRef, document, mode, onClose, onConfirm }: DeleteDocumentDialogProps) => {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    return (
        <dialog ref={dialogRef} aria-labelledby="delete-heading" onCancel={event => { if (pending) event.preventDefault(); }}
            onClose={() => { setError(''); onClose(); }} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-surface p-6 text-foreground backdrop:bg-foreground/40">
            <h2 id="delete-heading" className="font-professional text-xl font-medium">{mode === 'detach' ? 'Remove from workspace?' : 'Delete from library?'}</h2>
            <p className="mt-3 wrap-break-word font-casual text-sm leading-relaxed text-muted">
                {mode === 'detach' ? `Remove “${document?.name}” from this workspace? The file will stay in your library and other workspaces.`
                    : `Permanently delete “${document?.name}” from your library?${document?.workspaceIds.length ? ` It will also be removed from ${document.workspaceIds.length === 1 ? 'its workspace' : `all ${document.workspaceIds.length} attached workspaces`}.` : ''} This cannot be undone.`}
            </p>
            {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
            <div className="mt-6 flex justify-end gap-3 font-casual">
                <button type="button" disabled={pending} autoFocus onClick={() => dialogRef.current?.close()} className={`${controlClass} cursor-pointer`}>Cancel</button>
                <button type="button" disabled={pending} onClick={async () => {
                    if (!document || pending) return;
                    setPending(true); setError('');
                    try { await onConfirm(document.id); dialogRef.current?.close(); }
                    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to save document changes.'); }
                    finally { setPending(false); }
                }} className="min-h-11 cursor-pointer rounded-lg bg-error px-4 text-sm text-white hover:bg-error/90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error">
                    {pending ? 'Saving…' : mode === 'detach' ? 'Remove attachment' : 'Delete document'}
                </button>
            </div>
        </dialog>
    );
};

export default DeleteDocumentDialog;
