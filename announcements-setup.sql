-- Run once in Supabase: SQL Editor > New query > paste > Run
-- When the admin posts an announcement, every parent gets an alert
create function trg_announcement_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, title, body, link)
  select id, 'New announcement', new.title, '/parent' from profiles where role = 'parent';
  return new;
end $$;
create trigger announcement_notify after insert on announcements for each row execute function trg_announcement_notify();
