'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

const clip = (v, n) => String(v ?? '').trim().slice(0, n);

async function adminOnly() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return {};
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  return ['admin', 'teacher'].includes(me?.role) ? { sb, user } : {};
}
const done = () => { revalidatePath('/admin/announcements'); revalidatePath('/parent'); };

export async function postAnnouncement(formData) {
  const { sb, user } = await adminOnly();
  if (!sb) return;
  const title = clip(formData.get('title'), 120), body = clip(formData.get('body'), 2000);
  if (!title || !body) return;
  const { error } = await sb.from('announcements').insert({ title, body });
  if (!error) await supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action: 'announcement_posted', details: { title } });
  done();
}

export async function deleteAnnouncement(formData) {
  const { sb, user } = await adminOnly();
  if (!sb) return;
  const id = String(formData.get('id'));
  const { error } = await sb.from('announcements').delete().eq('id', id);
  if (!error) await supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action: 'announcement_deleted', details: { id } });
  done();
}
