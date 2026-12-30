SELECT content FROM meridian.chat_messages
WHERE conversation_id = %s AND request_id = %s AND role = 'user';
