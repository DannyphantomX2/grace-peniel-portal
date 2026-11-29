import { supabaseServer } from '@/lib/supabase-server';

export default async function Announcements() {
  const sb = await supabaseServer();
  const { data } = await sb.from('announcements').select('id, title, body, created_at').order('created_at', { ascending: false }).limit(3);
  if (!data?.length) return null;
  return (
    <>
      <h2>From the school</h2>
      {data.map((a) => (
        <div className="card" key={a.id}>
          <strong>{a.title}</strong>
          <div className="muted">{new Date(a.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          <p style={{ whiteSpace: 'pre-wrap', margin: '8px 0 0' }}>{a.body}</p>
        </div>
      ))}
    </>
  );
}
