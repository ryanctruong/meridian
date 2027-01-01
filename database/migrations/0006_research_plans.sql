BEGIN;

CREATE TABLE meridian.research_runs (
    id uuid PRIMARY KEY,
    owner_id uuid NOT NULL REFERENCES meridian.users(id) ON DELETE CASCADE,
    workspace_id uuid NOT NULL,
    question text NOT NULL CHECK (length(question) BETWEEN 1 AND 4000),
    source_mode text NOT NULL CHECK (source_mode IN ('external', 'workspace', 'combined')),
    source_documents jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_documents) = 'array'),
    plan jsonb NOT NULL CHECK (jsonb_typeof(plan) = 'object'),
    status text NOT NULL DEFAULT 'awaiting_approval' CHECK (status IN ('awaiting_approval', 'approved')),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    model text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    approved_at timestamptz,
    FOREIGN KEY (workspace_id, owner_id) REFERENCES meridian.workspaces(id, owner_id) ON DELETE CASCADE,
    CHECK ((status = 'approved') = (approved_at IS NOT NULL)),
    CHECK (source_mode <> 'external' OR source_documents = '[]'::jsonb)
);

CREATE INDEX research_runs_workspace_owner_updated_idx
    ON meridian.research_runs(workspace_id, owner_id, updated_at DESC);

COMMIT;
