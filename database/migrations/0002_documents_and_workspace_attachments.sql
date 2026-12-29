BEGIN;

-- Composite foreign keys below enforce that attachments belong to one account.
ALTER TABLE meridian.workspaces
    ADD CONSTRAINT workspaces_id_owner_unique UNIQUE (id, owner_id);

CREATE TABLE meridian.documents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES meridian.users(id) ON DELETE CASCADE,
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 255),
    content_hash text NOT NULL CHECK (content_hash ~ '^[0-9a-f]{64}$'),
    size_bytes bigint NOT NULL CHECK (size_bytes BETWEEN 1 AND 20971520),
    mime_type text NOT NULL,
    bucket text NOT NULL CHECK (length(bucket) > 0),
    object_key text NOT NULL CHECK (length(object_key) > 0),
    storage_generation bigint NOT NULL CHECK (storage_generation > 0),
    status text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'deleting')),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT documents_owner_hash_unique UNIQUE (owner_id, content_hash),
    CONSTRAINT documents_id_owner_unique UNIQUE (id, owner_id),
    CONSTRAINT documents_storage_unique UNIQUE (bucket, object_key)
);

CREATE INDEX documents_owner_created_idx ON meridian.documents (owner_id, created_at DESC, id);

CREATE TABLE meridian.workspace_documents (
    workspace_id uuid NOT NULL,
    document_id uuid NOT NULL,
    owner_id uuid NOT NULL,
    attached_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id, document_id),
    FOREIGN KEY (workspace_id, owner_id)
        REFERENCES meridian.workspaces (id, owner_id) ON DELETE CASCADE,
    FOREIGN KEY (document_id, owner_id)
        REFERENCES meridian.documents (id, owner_id) ON DELETE CASCADE
);

CREATE INDEX workspace_documents_document_owner_idx
    ON meridian.workspace_documents (document_id, owner_id);

COMMIT;
