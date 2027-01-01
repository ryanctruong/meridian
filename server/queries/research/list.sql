SELECT * FROM meridian.research_runs
WHERE workspace_id = %s AND owner_id = %s
ORDER BY updated_at DESC, id
LIMIT 50;
