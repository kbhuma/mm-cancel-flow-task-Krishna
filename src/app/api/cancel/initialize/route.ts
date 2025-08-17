import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { MOCK_USER_ID } from '@/lib/mockUser';
import crypto from 'node:crypto';

export async function POST() {
  const userId = MOCK_USER_ID;

  // 1) find active subscription
  const { data: sub, error: subErr } = await supabaseAdmin
    .from('subscriptions')
    .select('id, monthly_price, status')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (subErr || !sub) {
    return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
  }

  // 2) if there’s an in-progress cancellation, reuse its variant
  const { data: existingRows } = await supabaseAdmin
    .from('cancellations')
    .select('id, downsell_variant, accepted_downsell, reason, created_at')
    .eq('user_id', userId)
    .eq('subscription_id', sub.id)
    .order('created_at', { ascending: false })
    .limit(1);

  let cancellationId: string | null = null;
  let variant: 'A' | 'B' | null = null;

  if (existingRows && existingRows.length > 0 && existingRows[0]) {
    cancellationId = existingRows[0].id;
    variant = existingRows[0].downsell_variant as 'A' | 'B';
  }

  // 3) otherwise deterministically assign 50/50 and persist immediately
  if (!variant) {
    const coin = crypto.randomInt(0, 2); // secure RNG
    variant = coin === 0 ? 'A' : 'B';

    const { data: created, error: insErr } = await supabaseAdmin
      .from('cancellations')
      .insert({
        user_id: userId,
        subscription_id: sub.id,
        downsell_variant: variant,
        accepted_downsell: false, // default
      })
      .select('id')
      .single();

    if (insErr || !created) {
      return NextResponse.json({ error: 'Failed to create cancellation' }, { status: 500 });
    }
    cancellationId = created.id;
  }

  // 4) compute $10 off (25 -> 15, 29 -> 19)
  const priceCents = Number(sub.monthly_price);
  const offerPriceCents = Math.max(priceCents - 1000, 0);

  return NextResponse.json({
    cancellationId,
    variant,                  // 'A' (no downsell) or 'B' (show downsell)
    priceCents,               // 2500 / 2900 from seed
    offerPriceCents,          // 1500 / 1900
  });
}
