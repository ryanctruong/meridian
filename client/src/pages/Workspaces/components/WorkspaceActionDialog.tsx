import { useState, type RefObject } from 'react';
import WhiteBox from '../../../components/WhiteBox/WhiteBox';
import BlueButton from '../../../components/BlueButton/BlueButton';
import type { Workspace } from '../../../hooks/useWorkspaces';

export type WorkspaceAction = { type: 'rename' | 'delete'; workspace: Workspace };

type WorkspaceActionDialogProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    action: WorkspaceAction | null;
    onRenameWorkspace: (id: string, name: string) => Promise<void>;
    onDeleteWorkspace: (id: string) => Promise<void>;
};

const WorkspaceActionDialog = ({ dialogRef, action, onRenameWorkspace, onDeleteWorkspace }: WorkspaceActionDialogProps) => {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    return (
        <WhiteBox as="dialog" ref={dialogRef} aria-labelledby="workspace-action-title"
            onCancel={event => { if (saving) event.preventDefault(); }}
            onClose={() => setError('')}
            onClick={event => { if (!saving && event.target === event.currentTarget) dialogRef.current?.close(); }}
            className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md p-6 text-foreground shadow-xl backdrop:bg-foreground/40">
            {action && <form key={`${action.type}-${action.workspace.id}`} className="flex flex-col gap-5 font-casual" onSubmit={async event => {
                event.preventDefault();
                if (saving) return;
                let name = '';
                if (action.type === 'rename') {
                    const input = event.currentTarget.elements.namedItem('name') as HTMLInputElement;
                    if (!input.value.trim()) {
                        input.setCustomValidity('Enter a workspace name.');
                        input.reportValidity();
                        return;
                    }
                    name = input.value.trim();
                }
                setSaving(true);
                setError('');
                try {
                    if (action.type === 'rename') await onRenameWorkspace(action.workspace.id, name);
                    else await onDeleteWorkspace(action.workspace.id);
                    dialogRef.current?.close();
                } catch (cause) {
                    setError(cause instanceof Error ? cause.message : 'Unable to save workspace changes.');
                } finally { setSaving(false); }
            }}>
                <h2 id="workspace-action-title" className="font-professional text-2xl font-medium">{action.type === 'rename' ? 'Rename workspace' : 'Delete workspace?'}</h2>
                {action.type === 'rename' ? <label className="flex flex-col gap-2 text-sm">Workspace name
                    <input autoFocus required disabled={saving} maxLength={120} name="name" defaultValue={action.workspace.name} onInput={event => event.currentTarget.setCustomValidity('')} className="min-h-11 rounded-lg border border-border bg-background px-3 focus-visible:outline-2 focus-visible:outline-accent-hover" />
                </label> : <p className="wrap-break-word text-sm leading-relaxed text-muted">Delete “{action.workspace.name}”? Its document attachments will be removed. The files will stay in your library. This cannot be undone.</p>}
                {error && <p role="alert" className="text-sm text-error">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" disabled={saving} onClick={() => dialogRef.current?.close()} className="min-h-11 cursor-pointer rounded-xl px-4 text-sm hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover">Cancel</button>
                    <BlueButton type="submit" disabled={saving} className={`px-4 disabled:cursor-wait disabled:opacity-60 ${action.type === 'delete' ? 'bg-error hover:bg-error/90' : ''}`}>
                        {saving ? 'Saving…' : action.type === 'rename' ? 'Save changes' : 'Delete workspace'}
                    </BlueButton>
                </div>
            </form>}
        </WhiteBox>
    );
};

export default WorkspaceActionDialog;
