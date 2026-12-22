import { useState } from 'react';

export type Workspace = { id: string; name: string };
type WorkspaceState = { workspaces: Workspace[]; activeId: string };

export function useWorkspaces() {
    const [state, setState] = useState<WorkspaceState>({ workspaces: [], activeId: '' });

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
