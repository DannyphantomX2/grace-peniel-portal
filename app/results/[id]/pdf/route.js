import { supabaseServer } from '@/lib/supabase-server';
import { buildResultPdf } from '@/lib/result-pdf';

export const runtime = 'nodejs';

// Parents get only their own published results; the admin and teachers can open any result (drafts too, as a preview).
// Access is decided by the database security rules, not by this file.
export async function GET(_req, { params }) {
  let role = null;
  try {
    const { id } = await params;
    const sb = await supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return new Response('Please sign in first.', { status: 401 });
    const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).single();
    role = me?.role;

    const { data: result, error } = await sb.from('results').select('*, students(full_name, sex, class_name)').eq('id', id).maybeSingle();
    if (error) throw new Error(`Could not load the result: ${error.message}`);
    if (!result || !result.students) return new Response('Result not found.', { status: 404 });

    const pdf = await buildResultPdf({ student: result.students, result });
    const file = `${result.students.full_name}-term-${result.term}-${result.session}`.replace(/[^a-z0-9]+/gi, '-');
    return new Response(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${file}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    console.error('result pdf failed:', err); // shows up in the Vercel logs
    const detail = ['admin', 'teacher'].includes(role) ? ` Details for staff: ${err?.message ?? err}` : '';
    return new Response(`The result sheet could not be created. Please try again, and tell the school if it keeps happening.${detail}`, { status: 500 });
  }
}
