SELECT id, owner_id, name, content_hash, size_bytes, mime_type,
       bucket, object_key, storage_generation, status, created_at
FROM meridian.documents
WHERE id = %s AND owner_id = %s;
