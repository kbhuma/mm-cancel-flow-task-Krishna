import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(req: Request) {
  const { cancellationId } = await req.json();

  const { error } = await supabaseAdmin
    .from('cancellations')
    .update({ accepted_downsell: true })
    .eq('id', cancellationId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
