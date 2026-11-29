import { supabaseServer } from '@/lib/supabase-server';
import PaymentForm from './payment-form';

const TERM = ['First', 'Second', 'Third'];
const LABEL = { pending: ['Waiting for confirmation', 'muted'], confirmed: ['Confirmed', 'ok'], rejected: ['Not accepted', 'error'] };
const money = (n) => `₦${Number(n).toLocaleString('en-NG')}`;
const norm = (s) => String(s ?? '').trim().toLowerCase();

export default async function ParentPayments() {
  const sb = await supabaseServer();
  const { data: kids } = await sb.from('students').select('id, full_name, class_name').order('full_name');
  const { data: fees } = await sb.from('fees').select('class_name, term, session, amount').order('session', { ascending: false }).order('term');
  const { data: payments } = await sb.from('payments')
    .select('id, student_id, amount, term, session, status, admin_note, created_at, students(full_name)')
    .order('created_at', { ascending: false });

  const summary = (kids ?? []).flatMap((k) => (fees ?? []).filter((f) => norm(f.class_name) === norm(k.class_name)).map((f) => {
    const paid = (payments ?? []).filter((p) => p.status === 'confirmed' && p.student_id === k.id && p.term === f.term && norm(p.session) === norm(f.session))
      .reduce((sum, p) => sum + Number(p.amount), 0);
    return { key: `${k.id}-${f.term}-${f.session}`, kid: k.full_name, term: f.term, session: f.session, fee: Number(f.amount), paid, balance: Number(f.amount) - paid };
  }));

  return (
    <main>
      <p><a href="/parent">← Back</a></p>
      <h1>Payments</h1>
      <p className="muted">Pay the school as usual, then upload your proof of payment here so it can be confirmed.</p>

      {!!summary.length && (
        <>
          <h2>School fees</h2>
          {summary.map((s) => (
            <div className="card" key={s.key}>
              <div className="row">
                <strong>{s.kid}: {TERM[s.term - 1]} term {s.session}</strong>
                <span className={`badge ${s.balance > 0 ? 'attn' : ''}`}>{s.balance > 0 ? `Balance ${money(s.balance)}` : s.balance < 0 ? `Overpaid by ${money(-s.balance)}` : 'Paid in full'}</span>
              </div>
              <p className="muted" style={{ margin: '4px 0 0' }}>Fee {money(s.fee)} · confirmed payments {money(s.paid)}</p>
            </div>
          ))}
          <p className="muted">Only payments the school has confirmed are counted.</p>
        </>
      )}

      <h2>Send proof of payment</h2>
      {kids?.length ? <PaymentForm kids={kids} /> : <p className="muted">No children are linked to your account yet. Please contact the school.</p>}

      <h2>Your payments</h2>
      {!payments?.length && <p className="muted">Nothing sent yet.</p>}
      {payments?.map((p) => {
        const [text, cls] = LABEL[p.status];
        return (
          <div className="card" key={p.id}>
            <div className="row">
              <strong>{money(p.amount)}</strong>
              <span className={cls}>{text}</span>
            </div>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              {p.students?.full_name}, {TERM[p.term - 1]} term {p.session} · sent {new Date(p.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
            {p.admin_note && <p style={{ margin: '8px 0 0' }}>School's note: {p.admin_note}</p>}
            {p.status === 'confirmed' && <p style={{ margin: '8px 0 0' }}><a href={`/payments/${p.id}/receipt`}>Download receipt (PDF)</a></p>}
          </div>
        );
      })}
    </main>
  );
}
