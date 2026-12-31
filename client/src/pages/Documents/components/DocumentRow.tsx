import { useRef, useState } from 'react';
import * as Icons from '../../../util/icons';
import type { LibraryDocument } from '../../../hooks/useDocuments';
import { fileExtension, formatSize } from '../../../util/documents';
import { checkboxClass, documentGridClass, iconButtonClass } from './styles';

export type DocumentRowActions = {
    busy: boolean;
    workspaceId?: string;
    workspaceName?: string;
    onAttach: (document: LibraryDocument) => Promise<void>;
    onDetach: (document: LibraryDocument) => Promise<void>;
    onDownload: (document: LibraryDocument) => Promise<void>;
    onRequestDelete: (document: LibraryDocument) => void;
    onRetryProcessing: (document: LibraryDocument) => Promise<void>;
};

type DocumentRowProps = DocumentRowActions & {
    document: LibraryDocument;
    selected: boolean;
    onSelect: () => void;
};

const fileColors: Record<string, string> = {
    pdf: 'border-error/15 bg-error-subtle/60 text-error',
    docx: 'border-accent/20 bg-highlight/60 text-primary',
    txt: 'border-border bg-background text-muted',
    md: 'border-border bg-background-secondary/70 text-foreground',
};

const DocumentRow = ({ document, busy, workspaceId, workspaceName, selected, onSelect, onAttach, onDetach, onDownload, onRequestDelete, onRetryProcessing }: DocumentRowProps) => {
    const menu = useRef<HTMLDetailsElement>(null);
    const [error, setError] = useState('');
    const [pending, setPending] = useState<'attach' | 'detach' | 'download' | 'retry' | null>(null);
    const attached = !!workspaceId && document.workspaceIds.includes(workspaceId);
    const available = document.status === 'ready';
    const extension = fileExtension(document.name);
    const otherCount = document.workspaceIds.filter(id => id !== workspaceId).length;
    const disabled = busy || pending !== null;

    const run = async (action: 'attach' | 'detach' | 'download' | 'retry') => {
        if (pending) return;
        setError(''); setPending(action);
        try {
            if (action === 'retry') await onRetryProcessing(document);
            else if (action === 'download') await onDownload(document);
            else if (action === 'attach') await onAttach(document);
            else await onDetach(document);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Unable to update this document. Please try again.');
        } finally { setPending(null); }
    };

    const status = !available ? <span className="text-warning">Deletion pending</span>
        : attached ? <span className="inline-flex items-center gap-1.5 font-medium text-primary"><Icons.Check size={14} aria-hidden="true" />In workspace</span>
        : <span className="text-muted">Not attached</span>;

    return (
        <li className={`${documentGridClass} items-center gap-y-3 px-4 py-4 transition-colors sm:px-5 ${selected ? 'bg-highlight/25' : 'hover:bg-background/70'}`}>
            <div className="flex min-w-0 items-center gap-3 text-left">
                <input type="checkbox" checked={selected} disabled={busy || !available} onChange={onSelect} aria-label={`Select ${document.name}`} className={checkboxClass} />
                <span aria-hidden="true" className={`flex h-11 w-10 shrink-0 items-center justify-center rounded-md border text-[10px] font-semibold ${fileColors[extension] ?? fileColors.txt}`}>{extension.toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-sm font-medium text-foreground" title={document.name}>{document.name}</p>
                        {available && document.processingStatus === 'ready' && <span title="Ready for chat" tabIndex={0}
                            className="inline-flex shrink-0 rounded text-success focus-visible:outline-2 focus-visible:outline-accent-hover">
                            <Icons.Check size={14} aria-hidden="true" /><span className="sr-only">Ready for chat</span>
                        </span>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <span>{formatSize(document.sizeBytes)}</span>
                        {otherCount > 0 && <><span aria-hidden="true">·</span><span>{workspaceId ? `${otherCount} other ${otherCount === 1 ? 'workspace' : 'workspaces'}` : `${otherCount} ${otherCount === 1 ? 'workspace' : 'workspaces'}`}</span></>}
                        {(workspaceId || !available) && <span className="inline-flex items-center gap-1 xl:hidden"><span aria-hidden="true">·</span>{status}</span>}
                    </div>
                    {available && document.processingStatus !== 'ready' && <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className={`inline-flex items-center gap-1.5 ${document.processingStatus === 'failed' ? 'text-error' : 'text-muted'}`}>
                            {document.processingStatus === 'processing' && <Icons.LoaderCircle size={12} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                            {{ pending: 'Queued', processing: 'Processing', failed: 'Processing failed' }[document.processingStatus]}
                        </span>
                        {document.processingStatus === 'failed' && <button type="button" disabled={disabled} onClick={() => void run('retry')} aria-label={`Retry processing ${document.name}`}
                            className="min-h-8 cursor-pointer rounded px-1 font-medium text-primary underline underline-offset-4 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent-hover">{pending === 'retry' ? 'Queuing…' : 'Retry processing'}</button>}
                    </div>}
                </div>
            </div>
            <div className="hidden min-w-0 text-xs xl:block" title={workspaceName}>
                {workspaceId || !available ? status : <span className="text-muted">Library only</span>}
            </div>
            <time dateTime={new Date(document.createdAt).toISOString()} className="hidden text-xs text-muted xl:block">
                {new Date(document.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </time>
            <div className="flex flex-wrap items-center justify-end gap-1">
                <details ref={menu} name="document-actions" className="relative" onBlur={event => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.open = false;
                }} onKeyDown={event => {
                    if (event.key === 'Escape') { event.preventDefault(); menu.current?.removeAttribute('open'); menu.current?.querySelector('summary')?.focus(); }
                }}>
                    <summary aria-label={`More actions for ${document.name}`} title="More actions" className={`${iconButtonClass} list-none [&::-webkit-details-marker]:hidden`}>
                        <Icons.Ellipsis size={18} aria-hidden="true" />
                    </summary>
                    <div className="absolute top-full right-0 z-30 mt-1 w-52 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
                        {workspaceId && available && <button type="button" disabled={disabled}
                            onClick={() => { menu.current?.removeAttribute('open'); void run(attached ? 'detach' : 'attach'); }}
                            aria-label={`${attached ? 'Remove' : 'Attach'} ${document.name} ${attached ? 'from' : 'to'} ${workspaceName ?? 'this workspace'}`}
                            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm text-foreground hover:bg-background-secondary disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                            {attached ? <Icons.X size={15} aria-hidden="true" /> : <Icons.Plus size={15} aria-hidden="true" />}
                            {pending === 'attach' ? 'Attaching…' : pending === 'detach' ? 'Removing…' : attached ? 'Remove from workspace' : 'Attach to workspace'}
                        </button>}
                        <button type="button" disabled={!available || pending !== null} onClick={() => { menu.current?.removeAttribute('open'); void run('download'); }}
                            aria-label={`Download ${document.name}`} className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm text-foreground hover:bg-background-secondary disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                            {pending === 'download' ? <Icons.LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Icons.Download size={15} aria-hidden="true" />}
                            {pending === 'download' ? 'Downloading…' : 'Download'}
                        </button>
                        <button type="button" disabled={busy} onClick={() => { menu.current?.removeAttribute('open'); onRequestDelete(document); }}
                            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm text-error hover:bg-error-subtle disabled:cursor-default disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-error">
                            <Icons.Trash2 size={15} aria-hidden="true" />{available ? 'Delete from library' : 'Retry deletion'}
                        </button>
                    </div>
                </details>
            </div>
            {available && document.processingStatus === 'failed' && <p className="col-span-2 pl-19 text-left text-xs text-muted xl:col-span-4">Text extraction or indexing failed. Retry processing; if it fails again, check that the file contains readable text.</p>}
            {error && <p role="alert" className="col-span-2 text-left text-sm text-error xl:col-span-4">{error}</p>}
        </li>
    );
};

export default DocumentRow;
