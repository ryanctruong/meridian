SELECT c.id
FROM meridian.document_chunks c
JOIN meridian.documents d ON d.id = c.document_id
JOIN meridian.workspace_documents wd ON wd.document_id = d.id AND wd.owner_id = d.owner_id
JOIN meridian.document_processing p ON p.document_id = d.id
WHERE c.id = ANY(%s::uuid[]) AND wd.workspace_id = %s AND wd.owner_id = %s
  AND d.status = 'ready' AND p.status = 'ready'
FOR KEY SHARE OF c, d, wd;
