import { supabaseServer } from '@/lib/supabase-server';
import { startThread } from '@/app/complaints/actions';

const when = (d) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

export default async function AdminComplaints() {
  const sb = await supabaseServer();
  const { data: list } = await sb.from('complaints').select('id, subject, status, updated_at, profiles(full_name), students(full_name)').order('updated_at', { ascending: false });
  const { data: parents } = await sb.from('profiles').select('id, full_name').eq('role', 'parent').order('full_name');
  const needs = list?.filter((c) => c.status === 'open') ?? [];
  const others = list?.filter((c) => c.status !== 'open') ?? [];

  const Row = ({ c, attn }) => (
    <a href={`/admin/complaints/${c.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div className="card row">
        <div><strong>{c.subject}</strong>
          <div className="muted">{c.profiles?.full_name}{c.students?.full_name ? ` · about ${c.students.full_name}` : ''} · {when(c.updated_at)}</div></div>
        <span className={`badge ${attn ? 'attn' : ''}`}>{attn ? 'Needs reply' : c.status === 'replied' ? 'Replied' : 'Resolved'}</span>
      </div>
    </a>
  );

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Complaints and messages</h1>

      <h2>Needs your reply ({needs.length})</h2>
      {!needs.length && <p className="muted">Nothing waiting.</p>}
      {needs.map((c) => <Row key={c.id} c={c} attn />)}

      <h2>Other conversations ({others.length})</h2>
      {others.map((c) => <Row key={c.id} c={c} />)}

      <h2>Send a message to a parent</h2>
      <form action={startThread} className="card">
        <label htmlFor="parent_id">Parent</label>
        <select id="parent_id" name="parent_id" required>
          {parents?.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
        </select>
        <label htmlFor="subject">Subject</label>
        <input id="subject" name="subject" maxLength={120} required />
        <label htmlFor="body">Message</label>
        <textarea id="body" name="body" rows={4} maxLength={4000} required />
        <p><button>Send</button></p>
      </form>
    </main>
  );
}
