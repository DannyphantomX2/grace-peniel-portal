import { supabaseServer } from '@/lib/supabase-server';
import { openComplaint } from '@/app/complaints/actions';

const LABEL = { open: 'Waiting for the school', replied: 'School replied', resolved: 'Resolved' };

export default async function ParentComplaints() {
  const sb = await supabaseServer();
  const { data: kids } = await sb.from('students').select('id, full_name').order('full_name');
  const { data: list } = await sb.from('complaints').select('id, subject, status, updated_at, students(full_name)').order('updated_at', { ascending: false });

  return (
    <main>
      <p><a href="/parent">← Back</a></p>
      <h1>Complaints and messages</h1>
      <p className="muted">Raise a concern with the school, or read and answer messages from the school.</p>

      <h2>New complaint</h2>
      <form action={openComplaint} className="card">
        <label htmlFor="student_id">About which child?</label>
        <select id="student_id" name="student_id">
          <option value="">General, not about one child</option>
          {kids?.map((k) => <option key={k.id} value={k.id}>{k.full_name}</option>)}
        </select>
        <label htmlFor="subject">Subject</label>
        <input id="subject" name="subject" maxLength={120} required />
        <label htmlFor="body">What would you like to tell the school?</label>
        <textarea id="body" name="body" rows={5} maxLength={4000} required />
        <p><button>Send to the school</button></p>
      </form>

      <h2>Your conversations</h2>
      {!list?.length && <p className="muted">Nothing yet.</p>}
      {list?.map((c) => (
        <a key={c.id} href={`/parent/complaints/${c.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="card row">
            <div><strong>{c.subject}</strong>
              <div className="muted">{c.students?.full_name ?? 'General'} · {new Date(c.updated_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>
            <span className="badge">{LABEL[c.status]}</span>
          </div>
        </a>
      ))}
    </main>
  );
}
