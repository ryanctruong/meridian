import { PencilSparkles, Layers, ChevronsUpDown, Plus, Command } from 'lucide-react';

const Navbar = () => {
    return (
        <nav className="min-h-screen w-64 bg-background px-4">
            <div className="flex items-center gap-2 py-4 border-b-2 border-border">
                <div className="bg-primary p-2 rounded-xl">
                    <PencilSparkles className="text-background" size={16} />
                </div>
                <p className="text-2xl leading-none font-medium font-professional">Meridian</p>
            </div>

            <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 p-2 rounded-xl font-casual text-sm border border-border">
                        <div className="bg-highlight p-2 rounded-lg">
                            <Layers size={16} />
                        </div>
                        <div className="min-w-0 text-sm">
                            <p className="text-muted">Workspace</p>
                            <p className="truncate">Software Engineering</p>
                        </div>
                        <ChevronsUpDown size={16} />

                    </div>

                    <button className="flex items-center gap-2 p-2 bg-primary text-background rounded-xl font-casual text-sm">
                        <Plus size={16} />
                        New Conversations
                        <div className="flex gap-2 items-center border p-1 text-xs rounded-lg">
                            <Command size={12} />
                            J
                        </div>
                    </button>
                </div>
            </div>


        </nav>
    );
};

export default Navbar;