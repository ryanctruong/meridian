import * as Icons from '../../../util/icons';
import type { WorkspaceDocument } from '../../../hooks/useDocuments';
import { fileExtension, formatSize, downloadDocument } from '../../../util/documents';
import { iconButtonClass } from './styles';

type DocumentRowProps = {
    document: WorkspaceDocument;
    onRequestDelete: (document: WorkspaceDocument) => void;
};

const DocumentRow = ({ document, onRequestDelete }: DocumentRowProps) => (
    <li className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
        <div className="rounded-lg bg-highlight/60 p-2.5 text-accent-hover"><Icons.FileText size={20} aria-hidden="true" /></div>
        <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground" title={document.file.name}>{document.file.name}</p>
            <p className="mt-1 text-xs text-muted">{fileExtension(document.file.name).toUpperCase()} · {formatSize(document.file.size)}<span className="hidden sm:inline"> · Added {new Date(document.addedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></p>
        </div>
        <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={() => downloadDocument(document.file)} aria-label={`Download ${document.file.name}`} title="Download" className={iconButtonClass}><Icons.Download size={17} aria-hidden="true" /></button>
            <button type="button" onClick={() => onRequestDelete(document)} aria-label={`Delete ${document.file.name}`} title="Delete" className={`${iconButtonClass} hover:bg-error-subtle hover:text-error`}><Icons.Trash2 size={17} aria-hidden="true" /></button>
        </div>
    </li>
);

export default DocumentRow;
