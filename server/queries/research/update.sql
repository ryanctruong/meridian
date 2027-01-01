UPDATE meridian.research_runs
SET plan = %s, status = %s, approved_at = %s, revision = revision + 1, updated_at = clock_timestamp()
WHERE id = %s AND workspace_id = %s AND owner_id = %s AND revision = %s
  AND status = 'awaiting_approval'
RETURNING *;
