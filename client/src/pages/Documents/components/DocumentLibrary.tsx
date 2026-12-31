import { useState } from 'react';
import * as Icons from '../../../util/icons';
import type { LibraryDocument } from '../../../hooks/useDocuments';
import { documentExtensions, fileExtension, formatSize } from '../../../util/documents';
import { checkboxClass, controlClass, documentGridClass } from './styles';
import DocumentRow, { type DocumentRowActions } from './DocumentRow';

export type DocumentScope = 'library' | 'workspace' | 'available';
type DocumentLibraryProps = DocumentRowActions & {
    documents: LibraryDocument[];
    scope: DocumentScope;
    onBulkAction: (action: 'attach' | 'detach', documents: LibraryDocument[]) => Promise<void>;
    onUpload: () => void;
    onShowLibrary: () => void;
};

const DocumentLibrary = ({ documents, scope, onBulkAction, onUpload, onShowLibrary, ...actions }: DocumentLibraryProps) => {
    const [query, setQuery] = useState('');
    const [fileType, setFileType] = useState('all');
    const [sort, setSort] = useState('newest');
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const filtered = documents.filter(document => document.name.toLowerCase().includes(query.trim().toLowerCase())
        && (fileType === 'all' || fileExtension(document.name) === fileType))
        .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'oldest' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt);
    const selectable = filtered.filter(document => document.status === 'ready');
    const selected = selectable.filter(document => selectedIds.has(document.id));
    const attachable = selected.filter(document => !document.workspaceIds.includes(actions.workspaceId ?? ''));
    const detachable = selected.filter(document => document.workspaceIds.includes(actions.workspaceId ?? ''));
    const allSelected = selectable.length > 0 && selected.length === selectable.length;
    const hasFilters = !!query.trim() || fileType !== 'all';

    const bulkAction = async (action: 'attach' | 'detach') => {
        try {
            await onBulkAction(action, action === 'attach' ? attachable : detachable);
            setSelectedIds(new Set());
        } catch { /* The page reports failures and keeps the selection for retry. */ }
    };

    return (
        <section aria-label="Document library" className="min-w-0">
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:px-5">
                <div className="relative min-w-0 flex-1">
                    <Icons.Search size={17} className="pointer-events-none absolute top-3.5 left-3 text-muted" aria-hidden="true" />
                    <input type="search" value={query} onChange={event => { setQuery(event.target.value); setSelectedIds(new Set()); }}
                        aria-label="Search documents by name" placeholder="Search documents by name…" className={`${controlClass} w-full bg-background/50 pl-10`} />
                </div>
                <div className="flex gap-2 sm:shrink-0">
                    <select aria-label="Filter by file type" value={fileType} onChange={event => { setFileType(event.target.value); setSelectedIds(new Set()); }} className={`${controlClass} min-w-0 flex-1 sm:w-32 sm:flex-none`}>
                        <option value="all">All file types</option>
                        {documentExtensions.map(type => <option key={type} value={type}>{type.toUpperCase()}</option>)}
                    </select>
                    <select aria-label="Sort documents" value={sort} onChange={event => setSort(event.target.value)} className={`${controlClass} min-w-0 flex-1 sm:w-36 sm:flex-none`}>
                        <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option>
                    </select>
                </div>
            </div>
            {selected.length > 0 && <div aria-label="Selected document actions" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-primary/15 bg-highlight/40 px-4 py-2 text-sm sm:px-5">
                <p className="font-medium text-primary">{selected.length} selected</p>
                {actions.workspaceId && attachable.length > 0 && <button type="button" disabled={actions.busy} onClick={() => void bulkAction('attach')}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-medium text-primary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                    <Icons.Plus size={15} aria-hidden="true" />Attach selected ({attachable.length})
                </button>}
                {actions.workspaceId && detachable.length > 0 && <button type="button" disabled={actions.busy} onClick={() => void bulkAction('detach')}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-foreground disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                    <Icons.X size={15} aria-hidden="true" />Remove selected ({detachable.length})
                </button>}
                <button type="button" disabled={actions.busy} onClick={() => setSelectedIds(new Set())} className="ml-auto min-h-11 cursor-pointer text-xs text-muted underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent-hover">Clear selection</button>
            </div>}
            <div className={`${documentGridClass} items-center border-b border-border bg-background/60 px-4 py-2 text-xs font-medium text-muted sm:px-5`}>
                <div className="flex items-center gap-3 text-left">
                    <input type="checkbox" aria-label="Select all shown documents" checked={allSelected}
                        ref={input => { if (input) input.indeterminate = selected.length > 0 && !allSelected; }}
                        disabled={actions.busy || !selectable.length}
                        onChange={event => setSelectedIds(new Set(event.target.checked ? selectable.map(document => document.id) : []))} className={checkboxClass} />
                    <span className="pl-13">Document</span>
                </div>
                <span className="hidden xl:block">{actions.workspaceId ? 'This workspace' : 'Location'}</span>
                <span className="hidden xl:block">Uploaded</span>
                <span className="ml-auto w-11 text-center">Actions</span>
            </div>
            {filtered.length ? <ul aria-label="Document list" className="divide-y divide-border">
                {filtered.map(document => <DocumentRow key={document.id} document={document} selected={selectedIds.has(document.id)}
                    onSelect={() => setSelectedIds(current => {
                        const next = new Set(current);
                        if (next.has(document.id)) next.delete(document.id); else next.add(document.id);
                        return next;
                    })} {...actions} />)}
            </ul> : <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                <div className="mb-1 rounded-2xl bg-background-secondary/60 p-4 text-primary"><Icons.FileText size={28} strokeWidth={1.4} aria-hidden="true" /></div>
                <h2 className="font-professional text-xl text-foreground">{hasFilters ? 'No matching documents' : scope === 'workspace' ? 'Choose the documents for this workspace' : scope === 'available' ? 'No documents waiting to be attached' : 'A home for your source material'}</h2>
                <p className="max-w-sm text-sm leading-relaxed text-muted">{hasFilters ? 'Try another name or file type.' : scope === 'workspace' ? 'Attach files from your library or upload something new. Your original files stay in the library.' : scope === 'available' ? 'Upload a new document, or view the files already in your workspace.' : 'Upload your papers, notes, and references. Each file can be used in more than one workspace.'}</p>
                <button type="button" disabled={actions.busy} onClick={hasFilters ? () => { setQuery(''); setFileType('all'); } : scope === 'workspace' ? onShowLibrary : onUpload}
                    className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-medium text-primary hover:bg-highlight/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                    {hasFilters ? 'Clear filters' : scope === 'workspace' ? 'Browse library' : 'Upload documents'}<Icons.MoveRight size={16} aria-hidden="true" />
                </button>
            </div>}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted sm:px-5">
                <p aria-live="polite">{hasFilters ? `${filtered.length} of ${documents.length} documents` : `${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`}</p>
                <p>{formatSize(filtered.reduce((total, document) => total + document.sizeBytes, 0))} in this view</p>
            </div>
        </section>
    );
};

export default DocumentLibrary;
