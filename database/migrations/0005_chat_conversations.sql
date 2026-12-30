-- Run once in Neon's SQL editor after the document/attachment SQL.
BEGIN;

CREATE TABLE meridian.chat_conversations (
    id uuid PRIMARY KEY,
    workspace_id uuid NOT NULL,
    owner_id uuid NOT NULL REFERENCES meridian.users(id) ON DELETE CASCADE,
    title text NOT NULL CHECK (length(title) BETWEEN 1 AND 90),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (workspace_id, owner_id)
        REFERENCES meridian.workspaces(id, owner_id) ON DELETE CASCADE
);

CREATE INDEX chat_conversations_workspace_owner_idx
    ON meridian.chat_conversations(workspace_id, owner_id, updated_at DESC);

CREATE TABLE meridian.chat_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id uuid NOT NULL REFERENCES meridian.chat_conversations(id) ON DELETE CASCADE,
    request_id uuid NOT NULL,
    position bigint GENERATED ALWAYS AS IDENTITY,
    role text NOT NULL CHECK (role IN ('user', 'assistant')),
    content text NOT NULL CHECK (length(content) BETWEEN 1 AND 20000),
    citations jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(citations) = 'array'),
    answer_status text CHECK (answer_status IN ('answered', 'insufficient_evidence', 'processing', 'no_documents')),
    model text,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (conversation_id, request_id, role)
);

CREATE INDEX chat_messages_conversation_position_idx
    ON meridian.chat_messages(conversation_id, position);

COMMIT;
