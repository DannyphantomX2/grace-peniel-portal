'use client';
import { useActionState } from 'react';
import { changePassword } from './actions';

export default function ChangePassword() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <div className="login">
      <h1>Choose your own password</h1>
      <p className="muted">The temporary password was only for your first sign-in. Pick a new one you will remember.</p>
      <form action={action}>
        <label htmlFor="password">New password (8+ characters)</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <label htmlFor="confirm">Type it again</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
        {state?.error && <p className="error" role="alert">{state.error}</p>}
        <p><button disabled={pending}>{pending ? 'Saving…' : 'Save password'}</button></p>
      </form>
    </div>
  );
}
