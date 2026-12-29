INSERT INTO meridian.workspaces (owner_id, name)
VALUES (%s, %s)
RETURNING id, name;
