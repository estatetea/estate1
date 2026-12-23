'use client';
// The owner's registration QR (10 Dec): people who haven't registered scan it, WhatsApp opens with
// "Hi Brew! I'd like to register with Estate Tea.", and Brew sends them the details form straight away.
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { QrCode, X, Download, Share2, Copy, Check } from 'lucide-react';

const BREW_NUMBER = '919742668951';
const TEXT = "Hi Brew! I'd like to register with Estate Tea.";
export const REGISTER_URL = `https://wa.me/${BREW_NUMBER}?text=${encodeURIComponent(TEXT)}`;

const CARDS = {
  register: { title: 'Scan to register with Brew', lines: ['Opens WhatsApp. Add your details once,', 'and every order after that is a tap away.'], file: 'estate-tea-register-qr.png' },
  pay: { title: 'Scan to pay Estate Tea', lines: ['Pay with any UPI app.', 'Enter the amount for your order.'], file: 'estate-tea-standard-qr.png' },
};

async function makeCard(kind = 'register', data = REGISTER_URL, picture = '') {
  // A shareable card: the QR on the brand's dark background, with a short line under it. picture: Razorpay's own QR
  // image (when Razorpay gives no UPI code to draw from): the QR square is cut out of its poster.
  const meta = CARDS[kind];
  let qr = picture, crop = null;
  if (!picture) {
    const QR = await import('qrcode');
    qr = await QR.toDataURL(data, { margin: 1, width: 720, errorCorrectionLevel: 'M', color: { dark: '#0A0A0A', light: '#FFFFFF' } });
  }
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = qr; });
  if (picture && img.height > img.width * 1.2) {
    // Razorpay's tall poster: the QR sits in the middle band (the same cut Brew uses for invoice QRs).
    crop = [img.width * .15, img.height * .385, img.width * .70, img.height * .265];
  }
  const c = document.createElement('canvas'); c.width = 900; c.height = 1180;
  const g = c.getContext('2d');
  g.fillStyle = '#0A0A0A'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#D4AF37'; g.textAlign = 'center';
  g.font = '300 54px Georgia, serif'; g.fillText('Estate Tea', 450, 110);
  g.fillStyle = '#FFFFFF'; g.fillRect(150, 170, 600, 600);
  if (crop) g.drawImage(img, crop[0], crop[1], crop[2], crop[3], 165, 185, 570, 570); else g.drawImage(img, 165, 185, 570, 570);
  g.fillStyle = '#F5F5F0'; g.font = '400 40px system-ui, sans-serif'; g.fillText(meta.title, 450, 870);
  g.fillStyle = 'rgba(245,245,240,.6)'; g.font = '400 28px system-ui, sans-serif';
  g.fillText(meta.lines[0], 450, 935); g.fillText(meta.lines[1], 450, 975);
  g.fillStyle = '#D4AF37'; g.font = '400 26px system-ui, sans-serif'; g.fillText('estatetea.in', 450, 1090);
  return { qr, card: c.toDataURL('image/png'), file: meta.file, link: kind === 'register' ? REGISTER_URL : data };
}

