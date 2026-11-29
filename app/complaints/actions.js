'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const now = () => new Date().toISOString();

async function who() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return {};
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  return { sb, user, role: me?.role };
}
function refresh(id) {
  revalidatePath('/parent/complaints'); revalidatePath('/admin/complaints');
  if (id) { revalidatePath(`/parent/complaints/${id}`); revalidatePath(`/admin/complaints/${id}`); }
}
const audit = (user, action, details) => supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action, details });

// parent opens a new complaint
export async function openComplaint(formData) {
  const { sb, user, role } = await who();
  if (role !== 'parent') return;
  const subject = clip(formData.get('subject'), 120), body = clip(formData.get('body'), 4000);
  if (!subject || !body) return;
  const { data: c, error } = await sb.from('complaints')
    .insert({ parent_id: user.id, student_id: formData.get('student_id') || null, subject }).select('id').single();
  if (error || !c) return;
  const { error: mErr } = await sb.from('complaint_messages').insert({ complaint_id: c.id, sender_id: user.id, body });
  if (mErr) { await supabaseAdmin().from('complaints').delete().eq('id', c.id); return; }
  refresh();
  redirect(`/parent/complaints/${c.id}`);
}

// parent or admin replies in a thread
export async function replyComplaint(formData) {
  const { sb, user, role } = await who();
  if (!role) return;
  const id = String(formData.get('complaint_id')), body = clip(formData.get('body'), 4000);
  if (!body) return;
  // the database only lets this insert through if the thread belongs to this parent (or the sender is admin)
  const { error } = await sb.from('complaint_messages').insert({ complaint_id: id, sender_id: user.id, body });
  if (error) return;
  if (role === 'admin' || role === 'teacher') await sb.from('complaints').update({ status: 'replied', updated_at: now() }).eq('id', id);
  else await supabaseAdmin().from('complaints').update({ status: 'open', updated_at: now() }).eq('id', id);
  refresh(id);
}

// admin starts a message to a parent
export async function startThread(formData) {
  const { sb, user, role } = await who();
  if (role !== 'admin' && role !== 'teacher') return;
  const parent_id = String(formData.get('parent_id')), subject = clip(formData.get('subject'), 120), body = clip(formData.get('body'), 4000);
  if (!parent_id || !subject || !body) return;
  const { data: c, error } = await sb.from('complaints').insert({ parent_id, subject, status: 'replied' }).select('id').single();
  if (error || !c) return;
  await sb.from('complaint_messages').insert({ complaint_id: c.id, sender_id: user.id, body });
  await audit(user, 'message_sent', { complaint_id: c.id, parent_id });
  refresh();
  redirect(`/admin/complaints/${c.id}`);
}

export async function resolveComplaint(formData) {
  const { sb, user, role } = await who();
  if (role !== 'admin' && role !== 'teacher') return;
  const id = String(formData.get('complaint_id'));
  const { error } = await sb.from('complaints').update({ status: 'resolved', updated_at: now() }).eq('id', id);
  if (!error) await audit(user, 'complaint_resolved', { complaint_id: id });
  refresh(id);
}
