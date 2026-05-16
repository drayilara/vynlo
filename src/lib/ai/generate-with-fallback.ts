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
  opts: Omit<Parameters<typeof generateText>[0], 'model'>,
): Promise<GenerateTextResult<never, never>> {
  try {
    return await generateText({ ...opts, model: PRIMARY, maxRetries: 1 });
  } catch (err) {
    console.warn('[ai] primary (Claude) failed, falling back to GPT-4o:', err);
    return await generateText({ ...opts, model: FALLBACK });
  }
}

/**
 * generateObject with automatic fallback from Claude → GPT-4o.
 * Any error from Claude immediately falls back to GPT-4o.
 */
export async function generateObjectWithFallback<T extends z.ZodType>(
  opts: Omit<Parameters<typeof generateObject>[0], 'model' | 'schema' | 'output'> & { schema: T },
): Promise<GenerateObjectResult<z.infer<T>, never>> {
  try {
    return await generateObject({ ...opts, model: PRIMARY, maxRetries: 1 });
  } catch (err) {
    console.warn('[ai] primary (Claude) failed, falling back to GPT-4o:', err);
    return await generateObject({ ...opts, model: FALLBACK });
  }
}
