-- ============================================================================
-- Milestone — Team Project Tracker (Supabase Setup Script)
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Project Settings
create table if not exists public.milestone_settings (
  id text primary key,
  project_name text not null default 'Milestone Workspace',
  updated_at timestamptz not null default now()
);

-- 2. Team Members (supports 001 Admin + 002, 003, 004, 005...)
create table if not exists public.milestone_members (
  id text primary key,
  code text not null unique,
  name text not null,
  role text not null default 'Team Member',
  color text not null default '#4f46e5',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Tasks (with notes & attachments jsonb for docs/files/media/links)
create table if not exists public.milestone_tasks (
  id text primary key,
  title text not null,
  description text not null default '',
  note text not null default '',
  attachments jsonb not null default '[]'::jsonb,
  assignee_id text not null,
  priority text not null default 'Medium',
  status text not null default 'To Do',
  created_at timestamptz not null default now(),
  start_date text not null,
  deadline text not null,
  completed_at timestamptz
);

-- 4. Join / Access Requests
create table if not exists public.milestone_access_requests (
  id text primary key,
  name text not null,
  role text not null default 'Team Member',
  status text not null default 'pending',
  assigned_code text,
  requested_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 5. Activity Log
create table if not exists public.milestone_activities (
  id text primary key,
  action text not null,
  task_id text,
  task_title text,
  description text not null,
  actor_id text,
  timestamp timestamptz not null default now()
);

-- ============================================================================
-- Enable Row Level Security with Team Access Policies
-- (Designed for trusted team workspace URL + 3-digit access codes)
-- ============================================================================
alter table public.milestone_settings enable row level security;
alter table public.milestone_members enable row level security;
alter table public.milestone_tasks enable row level security;
alter table public.milestone_access_requests enable row level security;
alter table public.milestone_activities enable row level security;

drop policy if exists "milestone_settings_all" on public.milestone_settings;
create policy "milestone_settings_all" on public.milestone_settings
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "milestone_members_all" on public.milestone_members;
create policy "milestone_members_all" on public.milestone_members
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "milestone_tasks_all" on public.milestone_tasks;
create policy "milestone_tasks_all" on public.milestone_tasks
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "milestone_access_requests_all" on public.milestone_access_requests;
create policy "milestone_access_requests_all" on public.milestone_access_requests
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "milestone_activities_all" on public.milestone_activities;
create policy "milestone_activities_all" on public.milestone_activities
  for all to anon, authenticated using (true) with check (true);

-- ============================================================================
-- Enable Real-Time Sync for All 5 Tables
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'milestone_settings'
  ) then
    alter publication supabase_realtime add table public.milestone_settings;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'milestone_members'
  ) then
    alter publication supabase_realtime add table public.milestone_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'milestone_tasks'
  ) then
    alter publication supabase_realtime add table public.milestone_tasks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'milestone_access_requests'
  ) then
    alter publication supabase_realtime add table public.milestone_access_requests;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'milestone_activities'
  ) then
    alter publication supabase_realtime add table public.milestone_activities;
  end if;
end $$;

-- ============================================================================
-- Initial Default Settings & 4 Team Members (Admin 001 + 002, 003, 004)
-- ============================================================================
insert into public.milestone_settings (id, project_name)
values ('default', 'Milestone Workspace')
on conflict (id) do nothing;

insert into public.milestone_members (id, code, name, role, color, is_admin)
values
  ('member-1', '001', 'Ayush', 'Product', '#4f46e5', true),
  ('member-2', '002', 'Keshav Sharda', 'GTM & Marketing', '#0ea5e9', false),
  ('member-3', '003', 'Vyom Srivastava', 'GTM & Marketing', '#10b981', false),
  ('member-4', '004', 'Sanjay', 'GTM & Marketing', '#f59e0b', false)
on conflict (id) do nothing;
