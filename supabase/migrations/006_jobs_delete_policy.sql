create policy "Users can delete their own jobs"
  on public.jobs for delete
  using (auth.uid() = user_id);
