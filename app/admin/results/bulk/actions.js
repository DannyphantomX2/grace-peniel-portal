'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkScores } from '@/lib/grading';

const STAFF = ['admin', 'teacher'];
const int = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v)));
const clip = (v, n) => String(v ?? '').trim().slice(0, n) || null;

export async function saveBulk(p) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: 'Please sign in again.' };
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (!STAFF.includes(me?.role)) return { error: 'You are not allowed to do this.' };

  const term = Number(p?.term), session = String(p?.session ?? '').trim(), publish = p?.publish === true;
  if (![1, 2, 3].includes(term) || !session) return { error: 'Choose the term and enter the session, for example 2025/2026.' };
  const incoming = Array.isArray(p.entries) ? p.entries.slice(0, 300) : [];
  if (!incoming.length) return { error: 'There is nothing to save.' };

  // everything is checked again here, because the browser's check cannot be trusted
  const ids = incoming.map((e) => String(e.studentId));
  const { data: found } = await sb.from('students').select('id, full_name').in('id', ids);
  const known = new Map((found ?? []).map((s) => [s.id, s.full_name]));
  const { data: existing } = await sb.from('results').select('student_id, status').eq('kind', 'term').eq('term', term).eq('session', session).in('student_id', ids);
  const alreadyPublished = new Set((existing ?? []).filter((r) => r.status === 'published').map((r) => r.student_id));

  const rows = [], skipped = [];
  for (const e of incoming) {
    const id = String(e.studentId);
    if (!known.has(id)) continue;
    const subjects = (e.subjects ?? []).map((s) => ({ name: String(s.name ?? '').trim().slice(0, 80), test1: Number(s.test1), test2: Number(s.test2), exam: Number(s.exam) })).filter((s) => s.name);
    if (!subjects.length || subjects.some((s) => checkScores(s))) continue;
    if (!publish && alreadyPublished.has(id)) { skipped.push(known.get(id)); continue; } // a draft upload must never hide a published result
    const affective = Object.fromEntries(Object.entries(e.affective ?? {}).filter(([, v]) => /^[A-E]$/.test(String(v))));
    rows.push({
      student_id: id, kind: 'term', term, session, age: clip(e.age, 20),
      attendance_present: int(e.present), attendance_total: int(p.daysOpen),
      next_term_begins: clip(p.nextTerm, 60), vacation_date: clip(p.vacation, 60),
      subjects, affective, teacher_remark: clip(e.remark, 600),
      status: publish ? 'published' : 'draft', published_at: publish ? new Date().toISOString() : null,
    });
  }
  if (!rows.length) return { error: skipped.length ? 'Everything in the file is already published, so nothing was changed.' : 'None of the rows could be saved.', skipped };

  const { error } = await sb.from('results').upsert(rows, { onConflict: 'student_id,kind,term,session' });
  if (error) return { error: error.message };
  await supabaseAdmin().from('audit_log').insert({ actor_id: user.id, action: 'results_bulk_saved', details: { count: rows.length, term, session, published: publish } });
  revalidatePath('/admin/results');
  return { ok: true, saved: rows.length, skipped, published: publish };
}
