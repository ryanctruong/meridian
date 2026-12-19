import { useState } from 'react';
import * as Icons from '../../util/icons';

const workspaces = [
    { "name": "Overview", "lucideIcon": Icons.LayoutGrid },
    { "name": "Chat", "lucideIcon": Icons.MessageCircle },
    { "name": "Documents", "lucideIcon": Icons.FileText },
    { "name": "Workspaces", "lucideIcon": Icons.Folder },
    { "name": "Research", "lucideIcon": Icons.Compass },
    { "name": "Playground", "lucideIcon": Icons.SlidersHorizontal }
]

const Navbar = () => {
    const [selectedWorkspace, setSelectedWorkspace] = useState('Overview');

    return (
        <nav className="min-h-screen w-64 bg-background p-4 flex flex-col justify-between">
            <div className="flex flex-col">
                <div className="flex items-center gap-2 border-b-2 border-border pb-4">
                    <div className="bg-primary p-2 rounded-xl">
                        <Icons.PencilSparkles className="text-background" size={16} />
                    </div>
                    <p className="text-2xl leading-none font-medium font-professional">Meridian</p>
                </div>
                <div className="flex flex-col gap-8 py-4 border-b-2 border-border">
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 p-2 rounded-xl font-casual text-sm border border-border bg-white">
                            <div className="flex gap-2 items-center">
                                <div className="bg-highlight p-2 rounded-lg">
                                    <Icons.Layers size={16} />
                                </div>
                                <div className="min-w-0 text-sm">
                                    <p className="text-muted">Workspace</p>
                                    <p className="truncate">Create Workspace</p>
                                </div>
                            </div>
                            <Icons.ChevronsUpDown size={16} />
                        </div>
                        <button className="flex items-center gap-2 p-2 bg-primary text-background rounded-xl font-casual text-sm">
                            <Icons.Plus size={16} />
                            New Conversations
                            <div className="flex gap-2 items-center border p-1 text-xs rounded-lg">
                                <Icons.Command size={12} />
                                J
                            </div>
                        </button>
                    </div>
                    <div className="flex flex-col gap-2 text-muted font-casual">
                        <p className="tracking-[0.14em] text-xs uppercase font-medium">Workspace</p>
                        <div>
                            {workspaces.map((workspace) => (
                                <button
                                    key={workspace.name}
                                    type="button"
                                    aria-pressed={selectedWorkspace === workspace.name}
                                    onClick={() => setSelectedWorkspace(workspace.name)}
                                    className={`flex w-full min-w-0 items-center gap-2 rounded-lg border-l-2 px-2 py-3 text-left cursor-pointer text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent-hover ${selectedWorkspace === workspace.name
                                        ? 'border-accent-hover bg-accent/10 text-accent-hover'
                                        : 'border-transparent text-muted hover:bg-border'
                                        }`}
                                >
                                    <workspace.lucideIcon size={16} className="shrink-0" aria-hidden="true" />
                                    <span className="min-w-0 truncate">{workspace.name}</span>
                                </button>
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
};

export default Navbar;