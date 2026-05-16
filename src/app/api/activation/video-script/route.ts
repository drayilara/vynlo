import { z } from 'zod';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateObjectWithFallback } from '@/lib/ai/generate-with-fallback';
import { resizeForLLM } from '@/lib/ai/resize-for-llm';
import { VIDEO_SCRIPT_SYSTEM_PROMPT } from '@/lib/prompts/video-script';

const ScoresSchema = z.object({
  scroll_stop_power: z.number(),
  authenticity: z.number(),
  product_fit: z.number(),
  total: z.number(),
});

const HookCandidateSchema = z.object({
  id: z.number(),
  type: z.string(),
  description: z.string(),
  spoken_words: z.string().nullable(),
  scores: ScoresSchema,
});

const KeyframeSchema = z.object({
  timestamp_seconds: z.number(),
  actor_motion: z.string(),
  hands: z.string(),
  expression: z.string(),
  eyes: z.string(),
  spoken_words: z.string().nullable(),
  camera: z.string(),
  product_visibility: z.string(),
});

const BeatSchema = z.object({
  beat: z.number(),
  label: z.string(),
  start_seconds: z.number(),
  end_seconds: z.number(),
  hook_id_used: z.number().optional(),
  keyframes: z.array(KeyframeSchema),
});

const VideoScriptSchema = z.object({
  metadata: z.object({
    product_name: z.string().nullable(),
    video_model: z.string(),
    duration_seconds: z.number(),
    shooting_medium: z.string(),
    aspect_ratio: z.string(),
    focal_length_description: z.string(),
    stabilisation: z.string(),
    setting: z.object({
      location_type: z.string(),
      description: z.string(),
      time_of_day: z.string().nullable(),
      lighting: z.object({
        source: z.string(),
        direction: z.string(),
        colour_temperature: z.string(),
        quality: z.string(),
      }),
    }),
    actor: z.object({
      description: z.string(),
      starting_position: z.string(),
    }),
    mood: z.array(z.string()),
    product_interaction_type: z.string(),
  }),
  hook_selection: z.object({
    candidates: z.array(HookCandidateSchema),
    selected_hook_id: z.number(),
    selection_reason: z.string(),
  }),
  script: z.array(BeatSchema),
  motion_summary: z.string(),
  negative_prompts: z.array(z.string()),
});

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { selectedImageUrl, productName, videoModel } = await req.json();

  if (!selectedImageUrl) {
    return NextResponse.json(
      { error: 'selectedImageUrl is required' },
      { status: 400 },
    );
  }

  try {
    // Fetch image server-side to avoid Anthropic needing direct access
    const imageRes = await fetch(selectedImageUrl);
    if (!imageRes.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch selected image' },
        { status: 400 },
      );
    }
    const imageRaw = new Uint8Array(await imageRes.arrayBuffer());
    const image = await resizeForLLM(imageRaw);

    const userMessage = [
      productName && `Product name: ${productName}`,
      videoModel && `Target video generation model: ${videoModel}`,
      'Generate a video script for this composited UGC image.',
    ].filter(Boolean).join('\n');

    const { object } = await generateObjectWithFallback({
      system: VIDEO_SCRIPT_SYSTEM_PROMPT,
      schema: VideoScriptSchema,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', image: image.data, mediaType: image.mime },
          { type: 'text', text: userMessage },
        ],
      }],
    });

    return NextResponse.json(object);
  } catch (err) {
    console.error('[activation/video-script] generation failed:', err);
    return NextResponse.json(
      { error: 'Video script generation failed' },
      { status: 500 },
    );
  }
}
