import { supabaseServer } from '@/lib/supabase-server';
import { buildReceiptPdf } from '@/lib/receipt-pdf';

export const runtime = 'nodejs';

// A parent can only open receipts for their own confirmed payments; the admin can open any. The database enforces who sees what.
export async function GET(_req, { params }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response('Please sign in first.', { status: 401 });

  const { data: p } = await sb.from('payments')
    .select('id, amount, term, session, status, admin_note, created_at, reviewed_at, profiles(full_name), students(full_name, class_name)')
    .eq('id', id).maybeSingle();
  if (!p || !p.students) return new Response('Receipt not found.', { status: 404 });
  if (p.status !== 'confirmed') return new Response('A receipt is available once the school has confirmed the payment.', { status: 409 });

  const pdf = await buildReceiptPdf({ payment: p, parentName: p.profiles?.full_name ?? '', student: p.students });
  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="receipt-GPC-${p.id.slice(0, 8).toUpperCase()}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
