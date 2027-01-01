SELECT count(*) AS count FROM meridian.research_runs
WHERE owner_id = %s AND execution_status IN ('queued', 'running');
