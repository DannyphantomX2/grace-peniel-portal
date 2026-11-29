'use client';
import { useActionState } from 'react';
import { addStudentChecked } from './actions';

export default function AddStudentForm({ classes, parents }) {
  const [state, action, pending] = useActionState(addStudentChecked, null);
  return (
    <form action={action} className="card">
      <div className="grid">
        <div><label htmlFor="ns_name">Student's full name</label><input id="ns_name" name="full_name" required /></div>
        <div><label htmlFor="ns_class">Class</label><input id="ns_class" name="class_name" list="class-list" placeholder="e.g. Senior Secondary One" required />
          <datalist id="class-list">{classes.map((c) => <option key={c} value={c} />)}</datalist></div>
        <div><label htmlFor="ns_sex">Sex</label><select id="ns_sex" name="sex"><option value="">Choose</option><option>Male</option><option>Female</option></select></div>
        <div><label htmlFor="ns_parent">Parent</label>
          <select id="ns_parent" name="parent_id"><option value="">Not yet, assign later</option>{parents.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></div>
        <div><button disabled={pending}>{pending ? 'Adding…' : 'Add student'}</button></div>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">{state.name} was added{state.assigned ? '.' : ' with no parent yet. You can assign one below.'}</p>}
    </form>
  );
}
