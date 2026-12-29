SELECT workspace_id FROM meridian.workspace_documents
WHERE document_id = %s AND owner_id = %s
ORDER BY workspace_id;
