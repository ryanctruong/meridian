import * as Icons from '../../util/icons';

const FirstWorkspace = () => {
    return (
        <div className="flex justify-center items-center min-h-screen w-full">
            <div className="flex flex-col gap-8 max-w-2xl">
                <div className="w-fit bg-highlight border-border border p-4 rounded-lg text-accent-hover">
                    <Icons.Layers size={32} />
                </div>
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2">
                        <div className="h-px w-4 bg-accent-hover"></div>
                        <p className="tracking-[0.14em] text-sm uppercase font-medium text-muted">Welcome to Meridian!</p>
                    </div>
                    <p className="text-5xl font-professional font-medium">Create your first workspace</p>
                    <p className="text-muted font-casual">A workspace keeps your documents, conversations, and research together. Give it a name to get started. You can add sources whenever you’re ready.</p>
                </div>
                <button className="flex items-center gap-2 p-2 bg-primary text-background rounded-xl font-casual w-fit">
                    <Icons.Plus size={16} />
                    Create Workspace
                </button>
                <div className="flex items-center justify-betwee gap-4 n py-4 border-t border-border font-casual">
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <Icons.FileText size={16} />
                            <p>Documents</p>
                        </div>
                        <p className="text-sm text-muted">Keep papers and notes together.</p>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <Icons.MessageCircle size={16} />
                            <p>Conversations</p>
                        </div>
                        <p className="text-sm text-muted">Ask questions about your sources.</p>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <Icons.Compass size={16} />
                            <p>Research</p>
                        </div>
                        <p className="text-sm text-muted">Build reports with citations.</p>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default FirstWorkspace;