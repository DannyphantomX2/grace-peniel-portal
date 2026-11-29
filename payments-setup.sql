-- Run once in Supabase: SQL Editor > New query > paste > Run

-- 1. Proof uploads: photos or PDFs only, 5 MB at most
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']
where id = 'payment-proofs';

-- 2. A parent can only submit a payment for their own child, with a file in their own folder
drop policy if exists "parent submits pending payment" on payments;
create policy "parent submits pending payment" on payments for insert with check (
  parent_id = auth.uid()
  and status = 'pending'
  and (student_id is null or exists (select 1 from students s where s.id = student_id and s.parent_id = auth.uid()))
  and proof_path like auth.uid()::text || '/%'
);
