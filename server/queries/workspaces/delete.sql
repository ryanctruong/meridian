DELETE FROM meridian.workspaces
WHERE id = %s AND owner_id = %s
RETURNING id;
