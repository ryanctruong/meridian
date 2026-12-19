import * as Icons from '../../util/icons';

const features = [
    { name: 'Documents', description: 'Keep papers and notes together.', Icon: Icons.FileText },
    { name: 'Conversations', description: 'Ask questions about your sources.', Icon: Icons.MessageCircle },
    { name: 'Research', description: 'Build reports with citations.', Icon: Icons.Compass },
];

const FirstWorkspace = () => {
    return (
        <div className="flex justify-center items-center min-h-[calc(100vh-2rem)] w-full">
            <div className="flex flex-col gap-8 max-w-3xl">
                <div className="w-fit bg-highlight border-border border p-4 rounded-lg text-accent-hover">
                    <Icons.Layers size={32} aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2">
                        <div className="h-px w-4 bg-accent-hover" aria-hidden="true" />
                        <p className="tracking-[0.14em] text-sm uppercase font-medium text-muted">Welcome to Meridian!</p>
                    </div>
                    <h1 className="text-5xl font-professional font-medium">Create your first workspace</h1>
                    <p className="text-muted font-casual">A workspace keeps your documents, conversations, and research together. Give it a name to get started. You can add sources whenever you’re ready.</p>
                </div>
                <button type="button" className="flex items-center gap-2 p-2 bg-primary text-background rounded-xl font-casual w-fit transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover">
                    <Icons.Plus size={16} aria-hidden="true" />
                    Create Workspace
                </button>
                <div className="flex items-start justify-between gap-4 py-4 border-t border-border font-casual">
                    {features.map(({ name, description, Icon }) => (
                        <div key={name} className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                                <Icon size={16} aria-hidden="true" />
                                <p>{name}</p>
                            </div>
                            <p className="text-sm text-muted">{description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default FirstWorkspace;
