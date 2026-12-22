import { useState } from 'react';

export type WorkspaceDocument = {
    id: string;
    workspaceId: string;
    file: File;
    addedAt: number;
};

export function useDocuments() {
    const [documents, setDocuments] = useState<WorkspaceDocument[]>([]);

    const addDocuments = (workspaceId: string, files: File[]) => {
        const addedAt = Date.now();
        setDocuments(current => [...current, ...files.map(file => ({
            id: crypto.randomUUID(), workspaceId, file, addedAt,
        }))]);
    };

    const deleteDocument = (id: string) => {
        setDocuments(current => current.filter(document => document.id !== id));
    };

    return { documents, addDocuments, deleteDocument };
}
