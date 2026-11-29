'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

async function adminOnly() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return {};
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  return me?.role === 'admin' ? { sb, user } : {};
}
const done = () => { revalidatePath('/admin/fees'); revalidatePath('/parent/payments'); };

export async function saveFee(formData) {
  const { sb, user } = await adminOnly();
  if (!sb) return;
  const row = {
    class_name: String(formData.get('class_name') ?? '').trim(),
    term: Number(formData.get('term')),
    session: String(formData.get('session') ?? '').trim(),
    amount: Number(formData.get('amount')),
  };
  if (!row.class_name || !row.session || ![1, 2, 3].includes(row.term) || !(row.amount > 0)) return;
  const { error } = await sb.from('fees').upsert(row, { onConflict: 'class_name,term,session' });
  if (!error) await supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action: 'fee_saved', details: row });
  done();
}

export async function deleteFee(formData) {
  const { sb, user } = await adminOnly();
  if (!sb) return;
  const id = String(formData.get('id'));
  const { error } = await sb.from('fees').delete().eq('id', id);
  if (!error) await supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action: 'fee_deleted', details: { id } });
  done();
}
