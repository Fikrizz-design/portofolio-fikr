export const SUPABASE_SQL = `-- RisetKu — Skema Supabase lengkap dengan Row-Level Security (RLS)
-- Jalankan di Supabase Dashboard → SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.research_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  external_id text not null,
  code text not null,
  kind text not null check (kind in ('analisis','jurnal','paper')),
  title text not null,
  authors text[] not null default '{}',
  year integer not null default 2026,
  venue text not null default '',
  status text not null default 'Draf',
  abstract text not null default '',
  methodology text not null default '',
  findings text not null default '',
  tags text[] not null default '{}',
  doi text,
  file_url text,
  file_path text,
  file_name text,
  is_public boolean not null default false,
  linked_competencies text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, external_id)
);

create table if not exists public.competencies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  external_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  unique (user_id, external_id)
);

create table if not exists public.social_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  external_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  unique (user_id, external_id)
);

create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  external_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  unique (user_id, external_id)
);

create table if not exists public.slides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  external_id text not null,
  deck_external_id text not null,
  sort_order integer not null default 0,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  unique (user_id, external_id)
);
alter table public.slides add column if not exists sort_order integer not null default 0;

create table if not exists public.research_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.research_items enable row level security;
alter table public.competencies enable row level security;
alter table public.social_connections enable row level security;
alter table public.decks enable row level security;
alter table public.slides enable row level security;
alter table public.research_profiles enable row level security;

drop policy if exists "Pemilik mengelola arsipnya" on public.research_items;
drop policy if exists "Publik dapat membaca arsip berlabel publik" on public.research_items;
drop policy if exists "Pemilik mengelola kompetensinya" on public.competencies;
drop policy if exists "Pemilik mengelola jejaring sosialnya" on public.social_connections;
drop policy if exists "Pemilik mengelola decknya" on public.decks;
drop policy if exists "Pemilik mengelola slidenya" on public.slides;
drop policy if exists "Pemilik mengelola profilnya" on public.research_profiles;
drop policy if exists "Pemilik mengunggah file riset ke folder sendiri" on storage.objects;
drop policy if exists "Pemilik membaca file riset sendiri" on storage.objects;
drop policy if exists "Pemilik menghapus file riset sendiri" on storage.objects;

create policy "Pemilik mengelola arsipnya" on public.research_items
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Publik dapat membaca arsip berlabel publik" on public.research_items
  for select to anon using (is_public = true);

create policy "Pemilik mengelola kompetensinya" on public.competencies
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Pemilik mengelola jejaring sosialnya" on public.social_connections
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Pemilik mengelola decknya" on public.decks
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Pemilik mengelola slidenya" on public.slides
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Pemilik mengelola profilnya" on public.research_profiles
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('research-files', 'research-files', false)
on conflict (id) do nothing;

create policy "Pemilik mengunggah file riset ke folder sendiri"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'research-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Pemilik membaca file riset sendiri"
  on storage.objects for select to authenticated
  using (bucket_id = 'research-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Pemilik menghapus file riset sendiri"
  on storage.objects for delete to authenticated
  using (bucket_id = 'research-files' and (storage.foldername(name))[1] = auth.uid()::text);
`;
