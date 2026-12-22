import { useRef } from 'react';
import { Routes, Route } from 'react-router';

import Navbar from './components/Navbar/Navbar';
import Overview from './pages/Overview/Overview';
import FirstWorkspace from './components/FirstWorkspace/FirstWorkspace';
import CreateWorkspaceDialog from './components/FirstWorkspace/CreateWorkspaceDialog';
import { useWorkspaces } from './hooks/useWorkspaces';

const App = () => {
    const { workspaces, activeId, createWorkspace, selectWorkspace } = useWorkspaces();
    const createWorkspaceDialog = useRef<HTMLDialogElement>(null);
    const openCreateWorkspace = () => createWorkspaceDialog.current?.showModal();
    const activeWorkspace = workspaces.find(workspace => workspace.id === activeId);

    return (
        <div className="flex min-h-screen">
            <Navbar workspaces={workspaces} activeId={activeId} onSelectWorkspace={selectWorkspace} onCreateWorkspace={openCreateWorkspace} />
            <main className="min-w-0 flex-1 p-4">
                <Routes>
                    <Route path="/" element={activeWorkspace ?
                        <Overview workspace={activeWorkspace} workspaces={workspaces} onSelectWorkspace={selectWorkspace} />
                        : <FirstWorkspace onCreateWorkspace={openCreateWorkspace} />} />
                </Routes>
            </main>
            <CreateWorkspaceDialog dialogRef={createWorkspaceDialog} onCreateWorkspace={createWorkspace} />
        </div>
    );
};

export default App;
