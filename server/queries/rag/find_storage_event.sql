SELECT d.id AS document_id, d.status AS document_status,
       p.status, p.attempts, p.lease_expires_at, p.next_attempt_at
FROM meridian.documents d
JOIN meridian.document_processing p ON p.document_id = d.id
WHERE d.bucket = %s AND d.object_key = %s AND d.storage_generation = %s;
