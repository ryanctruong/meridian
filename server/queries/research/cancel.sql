UPDATE meridian.research_runs
SET execution_status = 'cancelled', lease_token = NULL, lease_expires_at = NULL,
    progress_message = 'Research cancelled', finished_at = now(), updated_at = clock_timestamp()
WHERE id = %s AND owner_id = %s AND workspace_id = %s
  AND execution_status IN ('queued', 'running')
RETURNING *;
