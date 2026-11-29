import Announcements from "@/components/announcements";
import { supabaseServer } from '@/lib/supabase-server';
import { computeSheet } from '@/lib/grading';
import { signOut } from '../admin/actions';

const TERM = ['First', 'Second', 'Third'];

export default async function ParentHome() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('profiles').select('full_name').eq('id', user.id).single();
  const { data: kids } = await sb.from('students').select('id, full_name, class_name').order('full_name');
  const { data: results } = await sb.from('results').select('id, student_id, term, session, subjects')
    .eq('status', 'published').eq('kind', 'term').order('session', { ascending: false }).order('term', { ascending: false });

  return (
    <main>
      <div className="row">
        <div><h1>Welcome, {me?.full_name}</h1><p className="muted">Grace Peniel College parent portal</p></div>
        <form action={signOut}><button>Sign out</button></form>
      </div>

      <p><a className="btn" href="/parent/payments">Payments →</a> <a className="btn" href="/parent/complaints">Complaints →</a> <a className="btn" href="/campus">Campus map →</a> <a className="btn" href="/story">Our story →</a></p>

      <Announcements />

      <h2>Your children</h2>
      {!kids?.length && <p className="muted">No children are linked to your account yet. Please contact the school.</p>}
      {kids?.map((k) => {
        const mine = results?.filter((r) => r.student_id === k.id) ?? [];
        return (
          <div className="card" key={k.id}>
            <strong>{k.full_name}</strong> <span className="muted">{k.class_name}</span>
            {!mine.length && <p className="muted">No results have been published yet.</p>}
            {mine.map((r) => {
              const s = computeSheet(r.subjects);
              return (
                <details key={r.id}>
                  <summary>{TERM[r.term - 1]} term, {r.session}: {s.total}/{s.outOf} · {s.percentage}% · Grade {s.grade}</summary>
                  <div className="table-wrap">
                    <table className="scores">
                      <thead><tr><th>Subject</th><th>Test 1</th><th>Test 2</th><th>Exam</th><th>Total</th><th>Grade</th></tr></thead>
                      <tbody>
                        {s.rows.map((x) => (
                          <tr key={x.name}><td>{x.name}</td><td>{x.test1}</td><td>{x.test2}</td><td>{x.exam}</td><td>{x.total}</td><td>{x.grade}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p><a className="btn" href={`/results/${r.id}/pdf`}>Download result sheet (PDF)</a></p>
                </details>
              );
            })}
          </div>
        );
      })}
    </main>
  );
}
