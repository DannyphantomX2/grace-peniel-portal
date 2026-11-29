'use client';
import { useActionState } from 'react';
import { addTeacher, resetTeacherPassword } from './actions';

export function AddTeacherForm() {
  const [state, action, pending] = useActionState(addTeacher, null);
  return (
    <form action={action} className="card">
      <div className="grid">
        <div><label htmlFor="full_name">Teacher's full name</label><input id="full_name" name="full_name" required /></div>
        <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" required /></div>
        <div><label htmlFor="phone">Phone (optional)</label><input id="phone" name="phone" /></div>
        <div><button disabled={pending}>{pending ? 'Adding…' : 'Add teacher'}</button></div>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.ok && (
        <div>
          <p className="ok">Teacher added. Send them these details; they will be asked to choose their own password at first sign-in.</p>
          <p className="secret">Email: {state.email}<br />Temporary password: {state.tempPassword}</p>
          <p className="muted">This password is shown once. Copy it now.</p>
        </div>
      )}
    </form>
  );
}

export function ResetTeacherButton({ id }) {
  const [state, action, pending] = useActionState(resetTeacherPassword, null);
  return (
    <form action={action} onSubmit={(e) => { if (!confirm("Reset this teacher's password? Their current password will stop working.")) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button className="quiet" style={{ color: 'var(--sky-300)' }} disabled={pending}>{pending ? 'Resetting…' : 'Reset password'}</button>
      {state?.error && <span className="error" role="alert"> {state.error}</span>}
      {state?.ok && <p className="secret">Temporary password: {state.tempPassword}<br /><span className="muted">Shown once. They will choose a new one at sign-in.</span></p>}
    </form>
  );
}
