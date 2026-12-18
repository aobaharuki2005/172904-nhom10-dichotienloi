CREATE SCHEMA IF NOT EXISTS knowledge;

CREATE TABLE knowledge.documents (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  source text NOT NULL,
  content text NOT NULL,
  checksum text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE knowledge.chunks (
  id uuid PRIMARY KEY,
  document_id uuid NOT NULL REFERENCES knowledge.documents(id) ON DELETE CASCADE,
  ordinal integer NOT NULL CHECK (ordinal >= 0),
  content text NOT NULL,
  UNIQUE (document_id, ordinal)
);

CREATE TABLE knowledge.chunk_embeddings (
  chunk_id uuid NOT NULL REFERENCES knowledge.chunks(id) ON DELETE CASCADE,
  model text NOT NULL,
  dims integer NOT NULL CHECK (dims > 0),
  embedding jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (chunk_id, model),
  CHECK (jsonb_typeof(embedding) = 'array')
);

CREATE INDEX knowledge_chunks_document_idx ON knowledge.chunks(document_id, ordinal);
CREATE INDEX knowledge_embeddings_model_idx ON knowledge.chunk_embeddings(model);
