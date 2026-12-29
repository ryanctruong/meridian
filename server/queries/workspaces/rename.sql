UPDATE meridian.workspaces
SET name = %s, updated_at = now()
WHERE id = %s AND owner_id = %s
RETURNING id, name;
