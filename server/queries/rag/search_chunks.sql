SELECT c.document_id, c.chunk_index, c.content, c.page_number,
       1 - (c.embedding <=> %s::vector) AS similarity
FROM meridian.document_chunks AS c
JOIN meridian.workspace_documents AS wd
  ON wd.document_id = c.document_id
WHERE wd.workspace_id = %s
  AND c.embedding IS NOT NULL
ORDER BY c.embedding <=> %s::vector
LIMIT %s;
