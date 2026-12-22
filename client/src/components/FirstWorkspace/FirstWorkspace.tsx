import { useRef } from 'react';
import CreateWorkspaceDialog from './CreateWorkspaceDialog';
import * as Icons from '../../util/icons';

const features = [
    { name: 'Documents', description: 'Keep papers and notes together.', Icon: Icons.FileText },
    { name: 'Conversations', description: 'Ask questions about your sources.', Icon: Icons.MessageCircle },
    { name: 'Research', description: 'Build reports with citations.', Icon: Icons.Compass },
];

const FirstWorkspace = () => {
    const createWorkspaceDialog = useRef<HTMLDialogElement>(null);

    return (
        <div className="flex justify-center items-center min-h-[calc(100dvh-2rem)] w-full py-8 lg:py-0">
            <div className="flex w-full min-w-0 max-w-3xl flex-col gap-6 lg:gap-8">
                <div className="w-fit bg-highlight border-border border p-4 rounded-lg text-accent-hover">
                    <Icons.Layers size={32} aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2">
                        <div className="h-px w-4 shrink-0 bg-accent-hover" aria-hidden="true" />
                        <p className="tracking-[0.14em] text-xs lg:text-sm uppercase font-medium text-muted">Welcome to Meridian</p>
                    </div>
                    <h1 className="text-3xl md:text-4xl lg:text-5xl font-professional font-medium">Create your first workspace</h1>
                    <p className="text-muted font-casual">A workspace keeps your documents, conversations, and research together. Give it a name to get started. You can add sources whenever you’re ready.</p>
                </div>
                <button type="button" aria-haspopup="dialog" aria-controls="create-workspace-dialog" onClick={() => createWorkspaceDialog.current?.showModal()} className="flex min-h-11 w-full items-center justify-center gap-2 p-2 sm:w-fit lg:min-h-0 bg-primary text-background rounded-xl font-casual transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover">
                    <Icons.Plus size={16} aria-hidden="true" />
                    Create Workspace
                </button>
                <div className="flex flex-col items-start justify-between gap-6 py-4 lg:flex-row lg:gap-4 border-t border-border font-casual">
                    {features.map(({ name, description, Icon }) => (
                        <div key={name} className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                                <Icon size={16} className="shrink-0" aria-hidden="true" />
                                <p>{name}</p>
                            </div>
                            <p className="text-sm text-muted">{description}</p>
                        </div>
                    ))}
                </div>
            </div>
            <CreateWorkspaceDialog dialogRef={createWorkspaceDialog} />
        </div>
    );
};

export default FirstWorkspace;
