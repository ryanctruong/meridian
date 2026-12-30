SELECT d.id, d.owner_id, d.name, d.content_hash, d.size_bytes, d.mime_type,
       d.bucket, d.object_key, d.storage_generation, d.status, d.created_at,
       COALESCE(p.status, 'pending') AS processing_status
FROM meridian.documents d
LEFT JOIN meridian.document_processing p ON p.document_id = d.id
WHERE d.id = %s AND d.owner_id = %s;
