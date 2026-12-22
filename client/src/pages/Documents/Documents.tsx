import { useRef, useState } from 'react';
import * as Icons from '../../util/icons';
import type { Workspace } from '../../hooks/useWorkspaces';
import type { WorkspaceDocument } from '../../hooks/useDocuments';
import DocumentUpload from './components/DocumentUpload';
import DocumentLibrary from './components/DocumentLibrary';
import DeleteDocumentDialog from './components/DeleteDocumentDialog';

type DocumentsProps = {
    workspace: Workspace;
    documents: WorkspaceDocument[];
    onAddDocuments: (files: File[]) => void;
    onDeleteDocument: (id: string) => void;
};

const Documents = ({ workspace, documents, onAddDocuments, onDeleteDocument }: DocumentsProps) => {
    const deleteDialog = useRef<HTMLDialogElement>(null);
    const [pendingDelete, setPendingDelete] = useState<WorkspaceDocument | null>(null);

    return (
        <div className="flex h-[calc(100dvh-2rem)] min-h-0 w-full justify-center overflow-hidden">
            <div className="flex h-full min-h-0 w-full min-w-0 max-w-5xl flex-col gap-3 font-casual">
                <header className="flex shrink-0 flex-col gap-2 border-b border-border pb-3">
                    <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
                        <Icons.Layers size={16} className="shrink-0 text-accent-hover" aria-hidden="true" />
                        <span className="truncate">{workspace.name}</span>
                    </div>
                    <h1 className="font-professional text-3xl leading-tight font-medium text-foreground md:text-4xl">Documents</h1>
                    <p className="hidden max-w-lg text-sm leading-relaxed text-muted sm:block">Keep your papers, notes, and reference material together.</p>
                </header>

                <DocumentUpload documents={documents} onAddDocuments={onAddDocuments} />
                <DocumentLibrary documents={documents} onRequestDelete={document => {
                    setPendingDelete(document);
                    deleteDialog.current?.showModal();
                }} />
            </div>
            <DeleteDocumentDialog
                dialogRef={deleteDialog}
                document={pendingDelete}
                onClose={() => setPendingDelete(null)}
                onDeleteDocument={onDeleteDocument}
            />
        </div>
    );
};

export default Documents;
