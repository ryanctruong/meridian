UPDATE meridian.document_processing
SET status = 'failed', error_message = 'Worker lease expired after the final processing attempt.',
    lease_token = NULL, lease_expires_at = NULL, updated_at = now()
WHERE status = 'processing' AND lease_expires_at <= now() AND attempts >= %s;
