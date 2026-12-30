UPDATE meridian.document_processing
SET status = 'failed', error_message = %s, updated_at = now(), completed_at = NULL,
    next_attempt_at = now() + make_interval(secs => %s),
    lease_token = NULL, lease_expires_at = NULL
WHERE document_id = %s AND lease_token = %s AND status = 'processing';