export function RegisterQRButton({ headers, registerOnly = false, label = '' }) {
  const [open, setOpen] = useState(false);
  return <>
    {label ? <button type="button" aria-label="Registration QR code" onClick={() => setOpen(true)}
      className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs text-gray-300 hover:text-[#efbd63]">
      <QrCode className="h-3.5 w-3.5" />{label}
    </button> : <button type="button" aria-label="QR codes: registration and Standard QR" title="QR codes" onClick={() => setOpen(true)}
      className="shrink-0 w-10 h-10 rounded-xl border border-white/[.07] bg-white/[.025] grid place-items-center text-gray-400 hover:text-[#efbd63] hover:border-[#d7a84b]/30 transition-colors">
      <QrCode className="w-4 h-4" />
    </button>}
    {open && <RegisterQRModal headers={headers} registerOnly={registerOnly} close={() => setOpen(false)} />}
  </>;
}

export function RegisterQRModal({ close, headers, registerOnly = false }) {
  // registerOnly: the team (beta) app shows the registration QR only; the Standard QR stays in the owner's app.
  const [tab, setTab] = useState('register');
  const [img, setImg] = useState(null), [copied, setCopied] = useState(false), [err, setErr] = useState('');
  const [qrState, setQrState] = useState(null);   // Razorpay's live state of the Standard QR (23 Dec)
  useEffect(() => {
    let live = true; setImg(null); setErr(''); setQrState(null);
    (async () => {
      if (tab === 'register') return makeCard('register');
      // The Standard QR (open-ended payments, any amount), made once by Steward with Razorpay.
      const r = await fetch('/api/admin/open-qr', { headers, cache: 'no-store' }); const b = await r.json().catch(() => ({}));
      if (!r.ok || !(b.upi || b.image)) throw new Error(b.error || 'The Standard QR is not available right now.');
      if (live) setQrState({ status: b.status || null, renewed: b.renewed || null });
      return makeCard('pay', b.upi, b.upi ? '' : b.image);
    })().then(x => { if (live) setImg(x); }).catch(e => { if (live) setErr(e?.message || 'Could not make the QR code. Please try again.'); });
    return () => { live = false; };
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = e => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [close]);
  const blob = async () => (await fetch(img.card)).blob();
  const share = async () => {
    try {
      const file = new File([await blob()], img.file, { type: 'image/png' });
      const words = tab === 'register' ? { title: 'Register with Estate Tea', text: `Scan to register with Estate Tea, or tap: ${REGISTER_URL}` }
        : { title: 'Estate Tea Standard QR', text: 'Scan with any UPI app to pay Estate Tea.' };
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], ...words });
      } else if (navigator.share) {
        await navigator.share(words);
      } else { download(); }
    } catch (e) { if (e?.name !== 'AbortError') setErr('Sharing is not available here. Use Download instead.'); }
  };
  const download = async () => {
    // A real file download (a blob link works in Safari and installed home-screen apps, where a data link may not).
    try {
      const url = URL.createObjectURL(await blob());
      const a = document.createElement('a'); a.href = url; a.download = img.file; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast.success('QR code downloaded');
    } catch { window.open(img.card, '_blank'); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(tab === 'register' ? REGISTER_URL : img?.link || ''); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setErr('Could not copy the link.'); } };
  return <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div role="dialog" aria-modal="true" aria-label="Registration QR code" className="w-full max-w-sm rounded-[24px] border border-[#d5b56a]/25 bg-[#111] p-5 shadow-2xl shadow-black/60">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[10px] uppercase tracking-[.22em] text-[#a9823e]">{tab === 'register' ? 'Share with new customers' : 'Open-ended payments, any amount'}</p>
          <h2 className="mt-1 text-xl font-light text-[#f1cf8b]">{tab === 'register' ? 'Registration QR' : 'Standard QR'}</h2></div>
        <button onClick={close} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-gray-400 hover:text-white"><X className="h-4 w-4" /></button>
      </div>
      {!registerOnly && <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-white/10 p-1">
        {[['register', 'Register'], ['pay', 'Standard QR']].map(([id, label]) => <button key={id} onClick={() => setTab(id)}
          className={`rounded-lg px-3 py-2 text-xs ${tab === id ? 'bg-[#d5b56a]/15 text-[#efbd63]' : 'text-gray-500 hover:text-gray-200'}`}>{label}</button>)}
      </div>}
      <p className="mt-3 text-xs leading-5 text-gray-400">{tab === 'register'
        ? 'Scanning opens WhatsApp with Brew. Brew sends them the details form straight away, and their name and address are saved for every order.'
        : 'One payment QR for any amount, separate from each order\'s own invoice QR. Payments to it aren\'t tied to an order: you get a message for each one, then mark the right order paid (Manual payment). Brew sends it only when you tell him to ("send Kevin the Standard QR").'}</p>
      {tab === 'pay' && qrState?.renewed && <p className="mt-3 rounded-xl border border-amber-300/30 bg-amber-300/[0.06] p-3 text-xs leading-5 text-amber-100">Razorpay had closed the old Standard QR{qrState.renewed.close_reason ? ` (${String(qrState.renewed.close_reason).replace(/_/g, ' ')})` : ''}, so payments to it were failing. This is a new one: share or print it again. The old one no longer works.</p>}
      {tab === 'pay' && !qrState?.renewed && qrState?.status && <p className={`mt-3 text-xs ${qrState.status === 'active' ? 'text-emerald-300/90' : 'text-amber-300'}`}>{qrState.status === 'active' ? 'Checked with Razorpay just now: this QR is live and taking payments.' : `Razorpay says this QR is ${qrState.status}.`}</p>}
      <div className="mt-4 overflow-hidden rounded-2xl border border-white/[.07] bg-black">
        {img ? <img src={img.card} alt={tab === 'register' ? "QR code to register with Estate Tea on WhatsApp" : "Estate Tea Standard QR: pay any amount with any UPI app"} className="block w-full" />
          : <div className="grid aspect-[900/1180] place-items-center text-xs text-gray-500">{err || 'Making the QR code…'}</div>}
      </div>
      {err && img && <p className="mt-3 text-xs text-red-300">{err}</p>}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button disabled={!img} onClick={share} className="flex flex-col items-center gap-1.5 rounded-xl border border-[#d5b56a]/30 bg-[#d5b56a]/10 px-2 py-3 text-[11px] text-[#efbd63] disabled:opacity-40"><Share2 className="h-4 w-4" />Share</button>
        <button disabled={!img} onClick={download} className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 px-2 py-3 text-[11px] text-gray-300 disabled:opacity-40"><Download className="h-4 w-4" />Download</button>
        <button disabled={!img || !img.link} onClick={copy} className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 px-2 py-3 text-[11px] text-gray-300">{copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}{copied ? 'Copied' : tab === 'register' ? 'Copy link' : 'Copy UPI link'}</button>
      </div>
    </div>
  </div>;
}
