import { supabaseServer } from '@/lib/supabase-server';
import Thread from '@/components/thread';
import { replyComplaint, resolveComplaint } from '@/app/complaints/actions';

export default async function AdminThread({ params }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: c } = await sb.from('complaints').select('id, subject, status, parent_id, profiles(full_name), students(full_name)').eq('id', id).maybeSingle();
  if (!c) return <main><p>Conversation not found.</p><a href="/admin/complaints">← Back</a></main>;
  const { data: messages } = await sb.from('complaint_messages').select('id, sender_id, body, created_at').eq('complaint_id', id).order('created_at');

  return (
    <main>
      <p><a href="/admin/complaints">← All conversations</a></p>
      <div className="row">
        <div><h1>{c.subject}</h1><p className="muted">{c.profiles?.full_name}{c.students?.full_name ? ` · about ${c.students.full_name}` : ''}</p></div>
        {c.status !== 'resolved' && (
          <form action={resolveComplaint}><input type="hidden" name="complaint_id" value={c.id} /><button>Mark resolved</button></form>
        )}
      </div>
      <Thread messages={messages} parentId={c.parent_id} parentLabel={c.profiles?.full_name ?? 'Parent'} />
      <form action={replyComplaint} className="card">
        <input type="hidden" name="complaint_id" value={c.id} />
        <label htmlFor="body">Your reply</label>
        <textarea id="body" name="body" rows={4} maxLength={4000} required />
        <p><button>Send reply</button></p>
      </form>
    </main>
  );
}
