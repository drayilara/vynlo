
INSERT INTO storage.buckets (id, name, public)
VALUES ('results', 'results', false)
ON CONFLICT (id) DO NOTHING;


CREATE POLICY "Service role full access on results"
  ON storage.objects FOR ALL
  USING (bucket_id = 'results');
