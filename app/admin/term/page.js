import { supabaseServer } from '@/lib/supabase-server';
import TermForm from './term-form';

const TERM = ['First', 'Second', 'Third'];

export default async function TermDates({ searchParams }) {
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: all } = await sb.from('term_settings').select('session, term, days_open, next_term_begins, vacation_date').order('session', { ascending: false }).order('term', { ascending: false });
  const pick = (all ?? []).find((t) => t.session === sp.session && String(t.term) === String(sp.term));
  const initial = pick ?? { session: sp.session ?? '', term: Number(sp.term) || 1, days_open: null, next_term_begins: '', vacation_date: '' };
  const sessions = [...new Set((all ?? []).map((t) => t.session))];

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Term dates</h1>
      <p className="muted">Type the dates once for a term and they are used for every pupil: new results fill them in by themselves, and you can update the results already entered in the same step.</p>

      <h2>Set the dates</h2>
      <TermForm initial={initial} sessions={sessions} />

      <h2>Saved terms ({all?.length ?? 0})</h2>
      {!all?.length && <p className="muted">Nothing saved yet.</p>}
      {all?.map((t) => (
        <div className="card row" key={`${t.session}-${t.term}`}>
          <div>
            <strong>{TERM[t.term - 1]} term {t.session}</strong>
            <div className="muted">Open {t.days_open ?? '—'} days · next term begins {t.next_term_begins || '—'} · vacation {t.vacation_date || '—'}</div>
          </div>
          <a href={`?session=${encodeURIComponent(t.session)}&term=${t.term}`}>Edit →</a>
        </div>
      ))}
    </main>
  );
}
