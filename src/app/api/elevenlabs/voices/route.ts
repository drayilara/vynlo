import { NextRequest, NextResponse } from 'next/server';

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const BASE_URL = 'https://api.elevenlabs.io/v1/shared-voices';

export async function GET(req: NextRequest) {
  if (!ELEVENLABS_API_KEY) {
    return NextResponse.json({ error: 'Missing ElevenLabs API key' }, { status: 500 });
  }

  const { searchParams } = req.nextUrl;

  const params = new URLSearchParams();
  params.set('page_size', searchParams.get('page_size') || '30');
  params.set('page', searchParams.get('page') || '0');

  const search = searchParams.get('search');
  if (search) params.set('search', search);

  const language = searchParams.get('language');
  if (language) params.set('language', language);

  const accent = searchParams.get('accent');
  if (accent) params.set('accent', accent);

  const gender = searchParams.get('gender');
  if (gender) params.set('gender', gender);

  const age = searchParams.get('age');
  if (age) params.set('age', age);

  const category = searchParams.get('category');
  if (category) params.set('category', category);

  const use_cases = searchParams.get('use_cases');
  if (use_cases) params.set('use_cases', use_cases);

  const featured = searchParams.get('featured');
  if (featured) params.set('featured', featured);

  try {
    const res = await fetch(`${BASE_URL}?${params.toString()}`, {
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: err.detail?.message || res.statusText },
        { status: res.status },
      );
    }

    const data = await res.json();

    const voices = (data.voices || []).map((v: any) => ({
      voice_id: v.voice_id,
      name: v.name,
      description: v.description || null,
      gender: v.gender || null,
      age: v.age || null,
      accent: v.accent || null,
      language: v.language || null,
      use_case: v.use_case || null,
      category: v.category || null,
      preview_url: v.preview_url || null,
      image_url: v.image_url || null,
      cloned_by_count: v.cloned_by_count || 0,
    }));

    return NextResponse.json({
      voices,
      has_more: data.has_more ?? false,
      total_count: data.total_count ?? 0,
      page: parseInt(searchParams.get('page') || '0'),
    });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch voices' }, { status: 500 });
  }
}
