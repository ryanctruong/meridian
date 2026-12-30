UPDATE meridian.chat_conversations SET updated_at = clock_timestamp() WHERE id = %s;
