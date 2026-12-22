import * as Icons from '../../util/icons';
import BlueButton from "../../components/BlueButton/BlueButton";

const Overview = ({ workspace }: { workspace: { id: string; name: string } }) => {
    return (
        <div className="flex justify-center items-center min-h-[calc(100dvh-2rem)] w-full py-8 lg:py-0">
            <div className="flex w-full min-w-0 max-w-4xl flex-col gap-6 lg:gap-8">
                <div className="flex flex-col gap-4 pb-4 border-b border-border">
                    <div className="flex items-center gap-2">
                        <div className="h-px w-4 shrink-0 bg-accent-hover" aria-hidden="true" />
                        <p className="tracking-[0.14em] text-xs lg:text-sm uppercase font-medium text-muted">Your Research Hub</p>
                    </div>
                    <h1 className="text-3xl lg:text-4xl font-professional font-semibold">{workspace.name}</h1>
                    <div className="flex items-center justify-between">
                        <p className="text-muted font-casual">Your workspace is ready. Add a document to start asking questions about your sources.</p>
                        <BlueButton>
                            <Icons.Upload className="h-4 w-4 mr-2" aria-hidden="true" />
                            Add Documents
                        </BlueButton>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Overview;