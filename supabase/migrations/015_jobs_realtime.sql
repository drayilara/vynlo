-- Enable Supabase Realtime on jobs table for instant UI updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.jobs;
