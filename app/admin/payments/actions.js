'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

async function review(formData, decision) {
  if (decision !== 'confirmed' && decision !== 'rejected') return; // never guess: anything unexpected does nothing
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (me?.role !== 'admin') return;

  const id = String(formData.get('id'));
  const note = String(formData.get('note') || '').trim() || null;

  // only a payment that is still pending can be reviewed, so a decision cannot be flipped by accident
  const { error } = await sb.from('payments')
    .update({ status: decision, admin_note: note, reviewed_at: new Date().toISOString() })
    .eq('id', id).eq('status', 'pending');
  if (error) return;

  await supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action: `payment_${decision}`, details: { payment_id: id, note } });
  revalidatePath('/admin/payments');
}

// each button has its own action, so the choice never depends on a button value arriving
export async function confirmPayment(formData) { await review(formData, 'confirmed'); }
export async function rejectPayment(formData) { await review(formData, 'rejected'); }
