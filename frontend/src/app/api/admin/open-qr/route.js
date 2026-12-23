import { NextResponse } from 'next/server';
import { verifyStaff } from '@/lib/team-auth';
import { STEWARD_URL } from '@/lib/steward';

const INTERNAL_KEY = process.env.INTERNAL_SERVICE_KEY || process.env.OWNER_CONTROL_KEY || '';

// The Standard QR (open-ended payments, any amount): Steward makes it once with Razorpay and reuses it.
export async function GET(request) {
  if (!(await verifyStaff(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const r = await fetch(`${STEWARD_URL}/api/steward/open-qr`, { headers: { 'x-internal-service-key': INTERNAL_KEY }, cache: 'no-store' });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) return NextResponse.json({ error: b.detail || 'The Standard QR is not available right now.' }, { status: 502 });
    let image = '';
    if (!b.qr_upi_string && b.qr_image_url) {
      // No UPI code from Razorpay: its own QR picture, passed on as data so the page can put it on the card.
      const img = await fetch(b.qr_image_url, { cache: 'no-store' });
      const type = (img.headers.get('content-type') || '').split(';')[0];
      if (img.ok && type.startsWith('image/')) image = `data:${type};base64,${Buffer.from(await img.arrayBuffer()).toString('base64')}`;
    }
    if (!b.qr_upi_string && !image) return NextResponse.json({ error: 'The Standard QR is not available right now.' }, { status: 502 });
    return NextResponse.json({ upi: b.qr_upi_string || '', image, status: b.razorpay_status || null, renewed: b.renewed || null }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Could not reach Steward' }, { status: 502 }); }
}
