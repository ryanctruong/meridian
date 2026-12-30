WITH scoped_chunks AS MATERIALIZED (
    SELECT c.id AS chunk_id, c.document_id, c.chunk_index, c.content, c.page_number,
           c.embedding, d.name AS document_name
    FROM meridian.document_chunks c
    JOIN meridian.documents d ON d.id = c.document_id
    JOIN meridian.workspace_documents wd ON wd.document_id = d.id AND wd.owner_id = d.owner_id
    JOIN meridian.workspaces w ON w.id = wd.workspace_id AND w.owner_id = wd.owner_id
    JOIN meridian.document_processing p ON p.document_id = d.id
    WHERE wd.workspace_id = %s AND wd.owner_id = %s
      AND d.status = 'ready' AND p.status = 'ready' AND c.embedding IS NOT NULL
)
SELECT chunk_id, document_id, chunk_index, content, page_number, document_name,
       1 - (embedding <=> %s::vector) AS similarity
FROM scoped_chunks
ORDER BY embedding <=> %s::vector, chunk_id
LIMIT %s;
