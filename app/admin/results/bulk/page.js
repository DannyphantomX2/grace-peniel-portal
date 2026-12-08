import { supabaseServer } from '@/lib/supabase-server';
import BulkForm from './bulk-form';

export default async function BulkPage() {
  const sb = await supabaseServer();
  const { data: students } = await sb.from('students').select('id, full_name, class_name').order('full_name');
  const { data: termSettings } = await sb.from('term_settings').select('session, term, days_open, next_term_begins, vacation_date');
  return (
    <main>
      <p><a href="/admin/results">← Enter results</a></p>
      <h1>Bulk entry from Excel or CSV</h1>
      <p className="muted">Download a sheet with your class list already filled in, type the scores in Excel, then upload it. You can check everything before anything is saved.</p>
      <BulkForm students={students ?? []} termSettings={termSettings ?? []} />
    </main>
  );
}
