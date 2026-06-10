import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { canUseVoiceTools } from '@/lib/billing/gate';

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!(await canUseVoiceTools(user.id))) {
    return NextResponse.json(
      { error: "Voice tools aren't available on the free trial", code: 'model_locked' },
      { status: 403 },
    );
  }

  if (!ELEVENLABS_API_KEY) {
    return NextResponse.json({ error: 'Missing ElevenLabs API key' }, { status: 500 });
  }

  const formData = await req.formData();
  const audio = formData.get('audio') as File | null;
  const voiceId = formData.get('voiceId') as string | null;

  if (!audio || !voiceId) {
    return NextResponse.json({ error: 'audio and voiceId are required' }, { status: 400 });
  }

  try {
    // ElevenLabs speech-to-speech endpoint
    const body = new FormData();
    body.append('audio', audio, audio.name || 'audio.wav');
    body.append('model_id', 'eleven_english_sts_v2');
    body.append('voice_settings', JSON.stringify({
      stability: 0.5,
      similarity_boost: 0.75,
    }));

    const res = await fetch(`https://api.elevenlabs.io/v1/speech-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
        Accept: 'audio/mpeg',
      },
      body,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: err.detail?.message || res.statusText },
        { status: res.status },
      );
    }

    const audioBuffer = await res.arrayBuffer();

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audioBuffer.byteLength),
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to transform voice' }, { status: 500 });
  }
}
