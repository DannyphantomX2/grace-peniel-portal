import { supabaseServer } from '@/lib/supabase-server';
import Thread from '@/components/thread';
import { replyComplaint } from '@/app/complaints/actions';

const LABEL = { open: 'Waiting for the school', replied: 'School replied', resolved: 'Resolved' };

export default async function ParentThread({ params }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: c } = await sb.from('complaints').select('id, subject, status, parent_id, students(full_name)').eq('id', id).maybeSingle();
  if (!c) return <main><p>Conversation not found.</p><a href="/parent/complaints">← Back</a></main>;
  const { data: messages } = await sb.from('complaint_messages').select('id, sender_id, body, created_at').eq('complaint_id', id).order('created_at');

  return (
    <main>
      <p><a href="/parent/complaints">← All conversations</a></p>
      <div className="row"><h1>{c.subject}</h1><span className="badge">{LABEL[c.status]}</span></div>
      <p className="muted">{c.students?.full_name ?? 'General'}</p>
      <Thread messages={messages} parentId={c.parent_id} parentLabel="You" />
      <form action={replyComplaint} className="card">
        <input type="hidden" name="complaint_id" value={c.id} />
        <label htmlFor="body">{c.status === 'resolved' ? 'Reply to reopen this conversation' : 'Your reply'}</label>
        <textarea id="body" name="body" rows={4} maxLength={4000} required />
        <p><button>Send reply</button></p>
      </form>
    </main>
  );
}
