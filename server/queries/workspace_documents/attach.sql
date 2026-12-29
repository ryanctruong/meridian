INSERT INTO meridian.workspace_documents (workspace_id, document_id, owner_id)
VALUES (%s, %s, %s)
ON CONFLICT (workspace_id, document_id) DO NOTHING;
