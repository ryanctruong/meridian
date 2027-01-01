SELECT id FROM meridian.research_runs
WHERE id = %s AND lease_token = %s AND execution_status = 'running'
  AND lease_expires_at > now()
FOR UPDATE;
