-- First video at cost: trial users get their first video generation at API cost (no margin).
-- Flag on trial_credits tracks whether the workspace has successfully generated a first video.
-- Tag on jobs marks which jobs were charged at the first-video at-cost rate.

ALTER TABLE trial_credits
  ADD COLUMN first_video_generated boolean NOT NULL DEFAULT false;

ALTER TABLE public.jobs
  ADD COLUMN is_first_video boolean NOT NULL DEFAULT false;
