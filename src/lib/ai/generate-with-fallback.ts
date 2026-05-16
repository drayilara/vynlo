import { generateText, generateObject, type GenerateTextResult, type GenerateObjectResult } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import type { z } from 'zod';

const PRIMARY = anthropic('claude-sonnet-4-6');
const FALLBACK = openai('gpt-4o');

/**
 * generateText with automatic fallback from Claude → GPT-4o.
 * Any error from Claude immediately falls back to GPT-4o.
 */
export async function generateTextWithFallback(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  opts: Record<string, any>,
): Promise<GenerateTextResult<never, never>> {
  try {
    return await generateText({ ...opts, model: PRIMARY, maxRetries: 1 } as any) as any;
  } catch (err) {
    console.warn('[ai] primary (Claude) failed, falling back to GPT-4o:', err);
    return await generateText({ ...opts, model: FALLBACK } as any) as any;
  }
}

/**
 * generateObject with automatic fallback from Claude → GPT-4o.
 * Any error from Claude immediately falls back to GPT-4o.
 */
export async function generateObjectWithFallback<T extends z.ZodType>(
  opts: Record<string, any> & { schema: T },
): Promise<GenerateObjectResult<z.infer<T>>> {
  try {
    return await generateObject({ ...opts, model: PRIMARY, maxRetries: 1 } as any) as any;
  } catch (err) {
    console.warn('[ai] primary (Claude) failed, falling back to GPT-4o:', err);
    return await generateObject({ ...opts, model: FALLBACK } as any) as any;
  }
}
