-- Run once in Supabase: SQL Editor > New query > paste > Run
-- School-wide dates for each term, typed once and used for everyone.
create table if not exists term_settings (
  id uuid primary key default gen_random_uuid(),
  session text not null,
  term smallint not null check (term between 1 and 3),
  days_open int check (days_open is null or days_open >= 0),
  next_term_begins text,
  vacation_date text,
  updated_at timestamptz default now(),
  unique (session, term)
);
alter table term_settings enable row level security;
drop policy if exists "staff manage term settings" on term_settings;
create policy "staff manage term settings" on term_settings for all using (is_staff()) with check (is_staff());
