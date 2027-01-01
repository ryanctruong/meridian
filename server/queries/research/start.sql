UPDATE meridian.research_runs
SET execution_status = 'queued', execution_id = %s, external_search_consent = %s,
    progress_step = 0, progress_message = 'Waiting for the research worker', execution_error = NULL,
    report = NULL, evidence = '[]'::jsonb, lease_token = NULL, lease_expires_at = NULL,
    started_at = NULL, finished_at = NULL, updated_at = clock_timestamp()
WHERE id = %s AND owner_id = %s AND workspace_id = %s
RETURNING *;
