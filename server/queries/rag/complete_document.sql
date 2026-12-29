UPDATE meridian.document_processing
SET status = 'ready',
    error_message = NULL,
    updated_at = now(),
    completed_at = now()
WHERE document_id = %s;
