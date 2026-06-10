'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import useSWRInfinite from 'swr/infinite';
import { createClient } from '@/lib/supabase/client';
import type { JobInput, JobRow } from '@/lib/job-engine/types';
import { resolveSignedUrls } from './resolve-signed-urls';
import { getWorkspaceId } from './workspace';

// ── useSubmitJob ──

export class JobSubmitError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'JobSubmitError';
    this.status = status;
  }
}

export function useSubmitJob() {
  const submitJob = useCallback(async (input: Omit<JobInput, 'workspace_id'>) => {
    const workspaceId = await getWorkspaceId();
    console.log('[jobs] submitting:', input.tool, input.model_id);
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, workspace_id: workspaceId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      if (res.status === 402 || res.status === 403) {
        // Billing / model gate — expected outcomes, not errors
        console.info('[jobs] blocked by gate:', err.error);
      } else {
        console.error('[jobs] submit failed:', err);
      }
      throw new JobSubmitError(err.error || 'Failed to submit job', res.status);
    }
    const result = await res.json() as { id: string; status: string };
    console.log('[jobs] created:', result.id, result.status);
    return result;
  }, []);

  return { submitJob };
}

// ── useActiveJobs — polls multiple jobs by ID until each reaches terminal state ──

const POLL_INTERVAL = 30_000;

