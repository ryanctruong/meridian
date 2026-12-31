import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { downloadDocument } from "../util/documents";

export type Citation = {
  sourceId: number;
  chunkId: string;
  documentId: string;
  documentName: string;
  pageNumber: number | null;
  chunkIndex: number;
  excerpt: string;
  available: boolean;
};
export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
  answerStatus?: string | null;
};
export type Conversation = {
  id: string;
  workspaceId: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};
export type Readiness = {
  attached: number;
  ready: number;
  pending: number;
  failed: number;
};
export const conversationTitle = (chat: Conversation) =>
  chat.title ||
  chat.messages
    .find((message) => message.role === "user")
    ?.content.slice(0, 90) ||
  "New conversation";

type ApiCitation = {
  source_id: number;
  chunk_id: string;
  document_id: string;
  document_name: string;
  page_number: number | null;
  chunk_index: number;
  excerpt: string;
  available: boolean;
};
type ApiConversation = {
  id: string;
  workspace_id: string;
  title: string;
  updated_at: string;
  messages?: {
    id: string;
    role: "user" | "assistant";
    content: string;
    citations: ApiCitation[];
    answer_status: string | null;
  }[];
};
type ChatState = {
  workspaceId: string;
  conversations: Conversation[];
  selectedId: string;
  loading: boolean;
  error: string;
  readiness: Readiness | null;
};
type PendingRequest = {
  conversationId: string;
  requestId: string;
  question: string;
};
const apiBase = (import.meta.env.VITE_API_BASE_URL || "/api").replace(
  /\/$/,
  "",
);
const empty = (workspaceId: string): ChatState => ({
  workspaceId,
  conversations: [],
  selectedId: "",
  loading: !!workspaceId,
  error: "",
  readiness: null,
});
const fromApi = (chat: ApiConversation): Conversation => ({
  id: chat.id,
  workspaceId: chat.workspace_id,
  title: chat.title,
  updatedAt: Date.parse(chat.updated_at),
  messages: (chat.messages ?? []).map((message) => ({
    id: message.id,
    role: message.role,
    content: message.content,
    answerStatus: message.answer_status,
    citations: message.citations.map((citation) => ({
      sourceId: citation.source_id,
      chunkId: citation.chunk_id,
      documentId: citation.document_id,
      documentName: citation.document_name,
      pageNumber: citation.page_number,
      chunkIndex: citation.chunk_index,
      excerpt: citation.excerpt,
      available: citation.available,
    })),
  })),
});

