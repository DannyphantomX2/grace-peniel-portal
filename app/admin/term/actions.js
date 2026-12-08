'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

const clip = (v, n) => String(v ?? '').trim().slice(0, n) || null;

export async function saveTermSettings(_prev, formData) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: 'Please sign in again.' };
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'teacher'].includes(me?.role)) return { error: 'You are not allowed to do this.' };

  const session = clip(formData.get('session'), 20), term = Number(formData.get('term'));
  if (!session || ![1, 2, 3].includes(term)) return { error: 'Enter the session (for example 2025/2026) and choose the term.' };
  const daysRaw = String(formData.get('days_open') ?? '').trim();
  let days_open = null;
  if (daysRaw) {
    days_open = Number(daysRaw);
    if (!Number.isInteger(days_open) || days_open < 0 || days_open > 400) return { error: 'Days school was open must be a whole number.' };
  }
  const next_term_begins = clip(formData.get('next_term_begins'), 60), vacation_date = clip(formData.get('vacation_date'), 60);

  const { error } = await sb.from('term_settings').upsert(
    { session, term, days_open, next_term_begins, vacation_date, updated_at: new Date().toISOString() }, { onConflict: 'session,term' });
  if (error) return { error: /term_settings/.test(error.message) ? 'The database is not ready for this yet. Run the term-settings.sql script in Supabase.' : error.message };

  let applied = 0;
  if (formData.get('apply') === 'on') {
    const patch = {};
    if (days_open != null) patch.attendance_total = days_open;
    if (next_term_begins) patch.next_term_begins = next_term_begins;
    if (vacation_date) patch.vacation_date = vacation_date;
    if (!Object.keys(patch).length) return { error: 'Type at least one date to apply to the existing results.' };
    const { data, error: uErr } = await sb.from('results').update(patch).eq('kind', 'term').eq('term', term).eq('session', session).select('id');
    if (uErr) return { error: uErr.message };
    applied = data?.length ?? 0;
  }
  await supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action: 'term_settings_saved', details: { session, term, applied } });
  revalidatePath('/admin/term'); revalidatePath('/admin/results');
  return { ok: true, applied, appliedRequested: formData.get('apply') === 'on' };
}
