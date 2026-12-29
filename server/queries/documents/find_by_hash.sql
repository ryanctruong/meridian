SELECT id, status
FROM meridian.documents
WHERE owner_id = %s AND content_hash = %s;
