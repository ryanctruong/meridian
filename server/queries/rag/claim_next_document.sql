WITH next_document AS (
    SELECT p.document_id
    FROM meridian.document_processing p
    JOIN meridian.documents d ON d.id = p.document_id AND d.status = 'ready'
    WHERE p.attempts < %s
      AND ((p.status IN ('pending', 'failed') AND p.next_attempt_at <= now())
           OR (p.status = 'processing' AND p.lease_expires_at <= now()))
      AND (%s::uuid IS NULL OR p.document_id = %s::uuid)
    ORDER BY p.next_attempt_at, p.updated_at, p.document_id
    FOR UPDATE OF p SKIP LOCKED
    LIMIT 1
)
UPDATE meridian.document_processing AS p
SET status = 'processing', attempts = p.attempts + 1,
    error_message = NULL, updated_at = now(), lease_token = %s,
    lease_expires_at = now() + make_interval(secs => %s)
FROM next_document
WHERE p.document_id = next_document.document_id
RETURNING p.document_id, p.attempts, p.lease_token;
