import { NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';
const BREW_URL = (process.env.BREW_URL || process.env.BREW_API_BASE_URL || 'https://estate-tea-brew.vercel.app').replace(/\/$/, '');
const OWNER_KEY = (process.env.OWNER_CONTROL_KEY || '').trim();

// Customer feedback waiting for the owner (main web app only: the owner's login, not the team's).
export async function GET(request) {
  if (!verifyAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!OWNER_KEY) return NextResponse.json({ error: 'Brew owner connection is not configured' }, { status: 503 });
  const status = ['pending', 'approved', 'rejected', 'all'].includes(new URL(request.url).searchParams.get('status')) ? new URL(request.url).searchParams.get('status') : 'pending';
  try {
    const r = await fetch(`${BREW_URL}/brew/feedback?status=${status}`, { headers: { 'x-owner-key': OWNER_KEY }, cache: 'no-store' });
    const data = await r.json().catch(() => ({}));
    return NextResponse.json(r.ok ? data : { error: 'Brew could not load the feedback' }, { status: r.ok ? 200 : 502, headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Could not reach Brew' }, { status: 502 }); }
}
