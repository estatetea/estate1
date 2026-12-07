'use client';
import { LOGO as BRAND_LOGO } from '@/lib/brand';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Check, Loader2, Star } from 'lucide-react';

const BREW_CHAT_URL = 'https://wa.me/919742668951';

function friendlyError(status, payload) {
  if (status === 404) return 'This link isn’t valid. Message us on WhatsApp and we’ll send you a fresh one.';
  if (status === 410) return payload?.detail || 'This link has expired. Message us on WhatsApp and we’ll send you a fresh one.';
  if (status === 422) return payload?.detail || 'Please check your feedback and try again.';
  if (status === 503) return 'We’re unable to load this page right now. Please try again shortly.';
  return payload?.detail || 'Something went wrong. Please try again.';
}

// A customer's feedback form, sent by Brew only when the owner asks. What they write waits for the owner's approval
// before anything is shown on the website (and only if they tick "happy for you to share it").
export default function FeedbackPage() {
  const params = useParams();
  const token = useMemo(() => (Array.isArray(params?.token) ? params.token[0] : params?.token), [params]);
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [tried, setTried] = useState([]);
  const [shown, setShown] = useState('');
  const [share, setShare] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const r = await fetch(`/api/feedback/${encodeURIComponent(token)}`, { cache: 'no-store' });
        const p = await r.json().catch(() => ({}));
        if (!r.ok) { setError(friendlyError(r.status, p)); setState('error'); return; }
        setData(p);
        setTried((p.items || []).filter(i => i.tried).map(i => i.id));
        setShown(p.display_name || '');
        if (p.submitted) { setRating(p.rating || 0); setText(p.text || ''); setShare(p.share !== false); }
        setState('form');
      } catch { setError('We couldn’t load this page right now. Please try again shortly.'); setState('error'); }
    })();
  }, [token]);

  const submit = async e => {
    e.preventDefault();
    if (!rating) return setError('Tap the stars to give us a rating.');
    if (text.trim().length < 3) return setError('Please write a few words about what you thought.');
    setError(''); setSending(true);
    try {
      const r = await fetch(`/api/feedback/${encodeURIComponent(token)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, text: text.trim(), tried, display_name: shown.trim(), share }) });
      const p = await r.json().catch(() => ({}));
      if (!r.ok) return setError(friendlyError(r.status, p));
      setState('done');
    } catch { setError('We couldn’t send your feedback right now. Please try again shortly.'); }
    finally { setSending(false); }
  };

  const input = 'block w-full rounded-lg border border-white/10 bg-white px-4 py-3 text-base text-black caret-black placeholder:text-black/40 outline-none focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/40';
  const words = ['', 'Not for me', 'It was okay', 'Good', 'Really good', 'Loved it'];
  return (
    <main className="min-h-[100dvh] bg-[#0A0A0A] text-[#F5F5F0] px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl flex-col justify-center">
        <div className="mb-8 flex justify-center sm:mb-10">
          <img src={BRAND_LOGO} alt="Estate Tea" className="h-24 w-24 object-contain logo-sharp sm:h-28 sm:w-28" />
        </div>
        <section className="rounded-2xl border border-white/10 bg-[#121212] p-6 shadow-2xl shadow-black/30 sm:p-9">
          {state === 'loading' && <div className="flex min-h-72 flex-col items-center justify-center text-center">
            <Loader2 className="mb-5 h-7 w-7 animate-spin text-[#D4AF37]" aria-hidden="true" />
            <p className="text-sm font-light text-white/65">One moment…</p>
          </div>}
          {state === 'error' && <div className="min-h-72 flex flex-col items-center justify-center text-center">
            <div className="mb-5 h-px w-12 bg-[#D4AF37]" />
            <h1 className="text-3xl font-light tracking-wide sm:text-4xl">Your feedback</h1>
            <p className="mt-5 max-w-md text-sm font-light leading-6 text-white/65 sm:text-base">{error}</p>
            <p className="mt-7 text-xs uppercase tracking-[0.22em] text-[#D4AF37]">Estate Tea</p>
          </div>}
          {state === 'done' && <div className="min-h-72 flex flex-col items-center justify-center text-center">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/70 bg-[#D4AF37]/10">
              <Check className="h-6 w-6 text-[#D4AF37]" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-light tracking-wide sm:text-4xl">Thank you{data?.first_name ? `, ${data.first_name}` : ''}.</h1>
            <p className="mt-4 max-w-md text-sm font-light leading-6 text-white/65 sm:text-base">
              Your feedback means a lot to our small family business 🍃{share ? ' With your OK, we may share it on our website.' : ''}
            </p>
            <a href={BREW_CHAT_URL} className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-medium text-black hover:bg-[#c9a432]">Back to WhatsApp</a>
            <div className="mt-8 h-px w-12 bg-[#D4AF37]" />
            <p className="mt-5 text-xs uppercase tracking-[0.22em] text-[#D4AF37]">Estate Tea</p>
          </div>}
          {state === 'form' && <>
            <div className="text-center">
              <p className="text-xs uppercase tracking-[0.24em] text-[#D4AF37]">Estate Tea</p>
              <h1 className="mt-3 text-3xl font-light tracking-wide sm:text-4xl">How did you find it{data?.first_name ? `, ${data.first_name}` : ''}?</h1>
              <p className="mx-auto mt-4 max-w-md text-sm font-light leading-6 text-white/65 sm:text-base">Thank you for trying Estate Tea. It takes under a minute.</p>
            </div>
            <form onSubmit={submit} className="mt-8 space-y-6" noValidate>
              <div className="text-center">
                <p className="mb-3 text-sm text-white/80">Your rating <span className="text-[#D4AF37]">*</span></p>
                <div className="flex justify-center gap-2" role="radiogroup" aria-label="Rating out of 5">
                  {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    onClick={() => { setRating(n); if (error) setError(''); }} className="p-1 touch-manipulation">
                    <Star className={`h-9 w-9 transition ${n <= rating ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-white/20'}`} />
                  </button>)}
                </div>
                <p className="mt-2 h-4 text-xs text-[#e9cf8a]">{words[rating]}</p>
              </div>
              <div>
                <p className="mb-2 text-sm text-white/80">What did you try?</p>
                <div className="flex flex-wrap gap-2">
                  {(data?.items || []).map(i => { const on = tried.includes(i.id); return (
                    <button key={i.id} type="button" onClick={() => setTried(t => on ? t.filter(x => x !== i.id) : [...t, i.id])}
                      className={`rounded-full border px-3.5 py-2 text-xs transition ${on ? 'border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#f1dc9c]' : 'border-white/10 text-white/60'}`}>
                      {on ? '✓ ' : ''}{i.label}</button>); })}
                </div>
              </div>
              <label className="block">
                <span className="mb-2 block text-sm text-white/80">Your feedback <span className="text-[#D4AF37]">*</span></span>
                <textarea value={text} onChange={e => { setText(e.target.value.slice(0, 1000)); if (error) setError(''); }} rows={5}
                  placeholder="What did you like? Anything we could do better?" className={`${input} resize-none`} />
                <span className="mt-1 block text-right text-[11px] text-white/35">{text.length}/1000</span>
              </label>
              <label className="flex items-start gap-3 rounded-xl border border-white/10 px-4 py-3">
                <input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} className="mt-1 h-4 w-4 accent-[#D4AF37]" />
                <span className="text-sm leading-5 text-white/75">Happy for Estate Tea to share this on our website</span>
              </label>
              {(share || data?.general) && <label className="block">
                <span className="mb-2 block text-sm text-white/80">{data?.general ? 'Your name' : 'Name to show with it'}</span>
                <input value={shown} onChange={e => setShown(e.target.value.slice(0, 40))} maxLength={40} required={!!data?.general} placeholder="e.g. Priya S." className={input} />
              </label>}
              {error && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm leading-5 text-red-200">{error}</p>}
              <button type="submit" disabled={sending}
                className="flex min-h-12 w-full items-center justify-center rounded-lg border border-[#D4AF37] bg-[#D4AF37] px-5 py-3 text-sm font-medium tracking-wide text-[#0A0A0A] transition hover:bg-[#E1C15A] disabled:cursor-not-allowed disabled:opacity-60">
                {sending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> Sending…</> : data?.submitted ? 'Update my feedback' : 'Send my feedback'}
              </button>
              <p className="text-center text-xs font-light leading-5 text-white/40">Nothing is shown publicly without your OK above.</p>
            </form>
          </>}
        </section>
      </div>
    </main>
  );
}
