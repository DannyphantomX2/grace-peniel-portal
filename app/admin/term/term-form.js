'use client';
import { useActionState } from 'react';
import { saveTermSettings } from './actions';

export default function TermForm({ initial, sessions }) {
  const [state, action, pending] = useActionState(saveTermSettings, null);
  return (
    <form action={action} className="card" key={`${initial.session}|${initial.term}|${initial.days_open}|${initial.next_term_begins}|${initial.vacation_date}`}>
      <div className="grid">
        <div><label htmlFor="session">Session</label>
          <input id="session" name="session" list="sessions" defaultValue={initial.session} placeholder="2025/2026" required />
          <datalist id="sessions">{sessions.map((s) => <option key={s} value={s} />)}</datalist></div>
        <div><label htmlFor="term">Term</label>
          <select id="term" name="term" defaultValue={String(initial.term)}><option value="1">First term</option><option value="2">Second term</option><option value="3">Third term</option></select></div>
        <div><label htmlFor="days_open">Days school was open</label><input id="days_open" name="days_open" type="number" min="0" max="400" defaultValue={initial.days_open ?? ''} /></div>
        <div><label htmlFor="next">Next term begins</label><input id="next" name="next_term_begins" defaultValue={initial.next_term_begins ?? ''} placeholder="e.g. Monday, 12th January 2026" /></div>
        <div><label htmlFor="vac">Date of vacation</label><input id="vac" name="vacation_date" defaultValue={initial.vacation_date ?? ''} placeholder="e.g. Friday, 19th December 2025" /></div>
      </div>
      <p><label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontWeight: 400 }}>
        <input type="checkbox" name="apply" defaultChecked style={{ width: 'auto', minHeight: 0, marginTop: 4 }} />
        <span>Also update the results already entered for this term (drafts and published). Only the boxes you fill in are changed.</span>
      </label></p>
      <p><button disabled={pending}>{pending ? 'Saving…' : 'Save for the whole school'}</button></p>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">Saved.{state.appliedRequested ? ` ${state.applied} existing result${state.applied === 1 ? '' : 's'} updated.` : ''} New results for this term will fill these dates in automatically.</p>}
    </form>
  );
}
