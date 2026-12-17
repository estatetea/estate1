import { NextResponse } from 'next/server';
import { verifyStaff } from '@/lib/team-auth';
import { STEWARD_URL } from '@/lib/steward';
import { BREW_URL } from '@/lib/account';

const OWNER_KEY = (process.env.OWNER_CONTROL_KEY || process.env.STEWARD_OWNER_CONTROL_KEY || '').trim();

// A corrected bill for an unpaid invoice (17 Dec): the courier shown on its own line, the same amount and payment link.
// Steward corrects the figures; Brew sends the bill on WhatsApp as a PDF, with no new link or QR.
export async function POST(request, { params }) {
  if (!(await verifyStaff(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!OWNER_KEY) return NextResponse.json({ error: 'Owner control is not configured. Nothing was changed.' }, { status: 503 });
  const { orderId } = await params;
  const body = await request.json().catch(() => ({}));
  const courier = Math.round(Number(body.courier_fee) * 100) / 100;
  if (!(courier > 0) || courier > 20000) return NextResponse.json({ error: 'Enter the courier and postage cost' }, { status: 400 });
  try {
    const r = await fetch(`${STEWARD_URL}/api/steward/orders/${encodeURIComponent(orderId)}/correct-bill`, {
      method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'x-owner-key': OWNER_KEY },
      body: JSON.stringify({ courier_fee: courier, delivery_method: body.delivery_method === 'own_delivery' ? 'own_delivery' : 'third_party_courier' }),
    });
    const order = await r.json().catch(() => ({}));
    if (!r.ok) return NextResponse.json({ error: (typeof order.detail === 'string' && order.detail) || 'Steward could not correct the bill' }, { status: r.status });
    let whatsapp = { whatsapp: 'skipped', message: 'Corrected. Not sent on WhatsApp.' };
    if (body.send_whatsapp !== false) {
      try {
        const b = await fetch(`${BREW_URL}/brew/owner-invoice/corrected-bill`, {
          method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(40000),
          headers: { 'Content-Type': 'application/json', 'x-internal-service-key': process.env.INTERNAL_SERVICE_KEY || '' },
          body: JSON.stringify({ order_id: order.order_id, estate_order_number: order.estate_order_number, phone: order.phone, total: order.total_amount, courier_fee: courier }),
        });
        whatsapp = b.ok ? await b.json() : { whatsapp: 'failed', message: 'The bill is corrected, but Brew couldn\'t send it on WhatsApp just now.' };
      } catch { whatsapp = { whatsapp: 'failed', message: 'The bill is corrected, but Brew couldn\'t be reached to send it on WhatsApp.' }; }
    }
    return NextResponse.json({ order, whatsapp }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Could not reach Steward. Nothing was changed.' }, { status: 502 }); }
}
