import { useEffect, useState } from 'react';

export type Workspace = { id: string; name: string };
type WorkspaceState = { workspaces: Workspace[]; activeId: string };

export function useWorkspaces() {
    const [state, setState] = useState<WorkspaceState>(() => {
        try {
            const saved = JSON.parse(localStorage.getItem('meridian.workspaces.v1') ?? 'null');
            if (saved && Array.isArray(saved.workspaces) && saved.workspaces.every((item: Workspace) => item && typeof item.id === 'string' && typeof item.name === 'string')) {
                return { workspaces: saved.workspaces, activeId: saved.workspaces.some((item: Workspace) => item.id === saved.activeId) ? saved.activeId : saved.workspaces[0]?.id ?? '' };
            }
        } catch { /* Start with an empty workspace list if browser storage is unavailable. */ }
        return { workspaces: [], activeId: '' };
    });

    useEffect(() => {
        try { localStorage.setItem('meridian.workspaces.v1', JSON.stringify(state)); }
        catch { /* The workspace remains usable for this session. */ }
    }, [state]);

    const createWorkspace = (name: string) => {
        if (!name.trim()) return;
        const workspace = { id: crypto.randomUUID(), name: name.trim() };
        setState(current => ({ workspaces: [...current.workspaces, workspace], activeId: workspace.id }));
    };

    const selectWorkspace = (id: string) => {
        setState(current => current.workspaces.some(workspace => workspace.id === id)
            ? { ...current, activeId: id }
            : current);
    };

    const renameWorkspace = (id: string, name: string) => {
        if (!name.trim()) return;
        setState(current => ({ ...current, workspaces: current.workspaces.map(workspace =>
            workspace.id === id ? { ...workspace, name: name.trim() } : workspace) }));
    };

    const deleteWorkspace = (id: string) => {
        setState(current => {
            const workspaces = current.workspaces.filter(workspace => workspace.id !== id);
            return { workspaces, activeId: current.activeId === id ? workspaces[0]?.id ?? '' : current.activeId };
        });
    };

    return { ...state, createWorkspace, selectWorkspace, renameWorkspace, deleteWorkspace };
}
