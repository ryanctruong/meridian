UPDATE meridian.document_processing
SET status = 'ready', error_message = NULL, updated_at = now(), completed_at = now(),
    lease_token = NULL, lease_expires_at = NULL
WHERE document_id = %s AND lease_token = %s AND status = 'processing';
