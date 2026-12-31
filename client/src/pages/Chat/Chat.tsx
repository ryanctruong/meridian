import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { History } from 'lucide-react';
import ChatHistory from './components/ChatHistory';
import ChatMessage from './components/ChatMessage';
import { type ChatSession } from '../../hooks/useConversations';
import type { Workspace } from '../../hooks/useWorkspaces';
import * as Icons from '../../util/icons';

const Chat = ({ workspace, documentCount, session }: { workspace: Workspace; documentCount: number; session: ChatSession }) => {
    const history = session.conversations.filter(chat => chat.workspaceId === workspace.id).sort((a, b) => b.updatedAt - a.updatedAt);
    const conversation = history.find(chat => chat.id === session.selectedId);
    const messages = conversation?.messages ?? [];
    const [historyOpen, setHistoryOpen] = useState(false);
    const historyDrawer = useRef<HTMLDialogElement>(null);
    const input = useRef<HTMLTextAreaElement>(null);
    const messageArea = useRef<HTMLDivElement>(null);
    const { refreshReadiness } = session;
    const startNewChat = () => {
        session.newConversation();
        historyDrawer.current?.close();
        input.current?.focus();
    };

    useEffect(() => {
        if (messageArea.current) messageArea.current.scrollTop = messageArea.current.scrollHeight;
    }, [messages.length, conversation?.id, workspace.id, session.busy]);
    useEffect(() => { void refreshReadiness(); }, [refreshReadiness, documentCount]);
    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 80rem)');
        const closeDrawer = () => { if (desktop.matches) historyDrawer.current?.close(); };
        desktop.addEventListener('change', closeDrawer);
        return () => desktop.removeEventListener('change', closeDrawer);
    }, []);

    const historyContent = <ChatHistory history={history} activeId={conversation?.id} disabled={session.busy || session.loading}
        onDelete={session.deleteConversation}
        onSelect={id => { void session.selectConversation(id); historyDrawer.current?.close(); }} onNew={startNewChat}
        onClose={() => { setHistoryOpen(false); historyDrawer.current?.close(); }} />;
    const sendMessage = async () => { await session.sendMessage(); input.current?.focus(); };
    const notReady = (session.readiness?.pending ?? 0) + (session.readiness?.failed ?? 0);

    return (
        <div className="flex h-[calc(100dvh-2rem)] min-h-0 w-full gap-6 py-2 sm:py-4">
            <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col font-casual text-foreground xl:px-4">
                <header className="mx-auto flex w-full max-w-3xl shrink-0 flex-wrap items-start justify-between gap-3 pb-4 sm:pb-6">
                    <div className="min-w-0 flex-1">
                        <h1 id="conversation-heading" className="font-professional text-3xl leading-tight font-medium md:text-4xl wrap-anywhere">Chat with your documents</h1>
                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                            <span className="min-w-0 truncate" title={workspace.name}>{workspace.name}</span>
                            <span aria-hidden="true">·</span>
                            <Link to="/documents" className="flex items-center gap-1.5 rounded hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-hover">
                                <Icons.FileText size={15} aria-hidden="true" />{session.readiness ? `${session.readiness.ready} searchable` : `${documentCount} ${documentCount === 1 ? 'document' : 'documents'}`}
                            </Link>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                        {(messages.length > 0 || conversation) && <button type="button" disabled={session.busy || session.loading} onClick={startNewChat} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-background-secondary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover"><Icons.Plus size={16} aria-hidden="true" />New chat</button>}
                        <button type="button" aria-label="Toggle previous chats" aria-expanded={historyOpen} aria-controls="desktop-chat-history" onClick={() => setHistoryOpen(open => !open)} className="hidden min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover xl:flex"><History size={17} aria-hidden="true" />History</button>
                        <button type="button" aria-label="Open previous chats" aria-haspopup="dialog" aria-controls="chat-history-drawer" onClick={() => historyDrawer.current?.showModal()} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover xl:hidden"><History size={17} aria-hidden="true" />History</button>
                    </div>
                </header>
                {notReady > 0 && <p role="status" className="mx-auto mb-3 w-full max-w-3xl rounded-lg border border-border bg-surface px-3 py-2 text-xs leading-5 text-muted">{notReady} {notReady === 1 ? 'document is' : 'documents are'} not searchable yet. Answers use the {session.readiness?.ready ?? 0} ready {session.readiness?.ready === 1 ? 'source' : 'sources'} attached to this workspace.</p>}

                <section aria-labelledby="conversation-heading" className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
                    <div ref={messageArea} role="log" aria-live="polite" aria-label="Conversation messages" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                        <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-7 py-4">
                            {session.loading ? <p role="status" className="my-auto flex items-center justify-center gap-2 text-sm text-muted"><Icons.LoaderCircle size={19} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Loading your conversation…</p>
                                : <>
                                    {messages.length === 0 && !session.busy && <div className="my-auto py-8">
                                        <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-highlight text-primary"><Icons.PencilSparkles size={22} aria-hidden="true" /></div>
                                        <h2 className="font-professional text-2xl font-medium">What would you like to explore?</h2>
                                        <p className="mt-3 max-w-md text-sm leading-6 text-muted">{documentCount > 0 ? 'Ask a question about the documents in this workspace. Open the numbered sources to check the passages behind each answer.' : 'Attach documents to this workspace, then ask a question about your sources.'}</p>
                                        <p className="mt-3 text-xs leading-5 text-muted">Answers use your workspace sources. Your conversations are saved to your account.</p>
                                    </div>}
                                    {messages.map(message => <ChatMessage key={message.id} message={message} onDownload={session.downloadCitation} />)}
                                    {session.pendingQuestion && <ChatMessage message={{ id: 'pending', role: 'user', content: session.pendingQuestion, citations: [] }} onDownload={session.downloadCitation} />}
                                    {session.pendingQuestion && <p role="status" className="flex items-center gap-2 pl-1 text-sm text-muted"><Icons.LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Searching your sources and preparing an answer…</p>}
                                </>}
                        </div>
                    </div>
                    {session.error && <div role="alert" className="mt-3 shrink-0 rounded-lg border border-error/20 bg-error-subtle p-3 text-sm text-error">
                        <p>{session.error}</p>
                        {session.draft ? <p className="mt-1 text-xs">Your question is kept below. Send it again to retry.</p>
                            : <button type="button" onClick={session.retry} className="mt-1 min-h-9 cursor-pointer underline underline-offset-4">Reload chats</button>}
                    </div>}
                    <div className="mx-auto w-full max-w-3xl shrink-0 pt-4">
                        <form onSubmit={event => { event.preventDefault(); void sendMessage(); }} className="flex items-end gap-1 rounded-2xl border border-border bg-surface p-2 shadow-sm focus-within:border-accent/60 sm:gap-2">
                            <Link to="/documents" aria-label="Manage documents in this workspace" title="Manage documents" className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-background-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-accent-hover"><Icons.Paperclip size={19} aria-hidden="true" /></Link>
                            <label htmlFor="chat-message" className="sr-only">Message Meridian</label>
                            <textarea ref={input} id="chat-message" rows={1} maxLength={4000} disabled={session.busy || session.loading} value={session.draft} onChange={event => session.setDraft(event.target.value)} onKeyDown={event => {
                                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void sendMessage(); }
                            }} placeholder="Ask about your documents…" className="block field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent px-1 py-2.5 text-sm leading-6 placeholder:text-muted focus:outline-none disabled:opacity-60" />
                            <button type="submit" disabled={!session.draft.trim() || session.busy || session.loading} aria-label="Send message" title="Send message" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover disabled:cursor-not-allowed disabled:bg-background-secondary disabled:text-muted"><Icons.ArrowUp size={20} aria-hidden="true" /></button>
                        </form>
                    </div>
                </section>
            </div>
            <aside id="desktop-chat-history" aria-label="Previous chats" className={`${historyOpen ? 'xl:block' : ''} hidden h-full w-72 shrink-0 rounded-2xl border border-border bg-surface p-4`}>{historyContent}</aside>
            <dialog ref={historyDrawer} id="chat-history-drawer" aria-label="Previous chats" onClick={event => { if (event.target === event.currentTarget) historyDrawer.current?.close(); }} className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-80 max-w-[90vw] border-0 border-l border-border bg-background p-5 backdrop:bg-foreground/40">{historyContent}</dialog>
        </div>
    );
};

export default Chat;
