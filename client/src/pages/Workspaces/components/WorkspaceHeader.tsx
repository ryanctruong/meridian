import * as Icons from '../../../util/icons';
import BlueButton from '../../../components/BlueButton/BlueButton';

const WorkspaceHeader = ({ onCreateWorkspace }: { onCreateWorkspace: () => void }) => (
    <header className="flex shrink-0 flex-col gap-2 border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
            <Icons.Layers size={16} className="shrink-0 text-accent-hover" aria-hidden="true" />
            <span className="truncate">Organization</span>
        </div>
        <h1 className="font-professional text-3xl leading-tight font-medium text-foreground md:text-4xl">Workspaces</h1>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p className="max-w-lg font-casual text-sm leading-relaxed text-muted">
                Keep documents, conversations, and research separated by topic.
            </p>
            <BlueButton onClick={onCreateWorkspace} className="w-full shrink-0 justify-center sm:w-auto">
                <Icons.Plus size={16} className="shrink-0" aria-hidden="true" />
                New Workspace
            </BlueButton>
        </div>
    </header>
);

export default WorkspaceHeader;
