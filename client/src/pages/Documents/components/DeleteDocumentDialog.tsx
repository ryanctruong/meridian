import type { RefObject } from 'react';
import type { WorkspaceDocument } from '../../../hooks/useDocuments';
import { controlClass } from './styles';

type DeleteDocumentDialogProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    document: WorkspaceDocument | null;
    onClose: () => void;
    onDeleteDocument: (id: string) => void;
};

const DeleteDocumentDialog = ({ dialogRef, document, onClose, onDeleteDocument }: DeleteDocumentDialogProps) => (
    <dialog ref={dialogRef} aria-labelledby="delete-heading" onClose={onClose} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-surface p-6 text-foreground backdrop:bg-foreground/40">
        <h2 id="delete-heading" className="font-professional text-xl font-medium">Delete document?</h2>
        <p className="mt-3 wrap-break-word font-casual text-sm leading-relaxed text-muted">Remove “{document?.file.name}” from this workspace? Your original file will stay on your device.</p>
        <div className="mt-6 flex justify-end gap-3 font-casual">
            <button type="button" autoFocus onClick={() => dialogRef.current?.close()} className={`${controlClass} cursor-pointer`}>Cancel</button>
            <button type="button" onClick={() => {
                if (document) onDeleteDocument(document.id);
                dialogRef.current?.close();
            }} className="min-h-11 cursor-pointer rounded-lg bg-error px-4 text-sm text-white hover:bg-error/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error">Delete document</button>
        </div>
    </dialog>
);

export default DeleteDocumentDialog;
