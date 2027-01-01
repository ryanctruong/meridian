WITH next_run AS (
    SELECT id FROM meridian.research_runs
    WHERE status = 'approved' AND attempts < %s
      AND (execution_status = 'queued'
           OR (execution_status = 'running' AND lease_expires_at <= now()))
    ORDER BY created_at
    FOR UPDATE SKIP LOCKED LIMIT 1
)
UPDATE meridian.research_runs r
SET execution_status = 'running', attempts = attempts + 1, lease_token = %s,
    lease_expires_at = now() + make_interval(secs => %s), started_at = now(), finished_at = NULL,
    progress_step = 0, progress_message = 'Checking approved sources', execution_error = NULL,
    updated_at = clock_timestamp()
FROM next_run WHERE r.id = next_run.id
RETURNING r.*;
