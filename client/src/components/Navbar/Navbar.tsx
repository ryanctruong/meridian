import { PencilSparkles } from 'lucide-react';

const Navbar = () => {
    return (
        <nav className="min-h-screen w-fit flex flex-col bg-background px-4">
            <div className="flex items-center justify-center gap-2 py-4 border-b-2 border-border">
                <div className="bg-primary p-2 rounded-xl">
                    <PencilSparkles className="text-background" size={16} />
                </div>
                <p className="text-2xl leading-none font-medium font-professional">Meridian</p>
            </div>
        </nav>
    );
};

export default Navbar;