import { supabaseServer } from '@/lib/supabase-server';
import { saveFee, deleteFee } from './actions';

const TERM = ['First', 'Second', 'Third'];

export default async function AdminFees() {
  const sb = await supabaseServer();
  const { data: fees } = await sb.from('fees').select('id, class_name, term, session, amount').order('session', { ascending: false }).order('class_name').order('term');
  const { data: students } = await sb.from('students').select('class_name');
  const classes = [...new Set((students ?? []).map((s) => s.class_name))].sort();

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>School fees</h1>
      <p className="muted">Set the fee for each class and term. Parents then see what they owe, what has been confirmed and what remains. Saving the same class, term and session again updates the amount.</p>

      <h2>Set a fee</h2>
      <form action={saveFee} className="card">
        <div className="grid">
          <div><label htmlFor="class_name">Class</label>
            <input id="class_name" name="class_name" list="classes" placeholder="Must match the class on the pupil, e.g. Senior Secondary One" required />
            <datalist id="classes">{classes.map((c) => <option key={c} value={c} />)}</datalist></div>
          <div><label htmlFor="term">Term</label>
            <select id="term" name="term"><option value="1">First term</option><option value="2">Second term</option><option value="3">Third term</option></select></div>
          <div><label htmlFor="session">Session</label><input id="session" name="session" placeholder="2025/2026" required /></div>
          <div><label htmlFor="amount">Fee (₦)</label><input id="amount" name="amount" type="number" min="1" step="any" inputMode="decimal" required /></div>
        </div>
        <p><button>Save fee</button></p>
      </form>

      <h2>Fees set ({fees?.length ?? 0})</h2>
      {!fees?.length && <p className="muted">No fees set yet.</p>}
      {fees?.map((f) => (
        <div className="card row" key={f.id}>
          <div><strong>{f.class_name}</strong> <span className="muted">· {TERM[f.term - 1]} term {f.session}</span></div>
          <div className="row">
            <strong>₦{Number(f.amount).toLocaleString('en-NG')}</strong>
            <form action={deleteFee}><input type="hidden" name="id" value={f.id} /><button className="quiet">Delete</button></form>
          </div>
        </div>
      ))}
    </main>
  );
}
