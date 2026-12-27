-- Knowledge Base & Vector Search for NutriMind AI Coach (RAG)
-- Enables pgvector, creates knowledge_chunks table, and retrieval function

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS public.knowledge_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  source TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'nutrition_guidelines',
  content TEXT NOT NULL,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.knowledge_chunks TO authenticated;
GRANT SELECT ON public.knowledge_chunks TO anon;
GRANT ALL ON public.knowledge_chunks TO service_role;

ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;

-- Chunks are public nutrition reference materials; any authenticated or anon user can read them
CREATE POLICY "knowledge_chunks_read_all"
  ON public.knowledge_chunks FOR SELECT
  USING (true);

-- HNSW vector index for sub-millisecond cosine distance lookups
CREATE INDEX IF NOT EXISTS knowledge_chunks_embedding_hnsw_idx
  ON public.knowledge_chunks USING hnsw (embedding vector_cosine_ops);

-- Full-text search index for hybrid / keyword fallback search
CREATE INDEX IF NOT EXISTS knowledge_chunks_content_fts_idx
  ON public.knowledge_chunks USING gin (to_tsvector('english', title || ' ' || content));

-- Similarity search function
CREATE OR REPLACE FUNCTION match_knowledge_chunks (
  query_embedding vector(768),
  match_threshold float DEFAULT 0.65,
  match_count int DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  source TEXT,
  url TEXT,
  category TEXT,
  content TEXT,
  similarity float
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    k.id,
    k.title,
    k.source,
    k.url,
    k.category,
    k.content,
    1 - (k.embedding <=> query_embedding) AS similarity
  FROM public.knowledge_chunks k
  WHERE k.embedding IS NOT NULL
    AND 1 - (k.embedding <=> query_embedding) > match_threshold
  ORDER BY k.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

