SELECT p.document_id
FROM meridian.document_processing p
JOIN meridian.documents d ON d.id = p.document_id AND d.status = 'ready'
WHERE p.document_id = %s AND p.lease_token = %s AND p.status = 'processing'
FOR UPDATE OF p, d;
