import * as Icons from '../../util/icons';
import BlueButton from '../../components/BlueButton/BlueButton';
import { useNavigate } from 'react-router';

const Documents = ({ workspace }: { workspace: { name: string } }) => {
    const navigate = useNavigate();

    return (
        <div className="flex min-h-[calc(100dvh-2rem)] w-full items-center justify-center py-4">
            <div className="flex w-full min-w-0 max-w-5xl flex-col gap-4">
                <header className="flex flex-col gap-3 border-b border-border pb-4">
                    <div className="flex items-center gap-2 font-casual text-sm text-muted">
                        <Icons.Layers size={16} className="text-accent-hover" aria-hidden="true" />
                        {workspace.name}
                    </div>
                    <h1 className="wrap-break-word font-professional text-3xl leading-tight font-medium text-foreground md:text-4xl">
                        Documents
                    </h1>
                    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                        <p className="max-w-lg font-casual text-sm leading-relaxed text-muted">
                            Search and manage the sources in this workspace.
                        </p>
                        <BlueButton onClick={() => navigate('/documents')} className="w-full shrink-0 justify-center sm:w-auto">
                            <Icons.Upload size={16} className="shrink-0" aria-hidden="true" />
                            Upload Documents
                        </BlueButton>
                    </div>
                </header>
            </div>
        </div>
    );
};

export default Documents;