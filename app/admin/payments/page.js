import { supabaseServer } from '@/lib/supabase-server';
import { confirmPayment, rejectPayment } from './actions';

const TERM = ['First', 'Second', 'Third'];
const money = (n) => `₦${Number(n).toLocaleString('en-NG')}`;
const when = (d) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

export default async function AdminPayments() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  const canReview = me?.role === 'admin';
  const { data } = await sb.from('payments')
    .select('id, amount, term, session, status, admin_note, proof_path, created_at, profiles(full_name), students(full_name, class_name)')
    .order('created_at', { ascending: false });

  const payments = await Promise.all((data ?? []).map(async (p) => ({
    ...p, url: (await sb.storage.from('payment-proofs').createSignedUrl(p.proof_path, 900)).data?.signedUrl,
  })));
  const pending = payments.filter((p) => p.status === 'pending');
  const reviewed = payments.filter((p) => p.status !== 'pending');

  const Details = ({ p }) => (
    <>
      <div className="row"><strong>{money(p.amount)}</strong><span className="muted">{when(p.created_at)}</span></div>
      <p className="muted" style={{ margin: '4px 0' }}>
        {p.students?.full_name} ({p.students?.class_name}) · {TERM[p.term - 1]} term {p.session} · parent: {p.profiles?.full_name}
      </p>
      {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer">View proof of payment</a> : <span className="error">Proof file not found</span>}
    </>
  );

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Payments</h1>

      <h2>{canReview ? 'Waiting for you' : 'Waiting for the admin'} ({pending.length})</h2>
      {!pending.length && <p className="muted">Nothing to review right now.</p>}
      {pending.map((p) => (
        <div className="card" key={p.id}>
          <Details p={p} />
          {canReview ? (<form>
            <input type="hidden" name="id" value={p.id} />
            <label htmlFor={`n-${p.id}`}>Note to the parent (optional)</label>
            <input id={`n-${p.id}`} name="note" placeholder="e.g. Received, thank you" />
            <p className="row" style={{ justifyContent: 'flex-start' }}>
              <button formAction={confirmPayment}>Confirm payment</button>
              <button formAction={rejectPayment} className="quiet">Reject</button>
            </p>
          </form>) : <p className="muted">Only the admin can confirm or reject payments.</p>}
        </div>
      ))}

      <h2>Reviewed ({reviewed.length})</h2>
      {reviewed.map((p) => (
        <div className="card" key={p.id}>
          <Details p={p} />
          <p className={p.status === 'confirmed' ? 'ok' : 'error'} style={{ margin: '8px 0 0' }}>
            {p.status === 'confirmed' ? 'Confirmed' : 'Rejected'}{p.admin_note ? `: ${p.admin_note}` : ''}
          </p>
        </div>
      ))}
    </main>
  );
}
