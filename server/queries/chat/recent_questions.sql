SELECT content FROM meridian.chat_messages
WHERE conversation_id = %s AND role = 'user' ORDER BY position DESC LIMIT 4;
