import { useRef, useState } from 'react';
import * as Icons from '../../../util/icons';
import type { Citation, Message } from '../../../hooks/useConversations';

const ChatMessage = ({ message, onDownload }: { message: Message; onDownload: (citation: Citation) => Promise<void> }) => {
    const sources = useRef<HTMLDetailsElement>(null);
    const [activeSource, setActiveSource] = useState<number | null>(null);
    const [downloading, setDownloading] = useState<number | null>(null);
    const [error, setError] = useState('');
    const showSource = (sourceId: number) => {
        setActiveSource(sourceId);
        if (sources.current) {
            sources.current.open = true;
            sources.current.querySelector<HTMLElement>(`[data-source-id="${sourceId}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
        }
    };
    const content = message.role === 'assistant' ? message.content.split(/(\[\d+\])/).map((part, index) => {
        const reference = part.match(/^\[(\d+)\]$/);
        const citation = reference && message.citations.find(citation => citation.sourceId === Number(reference[1]));
        return citation ? <button key={index} type="button" onClick={() => showSource(citation.sourceId)} aria-label={`View source ${citation.sourceId}: ${citation.documentName}`}
            className="mx-0.5 inline-flex min-h-7 min-w-7 cursor-pointer items-center justify-center rounded-md bg-highlight/70 px-1 text-xs font-medium text-primary hover:bg-highlight focus-visible:outline-2 focus-visible:outline-accent-hover">[{citation.sourceId}]</button> : part;
    }) : message.content;
    return (
        <article aria-label={message.role === 'user' ? 'Your message' : 'Meridian response'} className={message.role === 'user' ? 'ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-highlight/70 px-4 py-3 sm:max-w-[80%]' : 'flex max-w-full items-start gap-3'}>
            {message.role === 'assistant' && <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white"><Icons.PencilSparkles size={16} aria-hidden="true" /></span>}
            <div className="min-w-0 flex-1">
                <p className="mb-1 text-xs font-medium text-muted">{message.role === 'user' ? 'You' : 'Meridian'}</p>
                <p className="whitespace-pre-wrap text-sm leading-7 wrap-anywhere">{content}</p>
                {message.citations.length > 0 && <details ref={sources} className="mt-4 rounded-xl border border-border bg-surface">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-xs font-medium text-primary focus-visible:outline-2 focus-visible:outline-accent-hover [&::-webkit-details-marker]:hidden">
                        <Icons.FileText size={15} aria-hidden="true" />Sources ({message.citations.length})<Icons.ChevronDown size={14} className="ml-auto" aria-hidden="true" />
                    </summary>
                    <ol className="divide-y divide-border border-t border-border">
                        {message.citations.map(citation => <li key={citation.sourceId} data-source-id={citation.sourceId} tabIndex={-1}
                            className={`p-3 ${activeSource === citation.sourceId ? 'bg-highlight/20' : ''}`}>
                            <div className="flex items-start gap-2">
                                <span className="mt-0.5 shrink-0 text-xs font-semibold text-primary">[{citation.sourceId}]</span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-medium text-foreground" title={citation.documentName}>{citation.documentName}</p>
                                    <p className="mt-1 text-xs text-muted">{citation.pageNumber ? `Page ${citation.pageNumber}` : `Passage ${citation.chunkIndex + 1}`}</p>
                                </div>
                                <button type="button" disabled={!citation.available || downloading !== null} aria-label={`Download source ${citation.sourceId}: ${citation.documentName}`}
                                    onClick={async () => {
                                        setDownloading(citation.sourceId); setError('');
                                        try { await onDownload(citation); }
                                        catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to download this source.'); }
                                        finally { setDownloading(null); }
                                    }} className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background-secondary disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                                    {downloading === citation.sourceId ? <Icons.LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Icons.Download size={15} aria-hidden="true" />}
                                </button>
                            </div>
                            {citation.available ? <blockquote className="mt-2 max-h-48 overflow-y-auto border-l-2 border-primary/20 pl-3 text-xs leading-6 whitespace-pre-wrap text-muted wrap-anywhere">{citation.excerpt}</blockquote>
                                : <p className="mt-2 text-xs leading-5 text-muted">This source is no longer available in this workspace. It may have been removed, deleted, or reprocessed.</p>}
                        </li>)}
                    </ol>
                    {error && <p role="alert" className="border-t border-border p-3 text-xs text-error">{error}</p>}
                </details>}
            </div>
        </article>
    );
};

export default ChatMessage;
