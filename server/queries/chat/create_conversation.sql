INSERT INTO meridian.chat_conversations (id, workspace_id, owner_id, title)
VALUES (%s, %s, %s, %s)
ON CONFLICT (id) DO NOTHING;
