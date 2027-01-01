UPDATE meridian.research_runs
SET progress_step = %s, progress_message = %s,
    lease_expires_at = now() + make_interval(secs => %s), updated_at = clock_timestamp()
WHERE id = %s AND lease_token = %s AND execution_status = 'running'
  AND lease_expires_at > now()
RETURNING id;
