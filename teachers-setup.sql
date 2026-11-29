-- Run once in Supabase: SQL Editor > New query > paste > Run
-- Adds the Teacher role. Teachers can do the admin's day-to-day work, but only the admin can
-- remove parents, confirm or reject payments, set fees, reset passwords or manage teachers.

alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('admin', 'parent', 'teacher'));

create function is_staff() returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'teacher')) $$;

-- staff can see parents and pupils, and work with pupils, results, messages and announcements
drop policy if exists "own profile or admin" on profiles;
create policy "own profile or staff" on profiles for select using (id = auth.uid() or is_staff());

drop policy if exists "parent sees own children" on students;
create policy "parent sees own children or staff" on students for select using (parent_id = auth.uid() or is_staff());
drop policy if exists "admin manages students" on students;
create policy "staff manage students" on students for all using (is_staff()) with check (is_staff());

drop policy if exists "admin manages results" on results;
create policy "staff manage results" on results for all using (is_staff()) with check (is_staff());

drop policy if exists "admin manages complaints" on complaints;
create policy "staff manage complaints" on complaints for all using (is_staff()) with check (is_staff());

drop policy if exists "read messages of visible complaints" on complaint_messages;
create policy "read messages of visible complaints" on complaint_messages for select using (
  exists (select 1 from complaints c where c.id = complaint_id and (c.parent_id = auth.uid() or is_staff()))
);
drop policy if exists "write messages on visible complaints" on complaint_messages;
create policy "write messages on visible complaints" on complaint_messages for insert with check (
  sender_id = auth.uid() and exists (select 1 from complaints c where c.id = complaint_id and (c.parent_id = auth.uid() or is_staff()))
);

drop policy if exists "admin manages announcements" on announcements;
create policy "staff manage announcements" on announcements for all using (is_staff()) with check (is_staff());

-- staff can look at payments and their proof files, but only the admin can change them
create policy "staff read payments" on payments for select using (is_staff());
drop policy if exists "parent or admin reads proofs" on storage.objects;
create policy "parent or staff reads proofs" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or is_staff()));

-- the activity log can be read by staff (nobody can edit it)
drop policy if exists "admin reads audit log" on audit_log;
create policy "staff read audit log" on audit_log for select using (is_staff());

-- if a teacher is removed, their replies stay in the conversations (shown as "School")
alter table complaint_messages alter column sender_id drop not null;
alter table complaint_messages drop constraint if exists complaint_messages_sender_id_fkey;
alter table complaint_messages add constraint complaint_messages_sender_id_fkey foreign key (sender_id) references profiles(id) on delete set null;

-- complaints and messages alert teachers as well as the admin (payments still alert only the admin)
create function notify_staff(t text, b text, l text) returns void
language sql security definer set search_path = public as
$$ insert into notifications (user_id, title, body, link) select id, t, b, l from profiles where role in ('admin', 'teacher') $$;
revoke execute on function notify_staff(text, text, text) from public, anon, authenticated;

create or replace function trg_message_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare c complaints%rowtype; pname text; is_first boolean;
begin
  select * into c from complaints where id = new.complaint_id;
  select coalesce(full_name, 'A parent') into pname from profiles where id = c.parent_id;
  select count(*) = 1 into is_first from complaint_messages where complaint_id = new.complaint_id;
  if new.sender_id = c.parent_id then
    perform notify_staff(case when is_first then 'New complaint' else 'New reply from a parent' end,
                         pname || ': ' || c.subject, '/admin/complaints/' || c.id);
  else
    insert into notifications (user_id, title, body, link)
    values (c.parent_id, case when is_first then 'New message from the school' else 'The school replied' end,
            c.subject, '/parent/complaints/' || c.id);
  end if;
  return new;
end $$;
