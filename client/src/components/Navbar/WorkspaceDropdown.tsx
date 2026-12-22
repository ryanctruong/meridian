import { useEffect, useId, useRef, useState } from 'react';
import * as Icons from '../../util/icons';
import type { Workspace } from '../../hooks/useWorkspaces';
import WhiteBox from '../WhiteBox/WhiteBox';

type WorkspaceDropdownProps = {
    workspaces: Workspace[];
    activeId: string;
    onSelectWorkspace: (id: string) => void;
};

const WorkspaceDropdown = ({ workspaces, activeId, onSelectWorkspace }: WorkspaceDropdownProps) => {
    const [open, setOpen] = useState(false);
    const container = useRef<HTMLDivElement>(null);
    const menuId = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const selected = workspaces.find(workspace => workspace.id === activeId);

    useEffect(() => {
        if (!open) return;
        const dismiss = (event: PointerEvent) => {
            if (!container.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener('pointerdown', dismiss);
        return () => document.removeEventListener('pointerdown', dismiss);
    }, [open]);

    const focusItem = (index: number) => {
        const items = menu.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]');
        if (items?.length) items[(index + items.length) % items.length].focus();
    };
    const close = () => {
        setOpen(false);
        trigger.current?.focus();
    };

    return (
        <div ref={container} className="relative min-w-0 font-casual text-sm" onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }} onKeyDown={(event) => {
            if (event.key === 'Escape' && open) {
                event.preventDefault();
                event.stopPropagation();
                close();
            }
        }}>
            <WhiteBox as="button" padding="snug"
                ref={trigger}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                disabled={!workspaces.length}
                onClick={() => setOpen(!open)}
                onKeyDown={(event) => {
                    if (workspaces.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                        event.preventDefault();
                        setOpen(true);
                        requestAnimationFrame(() => focusItem(event.key === 'ArrowUp' ? -1 : 0));
                    }
                }}
                className={`cursor-pointer flex min-h-16 w-full items-center gap-3 text-left text-foreground transition-colors hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover disabled:cursor-default disabled:hover:border-border ${open ? 'border-accent/40' : ''}`}
            >
                <span className="shrink-0 rounded-lg bg-highlight p-2 text-primary"><Icons.Layers size={18} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted">Workspace</span>
                    <span className="block truncate font-medium" title={selected?.name}>{selected?.name ?? 'Create Workspace'}</span>
                </span>
                <Icons.ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-muted ${open ? 'rotate-180' : ''}`} />
            </WhiteBox>
            {open && (
                <WhiteBox padding="compact"
                    ref={menu}
                    id={menuId}
                    role="menu"
                    aria-label="Switch workspace"
                    className="absolute top-full z-20 mt-2 max-h-64 w-full overflow-y-auto shadow-lg"
                    onKeyDown={(event) => {
                        const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]') ?? []);
                        const index = items.indexOf(document.activeElement as HTMLButtonElement);
                        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
                            event.preventDefault();
                            focusItem(event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : index + (event.key === 'ArrowDown' ? 1 : -1));
                        }
                    }}
                >
                    {workspaces.map(workspace => (
                        <div key={workspace.id} role="none" className={`flex items-center gap-0.5 rounded-lg ${workspace.id === activeId ? 'bg-highlight/60 text-primary' : 'text-foreground hover:bg-background-secondary'}`}>
                        <button
                            type="button"
                            role="menuitemradio"
                            aria-checked={workspace.id === activeId}
                            onClick={() => { onSelectWorkspace(workspace.id); close(); }}
                            className="cursor-pointer flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-left focus-visible:outline-2 focus-visible:outline-accent-hover"
                        >
                            {workspace.id === activeId
                                ? <Icons.Check size={16} className="shrink-0" aria-hidden="true" />
                                : <Icons.Layers size={16} className="shrink-0 text-muted" aria-hidden="true" />}
                            <span className="min-w-0 flex-1 wrap-break-word">{workspace.name}</span>
                        </button>
                        </div>
                    ))}
                </WhiteBox>
            )}
        </div>
    );
};

export default WorkspaceDropdown;
