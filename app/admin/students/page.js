import { supabaseServer } from '@/lib/supabase-server';
import { EditStudent, DeleteStudent } from './student-forms';
import SearchableList from '@/components/searchable-list';

export default async function Students({ searchParams }) {
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  const isAdmin = me?.role === 'admin';

  const { data: all } = await sb.from('students').select('id, full_name, class_name, sex, parent_id, profiles(full_name)').order('class_name').order('full_name');
  const { data: parents } = await sb.from('profiles').select('id, full_name').eq('role', 'parent').order('full_name');
  const classes = [...new Set((all ?? []).map((s) => s.class_name))].sort();
  const cls = classes.includes(sp.class) ? sp.class : '';
  const students = cls ? (all ?? []).filter((s) => s.class_name === cls) : (all ?? []);

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Students</h1>
      <p className="muted">Fix a misspelt name, a wrong class or gender, or the parent a student is linked to.{isAdmin ? ' You can also delete a student who was added by mistake.' : ' Only the admin can delete a student.'}</p>

      <form method="get" className="card">
        <div className="grid">
          <div><label htmlFor="class">Class</label>
            <select id="class" name="class" defaultValue={cls}><option value="">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><button>Show</button></div>
        </div>
      </form>

      <h2>{students.length} student{students.length === 1 ? '' : 's'}</h2>
      {!students.length ? (
        <p className="muted">No students to show.</p>
      ) : (
        <SearchableList entries={students.map((s) => ({
          key: s.id,
          text: `${s.full_name} ${s.class_name} ${s.profiles?.full_name ?? ''}`,
          node: (
            <div className="card">
              <div className="row">
                <div>
                  <strong>{s.full_name}</strong> <span className="muted">{s.class_name}{s.sex ? ` · ${s.sex}` : ''}</span>
                  <div className="muted">{s.profiles?.full_name ? `Parent: ${s.profiles.full_name}` : 'No parent assigned yet'}</div>
                </div>
                {isAdmin && <DeleteStudent id={s.id} name={s.full_name} />}
              </div>
              <EditStudent student={s} parents={parents ?? []} classes={classes} />
            </div>
          ),
        }))} />
      )}
    </main>
  );
}
