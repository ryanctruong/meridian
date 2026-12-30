-- Run once in Neon's SQL editor after 0003_rag_documents.sql.
BEGIN;

ALTER TABLE meridian.document_processing
    ADD COLUMN lease_token uuid,
    ADD COLUMN lease_expires_at timestamptz,
    ADD COLUMN next_attempt_at timestamptz NOT NULL DEFAULT now();

-- Let the new worker recover jobs left behind by an older worker.
UPDATE meridian.document_processing
SET lease_expires_at = now()
WHERE status = 'processing';

CREATE INDEX document_processing_due_idx
    ON meridian.document_processing (next_attempt_at, updated_at, document_id)
    WHERE status IN ('pending', 'failed');

CREATE INDEX document_processing_lease_idx
    ON meridian.document_processing (lease_expires_at)
    WHERE status = 'processing';

COMMIT;
