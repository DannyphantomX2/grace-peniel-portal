import { supabaseServer } from '@/lib/supabase-server';
import { computeBalances } from '@/lib/balances';

const TERM = ['First', 'Second', 'Third'];
const money = (n) => `₦${Number(n).toLocaleString('en-NG')}`;

export default async function Balances({ searchParams }) {
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: fees } = await sb.from('fees').select('class_name, term, session, amount').order('session', { ascending: false }).order('term', { ascending: false });

  if (!fees?.length) {
    return (
      <main>
        <p><a href="/admin">← Back to admin</a></p>
        <h1>Who owes what</h1>
        <p className="muted">Set the school fees first, then balances will appear here. <a href="/admin/fees">Set fees →</a></p>
      </main>
    );
  }

  const sessions = [...new Set(fees.map((f) => f.session))];
  const session = sessions.includes(sp.session) ? sp.session : sessions[0];
  const term = [1, 2, 3].includes(Number(sp.term)) ? Number(sp.term) : fees.find((f) => f.session === session).term;
  const owingOnly = sp.owing === '1';

  const { data: students } = await sb.from('students').select('id, full_name, class_name, profiles(full_name, phone)').order('full_name');
  const { data: payments } = await sb.from('payments').select('student_id, amount, term, session, status').eq('status', 'confirmed');
  const { rows, noFee, totals } = computeBalances({ students: students ?? [], fees, payments: payments ?? [], session, term });
  const shown = owingOnly ? rows.filter((r) => r.balance > 0) : rows;

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Who owes what</h1>
      <p className="muted">Fee for each pupil's class, minus the payments you have confirmed. Pending payments are not counted until you confirm them.</p>

      <form method="get" className="card">
        <div className="grid">
          <div><label htmlFor="session">Session</label>
            <select id="session" name="session" defaultValue={session}>{sessions.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label htmlFor="term">Term</label>
            <select id="term" name="term" defaultValue={String(term)}><option value="1">First term</option><option value="2">Second term</option><option value="3">Third term</option></select></div>
          <div><label><input type="checkbox" name="owing" value="1" defaultChecked={owingOnly} style={{ width: 'auto', minHeight: 0, marginRight: 8 }} />Only those who owe</label></div>
          <div><button>Show</button></div>
        </div>
      </form>

      <div className="grid" style={{ marginBottom: 12 }}>
        <div className="card"><span className="muted">Expected</span><br /><strong>{money(totals.expected)}</strong></div>
        <div className="card"><span className="muted">Collected</span><br /><strong>{money(totals.collected)}</strong></div>
        <div className="card"><span className="muted">Still owed</span><br /><strong>{money(totals.outstanding)}</strong></div>
        <div className="card"><span className="muted">Pupils owing</span><br /><strong>{totals.owing} of {rows.length}</strong></div>
      </div>

      {!!noFee.length && (
        <p className="error" role="alert">
          {noFee.length} pupil{noFee.length > 1 ? 's are' : ' is'} not counted because no {TERM[term - 1].toLowerCase()} term {session} fee is set for: {[...new Set(noFee.map((s) => s.class_name))].join(', ')}. <a href="/admin/fees">Set fees →</a>
        </p>
      )}

      {!shown.length && <p className="muted">{owingOnly ? 'Nobody owes anything for this term.' : 'No pupils to show.'}</p>}
      {!!shown.length && (
        <div className="table-wrap">
          <table className="scores" style={{ minWidth: 640 }}>
            <thead><tr><th>Pupil</th><th>Class</th><th>Parent</th><th>Fee</th><th>Paid</th><th>Balance</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>{r.full_name}</td>
                  <td>{r.class_name}</td>
                  <td>{r.profiles?.full_name ?? <span className="muted">No parent assigned</span>}{r.profiles?.phone && <><br /><a href={`tel:${r.profiles.phone}`}>{r.profiles.phone}</a></>}</td>
                  <td>{money(r.fee)}</td>
                  <td>{money(r.paid)}</td>
                  <td><span className={`badge ${r.balance > 0 ? 'attn' : ''}`}>{r.balance > 0 ? money(r.balance) : r.balance < 0 ? `Credit ${money(-r.balance)}` : 'Paid'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
