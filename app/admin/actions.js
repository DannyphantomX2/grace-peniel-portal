'use server';
import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

const STAFF = ['admin', 'teacher'];
const ADMIN_ONLY = ['admin'];

async function requireRole(allowed) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const { data: p } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (!allowed.includes(p?.role)) throw new Error('You are not allowed to do this.');
  return user;
}

const log = (actor, action, details) => supabaseAdmin().from('audit_log').insert({ actor_id: actor.id, action, details });

export async function addParent(_prev, formData) {
  const admin = await requireRole(STAFF);
  const email = String(formData.get('email')).trim().toLowerCase();
  const full_name = String(formData.get('full_name')).trim();
  const phone = String(formData.get('phone') || '').trim() || null;
  if (!email || !full_name) return { error: 'Name and email are required.' };

  const tempPassword = crypto.randomBytes(6).toString('base64url');
  const db = supabaseAdmin();
  const { data, error } = await db.auth.admin.createUser({ email, password: tempPassword, email_confirm: true });
  if (error) return { error: error.message };

  const { error: pErr } = await db.from('profiles').insert({ id: data.user.id, role: 'parent', full_name, phone });
  if (pErr) { await db.auth.admin.deleteUser(data.user.id); return { error: pErr.message }; }

  await log(admin, 'parent_added', { email, full_name });
  revalidatePath('/admin');
  return { ok: true, email, tempPassword };
}

export async function removeParent(formData) {
  const admin = await requireRole(ADMIN_ONLY);
  const id = String(formData.get('id'));
  const db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('role, full_name').eq('id', id).single();
  if (p?.role !== 'parent') return; // never remove an admin from here
  await log(admin, 'parent_removed', { id, full_name: p.full_name });
  await db.auth.admin.deleteUser(id); // cascades to the parent's children, results, complaints and payments
  revalidatePath('/admin');
}

async function createStudent(formData) {
  const admin = await requireRole(STAFF);
  const row = {
    parent_id: String(formData.get('parent_id') ?? '') || null,
    full_name: String(formData.get('full_name') ?? '').trim(),
    sex: String(formData.get('sex') || '') || null,
    class_name: String(formData.get('class_name') ?? '').trim(),
  };
  if (!row.full_name || !row.class_name) return { error: "Enter the student's full name and class." };
  if (row.parent_id) {
    const { data: p } = await supabaseAdmin().from('profiles').select('role').eq('id', row.parent_id).single();
    if (p?.role !== 'parent') return { error: 'Choose a parent account, or leave the parent empty.' };
  }
  const { error } = await supabaseAdmin().from('students').insert(row);
  if (error) {
    const needsScript = /parent_id/.test(error.message) && /null/i.test(error.message);
    return { error: needsScript ? 'The database still requires a parent. Run the unassigned-students.sql script in Supabase, then try again.' : error.message };
  }
  await log(admin, 'student_added', row); // only recorded when the student was really saved
  revalidatePath('/admin');
  return { ok: true, name: row.full_name, assigned: Boolean(row.parent_id) };
}

// the small "add child" box inside each parent's card
export async function addStudent(formData) { await createStudent(formData); }

// the main "Add a student" form, which shows the result on screen
export async function addStudentChecked(_prev, formData) { return createStudent(formData); }

export async function signOut() {
  await (await supabaseServer()).auth.signOut();
  redirect('/login');
}

export async function resetParentPassword(_prev, formData) {
  const admin = await requireRole(ADMIN_ONLY);
  const id = String(formData.get('id'));
  const db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('role, full_name').eq('id', id).single();
  if (p?.role !== 'parent') return { error: 'Only parent accounts can be reset here.' };

  const tempPassword = crypto.randomBytes(6).toString('base64url');
  const { error } = await db.auth.admin.updateUserById(id, { password: tempPassword });
  if (error) return { error: error.message };
  await db.from('profiles').update({ must_change_password: true }).eq('id', id);
  await log(admin, 'password_reset', { id, full_name: p.full_name });
  return { ok: true, tempPassword };
}

export async function assignStudent(formData) {
  const admin = await requireRole(STAFF);
  const student_id = String(formData.get('student_id') ?? ''), parent_id = String(formData.get('parent_id') ?? '');
  if (!student_id || !parent_id) return;
  const db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('role, full_name').eq('id', parent_id).single();
  if (p?.role !== 'parent') return;
  const { error } = await db.from('students').update({ parent_id }).eq('id', student_id);
  if (!error) await log(admin, 'student_assigned', { student_id, parent: p.full_name });
  revalidatePath('/admin');
}

export async function unassignStudent(formData) {
  const admin = await requireRole(STAFF);
  const student_id = String(formData.get('student_id') ?? '');
  if (!student_id) return;
  const { error } = await supabaseAdmin().from('students').update({ parent_id: null }).eq('id', student_id);
  if (!error) await log(admin, 'student_unassigned', { student_id });
  revalidatePath('/admin');
}
