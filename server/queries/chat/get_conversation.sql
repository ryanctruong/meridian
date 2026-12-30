SELECT id, workspace_id, title, updated_at FROM meridian.chat_conversations
WHERE id = %s AND workspace_id = %s AND owner_id = %s;
