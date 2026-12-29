DELETE FROM meridian.documents
WHERE id = %s AND owner_id = %s AND status = 'deleting';
