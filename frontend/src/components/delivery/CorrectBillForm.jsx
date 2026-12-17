import { useState } from 'react';
import { toast } from 'sonner';
import { FileText, RefreshCw, AlertCircle } from 'lucide-react';
import { Field, inputClass } from './form-bits';

// A corrected bill for an unpaid invoice (17 Dec): the courier and postage on its own line, the same amount, and the SAME
// payment link and QR (nothing new to pay). Brew sends the bill on WhatsApp as a PDF.
export const CorrectBillForm = ({ order, headers, onSaved }) => {
  const [open, setOpen] = useState(false);
  const [fee, setFee] = useState(Number(order.delivery_fee) > 0 ? String(order.delivery_fee) : '');
  const [whatsapp, setWhatsapp] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const id = order.internal_order_id || order.order_id;

  if (order.status !== 'AWAITING_PAYMENT') return null;

  const preview = async () => {
    try {
      const r = await fetch(`/api/admin/orders/${encodeURIComponent(id)}/due-bill`, { headers, cache: 'no-store' });
      if (!r.ok) throw new Error('The bill is not available yet');
      window.open(URL.createObjectURL(await r.blob()), '_blank');
    } catch (e) { toast.error(e.message); }
  };

  if (!open) {
    return (
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button type="button" onClick={() => setOpen(true)} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 text-sm text-gray-300 transition-colors hover:bg-white/[0.04]" data-testid="correct-bill-open">
          <FileText className="h-4 w-4" /> Send corrected bill
        </button>
        <button type="button" onClick={preview} className="h-11 rounded-xl border border-white/10 px-3 text-xs text-gray-400 hover:text-white" data-testid="correct-bill-preview">View bill</button>
      </div>
    );
  }

  const save = async () => {
    if (!(Number(fee) > 0)) { setError('Enter the courier and postage cost.'); return; }
    setSaving(true); setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}/correct-bill`, {
        method: 'POST', headers, body: JSON.stringify({ courier_fee: Number(fee), send_whatsapp: whatsapp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.detail || `Could not correct the bill (${res.status}).`);
      toast.success(`Bill for ${order.estate_order_number || order.display_order_number || 'this order'} corrected. Same amount, same payment link.`);
      if (data.whatsapp?.message) (data.whatsapp.whatsapp === 'sent' ? toast.success : toast.warning)(data.whatsapp.message, { duration: 9000 });
      setOpen(false);
      await onSaved?.();
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4 rounded-xl border border-white/15 bg-white/[0.02] p-4 animate-in fade-in" data-testid="correct-bill-form">
      <p className="flex items-center gap-2 text-sm text-gray-200"><FileText className="h-4 w-4" />Corrected bill: the courier on its own line</p>
      <p className="text-xs text-gray-500">The amount to pay stays {order.total_amount != null ? `₹${Number(order.total_amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : 'the same'}, and so do the payment link and QR they already have. The items take the rest of the amount.</p>
      <Field label="Courier and postage ₹" id="correct-bill-fee"><input id="correct-bill-fee" inputMode="decimal" value={fee} onChange={e => setFee(e.target.value)} placeholder="e.g. 650" className={inputClass} data-testid="correct-bill-fee-input" /></Field>
      <label className="flex items-center gap-2 text-xs text-gray-400"><input type="checkbox" checked={whatsapp} onChange={e => setWhatsapp(e.target.checked)} /> Send it to them on WhatsApp (a PDF, no link or QR)</label>
      {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-400/30 bg-red-500/[0.06] p-3 text-sm text-red-200"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
      <div className="grid grid-cols-[auto_auto_1fr] gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-xl border border-white/10 px-4 text-sm text-gray-400 hover:text-white">Back</button>
        <button type="button" onClick={preview} className="h-11 rounded-xl border border-white/10 px-3 text-xs text-gray-400 hover:text-white">View bill</button>
        <button type="button" onClick={save} disabled={saving} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-sm font-semibold text-black hover:bg-[#e2c04d] disabled:opacity-50" data-testid="correct-bill-save">
          {saving && <RefreshCw className="h-4 w-4 animate-spin" />}{saving ? 'Correcting…' : whatsapp ? 'Correct and send' : 'Correct bill'}
        </button>
      </div>
    </div>
  );
};
