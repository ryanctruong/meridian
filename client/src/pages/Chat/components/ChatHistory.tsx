import { useId, useRef, useState } from 'react';
import * as Icons from '../../../util/icons';
import { conversationTitle, type Conversation } from '../../../hooks/useConversations';

const ChatHistory = ({ history, activeId, disabled, onSelect, onNew, onClose, onDelete }: {
    history: Conversation[]; activeId?: string; disabled: boolean; onSelect: (id: string) => void; onNew: () => void; onClose: () => void;
    onDelete: (id: string) => Promise<void>;
}) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();
    const [target, setTarget] = useState<Conversation | null>(null);
    const [saving, setSaving] = useState(false);
    const deleting = useRef(false);
    const [error, setError] = useState('');
    const buttonClass = 'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover';
    return <div className="flex h-full min-h-0 flex-col font-casual text-foreground">
        <div className="flex shrink-0 items-center justify-between gap-2">
            <h2 className="font-professional text-xl font-medium">Previous chats</h2>
            <button type="button" onClick={onClose} aria-label="Close previous chats" className={buttonClass}><Icons.X size={18} aria-hidden="true" /></button>
        </div>
        <button type="button" disabled={disabled} onClick={onNew} className={`${buttonClass} mt-4 w-full border border-border disabled:opacity-40`}><Icons.Plus size={16} aria-hidden="true" />New chat</button>
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
            {history.length === 0 && <p className="text-sm leading-6 text-muted">Your conversations will appear here after you start a chat.</p>}
            <ul className="space-y-1 p-1">{history.map(chat => <li key={chat.id} className={`flex items-center rounded-lg border ${activeId === chat.id ? 'border-accent/30 bg-highlight/60 text-primary' : 'border-transparent hover:bg-background-secondary'}`}>
                <button type="button" disabled={disabled} onClick={() => onSelect(chat.id)} aria-current={activeId === chat.id ? 'true' : undefined} className="min-w-0 flex-1 cursor-pointer rounded-lg p-3 text-left disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                    <span className="block truncate text-sm" title={conversationTitle(chat)}>{conversationTitle(chat)}</span>
                    <time dateTime={new Date(chat.updatedAt).toISOString()} className="mt-1 block text-xs text-muted">{new Date(chat.updatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time>
                </button>
                <button type="button" disabled={disabled} aria-label={`Delete chat: ${conversationTitle(chat)}`} title="Delete chat"
                    onClick={() => { setTarget(chat); setError(''); dialog.current?.showModal(); }}
                    className="mr-1 flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-error-subtle hover:text-error disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">
                    <Icons.Trash2 size={15} aria-hidden="true" />
                </button>
            </li>)}</ul>
        </div>
        <p className="shrink-0 pt-3 text-xs leading-5 text-muted">Saved to your account for this workspace.</p>
        <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
            onCancel={event => { if (deleting.current) event.preventDefault(); }}
            onClick={event => { if (!deleting.current && event.target === event.currentTarget) dialog.current?.close(); }}
            className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-foreground/40">
            <h2 id={titleId} className="font-professional text-2xl font-medium">Delete conversation?</h2>
            <p id={descriptionId} className="mt-3 text-sm leading-6 text-muted">Permanently delete “{target ? conversationTitle(target) : ''}” and all its messages? This cannot be undone. Your documents will remain in your library.</p>
            {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
                <button type="button" autoFocus disabled={saving} onClick={() => dialog.current?.close()} className={`${buttonClass} border border-border disabled:opacity-40`}>Cancel</button>
                <button type="button" disabled={saving || disabled} onClick={async () => {
                    if (!target || deleting.current) return;
                    deleting.current = true; setSaving(true); setError('');
                    try { await onDelete(target.id); dialog.current?.close(); }
                    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to delete this conversation. Please try again.'); }
                    finally { deleting.current = false; setSaving(false); }
                }} className="min-h-11 cursor-pointer rounded-lg bg-error px-4 text-sm font-medium text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-error">{saving ? 'Deleting…' : 'Delete conversation'}</button>
            </div>
        </dialog>
    </div>;
};

export default ChatHistory;
