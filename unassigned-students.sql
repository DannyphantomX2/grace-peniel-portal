-- Run once in Supabase: SQL Editor > New query > paste > Run
-- Lets a student exist without a parent, so a parent can be linked later.

alter table students alter column parent_id drop not null;

-- if a parent is removed, their children and the children's results stay (unassigned) instead of being deleted
alter table students drop constraint if exists students_parent_id_fkey;
alter table students add constraint students_parent_id_fkey foreign key (parent_id) references profiles(id) on delete set null;

-- publishing a result for a student with no parent yet must not try to alert a parent who does not exist
create or replace function trg_result_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare s students%rowtype;
begin
  if new.status = 'published' then
    if tg_op = 'UPDATE' then
      if old.status = 'published' then return new; end if;
    end if;
    select * into s from students where id = new.student_id;
    if s.parent_id is not null then
      insert into notifications (user_id, title, body, link)
      values (s.parent_id, 'New result published', s.full_name || ': term ' || new.term || ', ' || new.session, '/parent');
    end if;
  end if;
  return new;
end $$;
