SELECT id, name, mime_type, bucket, object_key, storage_generation, size_bytes
FROM meridian.documents
WHERE id = %s AND status = 'ready';
