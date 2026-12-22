import { useRef } from 'react';
import { Routes, Route } from 'react-router';

import Navbar from './components/Navbar/Navbar';
import Overview from './pages/Overview/Overview';
import Documents from './pages/Documents/Documents';
import Workspace from './pages/Workspaces/Workspace';
import FirstWorkspace from './components/FirstWorkspace/FirstWorkspace';
import CreateWorkspaceDialog from './components/FirstWorkspace/CreateWorkspaceDialog';
import { useWorkspaces } from './hooks/useWorkspaces';
import { useDocuments } from './hooks/useDocuments';

const App = () => {
    const { workspaces, activeId, createWorkspace, selectWorkspace } = useWorkspaces();
    const { documents, addDocuments, deleteDocument } = useDocuments();
    const createWorkspaceDialog = useRef<HTMLDialogElement>(null);
    const openCreateWorkspace = () => createWorkspaceDialog.current?.showModal();
    const activeWorkspace = workspaces.find(workspace => workspace.id === activeId);

    return (
        <div className="flex min-h-screen">
            <Navbar workspaces={workspaces} activeId={activeId} onSelectWorkspace={selectWorkspace} onCreateWorkspace={openCreateWorkspace} />
            <main className="min-w-0 flex-1 p-4">
                {activeWorkspace ? (
                    <Routes>
                        <Route
                            path="/"
                            element={<Overview workspace={activeWorkspace} workspaces={workspaces} onSelectWorkspace={selectWorkspace} />}
                        />
                        <Route path="/documents" element={
                            <Documents
                                key={activeWorkspace.id}
                                workspace={activeWorkspace}
                                documents={documents.filter(document => document.workspaceId === activeWorkspace.id)}
                                onAddDocuments={files => addDocuments(activeWorkspace.id, files)}
                                onDeleteDocument={deleteDocument}
                            />
                        } />
                        <Route path="/workspaces" element={<Workspace />} />
                    </Routes>
                ) : (
                    <FirstWorkspace onCreateWorkspace={openCreateWorkspace} />
                )}
            </main>
            <CreateWorkspaceDialog dialogRef={createWorkspaceDialog} onCreateWorkspace={createWorkspace} />
        </div>
    );
};

export default App;
