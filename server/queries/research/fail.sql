UPDATE meridian.research_runs
SET execution_status = 'failed', execution_error = %s, progress_message = 'Research needs attention',
    lease_token = NULL, lease_expires_at = NULL, finished_at = now(), updated_at = clock_timestamp()
WHERE id = %s AND lease_token = %s AND execution_status = 'running';
