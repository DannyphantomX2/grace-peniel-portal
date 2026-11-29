'use client';
import { useActionState } from 'react';
import { addParent } from './actions';

export default function AddParentForm() {
  const [state, action, pending] = useActionState(addParent, null);
  return (
    <form action={action} className="card">
      <div className="grid">
        <div><label htmlFor="full_name">Parent's full name</label><input id="full_name" name="full_name" required /></div>
        <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" required /></div>
        <div><label htmlFor="phone">Phone (optional)</label><input id="phone" name="phone" /></div>
        <div><button disabled={pending}>{pending ? 'Adding…' : 'Add parent'}</button></div>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.ok && (
        <div>
          <p className="ok">Parent added. Send them these details; they will be asked to change the password at first sign-in.</p>
          <p className="secret">Email: {state.email}<br />Temporary password: {state.tempPassword}</p>
          <p className="muted">This password is shown once. Copy it now.</p>
        </div>
      )}
    </form>
  );
}
