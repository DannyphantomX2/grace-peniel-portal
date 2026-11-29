'use client';
import { useActionState } from 'react';
import { resetParentPassword } from './actions';

export default function ResetPasswordButton({ id }) {
  const [state, action, pending] = useActionState(resetParentPassword, null);
  return (
    <form action={action} onSubmit={(e) => { if (!confirm("Reset this parent's password? Their current password will stop working.")) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button className="quiet" style={{ color: 'var(--sky-300)' }} disabled={pending}>{pending ? 'Resetting…' : 'Reset password'}</button>
      {state?.error && <span className="error" role="alert"> {state.error}</span>}
      {state?.ok && (
        <p className="secret">
          Temporary password: {state.tempPassword}<br />
          <span className="muted">Shown once. Share it with the parent; they will be asked to choose a new one at sign-in.</span>
        </p>
      )}
    </form>
  );
}
