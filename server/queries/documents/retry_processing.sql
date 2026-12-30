UPDATE meridian.document_processing p
SET status = 'pending', attempts = 0, error_message = NULL,
    completed_at = NULL, next_attempt_at = now(), updated_at = now(),
    lease_token = NULL, lease_expires_at = NULL
FROM meridian.documents d
WHERE p.document_id = d.id AND d.id = %s AND d.owner_id = %s
  AND d.status = 'ready' AND p.status = 'failed'
RETURNING p.document_id;
