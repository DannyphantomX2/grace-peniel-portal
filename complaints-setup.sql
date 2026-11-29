-- Run once in Supabase: SQL Editor > New query > paste > Run
-- A parent can only open a complaint about their own child (or a general one)
drop policy if exists "parent opens complaint" on complaints;
create policy "parent opens complaint" on complaints for insert with check (
  parent_id = auth.uid()
  and status = 'open'
  and (student_id is null or exists (select 1 from students s where s.id = student_id and s.parent_id = auth.uid()))
);
