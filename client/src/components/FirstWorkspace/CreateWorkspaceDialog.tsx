import type { RefObject } from 'react';
import { X } from 'lucide-react';

type CreateWorkspaceDialogProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    onCreateWorkspace: (name: string) => void;
};

const CreateWorkspaceDialog = ({ dialogRef, onCreateWorkspace }: CreateWorkspaceDialogProps) => (
    <dialog
        ref={dialogRef}
        id="create-workspace-dialog"
        aria-labelledby="create-workspace-title"
        onClick={(event) => {
            if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        onClose={(event) => event.currentTarget.querySelector('form')?.reset()}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/40"
    >
        <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
                <h2 id="create-workspace-title" className="font-professional text-2xl font-medium">Create Workspace</h2>
                <button
                    type="button"
                    onClick={() => dialogRef.current?.close()}
                    aria-label="Close create workspace"
                    className="cursor-pointer flex min-h-11 min-w-11 items-center justify-center rounded-xl text-muted hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover"
                >
                    <X size={20} aria-hidden="true" />
                </button>
            </div>
            <form method="dialog" className="flex flex-col gap-6 font-casual" onSubmit={(event) => {
                const input = event.currentTarget.elements.namedItem('workspaceName') as HTMLInputElement;
                if (!input.value.trim()) {
                    event.preventDefault();
                    input.setCustomValidity('Enter a workspace name.');
                    input.reportValidity();
                    return;
                }
                onCreateWorkspace(input.value.trim());
            }}>
                <div className="flex flex-col gap-2">
                    <label htmlFor="workspace-name" className="text-sm font-medium">Workspace name</label>
                    <input
                        autoFocus
                        required
                        id="workspace-name"
                        name="workspaceName"
                        type="text"
                        placeholder="Enter a workspace name"
                        onInput={(event) => event.currentTarget.setCustomValidity('')}
                        className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover"
                    />
                </div>
                <button type="submit" className="cursor-pointer flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm text-background transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover">
                    Create Workspace
                </button>
            </form>
        </div>
    </dialog>
);

export default CreateWorkspaceDialog;
