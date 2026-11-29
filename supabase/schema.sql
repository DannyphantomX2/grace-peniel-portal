-- Run once in Supabase: SQL Editor > New query > paste > Run
create extension if not exists pgcrypto;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('admin','parent')),
  full_name text not null,
  phone text,
  must_change_password boolean not null default true,
  created_at timestamptz default now()
);

create table students (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references profiles(id) on delete cascade,
  full_name text not null,
  sex text,
  class_name text not null,
  created_at timestamptz default now()
);

-- subjects live inside the row as JSON, so class subject lists can change freely:
-- [{"name":"English Language","test1":15,"test2":10,"exam":36}, ...]
create table results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  kind text not null default 'term' check (kind in ('term','year')),
  term smallint check (term between 1 and 3),
  session text not null,
  age text,
  attendance_present int,
  attendance_total int,
  next_term_begins text,
  vacation_date text,
  subjects jsonb not null default '[]',
  affective jsonb not null default '{}',
  teacher_remark text,
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz default now(),
  unique (student_id, kind, term, session)
);

create table complaints (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references profiles(id) on delete cascade,
  student_id uuid references students(id) on delete set null,
  subject text not null,
  status text not null default 'open' check (status in ('open','replied','resolved')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table complaint_messages (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references complaints(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table fees (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  term smallint not null check (term between 1 and 3),
  session text not null,
  amount numeric(12,2) not null,
  unique (class_name, term, session)
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references profiles(id) on delete cascade,
  student_id uuid references students(id) on delete set null,
  term smallint, session text,
  amount numeric(12,2) not null,
  proof_path text not null,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  admin_note text,
  created_at timestamptz default now(),
  reviewed_at timestamptz
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz default now()
);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  details jsonb,
  created_at timestamptz default now()
);

-- ---------- security (row level security) ----------
create function is_admin() returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

alter table profiles enable row level security;
alter table students enable row level security;
alter table results enable row level security;
alter table complaints enable row level security;
alter table complaint_messages enable row level security;
alter table fees enable row level security;
alter table payments enable row level security;
alter table announcements enable row level security;
alter table audit_log enable row level security;

create policy "own profile or admin" on profiles for select using (id = auth.uid() or is_admin());
create policy "admin manages profiles" on profiles for all using (is_admin()) with check (is_admin());

create policy "parent sees own children" on students for select using (parent_id = auth.uid() or is_admin());
create policy "admin manages students" on students for all using (is_admin()) with check (is_admin());

create policy "parent sees published results of own children" on results for select using (
  status = 'published' and exists (select 1 from students s where s.id = student_id and s.parent_id = auth.uid())
);
create policy "admin manages results" on results for all using (is_admin()) with check (is_admin());

create policy "parent reads own complaints" on complaints for select using (parent_id = auth.uid());
create policy "parent opens complaint" on complaints for insert with check (parent_id = auth.uid());
create policy "admin manages complaints" on complaints for all using (is_admin()) with check (is_admin());

create policy "read messages of visible complaints" on complaint_messages for select using (
  exists (select 1 from complaints c where c.id = complaint_id and (c.parent_id = auth.uid() or is_admin()))
);
create policy "write messages on visible complaints" on complaint_messages for insert with check (
  sender_id = auth.uid() and exists (select 1 from complaints c where c.id = complaint_id and (c.parent_id = auth.uid() or is_admin()))
);

create policy "signed-in users read fees" on fees for select using (auth.uid() is not null);
create policy "admin manages fees" on fees for all using (is_admin()) with check (is_admin());

create policy "parent reads own payments" on payments for select using (parent_id = auth.uid());
create policy "parent submits pending payment" on payments for insert with check (parent_id = auth.uid() and status = 'pending');
create policy "admin manages payments" on payments for all using (is_admin()) with check (is_admin());

create policy "signed-in users read announcements" on announcements for select using (auth.uid() is not null);
create policy "admin manages announcements" on announcements for all using (is_admin()) with check (is_admin());

create policy "admin reads audit log" on audit_log for select using (is_admin());

-- ---------- private storage for proof of payment ----------
insert into storage.buckets (id, name, public) values ('payment-proofs', 'payment-proofs', false);
create policy "parent uploads to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "parent or admin reads proofs" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

-- ---------- first admin (do this ONCE, by hand) ----------
-- 1. Supabase > Authentication > Users > Add user (your email + password, tick auto-confirm)
-- 2. Copy that user's UUID and run:
-- insert into profiles (id, role, full_name, must_change_password) values ('PASTE-UUID-HERE','admin','School Admin', false);
