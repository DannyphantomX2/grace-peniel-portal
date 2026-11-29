'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';

const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX = 5 * 1024 * 1024;

export default function PaymentForm({ kids }) {
  const router = useRouter();
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get('proof');
    if (!file?.size) return setMsg({ error: 'Attach your proof of payment (a photo, screenshot or PDF).' });
    if (!OK_TYPES.includes(file.type)) return setMsg({ error: 'Use a JPG, PNG, WebP or PDF file.' });
    if (file.size > MAX) return setMsg({ error: 'That file is bigger than 5 MB. Use a smaller photo or a screenshot.' });
    const amount = Number(f.get('amount'));
    if (!(amount > 0)) return setMsg({ error: 'Enter the amount you paid.' });

    setBusy(true); setMsg(null);
    const sb = supabaseBrowser();
    const { data: { user } } = await sb.auth.getUser();
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const up = await sb.storage.from('payment-proofs').upload(path, file, { contentType: file.type });
    if (up.error) { setBusy(false); return setMsg({ error: 'The upload failed. Check your connection and try again.' }); }

    const { error } = await sb.from('payments').insert({
      parent_id: user.id, student_id: f.get('student_id') || null, term: Number(f.get('term')),
      session: String(f.get('session')).trim(), amount, proof_path: path,
    });
    setBusy(false);
    if (error) return setMsg({ error: 'Your file uploaded but the payment could not be saved. Please try again.' });
    form.reset();
    setMsg({ ok: 'Sent. The school will check it and the status will show below.' });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card">
      <div className="grid">
        <div><label htmlFor="student_id">Child</label>
          <select id="student_id" name="student_id" required>
            {kids?.map((k) => <option key={k.id} value={k.id}>{k.full_name}</option>)}
          </select></div>
        <div><label htmlFor="term">Term</label>
          <select id="term" name="term"><option value="1">First term</option><option value="2">Second term</option><option value="3">Third term</option></select></div>
        <div><label htmlFor="session">Session</label><input id="session" name="session" placeholder="2025/2026" required /></div>
        <div><label htmlFor="amount">Amount paid (₦)</label><input id="amount" name="amount" type="number" min="1" step="any" inputMode="decimal" required /></div>
      </div>
      <label htmlFor="proof">Proof of payment (photo, screenshot or PDF, up to 5 MB)</label>
      <input id="proof" name="proof" type="file" accept="image/*,application/pdf" required />
      {msg?.error && <p className="error" role="alert">{msg.error}</p>}
      {msg?.ok && <p className="ok" role="status">{msg.ok}</p>}
      <p><button disabled={busy}>{busy ? 'Sending…' : 'Send proof of payment'}</button></p>
    </form>
  );
}
