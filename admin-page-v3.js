import ResetPasswordButton from "./reset-password-button";
import { supabaseServer } from '@/lib/supabase-server';
import AddParentForm from './add-parent-form';
import { removeParent, addStudent, assignStudent, unassignStudent, signOut } from './actions';

export default async function AdminHome() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  const isAdmin = me?.role === 'admin';
  const { data: parents } = await sb.from('profiles').select('id, full_name, phone').eq('role', 'parent').order('full_name');
  const { data: students } = await sb.from('students').select('id, parent_id, full_name, class_name, sex').order('full_name');

  const unassigned = (students ?? []).filter((s) => !s.parent_id);
  const classes = [...new Set((students ?? []).map((s) => s.class_name))].sort();
  const parentOptions = parents?.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>);

  return (
    <main>
      <div className="row">
        <div><h1>{isAdmin ? 'Admin' : 'Staff'}</h1><p className="muted">Manage parents and their children.</p></div>
        <form action={signOut}><button>Sign out</button></form>
      </div>

      <p><a href="/admin/results">Enter student results →</a> &nbsp;·&nbsp; <a href="/admin/payments">Payments →</a> &nbsp;·&nbsp; {isAdmin && <><a href="/admin/fees">Fees →</a> &nbsp;·&nbsp; </>}<a href="/admin/balances">Who owes what →</a> &nbsp;·&nbsp; <a href="/campus">Campus map →</a> &nbsp;·&nbsp; <a href="/story">Our story →</a> &nbsp;·&nbsp; <a href="/admin/complaints">Complaints →</a> &nbsp;·&nbsp; <a href="/admin/announcements">Announcements →</a> &nbsp;·&nbsp; <a href="/admin/activity">Activity log →</a>{isAdmin && <> &nbsp;·&nbsp; <a href="/admin/teachers">Teachers →</a></>}</p>

      <h2>Add a parent</h2>
      <AddParentForm />

      <h2>Add a student</h2>
      <form action={addStudent} className="card">
        <div className="grid">
          <div><label htmlFor="ns_name">Student's full name</label><input id="ns_name" name="full_name" required /></div>
          <div><label htmlFor="ns_class">Class</label><input id="ns_class" name="class_name" list="class-list" placeholder="e.g. Senior Secondary One" required />
            <datalist id="class-list">{classes.map((c) => <option key={c} value={c} />)}</datalist></div>
          <div><label htmlFor="ns_sex">Sex</label><select id="ns_sex" name="sex"><option value="">Choose</option><option>Male</option><option>Female</option></select></div>
          <div><label htmlFor="ns_parent">Parent</label><select id="ns_parent" name="parent_id"><option value="">Not yet, assign later</option>{parentOptions}</select></div>
          <div><button>Add student</button></div>
        </div>
      </form>

      <h2>Students without a parent ({unassigned.length})</h2>
      {!unassigned.length && <p className="muted">Every student is linked to a parent.</p>}
      {unassigned.map((s) => (
        <div className="card" key={s.id}>
          <div className="row">
            <div><strong>{s.full_name}</strong> <span className="muted">{s.class_name}</span></div>
            <form action={assignStudent} className="row" style={{ justifyContent: 'flex-start' }}>
              <input type="hidden" name="student_id" value={s.id} />
              <select name="parent_id" required aria-label={`Parent for ${s.full_name}`} style={{ minWidth: 200 }}><option value="">Choose a parent</option>{parentOptions}</select>
              <button>Assign</button>
            </form>
          </div>
        </div>
      ))}

      <h2>Parents ({parents?.length ?? 0})</h2>
      {!parents?.length && <p className="muted">No parents yet. Add the first one above.</p>}
      {parents?.map((p) => {
        const kids = students?.filter((s) => s.parent_id === p.id) ?? [];
        return (
          <div className="card" key={p.id}>
            <div className="row">
              <div><strong>{p.full_name}</strong> <span className="muted">{p.phone}</span></div>
              {isAdmin && (<form action={removeParent}>
                <input type="hidden" name="id" value={p.id} />
                <button className="quiet">Remove parent</button>
              </form>)}
            </div>
            {isAdmin && <ResetPasswordButton id={p.id} />}
            <ul>
              {kids.map((k) => <li key={k.id}>{k.full_name}, {k.class_name} <form action={unassignStudent} style={{ display: 'inline' }}><input type="hidden" name="student_id" value={k.id} /><button className="quiet">Unassign</button></form></li>)}
              {!kids.length && <li className="muted">No children linked yet.</li>}
            </ul>
            <form action={addStudent} className="grid">
              <input type="hidden" name="parent_id" value={p.id} />
              <div><label>Child's full name</label><input name="full_name" required /></div>
              <div><label>Class</label><input name="class_name" placeholder="e.g. Senior Secondary One" required /></div>
              <div><label>Sex</label><select name="sex"><option value="">Choose</option><option>Male</option><option>Female</option></select></div>
              <div><button>Add child</button></div>
            </form>
          </div>
        );
      })}
    </main>
  );
}
