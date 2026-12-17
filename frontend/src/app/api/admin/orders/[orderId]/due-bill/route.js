import { NextResponse } from 'next/server';
import { verifyStaff } from '@/lib/team-auth';
import { LEDGER_URL } from '@/lib/steward';

const INTERNAL_KEY = process.env.INTERNAL_SERVICE_KEY || process.env.OWNER_CONTROL_KEY || '';

// An unpaid order's bill as a PDF (amount due, no payment link or QR), to check or share by hand.
export async function GET(request, { params }) {
  if (!(await verifyStaff(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { orderId } = await params;
  try {
    const r = await fetch(`${LEDGER_URL}/api/ledger/orders/${encodeURIComponent(orderId)}/due-bill.pdf`, { headers: { 'x-internal-service-key': INTERNAL_KEY }, cache: 'no-store' });
    if (!r.ok) return NextResponse.json({ error: 'The bill is not available' }, { status: r.status });
    return new NextResponse(await r.arrayBuffer(), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': r.headers.get('content-disposition') || 'inline', 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Could not reach Ledger' }, { status: 502 }); }
}
