import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Workspace } from '../../hooks/useWorkspaces';
import * as Icons from '../../util/icons';

type Message = { id: string; role: 'user' | 'assistant'; content: string };
type Conversation = { messages: Message[]; draft: string; model: string };
const emptyConversation: Conversation = { messages: [], draft: '', model: 'balanced' };

const Chat = ({ workspace, documentCount }: { workspace: Workspace; documentCount: number }) => {
    const [conversations, setConversations] = useState<Record<string, Conversation>>({});
    const conversation = conversations[workspace.id] ?? emptyConversation;
    const { messages, draft, model } = conversation;
    const messageArea = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLTextAreaElement>(null);

    const updateConversation = (changes: Partial<Conversation>) => {
        setConversations(current => ({ ...current, [workspace.id]: { ...(current[workspace.id] ?? emptyConversation), ...changes } }));
    };

    useEffect(() => {
        if (messageArea.current) messageArea.current.scrollTop = messageArea.current.scrollHeight;
    }, [messages, workspace.id]);

    const sendMessage = () => {
        if (!draft.trim()) return;
        updateConversation({
            draft: '',
            messages: [...messages,
                { id: crypto.randomUUID(), role: 'user', content: draft.trim() },
                { id: crypto.randomUUID(), role: 'assistant', content: 'AI responses are not connected yet. Once a model is connected, you’ll be able to explore your workspace documents here.' },
            ],
        });
        input.current?.focus();
    };

    return (
        <div className="flex h-[calc(100dvh-2rem)] min-h-0 w-full justify-center">
            <div className="flex h-full min-h-0 w-full min-w-0 max-w-5xl flex-col font-casual text-foreground">
                <header className="flex shrink-0 flex-col gap-2 border-b border-border pb-3">
                    <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
                        <Icons.Layers size={16} className="shrink-0 text-accent-hover" aria-hidden="true" />
                        <span className="truncate">{workspace.name}</span>
                    </div>
                    <h1 className="font-professional text-3xl leading-tight font-medium md:text-4xl">Research Conversation</h1>
                    <p className="hidden max-w-lg text-sm leading-relaxed text-muted sm:block">Explore questions and connect ideas across your workspace documents.</p>
                </header>

                <section aria-labelledby="conversation-heading" className="flex min-h-0 flex-1 flex-col">
                    <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 py-5 sm:py-6">
                        <div className="min-w-0 flex-1">
                            <h2 id="conversation-heading" className="font-professional text-xl font-medium sm:text-2xl">New Conversation</h2>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                                <Link to="/documents" className="flex items-center gap-1.5 rounded hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-hover">
                                    <Icons.FileText size={15} aria-hidden="true" />
                                    {documentCount} {documentCount === 1 ? 'document' : 'documents'}
                                </Link>
                            </div>
                        </div>
                        {messages.length > 0 && <button type="button" onClick={() => { updateConversation({ messages: [], draft: '' }); input.current?.focus(); }} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm text-muted hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover">
                            <Icons.Plus size={16} aria-hidden="true" /> New chat
                        </button>}
                    </div>

                    <div ref={messageArea} role="log" aria-label="Conversation messages" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                        <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-7 px-1 py-4 sm:px-4">
                            {messages.length === 0 ? <div className="my-auto py-8">
                                <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-highlight text-primary"><Icons.PencilSparkles size={22} aria-hidden="true" /></div>
                                <h3 className="font-professional text-2xl font-medium">What would you like to explore?</h3>
                                <p className="mt-3 max-w-md text-sm leading-6 text-muted">{documentCount > 0 ? 'Ask a question, compare ideas, or follow a thread across your workspace documents.' : 'Add documents to your workspace, then bring your research questions here.'}</p>
                                <p className="mt-3 text-xs leading-5 text-muted">Chat preview. AI responses and model selection are not connected yet.</p>
                            </div> : messages.map(message => <article key={message.id} aria-label={message.role === 'user' ? 'Your message' : 'Meridian response'} className={message.role === 'user' ? 'ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-highlight/70 px-4 py-3 sm:max-w-[80%]' : 'flex max-w-full items-start gap-3'}>
                                {message.role === 'assistant' && <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white"><Icons.PencilSparkles size={16} aria-hidden="true" /></span>}
                                <div className="min-w-0">
                                    <p className="mb-1 text-xs font-medium text-muted">{message.role === 'user' ? 'You' : 'Meridian'}</p>
                                    <p className="whitespace-pre-wrap text-sm leading-7 wrap-anywhere">{message.content}</p>
                                </div>
                            </article>)}
                        </div>
                    </div>

                    <div className="mx-auto w-full max-w-3xl shrink-0 pt-4">
                        <form onSubmit={event => { event.preventDefault(); sendMessage(); }} className="flex items-end gap-1 rounded-2xl border border-border bg-surface p-2 shadow-sm focus-within:border-accent/60 sm:gap-2">
                            <Link to="/documents" aria-label="Add documents to this workspace" title="Add documents" className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-background-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-accent-hover"><Icons.Paperclip size={19} aria-hidden="true" /></Link>
                            <label htmlFor="chat-message" className="sr-only">Message Meridian</label>
                            <textarea ref={input} id="chat-message" rows={1} value={draft} onChange={event => updateConversation({ draft: event.target.value })} onKeyDown={event => {
                                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); sendMessage(); }
                            }} placeholder="Ask about your documents…" className="block field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent px-1 py-2.5 text-sm leading-6 placeholder:text-muted focus:outline-none" />
                                <div className="relative w-8 shrink-0 sm:w-28">
                                    <label htmlFor="chat-model" className="sr-only">Model selection (preview)</label>
                                    <select id="chat-model" value={model} onChange={event => updateConversation({ model: event.target.value })} title="Model selection preview — models are not connected yet" className="min-h-11 w-full cursor-pointer appearance-none rounded-lg bg-transparent py-2 pr-7 pl-2 text-sm text-transparent hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover *:text-foreground sm:text-muted">
                                        <option value="balanced">Balanced</option>
                                        <option value="fast">Fast</option>
                                        <option value="reasoning">Reasoning</option>
                                    </select>
                                    <Icons.ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-muted" aria-hidden="true" />
                                </div>
                                <button type="submit" disabled={!draft.trim()} aria-label="Send message" title="Send message" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover disabled:cursor-not-allowed disabled:bg-background-secondary disabled:text-muted"><Icons.ArrowUp size={20} aria-hidden="true" /></button>
                        </form>
                        <p className="mt-2 text-center text-xs leading-5 text-muted">Enter to send. Shift + Enter for a new line.</p>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Chat;
