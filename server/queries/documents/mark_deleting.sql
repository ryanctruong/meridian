UPDATE meridian.documents SET status = 'deleting'
WHERE id = %s AND owner_id = %s;
