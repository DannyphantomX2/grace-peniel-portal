import { supabaseServer } from '@/lib/supabase-server';
import ResultForm from './result-form';

export default async function StudentResults({ params, searchParams }) {
  const { studentId } = await params;
  const sp = await searchParams;
  const sb = await supabaseServer();

  const { data: student } = await sb.from('students').select('id, full_name, class_name, sex').eq('id', studentId).single();
  if (!student) return <main><p>Student not found.</p><a href="/admin/results">← Back</a></main>;

  const { data: existing } = await sb.from('results').select('id, term, session, status').eq('student_id', studentId).eq('kind', 'term').order('session', { ascending: false }).order('term');

  const { data: termSettings } = await sb.from('term_settings').select('session, term, days_open, next_term_begins, vacation_date');

  let initial = null;
  if (sp.term && sp.session) {
    const { data } = await sb.from('results').select('*').eq('student_id', studentId).eq('kind', 'term').eq('term', sp.term).eq('session', sp.session).maybeSingle();
    initial = data;
  }

  return (
    <main>
      <p><a href="/admin/results">← All students</a></p>
      <h1>{student.full_name}</h1>
      <p className="muted">{student.class_name}{student.sex ? ` · ${student.sex}` : ''}</p>

      {!!existing?.length && (
        <>
          <h2>Saved results</h2>
          <p>
            {existing.map((r) => (
              <span key={r.id} style={{ marginRight: 20, display: 'inline-block' }}>
                <a href={`?term=${r.term}&session=${encodeURIComponent(r.session)}`}>Term {r.term}, {r.session} ({r.status})</a>
                {' · '}<a href={`/results/${r.id}/pdf`}>PDF preview</a>
              </span>
            ))}
          </p>
        </>
      )}

      <h2>{initial ? 'Edit result' : 'New result'}</h2>
      <ResultForm key={`${sp.term}-${sp.session}`} studentId={studentId} initial={initial} termSettings={termSettings ?? []} />
    </main>
  );
}
