export type Vendor = 'kie' | 'replicate' | 'heygen';

export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed';

export type ResultType = 'image' | 'video';

/** What the frontend POSTs to create a job. user_id is extracted from the auth session server-side. */
export interface JobInput {
  workspace_id: string;
  tool: string;
  model_id: string;
  vendor: Vendor;
  prompt: string;
  payload: Record<string, unknown>;
  result_type: ResultType | null;
  credit_cost?: number;
}

/** Mirrors the DB `jobs` table 1:1. */
export interface JobRow {
  id: string;
  workspace_id: string;
  user_id: string;
  tool: string;
  model_id: string;
  vendor: string;
  prompt: string;
  payload: Record<string, unknown>;
  vendor_job_id: string | null;
  status: JobStatus;
  error_message: string | null;
  result_urls: string[];
  cover_urls: string[];
  result_type: ResultType | null;
  credit_cost: number | null;
  billing_mode: 'wallet' | 'trial';
  billing_status: 'none' | 'reserved' | 'captured' | 'released';
  actual_duration_s: number | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  dispatched_at: string | null;
  dismissed: boolean;
  is_first_video: boolean;
}

/** API response shape. Aliased to JobRow now; can diverge later. */
export type Job = JobRow;
