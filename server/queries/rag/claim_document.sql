WITH next_document AS (
    SELECT document_id
    FROM meridian.document_processing
    WHERE status IN ('pending', 'failed')
      AND attempts < %s
    ORDER BY updated_at, document_id
    FOR UPDATE SKIP LOCKED
    LIMIT 1
)
UPDATE meridian.document_processing AS processing
SET status = 'processing',
    attempts = processing.attempts + 1,
    error_message = NULL,
    updated_at = now()
FROM next_document
WHERE processing.document_id = next_document.document_id
RETURNING processing.document_id, processing.attempts;