export function useActiveJobs(opts?: {
  onCreditRefund?: (credits: number) => void;
  onJobCompleted?: () => void;
}) {
  const onCreditRefundRef = useRef(opts?.onCreditRefund);
  onCreditRefundRef.current = opts?.onCreditRefund;
  const onJobCompletedRef = useRef(opts?.onJobCompleted);
  onJobCompletedRef.current = opts?.onJobCompleted;

  const [jobs, setJobs] = useState<Map<string, JobRow>>(new Map());
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;
  const trackedIdsRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const poll = useCallback(async () => {
    const ids = [...trackedIdsRef.current];
    if (ids.length === 0) return;

    try {
      // Poll all tracked jobs and resolve signed URLs in a single pass
      const fetched = await Promise.all(
        ids.map(async (id) => {
          const res = await fetch(`/api/jobs/${id}`);
          if (!res.ok) return null;
          return await res.json() as JobRow;
        }),
      );

      const validJobs = fetched.filter((j): j is JobRow => j !== null);
      const resolved = await resolveSignedUrls(validJobs);

      if (!mountedRef.current) return;

      // Detect completions by comparing resolved jobs against the current snapshot
      const prev = jobsRef.current;
      const completedJobs = resolved.filter(job =>
        (job.status === 'succeeded' || job.status === 'failed') &&
        (prev.get(job.id)?.status === 'queued' || prev.get(job.id)?.status === 'running'),
      );

      // Stop tracking terminal jobs (before state update, outside updater)
      for (const job of resolved) {
        if (job.status === 'succeeded' || job.status === 'failed') {
          trackedIdsRef.current.delete(job.id);
        }
      }

      // Update state (pure — no side effects inside the updater)
      setJobs(current => {
        const next = new Map(current);
        for (const job of resolved) {
          next.set(job.id, job);
        }
        return next;
      });

      // Fire callbacks after state update
      for (const job of completedJobs) {
        if (job.billing_status === 'released' && job.credit_cost) {
          onCreditRefundRef.current?.(job.credit_cost);
        }
      }
      if (completedJobs.length > 0) onJobCompletedRef.current?.();

      // Continue polling if there are still active jobs
      if (trackedIdsRef.current.size > 0 && mountedRef.current) {
        timerRef.current = setTimeout(poll, POLL_INTERVAL);
      }
    } catch (err) {
      console.error('[jobs] poll error:', err);
      if (trackedIdsRef.current.size > 0 && mountedRef.current) {
        timerRef.current = setTimeout(poll, POLL_INTERVAL);
      }
    }
  }, []);

  const track = useCallback((jobId: string) => {
    trackedIdsRef.current.add(jobId);
    // Add a placeholder immediately so the card appears
    setJobs(prev => {
      const next = new Map(prev);
      if (!next.has(jobId)) {
        next.set(jobId, {
          id: jobId,
          status: 'queued',
          result_urls: [],
          cover_urls: [],
          result_type: null,
          prompt: '',
          model_id: '',
          vendor: '',
          tool: '',
          workspace_id: '',
          user_id: '',
          payload: {},
          vendor_job_id: null,
          error_message: null,
          created_at: new Date().toISOString(),
          started_at: null,
          completed_at: null,
          dispatched_at: null,
          credit_cost: null,
          billing_mode: 'wallet',
          billing_status: 'none',
          actual_duration_s: null,
          dismissed: false,
          is_first_video: false,
        } satisfies JobRow);
      }
      return next;
    });
    // Restart polling cycle
    if (timerRef.current) clearTimeout(timerRef.current);
    poll();
  }, [poll]);

  // Remove a job from the active map (e.g. after dismiss)
  const dismiss = useCallback((jobId: string) => {
    trackedIdsRef.current.delete(jobId);
    setJobs(prev => {
      const next = new Map(prev);
      next.delete(jobId);
      return next;
    });
  }, []);

  // On mount, resume any active jobs + subscribe to Realtime
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    let supabase: ReturnType<typeof createClient> | null = null;

    async function resume() {
      try {
        const workspaceId = await getWorkspaceId();
        const res = await fetch(`/api/jobs?workspace_id=${workspaceId}`);
        if (!res.ok) return;
        const data: JobRow[] = await res.json();
        if (!mountedRef.current) return;

        if (data.length > 0) {
          // Only resume jobs that are still active — skip terminal ones
          setJobs(prev => {
            const next = new Map(prev);
            for (const job of data) {
              if (job.status === 'queued' || job.status === 'running') {
                next.set(job.id, job);
                trackedIdsRef.current.add(job.id);
              }
            }
            return next;
          });
          if (trackedIdsRef.current.size > 0) poll();
        }

        // Subscribe to Realtime updates for this workspace's jobs
        supabase = createClient();
        channelRef.current = supabase
          .channel(`jobs-${workspaceId}`)
          .on('postgres_changes', {
            event: 'UPDATE',
            schema: 'public',
            table: 'jobs',
            filter: `workspace_id=eq.${workspaceId}`,
          }, (payload) => {
            const row = payload.new as JobRow;
            // Merge the new row into any card we're already showing so late
            // updates (e.g. persistence swapping temp URLs for permanent Supabase
            // URLs, plus covers/duration) land without a reload.
            setJobs(prev => {
              if (!prev.has(row.id)) return prev;
              const next = new Map(prev);
              next.set(row.id, { ...next.get(row.id)!, ...row });
              return next;
            });
            if (trackedIdsRef.current.has(row.id)) {
              if (timerRef.current) clearTimeout(timerRef.current);
              poll();
            }
          })
          .subscribe((status) => {
            // On reconnect, poll immediately to catch missed events
            if (status === 'SUBSCRIBED' && trackedIdsRef.current.size > 0) {
              if (timerRef.current) clearTimeout(timerRef.current);
              poll();
            }
          });
      } catch {
        // Not authenticated — ignore
      }
    }

    resume();
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (channelRef.current && supabase) {
        supabase.removeChannel(channelRef.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Convert map to sorted array (newest first) for rendering — memoized to avoid downstream re-renders
  const activeJobs = useMemo(
    () => Array.from(jobs.values())
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [jobs],
  );

  return { activeJobs, track, dismiss };
}

// ── useJobHistory — SWR-cached paginated completed jobs from DB ──

const PAGE_SIZE = 15;

export function useJobHistory() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [wsReady, setWsReady] = useState(false);

  useEffect(() => {
    getWorkspaceId()
      .then(setWorkspaceId)
      .catch(() => {})
      .finally(() => setWsReady(true));
  }, []);

  const getKey = (pageIndex: number, prevData: JobRow[] | null) => {
    if (!workspaceId) return null;
    if (prevData && prevData.length < PAGE_SIZE) return null;
    return ['jobHistory', workspaceId, pageIndex * PAGE_SIZE] as const;
  };

  const fetcher = async ([, wsId, offset]: readonly [string, string, number]) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('workspace_id', wsId)
      .in('status', ['succeeded', 'failed'])
      .eq('dismissed', false)
      .order('created_at', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    return resolveSignedUrls(data as JobRow[]);
  };

  const { data, size, setSize, isLoading, isValidating, mutate } = useSWRInfinite(
    getKey,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateFirstPage: true,
      dedupingInterval: 30_000, // 30s — short enough to catch new completions, long enough to avoid spam
    },
  );

  const history = useMemo(() => data?.flat() ?? [], [data]);
  const hasMore = data ? (data[data.length - 1]?.length ?? 0) === PAGE_SIZE : false;
  const loading = isLoading || !wsReady;

  const loadMore = useCallback(() => {
    if (!isValidating) setSize(s => s + 1);
  }, [isValidating, setSize]);

  const refresh = useCallback(() => {
    mutate();
  }, [mutate]);

  // Optimistically remove a job from the cached pages
  const removeItem = useCallback((jobId: string) => {
    mutate(
      (pages) => pages?.map(page => page.filter(j => j.id !== jobId)),
      { revalidate: false },
    );
  }, [mutate]);

  return { history, hasMore, loading, loadMore, refresh, removeItem };
}
