import { useCallback, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'sonner';

// Customer feedback (sent by Brew only when the owner asks) waiting for the owner's OK. Approve: it goes up on the
// website's customer reviews, if the customer agreed to share it. Reject: it stays private.
export function FeedbackApprovals({ headers, onCount }) {
  const [rows, setRows] = useState(null);
  const [view, setView] = useState('pending');
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/admin/feedback?status=${view}`, { headers, cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      const list = r.ok ? d.feedback || [] : [];
      setRows(list);
      if (view === 'pending') onCount?.(list.length);
    } catch { setRows([]); }
  }, [headers, view, onCount]);
  useEffect(() => { load(); }, [load]);

  const decide = async (fb, decision) => {
    setBusy(fb.id);
    try {
      const r = await fetch(`/api/admin/feedback/${fb.id}`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ decision }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Could not save that');
      toast.success(decision === 'approve' ? (d.published ? `Approved: ${fb.display_name}'s review is now on the website` : 'Approved (kept private: they didn’t want it shared)') : 'Rejected: it stays private');
      load();
    } catch (e) { toast.error(e.message); } finally { setBusy(''); }
  };

  return <div className="space-y-3">
    <div className="rounded-[28px] border border-white/[.07] bg-white/[.02] p-5 sm:p-6">
      <p className="text-[10px] uppercase tracking-[.22em] text-[#9f7b38]">Customer feedback</p>
      <p className="mt-1 text-xs leading-5 text-gray-500">Brew sends the feedback form only when you ask (e.g. “send the feedback form to Dipankar and Aditya”). Approve a review to put it on the website’s customer reviews.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/[.07] p-1">
        {[['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([id, label]) =>
          <button key={id} onClick={() => setView(id)} className={`rounded-xl px-3 py-2 text-xs ${view === id ? 'bg-[#d7a84b]/15 text-[#efbd63]' : 'text-gray-400'}`}>{label}</button>)}
      </div>
    </div>
    {rows === null ? <p className="px-2 text-xs text-gray-500">Loading…</p>
      : !rows.length ? <div className="rounded-[28px] border border-white/[.07] bg-white/[.02] p-5 text-sm text-gray-400">{view === 'pending' ? 'No feedback waiting for you.' : `Nothing ${view} yet.`}</div>
      : rows.map(fb => <section key={fb.id} className="rounded-[28px] border border-[#d7a84b]/25 bg-[#d7a84b]/[.03] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg text-white">{fb.name || 'Customer'}</h3>
            <p className="mt-0.5 text-xs text-gray-500">{fb.phone}{fb.submitted_at ? ` · ${new Date(fb.submitted_at + 'Z').toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}</p>
          </div>
          <div className="flex shrink-0 gap-0.5" aria-label={`${fb.rating} out of 5`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} className={`h-4 w-4 ${n <= fb.rating ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-white/15'}`} />)}</div>
        </div>
        <p className="mt-4 whitespace-pre-wrap rounded-xl border border-white/[.06] bg-black/25 p-3 text-sm leading-6 text-gray-200">“{fb.text}”</p>
        {!!fb.tried?.length && <p className="mt-3 text-xs text-gray-400">Tried: {fb.tried.join(', ')}</p>}
        <p className={`mt-1 text-xs ${fb.share ? 'text-emerald-300/80' : 'text-amber-300/80'}`}>{fb.share ? `Happy for it to be shared, as “${fb.display_name}”` : 'Asked for it not to be shared: approving keeps it private'}</p>
        {view === 'pending' && <div className="mt-4 grid grid-cols-2 gap-2">
          <button disabled={busy === fb.id} onClick={() => decide(fb, 'approve')} className="rounded-xl bg-[#d7a84b] px-3 py-2.5 text-sm text-black disabled:opacity-50">{busy === fb.id ? 'Saving…' : fb.share ? 'Approve · show on website' : 'Approve'}</button>
          <button disabled={busy === fb.id} onClick={() => decide(fb, 'reject')} className="rounded-xl border border-white/10 px-3 py-2.5 text-sm text-gray-300 disabled:opacity-50">Reject</button>
        </div>}
        {view === 'approved' && <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[11px] text-gray-500">{fb.testimonial_id ? 'On the website’s customer reviews.' : 'Kept private.'}</p>
          {fb.testimonial_id && <button disabled={busy === fb.id} onClick={() => decide(fb, 'reject')} className="rounded-xl border border-red-400/30 bg-red-400/[.06] px-3 py-2 text-xs text-red-300 disabled:opacity-50">Take it down</button>}
        </div>}
      </section>)}
  </div>;
}
