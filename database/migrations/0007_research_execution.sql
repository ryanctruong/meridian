BEGIN;

ALTER TABLE meridian.research_runs
    ADD COLUMN execution_status text NOT NULL DEFAULT 'idle'
        CHECK (execution_status IN ('idle', 'queued', 'running', 'completed', 'failed', 'cancelled')),
    ADD COLUMN execution_id uuid,
    ADD COLUMN external_search_consent boolean NOT NULL DEFAULT false,
    ADD COLUMN attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    ADD COLUMN progress_step integer NOT NULL DEFAULT 0 CHECK (progress_step >= 0),
    ADD COLUMN progress_message text NOT NULL DEFAULT '',
    ADD COLUMN execution_error text,
    ADD COLUMN started_at timestamptz,
    ADD COLUMN finished_at timestamptz,
    ADD COLUMN lease_token uuid,
    ADD COLUMN lease_expires_at timestamptz,
    ADD COLUMN report jsonb CHECK (report IS NULL OR jsonb_typeof(report) = 'object'),
    ADD COLUMN evidence jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(evidence) = 'array'),
    ADD COLUMN execution_model text,
    ADD CONSTRAINT research_execution_approved CHECK (execution_status = 'idle' OR status = 'approved'),
    ADD CONSTRAINT research_completed_report CHECK ((execution_status = 'completed') = (report IS NOT NULL));

CREATE INDEX research_execution_queue_idx ON meridian.research_runs(created_at)
    WHERE execution_status = 'queued';
CREATE INDEX research_execution_lease_idx ON meridian.research_runs(lease_expires_at)
    WHERE execution_status = 'running';

COMMIT;
