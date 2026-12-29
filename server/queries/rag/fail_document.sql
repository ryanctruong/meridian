UPDATE meridian.document_processing
SET status = 'failed',
    error_message = %s,
    updated_at = now(),
    completed_at = NULL
WHERE document_id = %s;
