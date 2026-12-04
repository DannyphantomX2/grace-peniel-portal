import { supabaseServer } from '@/lib/supabase-server';
import SearchableList from '@/components/searchable-list';

export default async function ResultsList() {
  const sb = await supabaseServer();
  const { data: students } = await sb
    .from('students').select('id, full_name, class_name, profiles(full_name)').order('class_name').order('full_name');

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Enter results</h1>
      <p><a href="/admin/results/bulk">Bulk entry from Excel or CSV →</a></p>
      <p className="muted">Pick a student to enter or edit their term result.</p>
      {!students?.length ? (
        <p className="muted">No students yet. Add a parent and child on the admin page first.</p>
      ) : (
        <SearchableList entries={students.map((s) => ({
          key: s.id,
          text: `${s.full_name} ${s.class_name} ${s.profiles?.full_name ?? ''}`,
          node: (
            <div className="card row">
              <div><strong>{s.full_name}</strong> <span className="muted">{s.class_name} · {s.profiles?.full_name ? `parent: ${s.profiles.full_name}` : 'no parent assigned yet'}</span></div>
              <a href={`/admin/results/${s.id}`}>Enter / edit results →</a>
            </div>
          ),
        }))} />
      )}
    </main>
  );
}
