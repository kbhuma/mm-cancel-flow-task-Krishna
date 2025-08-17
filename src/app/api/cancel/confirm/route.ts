import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(req: Request) {
  const { cancellationId, subscriptionId, reason } = await req.json(); // reason can be JSON string or object

  // 1) update cancellation reason (text column; stringify if object)
  const reasonText = typeof reason === 'string' ? reason : JSON.stringify(reason);

  const { error: upErr } = await supabaseAdmin
    .from('cancellations')
    .update({ reason: reasonText, accepted_downsell: false })
    .eq('id', cancellationId);

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  // 2) mark subscription pending_cancellation
  const { error: subErr } = await supabaseAdmin
    .from('subscriptions')
    .update({ status: 'pending_cancellation', updated_at: new Date().toISOString() })
    .eq('id', subscriptionId);

  if (subErr) return NextResponse.json({ error: subErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
