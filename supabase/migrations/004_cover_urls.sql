-- Add cover_urls column for thumbnails/posters (parallel array to result_urls)
ALTER TABLE jobs ADD COLUMN cover_urls text[] NOT NULL DEFAULT '{}';
