export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  console.log('CONFIRM (stub):', body);
  // Here you would: mark subscription pending_cancellation, insert cancellations row, etc.
  return Response.json({ ok: true });
}
