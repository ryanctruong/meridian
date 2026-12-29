import { useRef } from 'react';
import { Routes, Route } from 'react-router';

import Navbar from './components/Navbar/Navbar';
import Overview from './pages/Overview/Overview';
import Documents from './pages/Documents/Documents';
import Workspace from './pages/Workspaces/Workspace';
import Research from './pages/Research/Research';
import Chat from './pages/Chat/Chat';
import FirstWorkspace from './components/FirstWorkspace/FirstWorkspace';
import CreateWorkspaceDialog from './components/FirstWorkspace/CreateWorkspaceDialog';
import { useWorkspaces } from './hooks/useWorkspaces';
import { useDocuments } from './hooks/useDocuments';
import { useConversations } from './hooks/useConversations';

const App = () => {
    const { workspaces, activeId, loading, error, retry, createWorkspace, selectWorkspace, renameWorkspace, deleteWorkspace } = useWorkspaces();
    const { documents, addDocuments, deleteDocument } = useDocuments();
    const chatSession = useConversations();
    const createWorkspaceDialog = useRef<HTMLDialogElement>(null);
    const openCreateWorkspace = () => createWorkspaceDialog.current?.showModal();
    const activeWorkspace = workspaces.find(workspace => workspace.id === activeId);

    return (
        <div className="flex min-h-screen">
            <Navbar workspaces={workspaces} activeId={activeId} onSelectWorkspace={selectWorkspace} onCreateWorkspace={openCreateWorkspace} />
            <main className="min-w-0 flex-1 p-4">
                {loading ? <p role="status" className="p-6 text-muted">Loading your workspaces…</p>
                : error ? <div role="alert" className="flex flex-col items-start gap-3 p-6 font-casual">
                    <p>{error}</p>
                    <button type="button" onClick={retry} className="min-h-11 cursor-pointer rounded-xl bg-primary px-4 text-white">Try again</button>
                </div> : activeWorkspace ? (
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
                        <Route path="/workspaces" element={<Workspace
                            workspaces={workspaces}
                            documents={documents}
                            onCreateWorkspace={openCreateWorkspace}
                            onSelectWorkspace={selectWorkspace}
                            onRenameWorkspace={renameWorkspace}
                            onDeleteWorkspace={async id => {
                                await deleteWorkspace(id);
                                documents.filter(document => document.workspaceId === id).forEach(document => deleteDocument(document.id));
                            }}
                        />} />
                        <Route path="/research" element={<Research workspace={activeWorkspace} />} />
                        <Route path="/chat" element={<Chat session={chatSession} workspace={activeWorkspace} documentCount={documents.filter(document => document.workspaceId === activeWorkspace.id).length} />} />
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
