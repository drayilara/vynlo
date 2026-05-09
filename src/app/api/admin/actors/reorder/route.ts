import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { isAdmin } from '@/lib/auth/admin';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || !isAdmin(user.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { items } = await request.json() as { items: { id: string; sort_order: number }[] };
  if (!items?.length) {
    return NextResponse.json({ error: 'No items' }, { status: 400 });
  }

  const service = createServiceClient();

  await Promise.all(
    items.map(({ id, sort_order }) =>
      service.from('actors').update({ sort_order }).eq('id', id)
    )
  );

  return NextResponse.json({ ok: true });
}
