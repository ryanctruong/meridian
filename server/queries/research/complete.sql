UPDATE meridian.research_runs
SET execution_status = 'completed', report = %s, evidence = %s, execution_model = %s,
    progress_step = %s, progress_message = 'Report complete', execution_error = NULL,
    lease_token = NULL, lease_expires_at = NULL, finished_at = now(), updated_at = clock_timestamp()
WHERE id = %s AND lease_token = %s AND execution_status = 'running'
RETURNING id;
