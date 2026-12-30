SELECT id, role, content, citations, answer_status, created_at
FROM meridian.chat_messages WHERE conversation_id = %s ORDER BY position;
