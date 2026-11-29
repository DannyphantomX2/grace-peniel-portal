import { supabaseServer } from '@/lib/supabase-server';
import { AddTeacherForm, ResetTeacherButton } from './teacher-forms';
import { removeTeacher } from './actions';

export default async function Teachers() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (me?.role !== 'admin') return <main><p>Only the admin can manage teachers.</p><a href="/admin">← Back</a></main>;
  const { data: teachers } = await sb.from('profiles').select('id, full_name, phone').eq('role', 'teacher').order('full_name');

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Teachers</h1>
      <p className="muted">Teachers can add parents and children, enter and publish results, answer messages and post announcements, and see payments, balances and the activity log. They cannot remove parents, confirm or reject payments, set fees, reset passwords or manage teachers.</p>

      <h2>Add a teacher</h2>
      <AddTeacherForm />

      <h2>Teachers ({teachers?.length ?? 0})</h2>
      {!teachers?.length && <p className="muted">No teachers yet.</p>}
      {teachers?.map((t) => (
        <div className="card" key={t.id}>
          <div className="row">
            <div><strong>{t.full_name}</strong> <span className="muted">{t.phone}</span></div>
            <form action={removeTeacher}><input type="hidden" name="id" value={t.id} /><button className="quiet">Remove teacher</button></form>
          </div>
          <ResetTeacherButton id={t.id} />
        </div>
      ))}
    </main>
  );
}
