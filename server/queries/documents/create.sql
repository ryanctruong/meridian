INSERT INTO meridian.documents
    (id, owner_id, name, content_hash, size_bytes, mime_type, bucket, object_key, storage_generation)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s);
