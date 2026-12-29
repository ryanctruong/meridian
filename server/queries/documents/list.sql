SELECT d.id, d.name, d.size_bytes, d.mime_type, d.status, d.created_at,
       COALESCE(array_agg(wd.workspace_id ORDER BY wd.workspace_id)
           FILTER (WHERE wd.workspace_id IS NOT NULL), '{}'::uuid[]) AS workspace_ids
FROM meridian.documents d
LEFT JOIN meridian.workspace_documents wd ON wd.document_id = d.id AND wd.owner_id = d.owner_id
WHERE d.owner_id = %s
GROUP BY d.id
ORDER BY d.created_at DESC, d.id;
