UPDATE meridian.research_runs
SET execution_status = 'failed', execution_error = 'The worker stopped after the final attempt. Create a new research plan to try again.',
    progress_message = 'Worker interrupted', lease_token = NULL, lease_expires_at = NULL,
    finished_at = now(), updated_at = clock_timestamp()
WHERE execution_status = 'running' AND lease_expires_at <= now() AND attempts >= %s;
