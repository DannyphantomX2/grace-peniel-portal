'use client';
import { useActionState } from 'react';
import { updateParent } from './parents-actions';

export default function EditParent({ parent }) {
  const [state, action, pending] = useActionState(updateParent, null);
  return (
    <details>
      <summary>Edit name or phone</summary>
      <form action={action} key={`${parent.full_name}|${parent.phone}`}>
        <input type="hidden" name="id" value={parent.id} />
        <div className="grid">
          <div><label>Full name</label><input name="full_name" defaultValue={parent.full_name} required /></div>
          <div><label>Phone number</label><input name="phone" type="tel" inputMode="tel" defaultValue={parent.phone ?? ''} placeholder="08012345678" /></div>
          <div><button disabled={pending}>{pending ? 'Saving…' : 'Save'}</button></div>
        </div>
        {state?.error && <p className="error" role="alert">{state.error}</p>}
        {state?.ok && <p className="ok" role="status">Saved.</p>}
      </form>
    </details>
  );
}
