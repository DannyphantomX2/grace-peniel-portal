import { supabaseServer } from '@/lib/supabase-server';
import { buildResultPdf } from '@/lib/result-pdf';

export const runtime = 'nodejs';

// Parents get only their own published results; the admin can open any result (drafts too, as a preview).
// Access is decided by the database security rules, not by this file.
export async function GET(_req, { params }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response('Please sign in first.', { status: 401 });

  const { data: result } = await sb.from('results').select('*, students(full_name, sex, class_name)').eq('id', id).maybeSingle();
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
}
