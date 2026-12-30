import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import { UserButton, useUser } from '@clerk/react';
import * as Icons from '../../util/icons';
import type { Workspace } from '../../hooks/useWorkspaces';
import WorkspaceDropdown from './WorkspaceDropdown';
import BlueButton from '../BlueButton/BlueButton';

const workspaces = [
    { "name": "Overview", "lucideIcon": Icons.LayoutGrid, "path": "/" },
    { "name": "Chat", "lucideIcon": Icons.MessageCircle, "path": "/chat" },
    { "name": "Documents", "lucideIcon": Icons.FileText, "path": "/documents" },
    { "name": "Workspaces", "lucideIcon": Icons.Folder, "path": "/workspaces" },
    { "name": "Research", "lucideIcon": Icons.Compass, "path": "/research" },
    { "name": "Playground", "lucideIcon": Icons.SlidersHorizontal, "path": "/playground" }
]

type NavbarProps = {
    workspaces: Workspace[];
    activeId: string;
    onSelectWorkspace: (id: string) => void;
    onCreateWorkspace: () => void;
};

const NavigationContent = ({ onNavigate, workspaces: savedWorkspaces, activeId, onSelectWorkspace, onCreateWorkspace }: NavbarProps & { onNavigate?: () => void }) => {
    const { user } = useUser();
    const accountName = user?.fullName || user?.primaryEmailAddress?.emailAddress || 'Your account';

    return (
        <nav aria-label="Main navigation" className="flex min-h-full w-full min-w-0 flex-col justify-between gap-8 bg-background p-4 border-r border-border">
            <div className="flex flex-col">
                <div className="flex items-center gap-2 border-b-2 border-border pb-4">
                    <div className="bg-primary p-2 rounded-xl">
                        <Icons.PencilSparkles className="text-background" size={16} />
                    </div>
                    <p className="text-2xl leading-none font-medium font-professional">Meridian</p>
                </div>
                <div className="flex flex-col gap-8 py-4 border-b-2 border-border">
                    <div className="flex flex-col gap-2">
                        <WorkspaceDropdown workspaces={savedWorkspaces} activeId={activeId} onSelectWorkspace={onSelectWorkspace} />
                        <BlueButton type="button" onClick={onCreateWorkspace} aria-haspopup="dialog" aria-controls="create-workspace-dialog" aria-keyshortcuts="Meta+j Control+j">
                            <Icons.Plus size={16} className="shrink-0" aria-hidden="true" />
                            <span className="min-w-0 text-left">New Workspace</span>
                            <div className="ml-auto hidden shrink-0 items-center gap-1 rounded-lg border p-1 text-xs md:flex">
                                <Icons.Command size={12} aria-hidden="true" />
                                J
                            </div>
                        </BlueButton>
                    </div>
                    <div className="flex flex-col gap-2 text-muted font-casual">
                        <p className="tracking-[0.14em] text-xs uppercase font-medium">Workspace</p>
                        <div>
                            {workspaces.map((workspace) => (
                                <NavLink
                                    key={workspace.name}
                                    onClick={onNavigate}
                                    to={workspace.path}
                                    end={workspace.path === '/'}
                                    className={({ isActive }) => `flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg border-l-2 px-2 py-3 text-left cursor-pointer text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent-hover ${isActive
                                        ? 'border-accent-hover bg-accent/10 text-accent-hover'
                                        : 'border-transparent text-muted hover:bg-border'
                                        }`}
                                >
                                    <workspace.lucideIcon size={16} className="shrink-0" aria-hidden="true" />
                                    <span className="min-w-0 truncate">{workspace.name}</span>
                                </NavLink>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-4">
                <div className="min-w-0 flex-1 font-casual">
                    <p className="truncate text-sm font-semibold text-foreground" title={accountName}>{accountName}</p>
                    <p className="text-xs text-muted">Your account</p>
                </div>
                <div className="ml-3 shrink-0">
                    <UserButton />
                </div>
            </div>
        </nav>
    );
};

const Navbar = (props: NavbarProps) => {
    const drawer = useRef<HTMLDialogElement>(null);
    const closeDrawer = () => drawer.current?.close();
    const { onCreateWorkspace } = props;

    useEffect(() => {
        const handleShortcut = (event: KeyboardEvent) => {
            if (event.key.toLowerCase() !== 'j' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.isComposing) return;
            event.preventDefault();
            if (event.repeat || document.getElementById('create-workspace-dialog')?.hasAttribute('open')) return;
            drawer.current?.close();
            onCreateWorkspace();
        };
        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, [onCreateWorkspace]);

    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 48rem)');
        const closeOnDesktop = () => {
            if (desktop.matches) drawer.current?.close();
        };
        desktop.addEventListener('change', closeOnDesktop);
        return () => desktop.removeEventListener('change', closeOnDesktop);
    }, []);

    return (
        <aside className="sticky top-0 h-dvh w-16 shrink-0 self-start bg-background md:w-64">
            <div className="flex flex-col items-center gap-4 py-4 md:hidden">
                <div className="rounded-xl bg-primary p-2" aria-label="Meridian">
                    <Icons.PencilSparkles className="text-background" size={16} aria-hidden="true" />
                </div>
                <button
                    type="button"
                    aria-label="Open navigation"
                    aria-haspopup="dialog"
                    aria-controls="mobile-navigation"
                    onClick={() => drawer.current?.showModal()}
                    className="cursor-pointer flex min-h-11 min-w-11 items-center justify-center rounded-xl text-primary hover:bg-border focus-visible:outline-2 focus-visible:outline-accent-hover"
                >
                    <Icons.Menu size={24} aria-hidden="true" />
                </button>
            </div>
            <div className="hidden h-full overflow-y-auto overscroll-contain md:flex">
                <NavigationContent {...props} />
            </div>
            <dialog
                ref={drawer}
                id="mobile-navigation"
                aria-label="Meridian navigation"
                onClick={(event) => {
                    if (event.target === event.currentTarget) closeDrawer();
                }}
                className="fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-full max-w-xs border-0 bg-background p-0 text-foreground backdrop:bg-foreground/40"
            >
                <div className="flex min-h-full flex-col">
                    <div className="flex justify-end px-4 pt-4">
                        <button
                            type="button"
                            autoFocus
                            onClick={closeDrawer}
                            aria-label="Close navigation"
                            className="cursor-pointer flex min-h-11 min-w-11 items-center justify-center rounded-xl text-primary hover:bg-border focus-visible:outline-2 focus-visible:outline-accent-hover"
                        >
                            <Icons.X size={24} aria-hidden="true" />
                        </button>
                    </div>
                    <div className="flex flex-1">
                        <NavigationContent {...props} onNavigate={closeDrawer} onCreateWorkspace={() => { closeDrawer(); props.onCreateWorkspace(); }} />
                    </div>
                </div>
            </dialog>
        </aside>
    );
};

export default Navbar;
