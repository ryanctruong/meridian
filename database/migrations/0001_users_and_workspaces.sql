BEGIN;

CREATE SCHEMA IF NOT EXISTS meridian;

CREATE TABLE meridian.users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    clerk_user_id text NOT NULL UNIQUE CHECK (length(clerk_user_id) > 0),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE meridian.workspaces (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES meridian.users(id) ON DELETE CASCADE,
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120 AND name = btrim(name)),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX workspaces_owner_created_idx ON meridian.workspaces (owner_id, created_at, id);

COMMIT;
