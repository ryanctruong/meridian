import { useState } from 'react';
import * as Icons from '../../../util/icons';
import type { LibraryDocument } from '../../../hooks/useDocuments';
import { fileExtension, formatSize } from '../../../util/documents';
import { iconButtonClass } from './styles';

export type DocumentRowActions = {
    busy: boolean;
    workspaceId?: string;
    view: 'workspace' | 'library';
    onAttach: (document: LibraryDocument) => Promise<void>;
    onDownload: (document: LibraryDocument) => Promise<void>;
    onRequestRemove: (document: LibraryDocument, mode: 'detach' | 'delete') => void;
};

type DocumentRowProps = DocumentRowActions & { document: LibraryDocument };

const DocumentRow = ({ document, busy, workspaceId, view, onAttach, onDownload, onRequestRemove }: DocumentRowProps) => {
    const [error, setError] = useState('');
    const [downloading, setDownloading] = useState(false);
    const attached = !!workspaceId && document.workspaceIds.includes(workspaceId);
    const available = document.status === 'ready';
    const attach = async () => {
        setError('');
        try { await onAttach(document); }
        catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to attach document.'); }
    };
    const download = async () => {
        setError(''); setDownloading(true);
        try { await onDownload(document); }
        catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to download document.'); }
        finally { setDownloading(false); }
    };
    return (
        <li className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
            <div className="rounded-lg bg-highlight/60 p-2.5 text-accent-hover"><Icons.FileText size={20} aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground" title={document.name}>{document.name}</p>
                <p className="mt-1 text-xs text-muted">{fileExtension(document.name).toUpperCase()} · {formatSize(document.sizeBytes)} · {available ? `${document.workspaceIds.length} ${document.workspaceIds.length === 1 ? 'workspace' : 'workspaces'}` : 'Deletion pending'}</p>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-1">
                {view === 'library' && workspaceId && <button type="button" disabled={busy || attached || !available} onClick={() => void attach()}
                    className="min-h-11 cursor-pointer rounded-lg px-3 text-sm text-primary hover:bg-highlight disabled:cursor-default disabled:text-muted focus-visible:outline-2 focus-visible:outline-accent-hover"
                    aria-label={attached ? `${document.name} is attached to this workspace` : `Attach ${document.name} to this workspace`}>
                    {attached ? 'Attached' : 'Attach'}
                </button>}
                <button type="button" disabled={!available || downloading} onClick={() => void download()} aria-label={`Download ${document.name}`} title={downloading ? 'Downloading…' : 'Download'} className={`${iconButtonClass} disabled:cursor-wait disabled:opacity-40`}><Icons.Download size={17} aria-hidden="true" /></button>
                <button type="button" disabled={busy} onClick={() => onRequestRemove(document, view === 'workspace' ? 'detach' : 'delete')}
                    aria-label={`${view === 'workspace' ? 'Remove' : 'Delete'} ${document.name}${view === 'workspace' ? ' from workspace' : ' from library'}`}
                    title={view === 'workspace' ? 'Remove from workspace' : 'Delete from library'}
                    className={`${iconButtonClass} hover:bg-error-subtle hover:text-error disabled:opacity-40`}>
                    {view === 'workspace' ? <Icons.X size={17} aria-hidden="true" /> : <Icons.Trash2 size={17} aria-hidden="true" />}
                </button>
            </div>
            {error && <p role="alert" className="w-full text-sm text-error">{error}</p>}
        </li>
    );
};

export default DocumentRow;
