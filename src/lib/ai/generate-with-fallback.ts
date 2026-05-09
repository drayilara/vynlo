import { generateText, generateObject, type GenerateTextResult, type GenerateObjectResult } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import type { z } from 'zod';

const PRIMARY = anthropic('claude-sonnet-4-6');
const FALLBACK = openai('gpt-4o');

/** 4xx errors are client-side bugs — don't waste a fallback call on them. */
function isClientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const status = 'statusCode' in err ? (err as { statusCode: number }).statusCode : null;
  if (status && status >= 400 && status < 500) return true;
  if ('lastError' in err) return isClientError((err as { lastError: unknown }).lastError);
  return false;
}

/**
 * generateText with automatic fallback from Claude → GPT-4o.
 * Falls back on server errors, overload, timeouts. Throws on 4xx (client bugs).
 */
export async function generateTextWithFallback(
  opts: Omit<Parameters<typeof generateText>[0], 'model'>,
): Promise<GenerateTextResult<never, never>> {
  try {
    return await generateText({ ...opts, model: PRIMARY, maxRetries: 1 });
  } catch (err) {
    if (isClientError(err)) throw err;
    console.warn('[ai] primary (Claude) failed, falling back to GPT-4o:', err);
    return await generateText({ ...opts, model: FALLBACK });
  }
}

/**
 * generateObject with automatic fallback from Claude → GPT-4o.
 * Falls back on server errors, overload, timeouts. Throws on 4xx (client bugs).
 */
export async function generateObjectWithFallback<T extends z.ZodType>(
  opts: Omit<Parameters<typeof generateObject>[0], 'model' | 'schema' | 'output'> & { schema: T },
): Promise<GenerateObjectResult<z.infer<T>, never>> {
  try {
    return await generateObject({ ...opts, model: PRIMARY, maxRetries: 1 });
  } catch (err) {
    if (isClientError(err)) throw err;
    console.warn('[ai] primary (Claude) failed, falling back to GPT-4o:', err);
    return await generateObject({ ...opts, model: FALLBACK });
  }
}
