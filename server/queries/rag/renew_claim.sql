UPDATE meridian.document_processing
SET lease_expires_at = now() + make_interval(secs => %s), updated_at = now()
WHERE document_id = %s AND lease_token = %s AND status = 'processing'
RETURNING document_id;
