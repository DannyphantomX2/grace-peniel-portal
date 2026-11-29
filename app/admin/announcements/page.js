import { supabaseServer } from '@/lib/supabase-server';
import { postAnnouncement, deleteAnnouncement } from './actions';

export default async function AdminAnnouncements() {
  const sb = await supabaseServer();
  const { data: list } = await sb.from('announcements').select('id, title, body, created_at').order('created_at', { ascending: false });

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Announcements</h1>
      <p className="muted">Everything you post shows on every parent's page, and each parent gets an alert.</p>

      <h2>Post an announcement</h2>
      <form action={postAnnouncement} className="card">
        <label htmlFor="title">Title</label>
        <input id="title" name="title" maxLength={120} placeholder="e.g. Third term resumes on 14th September" required />
        <label htmlFor="body">Details</label>
        <textarea id="body" name="body" rows={5} maxLength={2000} required />
        <p><button>Post to all parents</button></p>
      </form>

      <h2>Posted ({list?.length ?? 0})</h2>
      {!list?.length && <p className="muted">Nothing posted yet.</p>}
      {list?.map((a) => (
        <div className="card" key={a.id}>
          <div className="row">
            <strong>{a.title}</strong>
            <form action={deleteAnnouncement}><input type="hidden" name="id" value={a.id} /><button className="quiet">Delete</button></form>
          </div>
          <div className="muted">{new Date(a.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          <p style={{ whiteSpace: 'pre-wrap', margin: '8px 0 0' }}>{a.body}</p>
        </div>
      ))}
    </main>
  );
}
