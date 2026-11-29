'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

async function who() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return {};
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  return { user, role: me?.role };
}
const describe = (s) => [s.full_name, s.class_name, s.sex].filter(Boolean).join(', ');
const log = (user, action, details) => supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action, details });
function refresh() { ['/admin/students', '/admin', '/admin/results', '/parent'].forEach((p) => revalidatePath(p)); }

// admin and teachers can correct a student's name, class, sex or parent
export async function updateStudent(_prev, formData) {
  const { user, role } = await who();
  if (!['admin', 'teacher'].includes(role)) return { error: 'You are not allowed to do this.' };
  const id = String(formData.get('id') ?? '');
  const next = {
    full_name: String(formData.get('full_name') ?? '').trim(),
    class_name: String(formData.get('class_name') ?? '').trim(),
    sex: String(formData.get('sex') ?? '') || null,
    parent_id: String(formData.get('parent_id') ?? '') || null,
  };
  if (!id || !next.full_name || !next.class_name) return { error: "Enter the student's name and class." };
  if (next.sex && !['Male', 'Female'].includes(next.sex)) return { error: 'Choose Male, Female or leave it empty.' };

  const db = supabaseAdmin();
  const { data: before } = await db.from('students').select('full_name, class_name, sex').eq('id', id).single();
  if (!before) return { error: 'That student no longer exists.' };
  if (next.parent_id) {
    const { data: p } = await db.from('profiles').select('role').eq('id', next.parent_id).single();
    if (p?.role !== 'parent') return { error: 'Choose a parent account, or leave the parent empty.' };
  }
  const { error } = await db.from('students').update(next).eq('id', id);
  if (error) return { error: error.message };
  await log(user, 'student_updated', { student_id: id, full_name: next.full_name, class_name: next.class_name, was: describe(before) });
  refresh();
  return { ok: true };
}

// only the admin can delete, and never a student who has payment records
export async function deleteStudent(_prev, formData) {
  const { user, role } = await who();
  if (role !== 'admin') return { error: 'Only the admin can delete a student.' };
  const id = String(formData.get('id') ?? '');
  const db = supabaseAdmin();
  const { data: s } = await db.from('students').select('full_name, class_name, sex').eq('id', id).single();
  if (!s) return { error: 'That student no longer exists.' };

  const { count: payments } = await db.from('payments').select('id', { count: 'exact', head: true }).eq('student_id', id);
  if (payments > 0) return { error: `${s.full_name} has ${payments} payment record${payments === 1 ? '' : 's'}, so they cannot be deleted. Use Edit to fix the name, class or parent instead.` };

  const { count: results } = await db.from('results').select('id', { count: 'exact', head: true }).eq('student_id', id);
  const { error } = await db.from('students').delete().eq('id', id);
  if (error) return { error: error.message };
  await log(user, 'student_deleted', { full_name: s.full_name, class_name: s.class_name, was: `${describe(s)}; ${results ?? 0} result(s) deleted with the student` });
  refresh();
  return { ok: true };
}
