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
    const documentSession = useDocuments();
    const chatSession = useConversations(activeId);
    const createWorkspaceDialog = useRef<HTMLDialogElement>(null);
    const openCreateWorkspace = () => createWorkspaceDialog.current?.showModal();
    const activeWorkspace = workspaces.find(workspace => workspace.id === activeId);
    const attachedDocuments = documentSession.documents.filter(document => document.status === 'ready' && document.workspaceIds.includes(activeId));
    const firstWorkspace = <FirstWorkspace onCreateWorkspace={openCreateWorkspace} />;

    return (
        <div className="flex min-h-screen">
            <Navbar workspaces={workspaces} activeId={activeId} onSelectWorkspace={selectWorkspace} onCreateWorkspace={openCreateWorkspace} />
            <main className="min-w-0 flex-1 p-4">
                {loading ? <p role="status" className="p-6 text-muted">Loading your workspaces…</p>
                : error ? <div role="alert" className="flex flex-col items-start gap-3 p-6 font-casual">
                    <p>{error}</p>
                    <button type="button" onClick={retry} className="min-h-11 cursor-pointer rounded-xl bg-primary px-4 text-white">Try again</button>
                </div> : (
                    <Routes>
                        <Route path="/" element={activeWorkspace ? <Overview workspace={activeWorkspace} workspaces={workspaces} onSelectWorkspace={selectWorkspace} documents={attachedDocuments} /> : firstWorkspace} />
                        <Route path="/documents" element={<Documents key={activeWorkspace?.id ?? 'library'} workspace={activeWorkspace} session={documentSession} />} />
                        <Route path="/workspaces" element={<Workspace
                            workspaces={workspaces}
                            documents={documentSession.documents}
                            onCreateWorkspace={openCreateWorkspace}
                            onSelectWorkspace={selectWorkspace}
                            onRenameWorkspace={renameWorkspace}
                            onDeleteWorkspace={async id => {
                                await deleteWorkspace(id);
                                documentSession.forgetWorkspace(id);
                            }}
                        />} />
                        <Route path="/research" element={activeWorkspace ? <Research key={activeWorkspace.id} workspace={activeWorkspace} documents={documentSession.documents} documentsLoading={documentSession.loading} /> : firstWorkspace} />
                        <Route path="/chat" element={activeWorkspace ? <Chat key={activeWorkspace.id} session={chatSession} workspace={activeWorkspace} documentCount={attachedDocuments.length} /> : firstWorkspace} />
                    </Routes>
                )}
            </main>
            <CreateWorkspaceDialog dialogRef={createWorkspaceDialog} onCreateWorkspace={createWorkspace} />
        </div>
    );
};

export default App;
