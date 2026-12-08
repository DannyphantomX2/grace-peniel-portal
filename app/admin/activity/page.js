import { supabaseServer } from '@/lib/supabase-server';

const LABEL = {
  parent_added: 'Added a parent', parent_removed: 'Removed a parent', password_reset: "Reset a parent's password",
  student_added: 'Added a child', result_saved: 'Saved a result as draft', result_published: 'Published a result',
  payment_confirmed: 'Confirmed a payment', payment_rejected: 'Rejected a payment', message_sent: 'Sent a message to a parent',
  complaint_resolved: 'Marked a complaint resolved', announcement_posted: 'Posted an announcement', announcement_deleted: 'Deleted an announcement',
 results_bulk_saved: 'Saved results in bulk', term_settings_saved: 'Updated the term dates', parent_updated: 'Edited a parent', student_updated: 'Edited a student', student_deleted: 'Deleted a student', student_assigned: 'Linked a student to a parent', student_unassigned: 'Unlinked a student from a parent', teacher_added: 'Added a teacher', teacher_removed: 'Removed a teacher', teacher_password_reset: "Reset a teacher's password", fee_saved: 'Set a school fee', fee_deleted: 'Deleted a school fee',
};

function summary(d) {
  const bits = [];
  if (!d) return '';
  if (d.full_name) bits.push(d.full_name);
  if (d.email) bits.push(d.email);
  if (d.class_name) bits.push(d.class_name);
  if (d.parent) bits.push(`parent: ${d.parent}`);
  if (d.phone) bits.push(`phone: ${d.phone}`);
  if (d.applied != null) bits.push(`${d.applied} results updated`);
  if (d.was) bits.push(`was: ${d.was}`);
  if (d.title) bits.push(d.title);
  if (d.term) bits.push(`term ${d.term} ${d.session ?? ''}`.trim());
  if (d.note) bits.push(`note: ${d.note}`);
  return bits.join(' · ');
}

export default async function Activity() {
  const sb = await supabaseServer();
  const { data: log } = await sb.from('audit_log').select('id, actor_id, action, details, created_at').order('created_at', { ascending: false }).limit(100);
  const { data: people } = await sb.from('profiles').select('id, full_name');
  const name = Object.fromEntries((people ?? []).map((p) => [p.id, p.full_name]));

  return (
    <main>
      <p><a href="/admin">← Back to admin</a></p>
      <h1>Activity log</h1>
      <p className="muted">The last 100 actions taken in the portal, newest first.</p>
      {!log?.length && <p className="muted">Nothing recorded yet.</p>}
      {log?.map((e) => (
        <div className="card" key={e.id}>
          <div className="row">
            <strong>{LABEL[e.action] ?? e.action}</strong>
            <span className="muted">{new Date(e.created_at).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
          </div>
          <div className="muted">By {name[e.actor_id] ?? 'unknown'}{summary(e.details) ? ` · ${summary(e.details)}` : ''}</div>
        </div>
      ))}
    </main>
  );
}
