SELECT id, workspace_id, title, updated_at FROM meridian.chat_conversations
WHERE workspace_id = %s AND owner_id = %s
ORDER BY updated_at DESC, id;
