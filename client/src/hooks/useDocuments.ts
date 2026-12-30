import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/react';
import { downloadDocument } from '../util/documents';

export type LibraryDocument = {
    id: string;
    name: string;
    sizeBytes: number;
    mimeType: string;
    status: 'ready' | 'deleting';
    processingStatus: 'pending' | 'processing' | 'ready' | 'failed';
    createdAt: number;
    workspaceIds: string[];
};

type ApiDocument = {
    id: string; name: string; size_bytes: number; mime_type: string;
    status: 'ready' | 'deleting'; created_at: string; workspace_ids: string[];
    processing_status: LibraryDocument['processingStatus'];
};
export type UploadSummary = { uploaded: number; reused: number; errors: string[] };
const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const fromApi = (document: ApiDocument): LibraryDocument => ({
    id: document.id, name: document.name, sizeBytes: document.size_bytes, mimeType: document.mime_type,
    status: document.status, createdAt: Date.parse(document.created_at), workspaceIds: document.workspace_ids,
    processingStatus: document.processing_status,
});

export function useDocuments() {
    const { getToken } = useAuth();
    const [documents, setDocuments] = useState<LibraryDocument[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [updateError, setUpdateError] = useState('');
    const [busy, setBusy] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const mounted = useRef(false);
    const ready = useRef(false);
    const saving = useRef(false);
    const revision = useRef(0);

    const request = useCallback(async (path: string, options: RequestInit = {}) => {
        const token = await getToken();
        if (!token) throw new Error('Your session has ended. Please sign in again.');
        const response = await fetch(`${apiBase}${path}`, {
            ...options, cache: 'no-store',
            headers: { ...(typeof options.body === 'string' ? { 'Content-Type': 'application/json' } : {}), Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            throw new Error(typeof body?.detail === 'string' ? body.detail : 'The document request failed. Please try again.');
        }
        return response;
    }, [getToken]);

    const refresh = useCallback(async (signal?: AbortSignal, reconcile = false) => {
        const version = revision.current;
        const response = await request('/documents', { signal });
        const items: ApiDocument[] = await response.json();
        if (mounted.current && !signal?.aborted && version === revision.current && (!saving.current || reconcile)) {
            setDocuments(items.map(fromApi));
            setError('');
            setUpdateError('');
            ready.current = true;
        }
    }, [request]);

    useEffect(() => {
        mounted.current = true;
        ready.current = false;
        const controller = new AbortController();
        refresh(controller.signal)
            .catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load documents.'); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => { mounted.current = false; controller.abort(); };
    }, [refresh, attempt]);

    const needsUpdates = documents.some(document => document.status === 'ready' && document.processingStatus !== 'ready');
    useEffect(() => {
        if (loading || !needsUpdates) return;
        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout>;
        const poll = async () => {
            if (!saving.current) {
                try { await refresh(controller.signal); }
                catch { if (!controller.signal.aborted) setUpdateError('Status updates are temporarily unavailable. Retrying automatically…'); }
            }
            if (!controller.signal.aborted) timer = setTimeout(poll, 5000);
        };
        timer = setTimeout(poll, 5000);
        return () => { controller.abort(); clearTimeout(timer); };
    }, [loading, needsUpdates, refresh]);

    const upsert = (item: ApiDocument) => {
        if (!mounted.current) return;
        const document = fromApi(item);
        setDocuments(current => current.some(existing => existing.id === document.id)
            ? current.map(existing => existing.id === document.id ? document : existing) : [document, ...current]);
    };

    const mutate = async <T,>(action: () => Promise<T>): Promise<T> => {
        if (!ready.current) throw new Error('Load your document library before making changes.');
        if (saving.current) throw new Error('A document change is still saving. Please wait.');
        saving.current = true;
        revision.current++;
        setBusy(true);
        try {
            return await action();
        } catch (cause) {
            // Reconcile operations whose server commit or GCS deletion may have
            // completed before the connection failed.
            await refresh(undefined, true).catch(() => {});
            throw cause;
        } finally {
            saving.current = false;
            revision.current++;
            if (mounted.current) setBusy(false);
        }
    };

    const addDocuments = (workspaceId: string | undefined, files: File[]) => mutate(async () => {
        const summary: UploadSummary = { uploaded: 0, reused: 0, errors: [] };
        for (const file of files) {
            if (!mounted.current) break;
            const body = new FormData();
            body.append('file', file);
            if (workspaceId) body.append('workspace_id', workspaceId);
            try {
                const response = await request('/documents', { method: 'POST', body });
                const result: { document: ApiDocument; reused: boolean } = await response.json();
                upsert(result.document);
                if (result.reused) summary.reused++; else summary.uploaded++;
            } catch (cause) {
                summary.errors.push(`${file.name}: ${cause instanceof Error ? cause.message : 'Upload failed.'}`);
            }
        }
        if (summary.errors.length) await refresh().catch(() => {});
        return summary;
    });

    const attachDocument = (workspaceId: string, documentId: string) => mutate(async () => {
        const response = await request(`/workspaces/${encodeURIComponent(workspaceId)}/documents`, {
            method: 'POST', body: JSON.stringify({ document_id: documentId }),
        });
        upsert(await response.json());
    });

    const detachDocument = (workspaceId: string, documentId: string) => mutate(async () => {
        const response = await request(`/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}`, { method: 'DELETE' });
        upsert(await response.json());
    });

    const deleteDocument = (documentId: string) => mutate(async () => {
        await request(`/documents/${encodeURIComponent(documentId)}`, { method: 'DELETE' });
        if (mounted.current) setDocuments(current => current.filter(document => document.id !== documentId));
    });

    const retryProcessing = (documentId: string) => mutate(async () => {
        const response = await request(`/documents/${encodeURIComponent(documentId)}/processing/retry`, { method: 'POST' });
        upsert(await response.json());
    });

    const download = async (document: LibraryDocument) => {
        const response = await request(`/documents/${encodeURIComponent(document.id)}/download`);
        const blob = await response.blob();
        downloadDocument(blob, document.name);
    };

    const forgetWorkspace = (id: string) => setDocuments(current => current.map(document => ({
        ...document, workspaceIds: document.workspaceIds.filter(workspaceId => workspaceId !== id),
    })));

    const retry = () => { setLoading(true); setError(''); setAttempt(current => current + 1); };
    return { documents, loading, error, updateError, busy, retry, retryProcessing, addDocuments, attachDocument, detachDocument, deleteDocument, download, forgetWorkspace };
}

export type DocumentSession = ReturnType<typeof useDocuments>;
