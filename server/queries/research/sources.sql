SELECT d.id, d.name, COALESCE(p.status, 'pending') AS processing_status
FROM meridian.workspace_documents wd
JOIN meridian.documents d ON d.id = wd.document_id AND d.owner_id = wd.owner_id
LEFT JOIN meridian.document_processing p ON p.document_id = d.id
WHERE wd.workspace_id = %s AND wd.owner_id = %s AND d.status = 'ready'
ORDER BY d.id
FOR KEY SHARE OF d, wd;
