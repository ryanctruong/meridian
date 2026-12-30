SELECT count(*)::int AS attached,
       count(*) FILTER (WHERE p.status = 'ready')::int AS ready,
       count(*) FILTER (WHERE p.status IS NULL OR p.status IN ('pending', 'processing'))::int AS pending,
       count(*) FILTER (WHERE p.status = 'failed')::int AS failed
FROM meridian.workspace_documents wd
JOIN meridian.documents d ON d.id = wd.document_id AND d.owner_id = wd.owner_id
LEFT JOIN meridian.document_processing p ON p.document_id = d.id
WHERE wd.workspace_id = %s AND wd.owner_id = %s AND d.status = 'ready';
