'use client';

import { useState, useEffect, useCallback } from 'react';
import useSWR from 'swr';
import { getWorkspaceId } from './workspace';

export interface ProjectSummary {
  project_id: string;
  project_name: string;
  count: number;
  thumbs: string[];
}

export interface ProjectItemRow {
  id: string;
  result_url: string | null;
  cover_url: string | null;
  result_type: string;
  prompt: string | null;
  model_id: string | null;
  credit_cost: number | null;
  job_created_at: string | null;
  created_at: string;
}

// ── useProjects — list all projects for current workspace ──

export function useProjects() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  useEffect(() => {
    getWorkspaceId().then(setWorkspaceId).catch(() => {});
  }, []);

  const { data, isLoading, mutate } = useSWR(
    workspaceId ? ['projects', workspaceId] : null,
    async ([, wsId]) => {
      const res = await fetch(`/api/projects?workspace_id=${wsId}`);
      if (!res.ok) throw new Error('Failed to fetch projects');
      const d = await res.json();
      return d.projects as ProjectSummary[];
    },
    { revalidateOnFocus: false, dedupingInterval: 30_000 },
  );

  const projects = data ?? [];
  const loading = isLoading;

  const refresh = useCallback(() => { mutate(); }, [mutate]);

  // Create a new project with the given name and job IDs
  const createProject = useCallback(async (name: string, jobIds: string[]) => {
    const wsId = await getWorkspaceId();
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspace_id: wsId, name, job_ids: jobIds }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed' }));
      throw new Error(err.error);
    }
    const result = await res.json();
    mutate(); // refresh project list
    return result as { project_id: string; name: string; added: number };
  }, [mutate]);

  // Add jobs to an existing project
  const addToProject = useCallback(async (projectId: string, jobIds: string[]) => {
    const res = await fetch(`/api/projects/${projectId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_ids: jobIds }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed' }));
      throw new Error(err.error);
    }
    const result = await res.json();
    mutate(); // refresh project list (counts/thumbs may have changed)
    return result as { added: number };
  }, [mutate]);

  return { projects, loading, refresh, createProject, addToProject };
}

// ── useProjectItems — items for a single project, pre-signed URLs ──

export function useProjectItems(projectId: string | null) {
  const { data, isLoading, mutate } = useSWR(
    projectId ? ['projectItems', projectId] : null,
    async ([, pid]) => {
      const res = await fetch(`/api/projects/${pid}`);
      if (!res.ok) throw new Error('Failed to fetch project items');
      const d = await res.json();
      return d as { project_name: string; items: ProjectItemRow[] };
    },
    { revalidateOnFocus: false, dedupingInterval: 30_000 },
  );

  return {
    projectName: data?.project_name ?? '',
    items: data?.items ?? [],
    loading: isLoading,
    mutate,
  };
}
