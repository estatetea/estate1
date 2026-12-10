'use client';
// The owner's registration QR (10 Dec): people who haven't registered scan it, WhatsApp opens with
// "Hi Brew! I'd like to register with Estate Tea.", and Brew sends them the details form straight away.
import { useEffect, useState } from 'react';
import { QrCode, X, Download, Share2, Copy, Check } from 'lucide-react';

const BREW_NUMBER = '919742668951';
const TEXT = "Hi Brew! I'd like to register with Estate Tea.";
export const REGISTER_URL = `https://wa.me/${BREW_NUMBER}?text=${encodeURIComponent(TEXT)}`;

async function makeCard() {
  // A shareable card: the QR on the brand's dark background, with a short line under it.
  const QR = await import('qrcode');
  const qr = await QR.toDataURL(REGISTER_URL, { margin: 1, width: 720, errorCorrectionLevel: 'M', color: { dark: '#0A0A0A', light: '#FFFFFF' } });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = qr; });
  const c = document.createElement('canvas'); c.width = 900; c.height = 1180;
  const g = c.getContext('2d');
  g.fillStyle = '#0A0A0A'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#D4AF37'; g.textAlign = 'center';
  g.font = '300 54px Georgia, serif'; g.fillText('Estate Tea', 450, 110);
  g.fillStyle = '#FFFFFF'; g.fillRect(150, 170, 600, 600);
  g.drawImage(img, 165, 185, 570, 570);
  g.fillStyle = '#F5F5F0'; g.font = '400 40px system-ui, sans-serif'; g.fillText('Scan to register with Brew', 450, 870);
  g.fillStyle = 'rgba(245,245,240,.6)'; g.font = '400 28px system-ui, sans-serif';
  g.fillText('Opens WhatsApp. Add your details once,', 450, 935); g.fillText('and every order after that is a tap away.', 450, 975);
  g.fillStyle = '#D4AF37'; g.font = '400 26px system-ui, sans-serif'; g.fillText('estatetea.in', 450, 1090);
  return { qr, card: c.toDataURL('image/png') };
}

export function RegisterQRButton() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" aria-label="Registration QR code" title="Registration QR code" onClick={() => setOpen(true)}
      className="shrink-0 w-10 h-10 rounded-xl border border-white/[.07] bg-white/[.025] grid place-items-center text-gray-400 hover:text-[#efbd63] hover:border-[#d7a84b]/30 transition-colors">
      <QrCode className="w-4 h-4" />
    </button>
    {open && <RegisterQRModal close={() => setOpen(false)} />}
  </>;
}

export function RegisterQRModal({ close }) {
  const [img, setImg] = useState(null), [copied, setCopied] = useState(false), [err, setErr] = useState('');
  useEffect(() => { makeCard().then(setImg).catch(() => setErr('Could not make the QR code. Please try again.')); }, []);
  useEffect(() => { const k = e => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [close]);
  const blob = async () => (await fetch(img.card)).blob();
  const share = async () => {
    try {
      const file = new File([await blob()], 'estate-tea-register-qr.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Register with Estate Tea', text: `Scan to register with Estate Tea, or tap: ${REGISTER_URL}` });
      } else if (navigator.share) {
        await navigator.share({ title: 'Register with Estate Tea', text: `Register with Estate Tea on WhatsApp: ${REGISTER_URL}` });
      } else { download(); }
    } catch (e) { if (e?.name !== 'AbortError') setErr('Sharing is not available here. Use Download instead.'); }
  };
  const download = () => { const a = document.createElement('a'); a.href = img.card; a.download = 'estate-tea-register-qr.png'; a.click(); };
  const copy = async () => { try { await navigator.clipboard.writeText(REGISTER_URL); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setErr('Could not copy the link.'); } };
  return <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div role="dialog" aria-modal="true" aria-label="Registration QR code" className="w-full max-w-sm rounded-[24px] border border-[#d5b56a]/25 bg-[#111] p-5 shadow-2xl shadow-black/60">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[10px] uppercase tracking-[.22em] text-[#a9823e]">Share with new customers</p>
          <h2 className="mt-1 text-xl font-light text-[#f1cf8b]">Registration QR</h2></div>
        <button onClick={close} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-gray-400 hover:text-white"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-2 text-xs leading-5 text-gray-400">Scanning opens WhatsApp with Brew. Brew sends them the details form straight away, and their name and address are saved for every order.</p>
      <div className="mt-4 overflow-hidden rounded-2xl border border-white/[.07] bg-black">
        {img ? <img src={img.card} alt="QR code to register with Estate Tea on WhatsApp" className="block w-full" />
          : <div className="grid aspect-[900/1180] place-items-center text-xs text-gray-500">{err || 'Making the QR code…'}</div>}
      </div>
      {err && img && <p className="mt-3 text-xs text-red-300">{err}</p>}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button disabled={!img} onClick={share} className="flex flex-col items-center gap-1.5 rounded-xl border border-[#d5b56a]/30 bg-[#d5b56a]/10 px-2 py-3 text-[11px] text-[#efbd63] disabled:opacity-40"><Share2 className="h-4 w-4" />Share</button>
        <button disabled={!img} onClick={download} className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 px-2 py-3 text-[11px] text-gray-300 disabled:opacity-40"><Download className="h-4 w-4" />Download</button>
        <button onClick={copy} className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 px-2 py-3 text-[11px] text-gray-300">{copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}{copied ? 'Copied' : 'Copy link'}</button>
      </div>
    </div>
  </div>;
}
