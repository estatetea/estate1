import { NextResponse } from 'next/server';
import { verifyStaff } from '@/lib/team-auth';
import { brew } from '@/lib/account';

export const dynamic = 'force-dynamic';

// Everyone registered with Brew (name and WhatsApp number on file), for Send an invoice: people who haven't ordered yet too.
export async function GET(request) {
  if (!(await verifyStaff(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const r = await brew('/brew/customers/registered', {});
    if (!r.ok) return NextResponse.json({ customers: [] }, { status: 200 });
    return NextResponse.json({ customers: Array.isArray(r.data.customers) ? r.data.customers : [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ customers: [] }); }
}
