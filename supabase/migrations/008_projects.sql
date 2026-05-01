-- Projects table: each row is one asset in a project.
-- Rows sharing the same project_id form a project.

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  project_name text NOT NULL,
  job_id uuid REFERENCES public.jobs(id) ON DELETE SET NULL,
  result_url text NOT NULL,
  cover_url text,
  result_type text NOT NULL CHECK (result_type IN ('image', 'video')),
  prompt text,
  model_id text,
  job_created_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Prevent duplicate assets in the same project
CREATE UNIQUE INDEX idx_projects_unique_job
  ON public.projects (project_id, job_id) WHERE job_id IS NOT NULL;

-- Fast listing by workspace
CREATE INDEX idx_projects_workspace ON public.projects (workspace_id, project_id);

-- Fast project detail queries
CREATE INDEX idx_projects_detail ON public.projects (project_id, created_at DESC);

-- RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own workspace projects"
  ON public.projects FOR SELECT
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE created_by = auth.uid())
  );

CREATE POLICY "Users can insert into own workspace projects"
  ON public.projects FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT id FROM public.workspaces WHERE created_by = auth.uid())
  );

CREATE POLICY "Users can update own workspace projects"
  ON public.projects FOR UPDATE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE created_by = auth.uid())
  )
  WITH CHECK (
    workspace_id IN (SELECT id FROM public.workspaces WHERE created_by = auth.uid())
  );

CREATE POLICY "Users can delete own workspace projects"
  ON public.projects FOR DELETE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE created_by = auth.uid())
  );
