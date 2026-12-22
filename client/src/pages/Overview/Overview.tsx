const Overview = ({ workspace }: { workspace: { id: string; name: string } }) => {
    return (
        <div>
            <h1 className="text-success font-casual">Overview Page for {workspace.name}</h1>
        </div>
    )
}

export default Overview;