export function useConversations(workspaceId: string) {
  const { getToken } = useAuth();
  const [state, setState] = useState<ChatState>(() => empty(workspaceId));
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<
    Partial<Record<string, PendingRequest>>
  >({});
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(false);
  const preferences = useRef<Record<string, string | null>>({});
  const newIds = useRef<Record<string, string>>({});
  const retryRequests = useRef<Record<string, PendingRequest>>({});
  const sending = useRef(new Set<string>());
  const deleting = useRef(new Set<string>());
  const [deletingWorkspaces, setDeletingWorkspaces] = useState<string[]>([]);
  const version = useRef(0);
  const current =
    state.workspaceId === workspaceId ? state : empty(workspaceId);

  const request = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const token = await getToken();
      if (!token)
        throw new Error("Your session has ended. Please sign in again.");
      const response = await fetch(`${apiBase}${path}`, {
        ...options,
        cache: "no-store",
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw Object.assign(new Error(
          typeof body?.detail === "string"
            ? body.detail
            : "The chat request failed. Please try again.",
        ), { status: response.status });
      }
      return response;
    },
    [getToken],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const generation = ++version.current;
    if (!workspaceId) return;
    const controller = new AbortController();
    const base = `/workspaces/${encodeURIComponent(workspaceId)}`;
    const load = async () => {
      const responses = await Promise.all([
        request(`${base}/conversations`, { signal: controller.signal }),
        request(`${base}/chat/status`, { signal: controller.signal }),
      ]);
      const [summaries, readiness]: [ApiConversation[], Readiness] =
        await Promise.all([responses[0].json(), responses[1].json()]);
      const preferred = preferences.current[workspaceId];
      const chosen =
        preferred === null
          ? undefined
          : (summaries.find((item) => item.id === preferred) ??
            (sending.current.has(workspaceId) ? undefined : summaries[0]));
      let detail: ApiConversation | undefined;
      if (chosen)
        detail = await (
          await request(`${base}/conversations/${chosen.id}`, {
            signal: controller.signal,
          })
        ).json();
      if (controller.signal.aborted || version.current !== generation) return;
      if (!sending.current.has(workspaceId))
        preferences.current[workspaceId] = chosen?.id ?? null;
      setState({
        workspaceId,
        conversations: summaries.map((item) =>
          fromApi(item.id === detail?.id ? detail : item),
        ),
        selectedId: chosen?.id ?? "",
        readiness,
        loading: false,
        error: "",
      });
    };
    load().catch((cause) => {
      if (!controller.signal.aborted && version.current === generation)
        setState({
          ...empty(workspaceId),
          loading: false,
          error:
            cause instanceof Error
              ? cause.message
              : "Unable to load your chats.",
        });
    });
    return () => controller.abort();
  }, [workspaceId, attempt, request]);

  const pendingIndexing = (current.readiness?.pending ?? 0) > 0;
  const refreshReadiness = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const readiness: Readiness = await (
        await request(
          `/workspaces/${encodeURIComponent(workspaceId)}/chat/status`,
        )
      ).json();
      if (mounted.current)
        setState((value) =>
          value.workspaceId === workspaceId ? { ...value, readiness } : value,
        );
    } catch {
      /* Loading and send requests report actionable errors. */
    }
  }, [workspaceId, request]);
  useEffect(() => {
    if (!workspaceId || !pendingIndexing) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const readiness: Readiness = await (
          await request(
            `/workspaces/${encodeURIComponent(workspaceId)}/chat/status`,
            { signal: controller.signal },
          )
        ).json();
        if (!controller.signal.aborted)
          setState((value) =>
            value.workspaceId === workspaceId ? { ...value, readiness } : value,
          );
      } catch {
        /* Keep the last known status and retry while indexing is pending. */
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, 5000);
    };
    timer = setTimeout(poll, 5000);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [workspaceId, pendingIndexing, request]);

  const setDraft = (value: string) =>
    setDrafts((drafts) => ({ ...drafts, [workspaceId]: value }));

  const selectConversation = async (id: string) => {
    if (sending.current.has(workspaceId) || deleting.current.has(workspaceId)) return;
    preferences.current[workspaceId] = id;
    const generation = version.current;
    setState((value) => ({
      ...value,
      selectedId: id,
      loading: true,
      error: "",
    }));
    try {
      const chat = fromApi(
        await (
          await request(
            `/workspaces/${encodeURIComponent(workspaceId)}/conversations/${encodeURIComponent(id)}`,
          )
        ).json(),
      );
      if (
        mounted.current &&
        version.current === generation &&
        preferences.current[workspaceId] === id
      )
        setState((value) => ({
          ...value,
          conversations: value.conversations.map((item) =>
            item.id === id ? chat : item,
          ),
          loading: false,
        }));
    } catch (cause) {
      if (
        mounted.current &&
        version.current === generation &&
        preferences.current[workspaceId] === id
      )
        setState((value) => ({
          ...value,
          loading: false,
          error:
            cause instanceof Error
              ? cause.message
              : "Unable to load this chat.",
        }));
    }
  };

  const newConversation = () => {
    if (sending.current.has(workspaceId) || deleting.current.has(workspaceId)) return;
    preferences.current[workspaceId] = null;
    newIds.current[workspaceId] = crypto.randomUUID();
    delete retryRequests.current[workspaceId];
    setDraft("");
    setState((value) => ({
      ...value,
      selectedId: "",
      error: "",
      loading: false,
    }));
  };

  const sendMessage = async () => {
    const question = (drafts[workspaceId] ?? "").trim();
    if (
      !workspaceId ||
      !question ||
      current.loading ||
      sending.current.has(workspaceId)
      || deleting.current.has(workspaceId)
    )
      return;
    const conversationId =
      current.selectedId || newIds.current[workspaceId] || crypto.randomUUID();
    newIds.current[workspaceId] = conversationId;
    const prior = retryRequests.current[workspaceId];
    const operation =
      prior?.conversationId === conversationId && prior.question === question
        ? prior
        : { conversationId, requestId: crypto.randomUUID(), question };
    retryRequests.current[workspaceId] = operation;
    preferences.current[workspaceId] = conversationId;
    sending.current.add(workspaceId);
    setPending((value) => ({ ...value, [workspaceId]: operation }));
    setDraft("");
    setState((value) =>
      value.workspaceId === workspaceId ? { ...value, error: "" } : value,
    );
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 95000);
    try {
      const response = await request(
        `/workspaces/${encodeURIComponent(workspaceId)}/chat`,
        {
          method: "POST",
          signal: controller.signal,
          body: JSON.stringify({
            conversation_id: conversationId,
            request_id: operation.requestId,
            question,
          }),
        },
      );
      const chat = fromApi(await response.json());
      if (!mounted.current) return;
      delete retryRequests.current[workspaceId];
      setState((value) =>
        value.workspaceId === workspaceId
          ? {
              ...value,
              selectedId: chat.id,
              loading: false,
              error: "",
              conversations: [
                chat,
                ...value.conversations.filter((item) => item.id !== chat.id),
              ].sort((a, b) => b.updatedAt - a.updatedAt),
            }
          : value,
      );
    } catch (cause) {
      if (mounted.current) {
        setDrafts((value) => ({
          ...value,
          [workspaceId]: value[workspaceId] || question,
        }));
        setState((value) =>
          value.workspaceId === workspaceId
            ? {
                ...value,
                error: controller.signal.aborted
                  ? "The answer took too long. Send again to retry safely."
                  : cause instanceof Error
                    ? cause.message
                    : "Unable to get an answer.",
              }
            : value,
        );
      }
    } finally {
      clearTimeout(timeout);
      sending.current.delete(workspaceId);
      if (mounted.current)
        setPending((value) => {
          const next = { ...value };
          delete next[workspaceId];
          return next;
        });
    }
  };

  const downloadCitation = async (citation: Citation) => {
    if (!citation.available)
      throw new Error("This source is no longer available in this workspace.");
    const response = await request(
      `/documents/${encodeURIComponent(citation.documentId)}/download`,
    );
    downloadDocument(await response.blob(), citation.documentName);
  };
  const deleteConversation = async (id: string) => {
    if (!workspaceId || current.loading || sending.current.has(workspaceId) || deleting.current.has(workspaceId))
      throw new Error('Please wait for the current chat operation to finish.');
    deleting.current.add(workspaceId);
    setDeletingWorkspaces(value => [...value, workspaceId]);
    try {
      try {
        await request(`/workspaces/${encodeURIComponent(workspaceId)}/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch (cause) {
        if (!(cause instanceof Error && 'status' in cause && cause.status === 404)) throw cause;
      }
      if (preferences.current[workspaceId] === id) {
        preferences.current[workspaceId] = null;
        newIds.current[workspaceId] = crypto.randomUUID();
        delete retryRequests.current[workspaceId];
        if (mounted.current) setDrafts(value => ({ ...value, [workspaceId]: '' }));
      }
      if (mounted.current) {
        setState(value => value.workspaceId === workspaceId ? {
          ...value,
          conversations: value.conversations.filter(chat => chat.id !== id),
          selectedId: value.selectedId === id ? '' : value.selectedId,
          error: '',
        } : value);
      }
    } finally {
      deleting.current.delete(workspaceId);
      if (mounted.current) setDeletingWorkspaces(value => value.filter(item => item !== workspaceId));
    }
  };
  const retry = () => {
    setState((value) => ({ ...value, loading: true, error: "" }));
    setAttempt((value) => value + 1);
  };
  return {
    conversations: current.conversations,
    selectedId: current.selectedId,
    draft: drafts[workspaceId] ?? "",
    setDraft,
    loading: current.loading,
    error: current.error,
    readiness: current.readiness,
    busy: !!pending[workspaceId] || deletingWorkspaces.includes(workspaceId),
    pendingQuestion: pending[workspaceId]?.question,
    sendMessage,
    selectConversation,
    newConversation,
    retry,
    downloadCitation,
    refreshReadiness,
    deleteConversation,
  };
}

export type ChatSession = ReturnType<typeof useConversations>;
