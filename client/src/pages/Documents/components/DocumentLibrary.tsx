import { useState } from 'react';
import * as Icons from '../../../util/icons';
import WhiteBox from '../../../components/WhiteBox/WhiteBox';
import type { WorkspaceDocument } from '../../../hooks/useDocuments';
import { documentExtensions, fileExtension, formatSize, downloadDocument } from '../../../util/documents';
import { controlClass, iconButtonClass } from './styles';

type DocumentLibraryProps = {
    documents: WorkspaceDocument[];
    onRequestDelete: (document: WorkspaceDocument) => void;
};

const DocumentLibrary = ({ documents, onRequestDelete }: DocumentLibraryProps) => {
    const [query, setQuery] = useState('');
    const [fileType, setFileType] = useState('all');
    const [sort, setSort] = useState('newest');

    const filtered = documents.filter(document =>
        document.file.name.toLowerCase().includes(query.trim().toLowerCase()) &&
        (fileType === 'all' || fileExtension(document.file.name) === fileType)
    ).sort((a, b) => sort === 'name'
        ? a.file.name.localeCompare(b.file.name)
        : sort === 'oldest' ? a.addedAt - b.addedAt : b.addedAt - a.addedAt);

    return (
        <WhiteBox as="section" padding="none" aria-labelledby="library-heading" className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex shrink-0 flex-col gap-3 border-b border-border p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="library-heading" className="font-professional text-xl font-medium text-foreground">Your documents <span className="ml-1 font-casual text-sm font-normal text-muted">({documents.length})</span></h2>
                    <span className="text-xs text-muted">{formatSize(documents.reduce((total, document) => total + document.file.size, 0))} total</span>
                </div>
                <div className="flex flex-col gap-3 lg:flex-row">
                    <div className="relative min-w-0 flex-1">
                        <Icons.Search size={17} className="pointer-events-none absolute top-3 left-3 text-muted" aria-hidden="true" />
                        <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Search documents by name" placeholder="Search documents…" className={`${controlClass} w-full pl-10`} />
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <select aria-label="Filter by file type" value={fileType} onChange={event => setFileType(event.target.value)} className={`${controlClass} min-w-0 flex-1`}>
                            <option value="all">All file types</option>
                            {documentExtensions.map(type => <option key={type} value={type}>{type.toUpperCase()}</option>)}
                        </select>
                        <select aria-label="Sort documents" value={sort} onChange={event => setSort(event.target.value)} className={`${controlClass} min-w-0 flex-1`}>
                            <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option>
                        </select>
                    </div>
                </div>
            </div>
            {filtered.length ? (
                <ul aria-label="Document list" tabIndex={0} className="min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-hover">
                    {filtered.map(document => (
                        <li key={document.id} className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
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
                    ))}
                </ul>
            ) : (
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-y-auto px-4 py-4 text-center">
                    <div className="rounded-xl bg-background p-3 text-muted"><Icons.FileText size={26} aria-hidden="true" /></div>
                    <h3 className="font-professional text-lg font-medium text-foreground">{documents.length ? 'No matching documents' : 'Your library starts here'}</h3>
                    <p className="max-w-sm text-sm leading-relaxed text-muted">{documents.length ? 'Try a different name or file type to find what you need.' : 'Add your first document using the upload area above.'}</p>
                    {documents.length > 0 && <button type="button" onClick={() => { setQuery(''); setFileType('all'); }} className="min-h-11 cursor-pointer rounded-lg px-3 text-sm text-accent-hover underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent-hover">Clear filters</button>}
                </div>
            )}
            {documents.length > 0 && <p aria-live="polite" className="shrink-0 border-t border-border px-4 py-2 text-xs text-muted">Showing {filtered.length} of {documents.length} documents</p>}
        </WhiteBox>
    );
};

export default DocumentLibrary;
