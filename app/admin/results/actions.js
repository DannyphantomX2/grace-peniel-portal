'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkScores } from '@/lib/grading';

const toInt = (v) => (v === '' || v == null ? null : Math.round(Number(v)));

export async function saveResult(_prev, formData) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: 'Please sign in again.' };
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'teacher'].includes(me?.role)) return { error: 'Not allowed.' };

  let p;
  try { p = JSON.parse(String(formData.get('payload'))); }
  catch { return { error: 'Could not read the form. Reload the page and try again.' }; }
  const publish = formData.get('intent') === 'publish';

  const subjects = (p.subjects || []).filter((s) => s.name?.trim());
  if (!subjects.length) return { error: 'Add at least one subject.' };
  for (const s of subjects) { const e = checkScores(s); if (e) return { error: e }; }
  if (!p.session?.trim()) return { error: 'Enter the session, for example 2024/2025.' };

  const row = {
    student_id: p.studentId, kind: 'term', term: Number(p.term), session: p.session.trim(),
    age: p.age || null, attendance_present: toInt(p.present), attendance_total: toInt(p.total),
    next_term_begins: p.nextTerm || null, vacation_date: p.vacation || null,
    subjects: subjects.map((s) => ({ name: s.name.trim(), test1: Number(s.test1), test2: Number(s.test2), exam: Number(s.exam) })),
    affective: p.affective || {}, teacher_remark: p.remark || null,
    status: publish ? 'published' : 'draft',
    published_at: publish ? new Date().toISOString() : null,
  };

  const { error } = await sb.from('results').upsert(row, { onConflict: 'student_id,kind,term,session' });
  if (error) return { error: error.message };

  await supabaseAdmin().from('audit_log').insert({
    actor_id: user.id, action: publish ? 'result_published' : 'result_saved',
    details: { student_id: row.student_id, term: row.term, session: row.session },
  });
  revalidatePath(`/admin/results/${row.student_id}`);
  return { ok: publish ? 'Published. The parent can now see this result.' : 'Saved as a draft. The parent cannot see it yet.' };
}
