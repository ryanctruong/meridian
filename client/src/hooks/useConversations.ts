import { useState } from 'react';

export type Message = { id: string; role: 'user' | 'assistant'; content: string };
export type Conversation = { id: string; workspaceId: string; messages: Message[]; draft: string; model: string; updatedAt: number };
export const conversationTitle = (chat: Conversation) => chat.messages.find(message => message.role === 'user')?.content.replace(/\s+/g, ' ').slice(0, 90) || 'New conversation';

export function useConversations() {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selected, setSelected] = useState<Record<string, string>>({});
    const updateConversation = (workspaceId: string, changes: Partial<Pick<Conversation, 'messages' | 'draft' | 'model'>>) => {
        const id = selected[workspaceId] || crypto.randomUUID();
        const updatedAt = Date.now();
        setSelected(current => ({ ...current, [workspaceId]: id }));
        setConversations(current => {
            const existing = current.find(chat => chat.id === id);
            const updated: Conversation = { id, workspaceId, messages: [], draft: '', model: 'balanced', ...existing, ...changes, updatedAt: changes.messages ? updatedAt : existing?.updatedAt ?? updatedAt };
            return existing ? current.map(chat => chat.id === id ? updated : chat) : [...current, updated];
        });
    };
    return { conversations, selected, updateConversation,
        selectConversation: (workspaceId: string, id: string) => setSelected(current => ({ ...current, [workspaceId]: id })),
        newConversation: (workspaceId: string) => setSelected(current => ({ ...current, [workspaceId]: '' })),
    };
}

export type ChatSession = ReturnType<typeof useConversations>;
