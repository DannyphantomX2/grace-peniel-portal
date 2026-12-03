'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { normalizePhone } from '@/lib/phone';

// admin and teachers can correct a parent's name or phone number. The email is the login, so it is not changed here.
export async function updateParent(_prev, formData) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: 'Please sign in again.' };
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'teacher'].includes(me?.role)) return { error: 'You are not allowed to do this.' };

  const id = String(formData.get('id') ?? '');
  const full_name = String(formData.get('full_name') ?? '').trim().slice(0, 120);
  const phone = normalizePhone(formData.get('phone'));
  if (!id || !full_name) return { error: "Enter the parent's name." };
  if (!phone.ok) return { error: 'Enter a valid phone number, for example 08012345678.' };

  const db = supabaseAdmin();
  const { data: before } = await db.from('profiles').select('role, full_name, phone').eq('id', id).single();
  if (before?.role !== 'parent') return { error: 'Only parent accounts can be edited here.' }; // never an admin or teacher
  const { error } = await db.from('profiles').update({ full_name, phone: phone.value }).eq('id', id);
  if (error) return { error: error.message };

  await db.from('audit_log').insert({
    actor_id: user.id, action: 'parent_updated',
    details: { full_name, phone: phone.value, was: [before.full_name, before.phone].filter(Boolean).join(', ') },
  });
  ['/admin', '/admin/students', '/admin/balances'].forEach((p) => revalidatePath(p));
  return { ok: true };
}
