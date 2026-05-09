import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateTextWithFallback } from '@/lib/ai/generate-with-fallback';
import { IMAGE_SCRIPT_SYSTEM_PROMPT } from '@/lib/prompts/image-script';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { productImageUrl, actorImageUrl } = await req.json();

  if (!productImageUrl || !actorImageUrl) {
    return NextResponse.json(
      { error: 'productImageUrl and actorImageUrl are required' },
      { status: 400 },
    );
  }

  try {
    // Fetch images server-side and pass as buffers — avoids relying on
    // Anthropic being able to reach our Supabase storage URLs directly.
    const [productRes, actorRes] = await Promise.all([
      fetch(productImageUrl),
      fetch(actorImageUrl),
    ]);

    if (!productRes.ok || !actorRes.ok) {
      console.error('[activation/image-script] image fetch failed:', {
        product: { url: productImageUrl, status: productRes.status },
        actor: { url: actorImageUrl, status: actorRes.status },
      });
      return NextResponse.json(
        { error: 'Failed to fetch one or both images' },
        { status: 400 },
      );
    }

    const [productBuf, actorBuf] = await Promise.all([
      productRes.arrayBuffer().then(b => new Uint8Array(b)),
      actorRes.arrayBuffer().then(b => new Uint8Array(b)),
    ]);

    const productMime = productRes.headers.get('content-type') || 'image/jpeg';
    const actorMime = actorRes.headers.get('content-type') || 'image/jpeg';

    const { text } = await generateTextWithFallback({
      system: IMAGE_SCRIPT_SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', image: productBuf, mimeType: productMime },
          { type: 'image', image: actorBuf, mimeType: actorMime },
          { type: 'text', text: 'Generate an image prompt for this product and actor.' },
        ],
      }],
    });

    return NextResponse.json({ script: text });
  } catch (err) {
    console.error('[activation/image-script] generation failed:', err);
    return NextResponse.json(
      { error: 'Script generation failed' },
      { status: 500 },
    );
  }
}
