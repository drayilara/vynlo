
INSERT INTO storage.buckets (id, name, public)
VALUES ('uploads', 'uploads', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access on uploads"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'uploads');


CREATE POLICY "Service role insert on uploads"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'uploads');

CREATE TABLE public.uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('image', 'audio', 'video')),
  filename text NOT NULL,
  storage_path text NOT NULL,
  public_url text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL,
  duration_seconds numeric,
  visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_uploads_user ON public.uploads (user_id, created_at DESC);
CREATE INDEX idx_uploads_type ON public.uploads (user_id, type);
