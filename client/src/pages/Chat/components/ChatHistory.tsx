import * as Icons from '../../../util/icons';
import { conversationTitle, type Conversation } from '../../../hooks/useConversations';

const ChatHistory = ({ history, activeId, onSelect, onNew, onClose }: {
    history: Conversation[]; activeId?: string; onSelect: (id: string) => void; onNew: () => void; onClose: () => void;
}) => {
    const buttonClass = 'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover';
    return <div className="flex h-full min-h-0 flex-col font-casual text-foreground">
        <div className="flex shrink-0 items-center justify-between gap-2">
            <h2 className="font-professional text-xl font-medium">Previous chats</h2>
            <button type="button" onClick={onClose} aria-label="Close previous chats" className={buttonClass}><Icons.X size={18} aria-hidden="true" /></button>
        </div>
        <button type="button" onClick={onNew} className={`${buttonClass} mt-4 w-full border border-border`}><Icons.Plus size={16} aria-hidden="true" />New chat</button>
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
            {history.length === 0 && <p className="text-sm leading-6 text-muted">Your conversations will appear here after you start a chat.</p>}
            <ul className="space-y-1 p-1">{history.map(chat => <li key={chat.id}>
                <button type="button" onClick={() => onSelect(chat.id)} aria-current={activeId === chat.id ? 'true' : undefined} className={`w-full cursor-pointer rounded-lg border p-3 text-left focus-visible:outline-2 focus-visible:outline-accent-hover ${activeId === chat.id ? 'border-accent/30 bg-highlight/60 text-primary' : 'border-transparent hover:bg-background-secondary'}`}>
                    <span className="block truncate text-sm" title={conversationTitle(chat)}>{conversationTitle(chat)}</span>
                    <time dateTime={new Date(chat.updatedAt).toISOString()} className="mt-1 block text-xs text-muted">{new Date(chat.updatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}{!chat.messages.length && ' · Draft'}</time>
                </button>
            </li>)}</ul>
        </div>
        <p className="shrink-0 pt-3 text-xs leading-5 text-muted">Chats clear when you refresh this page.</p>
    </div>;
};

export default ChatHistory;
