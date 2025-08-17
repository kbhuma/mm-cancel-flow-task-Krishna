export async function POST() {
  // 50/50 variant (stub). In the real task, persist it in DB once.
  const variant = Math.random() < 0.5 ? 'A' : 'B';
  return Response.json({
    cancellationId: 'demo-cxl-1',
    variant,
    priceCents: 2500,       // $25
    offerPriceCents: 1500,  // $15 (variant B)
  });
}
