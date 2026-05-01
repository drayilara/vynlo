
ALTER TABLE jobs ADD COLUMN dismissed boolean NOT NULL DEFAULT false;

CREATE POLICY "Users can update own jobs"
  ON jobs FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
