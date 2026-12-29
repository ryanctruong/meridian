DELETE FROM meridian.workspace_documents
WHERE workspace_id = %s AND document_id = %s AND owner_id = %s;
