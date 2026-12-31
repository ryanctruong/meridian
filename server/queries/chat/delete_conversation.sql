DELETE FROM meridian.chat_conversations
WHERE id = %s AND workspace_id = %s AND owner_id = %s
RETURNING id;
