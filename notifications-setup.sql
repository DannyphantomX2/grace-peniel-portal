-- Run once in Supabase: SQL Editor > New query > paste > Run

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

alter table notifications enable row level security;
create policy "read own notifications" on notifications for select using (user_id = auth.uid());
create policy "update own notifications" on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
-- people may only mark their own notifications as read, never edit the text or link
revoke update on notifications from authenticated, anon;
grant update (read_at) on notifications to authenticated;

-- live updates to the browser
do $$ begin alter publication supabase_realtime add table notifications; exception when duplicate_object then null; end $$;

-- helper: alert every admin (not callable from the website, only from the triggers below)
create function notify_admins(t text, b text, l text) returns void
language sql security definer set search_path = public as
$$ insert into notifications (user_id, title, body, link) select id, t, b, l from profiles where role = 'admin' $$;
revoke execute on function notify_admins(text, text, text) from public, anon, authenticated;

-- messages and complaints
create function trg_message_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare c complaints%rowtype; pname text; is_first boolean;
begin
  select * into c from complaints where id = new.complaint_id;
  select coalesce(full_name, 'A parent') into pname from profiles where id = c.parent_id;
  select count(*) = 1 into is_first from complaint_messages where complaint_id = new.complaint_id;
  if new.sender_id = c.parent_id then
    perform notify_admins(case when is_first then 'New complaint' else 'New reply from a parent' end,
                          pname || ': ' || c.subject, '/admin/complaints/' || c.id);
  else
    insert into notifications (user_id, title, body, link)
    values (c.parent_id, case when is_first then 'New message from the school' else 'The school replied' end,
            c.subject, '/parent/complaints/' || c.id);
  end if;
  return new;
end $$;
create trigger message_notify after insert on complaint_messages for each row execute function trg_message_notify();

-- payments
create function trg_payment_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare pname text;
begin
  if tg_op = 'INSERT' then
    select coalesce(full_name, 'A parent') into pname from profiles where id = new.parent_id;
    perform notify_admins('New proof of payment', pname || ' sent ₦' || to_char(new.amount, 'FM999,999,999,990'), '/admin/payments');
  elsif new.status <> old.status and new.status in ('confirmed', 'rejected') then
    insert into notifications (user_id, title, body, link)
    values (new.parent_id, case when new.status = 'confirmed' then 'Payment confirmed' else 'Payment not accepted' end,
            coalesce(new.admin_note, 'Tap to see the details'), '/parent/payments');
  end if;
  return new;
end $$;
create trigger payment_notify after insert or update of status on payments for each row execute function trg_payment_notify();

-- results (only when a result becomes published, not on every edit)
create function trg_result_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare s students%rowtype;
begin
  if new.status = 'published' then
    if tg_op = 'UPDATE' then
      if old.status = 'published' then return new; end if;
    end if;
    select * into s from students where id = new.student_id;
    insert into notifications (user_id, title, body, link)
    values (s.parent_id, 'New result published', s.full_name || ': term ' || new.term || ', ' || new.session, '/parent');
  end if;
  return new;
end $$;
create trigger result_notify after insert or update of status on results for each row execute function trg_result_notify();
