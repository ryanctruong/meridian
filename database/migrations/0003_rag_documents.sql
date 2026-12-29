BEGIN;

-- Embeddings are derived data. Original files remain the source of truth in GCS.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE meridian.document_processing (
    document_id uuid PRIMARY KEY
        REFERENCES meridian.documents (id) ON DELETE CASCADE,
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'ready', 'failed')),
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    error_message text,
    updated_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz
);

CREATE INDEX document_processing_queue_idx
    ON meridian.document_processing (status, updated_at, document_id);

CREATE TABLE meridian.document_chunks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id uuid NOT NULL
        REFERENCES meridian.documents (id) ON DELETE CASCADE,
    chunk_index integer NOT NULL CHECK (chunk_index >= 0),
    content text NOT NULL CHECK (length(content) > 0),
    page_number integer CHECK (page_number IS NULL OR page_number > 0),
    embedding vector(768),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (document_id, chunk_index)
);

CREATE INDEX document_chunks_document_idx
    ON meridian.document_chunks (document_id, chunk_index);

-- The workspace filter is applied by joining document_chunks to
-- workspace_documents during retrieval.
CREATE INDEX document_chunks_embedding_hnsw_idx
    ON meridian.document_chunks USING hnsw (embedding vector_cosine_ops)
    WHERE embedding IS NOT NULL;

INSERT INTO meridian.document_processing (document_id)
SELECT id FROM meridian.documents
ON CONFLICT (document_id) DO NOTHING;

CREATE FUNCTION meridian.enqueue_document_processing()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO meridian.document_processing (document_id, status, attempts, error_message, updated_at, completed_at)
    VALUES (NEW.id, 'pending', 0, NULL, now(), NULL)
    ON CONFLICT (document_id) DO UPDATE
        SET status = 'pending',
            attempts = 0,
            error_message = NULL,
            updated_at = now(),
            completed_at = NULL;
    RETURN NEW;
END;
$$;

CREATE TRIGGER documents_enqueue_processing
AFTER INSERT ON meridian.documents
FOR EACH ROW
EXECUTE FUNCTION meridian.enqueue_document_processing();

COMMIT;
