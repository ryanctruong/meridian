import type { RefObject } from 'react';
import WhiteBox from '../../../components/WhiteBox/WhiteBox';
import BlueButton from '../../../components/BlueButton/BlueButton';
import type { Workspace } from '../../../hooks/useWorkspaces';

export type WorkspaceAction = { type: 'rename' | 'delete'; workspace: Workspace };

type WorkspaceActionDialogProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    action: WorkspaceAction | null;
    onRenameWorkspace: (id: string, name: string) => void;
    onDeleteWorkspace: (id: string) => void;
};

const WorkspaceActionDialog = ({ dialogRef, action, onRenameWorkspace, onDeleteWorkspace }: WorkspaceActionDialogProps) => (
    <WhiteBox as="dialog" ref={dialogRef} aria-labelledby="workspace-action-title" onClick={event => { if (event.target === event.currentTarget) dialogRef.current?.close(); }} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md p-6 text-foreground shadow-xl backdrop:bg-foreground/40">
        {action && <form key={`${action.type}-${action.workspace.id}`} method="dialog" className="flex flex-col gap-5 font-casual" onSubmit={event => {
            if (action.type === 'rename') {
                const input = event.currentTarget.elements.namedItem('name') as HTMLInputElement;
                if (!input.value.trim()) {
                    event.preventDefault();
                    input.setCustomValidity('Enter a workspace name.');
                    input.reportValidity();
                    return;
                }
                onRenameWorkspace(action.workspace.id, input.value);
            } else onDeleteWorkspace(action.workspace.id);
        }}>
            <h2 id="workspace-action-title" className="font-professional text-2xl font-medium">{action.type === 'rename' ? 'Rename workspace' : 'Delete workspace?'}</h2>
            {action.type === 'rename' ? <label className="flex flex-col gap-2 text-sm">Workspace name
                <input autoFocus required name="name" defaultValue={action.workspace.name} onInput={event => event.currentTarget.setCustomValidity('')} className="min-h-11 rounded-lg border border-border bg-background px-3 focus-visible:outline-2 focus-visible:outline-accent-hover" />
            </label> : <p className="wrap-break-word text-sm leading-relaxed text-muted">“{action.workspace.name}” and its documents will be deleted. This cannot be undone.</p>}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={() => dialogRef.current?.close()} className="min-h-11 cursor-pointer rounded-xl px-4 text-sm hover:bg-background-secondary focus-visible:outline-2 focus-visible:outline-accent-hover">Cancel</button>
                <BlueButton type="submit" className={action.type === 'delete' ? 'bg-error px-4 hover:bg-error/90' : 'px-4'}>{action.type === 'rename' ? 'Save changes' : 'Delete workspace'}</BlueButton>
            </div>
        </form>}
    </WhiteBox>
);

export default WorkspaceActionDialog;
