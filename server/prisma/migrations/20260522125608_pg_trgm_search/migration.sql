-- Enable pg_trgm extension for trigram fuzzy matching + GIN index acceleration
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Text title
CREATE INDEX IF NOT EXISTS idx_texts_title_trgm ON texts USING gin (title gin_trgm_ops);

-- Text content (large column, index build may take a while)
CREATE INDEX IF NOT EXISTS idx_texts_content_trgm ON texts USING gin (content gin_trgm_ops);

-- Person name
CREATE INDEX IF NOT EXISTS idx_persons_name_trgm ON persons USING gin (name gin_trgm_ops);

-- Person full name
CREATE INDEX IF NOT EXISTS idx_persons_full_name_trgm ON persons USING gin (full_name gin_trgm_ops);

-- Person description
CREATE INDEX IF NOT EXISTS idx_persons_description_trgm ON persons USING gin (description gin_trgm_ops);

-- Event title
CREATE INDEX IF NOT EXISTS idx_events_title_trgm ON events USING gin (title gin_trgm_ops);

-- Event description
CREATE INDEX IF NOT EXISTS idx_events_description_trgm ON events USING gin (description gin_trgm_ops);
