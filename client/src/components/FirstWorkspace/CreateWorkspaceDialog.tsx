import { useState, type RefObject } from 'react';
import * as Icons from '../../util/icons';
import BlueButton from '../BlueButton/BlueButton';
import WhiteBox from '../WhiteBox/WhiteBox';

type CreateWorkspaceDialogProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    onCreateWorkspace: (name: string) => Promise<void>;
};

const CreateWorkspaceDialog = ({ dialogRef, onCreateWorkspace }: CreateWorkspaceDialogProps) => {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    return (
    <WhiteBox as="dialog" padding="none"
        ref={dialogRef}
        id="create-workspace-dialog"
        aria-labelledby="create-workspace-title"
        onClick={(event) => {
            if (!saving && event.target === event.currentTarget) dialogRef.current?.close();
        }}
        onCancel={event => { if (saving) event.preventDefault(); }}
        onClose={(event) => { event.currentTarget.querySelector('form')?.reset(); setError(''); }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto text-foreground shadow-xl backdrop:bg-foreground/40"
    >
        <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
                <h2 id="create-workspace-title" className="font-professional text-2xl font-medium">Create Workspace</h2>
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => dialogRef.current?.close()}
                    aria-label="Close create workspace"
                    className="cursor-pointer flex min-h-11 min-w-11 items-center justify-center rounded-xl text-muted hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover"
                >
                    <Icons.X size={20} aria-hidden="true" />
                </button>
            </div>
            <form className="flex flex-col gap-6 font-casual" onSubmit={async (event) => {
                event.preventDefault();
                if (saving) return;
                const input = event.currentTarget.elements.namedItem('workspaceName') as HTMLInputElement;
                if (!input.value.trim()) {
                    event.preventDefault();
                    input.setCustomValidity('Enter a workspace name.');
                    input.reportValidity();
                    return;
                }
                setSaving(true);
                setError('');
                try {
                    await onCreateWorkspace(input.value.trim());
                    dialogRef.current?.close();
                } catch (cause) {
                    setError(cause instanceof Error ? cause.message : 'Unable to create workspace.');
                } finally { setSaving(false); }
            }}>
                <div className="flex flex-col gap-2">
                    <label htmlFor="workspace-name" className="text-sm font-medium">Workspace name</label>
                    <input
                        autoFocus
                        required
                        disabled={saving}
                        maxLength={120}
                        id="workspace-name"
                        name="workspaceName"
                        type="text"
                        placeholder="Enter a workspace name"
                        onInput={(event) => event.currentTarget.setCustomValidity('')}
                        className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover"
                    />
                </div>
                {error && <p role="alert" className="text-sm text-error">{error}</p>}
                <BlueButton type="submit" disabled={saving} className="justify-center disabled:cursor-wait disabled:opacity-60">
                    {saving ? 'Creating…' : 'Create Workspace'}
                </BlueButton>
            </form>
        </div>
    </WhiteBox>
    );
};

export default CreateWorkspaceDialog;
