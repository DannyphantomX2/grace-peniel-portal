'use server';
import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

async function requireAdmin() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const { data: p } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (p?.role !== 'admin') throw new Error('Only the admin can manage teachers.');
  return user;
}
const log = (actor, action, details) => supabaseAdmin().from('audit_log').insert({ actor_id: actor.id, action, details });
const tempPassword = () => crypto.randomBytes(6).toString('base64url');

export async function addTeacher(_prev, formData) {
  const admin = await requireAdmin();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const full_name = String(formData.get('full_name') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim() || null;
  if (!email || !full_name) return { error: 'Name and email are required.' };

  const password = tempPassword(), db = supabaseAdmin();
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) return { error: error.message };
  const { error: pErr } = await db.from('profiles').insert({ id: data.user.id, role: 'teacher', full_name, phone });
  if (pErr) { await db.auth.admin.deleteUser(data.user.id); return { error: pErr.message }; }
  await log(admin, 'teacher_added', { email, full_name });
  revalidatePath('/admin/teachers');
  return { ok: true, email, tempPassword: password };
}

export async function resetTeacherPassword(_prev, formData) {
  const admin = await requireAdmin();
  const id = String(formData.get('id')), db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('role, full_name').eq('id', id).single();
  if (p?.role !== 'teacher') return { error: 'That account is not a teacher.' };
  const password = tempPassword();
  const { error } = await db.auth.admin.updateUserById(id, { password });
  if (error) return { error: error.message };
  await db.from('profiles').update({ must_change_password: true }).eq('id', id);
  await log(admin, 'teacher_password_reset', { id, full_name: p.full_name });
  return { ok: true, tempPassword: password };
}

export async function removeTeacher(formData) {
  const admin = await requireAdmin();
  const id = String(formData.get('id')), db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('role, full_name').eq('id', id).single();
  if (p?.role !== 'teacher') return; // this can never remove an admin or a parent
  await log(admin, 'teacher_removed', { id, full_name: p.full_name });
  await db.auth.admin.deleteUser(id);
  revalidatePath('/admin/teachers');
}
