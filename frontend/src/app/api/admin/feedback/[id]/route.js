import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/mongodb';
import { verifyAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';
const BREW_URL = (process.env.BREW_URL || process.env.BREW_API_BASE_URL || 'https://estate-tea-brew.vercel.app').replace(/\/$/, '');
const OWNER_KEY = (process.env.OWNER_CONTROL_KEY || '').trim();

// The owner approves or rejects a customer's feedback. Approved, and the customer agreed to share it: it goes up on the
// website's customer reviews (marked as from a verified customer). Rejected, or not for sharing: it stays private.
export async function POST(request, { params }) {
  if (!verifyAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!OWNER_KEY) return NextResponse.json({ error: 'Brew owner connection is not configured' }, { status: 503 });
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const decision = body.decision === 'approve' ? 'approve' : body.decision === 'reject' ? 'reject' : '';
  if (!decision || !/^FB-[A-Z0-9]{6,20}$/.test(String(id || ''))) return NextResponse.json({ error: 'Choose approve or reject' }, { status: 400 });
  try {
    const list = await fetch(`${BREW_URL}/brew/feedback?status=all`, { headers: { 'x-owner-key': OWNER_KEY }, cache: 'no-store' });
    const fb = ((await list.json().catch(() => ({}))).feedback || []).find(f => f.id === id);
    if (!fb) return NextResponse.json({ error: 'That feedback is no longer there' }, { status: 404 });
    let testimonialId = fb.testimonial_id || null;
    if (decision === 'approve' && fb.share && !testimonialId) {
      const db = await getDb();
      testimonialId = uuidv4();
      await db.collection('testimonials').insertOne({
        id: testimonialId, user_name: String(fb.display_name || 'Estate Tea customer').slice(0, 50), text: String(fb.text || '').slice(0, 500),
        rating: Math.min(5, Math.max(1, Number(fb.rating) || 5)), created_at: new Date().toISOString(), verified: true, source: 'customer_feedback', feedback_id: id,
      });
    }
    if (decision === 'reject' && testimonialId) {
      const db = await getDb();
      await db.collection('testimonials').deleteOne({ id: testimonialId });   // taken back down if it had gone up
      testimonialId = null;
    }
    const r = await fetch(`${BREW_URL}/brew/feedback/${encodeURIComponent(id)}/decision`, {
      method: 'POST', headers: { 'x-owner-key': OWNER_KEY, 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ decision, ...(testimonialId ? { testimonial_id: testimonialId } : {}) }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return NextResponse.json({ error: data.detail || 'Brew could not record that' }, { status: 502 });
    return NextResponse.json({ ...data, published: Boolean(decision === 'approve' && testimonialId) });
  } catch { return NextResponse.json({ error: 'Could not reach Brew' }, { status: 502 }); }
}
