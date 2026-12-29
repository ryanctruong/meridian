INSERT INTO meridian.document_chunks
    (document_id, chunk_index, content, page_number, embedding)
VALUES (%s, %s, %s, %s, %s::vector);
