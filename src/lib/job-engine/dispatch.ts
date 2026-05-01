import Replicate from 'replicate';
import type { Vendor } from './types';

const KIE_BASE = 'https://api.kie.ai/api/v1';

interface DispatchResult {
  vendorJobId: string;
}

/**
 * Dispatches a job to the appropriate vendor API.
 * The payload is already vendor-specific (built by the frontend).
 * We inject auth, callback URL, and extract the vendor job ID from the response.
 */
export async function dispatchToVendor(
  vendor: Vendor,
  modelId: string,
  payload: Record<string, unknown>,
  jobId?: string,
): Promise<DispatchResult> {
  if (vendor === 'kie') {
    return dispatchToKie(modelId, payload);
  }
  if (vendor === 'replicate') {
    return dispatchToReplicate(modelId, payload);
  }
  if (vendor === 'heygen') {
    return dispatchToHeyGen(payload, jobId);
  }
  throw new Error(`Unknown vendor: ${vendor}`);
}

// ── Kie AI ──

async function dispatchToKie(
  modelId: string,
  payload: Record<string, unknown>,
): Promise<DispatchResult> {
  const apiKey = process.env.KIE_API_KEY;
  if (!apiKey) throw new Error('KIE_API_KEY is not set');

  const callBackUrl = buildWebhookUrl('kie');

  // Veo uses a different endpoint and flat body shape
  const isVeo = modelId.startsWith('veo');
  const url = isVeo
    ? `${KIE_BASE}/veo/generate`
    : `${KIE_BASE}/jobs/createTask`;

  const body = isVeo
    ? { ...payload, callBackUrl }
    : { ...payload, callBackUrl };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie dispatch failed (${res.status}): ${text}`);
  }

  const result = await res.json();
  const vendorJobId = result.data?.taskId ?? result.task_id ?? result.id;
  if (!vendorJobId) {
    throw new Error(`Kie response missing task ID: ${JSON.stringify(result)}`);
  }

  return { vendorJobId: String(vendorJobId) };
}

// ── Replicate ──

async function dispatchToReplicate(
  modelId: string,
  payload: Record<string, unknown>,
): Promise<DispatchResult> {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) throw new Error('REPLICATE_API_TOKEN is not set');

  const replicate = new Replicate({ auth: token });
  const webhookUrl = buildWebhookUrl('replicate');

  const { input, ...rest } = payload as { input?: Record<string, unknown> };
  const isVersioned = modelId.includes(':');

  const prediction = await replicate.predictions.create({
    ...(isVersioned
      ? { version: modelId.split(':')[1] }
      : { model: modelId as `${string}/${string}` }),
    input: (input ?? rest) as Record<string, unknown>,
    webhook: webhookUrl,
    webhook_events_filter: ['completed'],
  });

  if (!prediction.id) {
    throw new Error(`Replicate response missing prediction ID`);
  }

  return { vendorJobId: prediction.id };
}

// ── HeyGen ──

async function dispatchToHeyGen(
  payload: Record<string, unknown>,
  jobId?: string,
): Promise<DispatchResult> {
  const apiKey = process.env.HEYGEN_API_KEY;
  if (!apiKey) throw new Error('HEYGEN_API_KEY is not set');

  const callbackUrl = buildWebhookUrl('heygen');

  const body: Record<string, unknown> = {
    ...payload,
    callback_url: callbackUrl,
  };
  if (jobId) {
    body.callback_id = jobId;
  }

  const res = await fetch('https://api.heygen.com/v3/videos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HeyGen dispatch failed (${res.status}): ${text}`);
  }

  const result = await res.json();
  const vendorJobId = result.data?.video_id ?? result.video_id;
  if (!vendorJobId) {
    throw new Error(`HeyGen response missing video_id: ${JSON.stringify(result)}`);
  }

  return { vendorJobId: String(vendorJobId) };
}

// ── Helpers ──

function buildWebhookUrl(vendor: string): string {
  const base = process.env.WEBHOOK_BASE_URL;
  if (!base) throw new Error('WEBHOOK_BASE_URL is not set');
  return `${base}/api/webhooks/${vendor}`;
}
