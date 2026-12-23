import { useState } from 'react';

export type Message = { id: string; role: 'user' | 'assistant'; content: string };
export type Conversation = { id: string; workspaceId: string; messages: Message[]; draft: string; model: string; updatedAt: number };
export const conversationTitle = (conversation: Conversation) => conversation.messages.find(message => message.role === 'user')?.content.replace(/\s+/g, ' ').slice(0, 90) || 'New conversation';
const storageKey = 'meridian.conversations.v1';

function readConversations(): Conversation[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
        if (!Array.isArray(saved)) return [];
        return saved.filter((item): item is Conversation => item && typeof item.id === 'string' && typeof item.workspaceId === 'string' && typeof item.draft === 'string' && typeof item.model === 'string' && Number.isFinite(item.updatedAt) && Array.isArray(item.messages) && item.messages.every((message: Message) => message && typeof message.id === 'string' && ['user', 'assistant'].includes(message.role) && typeof message.content === 'string'));
    } catch { return []; }
}

export function useConversations(workspaceId: string) {
    const [conversations, setConversations] = useState(readConversations);
    const [selected, setSelected] = useState<Record<string, string>>({});
    const [saveError, setSaveError] = useState('');
    const history = conversations.filter(item => item.workspaceId === workspaceId).sort((a, b) => b.updatedAt - a.updatedAt);
    const conversation = history.find(item => item.id === selected[workspaceId]) ?? (selected[workspaceId] === '' ? undefined : history[0]);

    const updateConversation = (changes: Partial<Pick<Conversation, 'messages' | 'draft' | 'model'>>) => {
        const id = conversation?.id ?? crypto.randomUUID();
        setSelected(current => ({ ...current, [workspaceId]: id }));
        const existing = conversations.find(item => item.id === id);
        const updated: Conversation = { id, workspaceId, messages: [], draft: '', model: 'balanced', ...existing, ...changes, updatedAt: changes.messages ? Date.now() : existing?.updatedAt ?? Date.now() };
        const next = existing ? conversations.map(item => item.id === id ? updated : item) : [...conversations, updated];
        setConversations(next);
        try {
            localStorage.setItem(storageKey, JSON.stringify(next));
            setSaveError('');
        } catch { setSaveError('Chats could not be saved in this browser. Free up browser storage to keep your conversations.'); }
    };

    return { history, conversation, saveError, updateConversation,
        selectConversation: (id: string) => setSelected(current => ({ ...current, [workspaceId]: id })),
        newConversation: () => setSelected(current => ({ ...current, [workspaceId]: '' })),
    };
}
