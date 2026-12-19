import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import { Menu, X } from 'lucide-react';
import * as Icons from '../../util/icons';

const workspaces = [
    { "name": "Overview", "lucideIcon": Icons.LayoutGrid, "path": "/" },
    { "name": "Chat", "lucideIcon": Icons.MessageCircle, "path": "/chat" },
    { "name": "Documents", "lucideIcon": Icons.FileText, "path": "/documents" },
    { "name": "Workspaces", "lucideIcon": Icons.Folder, "path": "/workspaces" },
    { "name": "Research", "lucideIcon": Icons.Compass, "path": "/research" },
    { "name": "Playground", "lucideIcon": Icons.SlidersHorizontal, "path": "/playground" }
]

const NavigationContent = ({ onNavigate }: { onNavigate?: () => void }) => (
        <nav aria-label="Main navigation" className="flex min-h-full w-full min-w-0 flex-col justify-between gap-8 bg-background p-4">
            <div className="flex flex-col">
                <div className="flex items-center gap-2 border-b-2 border-border pb-4">
                    <div className="bg-primary p-2 rounded-xl">
                        <Icons.PencilSparkles className="text-background" size={16} />
                    </div>
                    <p className="text-2xl leading-none font-medium font-professional">Meridian</p>
                </div>
                <div className="flex flex-col gap-8 py-4 border-b-2 border-border">
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 p-2 rounded-xl font-casual text-sm border border-border bg-surface">
                            <div className="flex min-w-0 gap-2 items-center">
                                <div className="bg-highlight p-2 rounded-lg">
                                    <Icons.Layers size={16} />
                                </div>
                                <div className="min-w-0 text-sm">
                                    <p className="text-muted">Workspace</p>
                                    <p className="truncate">Create Workspace</p>
                                </div>
                            </div>
                            <Icons.ChevronsUpDown size={16} className="shrink-0" aria-hidden="true" />
                        </div>
                        <button type="button" className="flex min-h-11 items-center gap-2 p-2 bg-primary text-background rounded-xl font-casual text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover">
                            <Icons.Plus size={16} className="shrink-0" aria-hidden="true" />
                            <span className="min-w-0 text-left">New Conversations</span>
                            <div className="ml-auto hidden shrink-0 items-center gap-1 rounded-lg border p-1 text-xs md:flex">
                                <Icons.Command size={12} />
                                J
                            </div>
                        </button>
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
                <div className="flex flex-col font-professional">
                    <p className="text-muted font-semibold">Ryan Truong</p>
                </div>
                <div className="text-primary">
                    <Icons.PersonEllipse size={25} />
                </div>
            </div>
        </nav>
);

const Navbar = () => {
    const drawer = useRef<HTMLDialogElement>(null);
    const closeDrawer = () => drawer.current?.close();

    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 48rem)');
        const closeOnDesktop = () => {
            if (desktop.matches) drawer.current?.close();
        };
        desktop.addEventListener('change', closeOnDesktop);
        return () => desktop.removeEventListener('change', closeOnDesktop);
    }, []);

    return (
        <aside className="w-16 shrink-0 bg-background md:w-64">
            <div className="sticky top-0 flex flex-col items-center gap-4 py-4 md:hidden">
                <div className="rounded-xl bg-primary p-2" aria-label="Meridian">
                    <Icons.PencilSparkles className="text-background" size={16} aria-hidden="true" />
                </div>
                <button
                    type="button"
                    aria-label="Open navigation"
                    aria-haspopup="dialog"
                    aria-controls="mobile-navigation"
                    onClick={() => drawer.current?.showModal()}
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-primary hover:bg-border focus-visible:outline-2 focus-visible:outline-accent-hover"
                >
                    <Menu size={24} aria-hidden="true" />
                </button>
            </div>
            <div className="hidden min-h-dvh md:flex">
                <NavigationContent />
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
                            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-primary hover:bg-border focus-visible:outline-2 focus-visible:outline-accent-hover"
                        >
                            <X size={24} aria-hidden="true" />
                        </button>
                    </div>
                    <div className="flex flex-1">
                        <NavigationContent onNavigate={closeDrawer} />
                    </div>
                </div>
            </dialog>
        </aside>
    );
};

export default Navbar;