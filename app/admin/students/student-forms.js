'use client';
import { useActionState } from 'react';
import { updateStudent, deleteStudent } from './actions';

export function EditStudent({ student, parents, classes }) {
  const [state, action, pending] = useActionState(updateStudent, null);
  return (
    <details>
      <summary>Edit</summary>
      <form action={action} key={`${student.full_name}|${student.class_name}|${student.sex}|${student.parent_id}`}>
        <input type="hidden" name="id" value={student.id} />
        <div className="grid">
          <div><label>Full name</label><input name="full_name" defaultValue={student.full_name} required /></div>
          <div><label>Class</label><input name="class_name" defaultValue={student.class_name} list={`classes-${student.id}`} required />
            <datalist id={`classes-${student.id}`}>{classes.map((c) => <option key={c} value={c} />)}</datalist></div>
          <div><label>Sex</label>
            <select name="sex" defaultValue={student.sex ?? ''}><option value="">Not set</option><option>Male</option><option>Female</option></select></div>
          <div><label>Parent</label>
            <select name="parent_id" defaultValue={student.parent_id ?? ''}><option value="">No parent yet</option>{parents.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></div>
          <div><button disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button></div>
        </div>
        {state?.error && <p className="error" role="alert">{state.error}</p>}
        {state?.ok && <p className="ok" role="status">Saved.</p>}
      </form>
    </details>
  );
}

export function DeleteStudent({ id, name }) {
  const [state, action, pending] = useActionState(deleteStudent, null);
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(`Delete ${name} permanently? Any results entered for them will be deleted too. This cannot be undone.`)) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button className="quiet" disabled={pending}>{pending ? 'Deleting…' : 'Delete student'}</button>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
