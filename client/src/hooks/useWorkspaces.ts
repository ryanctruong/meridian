import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/react';

export type Workspace = { id: string; name: string };
type WorkspaceState = { workspaces: Workspace[]; activeId: string };
const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export function useWorkspaces() {
    const { getToken } = useAuth();
    const [state, setState] = useState<WorkspaceState>({ workspaces: [], activeId: '' });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const mounted = useRef(false);
    const ready = useRef(false);
    const saving = useRef(false);

    const request = useCallback(async (path: string, options: RequestInit = {}) => {
        const token = await getToken();
        if (!token) throw new Error('Your session has ended. Please sign in again.');
        const response = await fetch(`${apiBase}/workspaces${path}`, {
            ...options,
            cache: 'no-store',
            headers: {
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                Authorization: `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            throw new Error(typeof body?.detail === 'string' ? body.detail : 'Unable to save or load workspaces. Please try again.');
        }
        return response.status === 204 ? undefined : response.json();
    }, [getToken]);

    useEffect(() => {
        mounted.current = true;
        ready.current = false;
        const controller = new AbortController();
        request('', { signal: controller.signal })
            .then((workspaces: Workspace[]) => {
                if (controller.signal.aborted) return;
                ready.current = true;
                setState(current => ({
                    workspaces,
                    activeId: workspaces.some(workspace => workspace.id === current.activeId)
                        ? current.activeId : workspaces[0]?.id ?? '',
                }));
            })
            .catch(cause => {
                if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load workspaces.');
            })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => { mounted.current = false; controller.abort(); };
    }, [request, attempt]);

    const mutate = async (action: () => Promise<void>) => {
        if (!ready.current) throw new Error('Load your workspaces before making changes.');
        if (saving.current) throw new Error('Another workspace change is still saving. Please try again.');
        saving.current = true;
        try { await action(); } finally { saving.current = false; }
    };

    const createWorkspace = (name: string) => mutate(async () => {
        const workspace: Workspace = await request('', { method: 'POST', body: JSON.stringify({ name: name.trim() }) });
        if (mounted.current) setState(current => ({ workspaces: [...current.workspaces, workspace], activeId: workspace.id }));
    });

    const selectWorkspace = (id: string) => {
        setState(current => current.workspaces.some(workspace => workspace.id === id)
            ? { ...current, activeId: id } : current);
    };

    const renameWorkspace = (id: string, name: string) => mutate(async () => {
        const workspace: Workspace = await request(`/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ name: name.trim() }) });
        if (mounted.current) setState(current => ({ ...current, workspaces: current.workspaces.map(item => item.id === id ? workspace : item) }));
    });

    const deleteWorkspace = (id: string) => mutate(async () => {
        await request(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (mounted.current) setState(current => {
            const workspaces = current.workspaces.filter(workspace => workspace.id !== id);
            return { workspaces, activeId: current.activeId === id ? workspaces[0]?.id ?? '' : current.activeId };
        });
    });

    const retry = () => {
        setLoading(true);
        setError('');
        setAttempt(current => current + 1);
    };

    return { ...state, loading, error, retry, createWorkspace, selectWorkspace, renameWorkspace, deleteWorkspace };
}
