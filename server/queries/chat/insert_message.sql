INSERT INTO meridian.chat_messages
    (conversation_id, request_id, role, content, citations, answer_status, model)
VALUES (%s, %s, %s, %s, %s, %s, %s);
