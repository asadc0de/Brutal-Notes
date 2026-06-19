-- Run this in your Supabase SQL Editor (Dashboard > SQL > New query)

create extension if not exists pgcrypto;

-- Notes table
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  title text not null,
  content text not null,
  image_url text,
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure existing projects also get a unique UUID for every note.
alter table public.notes
  add column if not exists id uuid;

alter table public.notes
  add column if not exists image_urls text[] not null default '{}';

update public.notes
set id = gen_random_uuid()
where id is null;

update public.notes
set image_urls = array[image_url]
where image_url is not null
  and cardinality(image_urls) = 0;

alter table public.notes
  alter column id set default gen_random_uuid(),
  alter column id set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.notes'::regclass
      and contype = 'p'
  ) then
    alter table public.notes add constraint notes_pkey primary key (id);
  end if;
end;
$$;

-- Auto-update updated_at on row change
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists notes_updated_at on public.notes;
create trigger notes_updated_at
  before update on public.notes
  for each row execute function public.handle_updated_at();

-- Row Level Security (secure notes per user)
alter table public.notes enable row level security;

-- Clean up any old policies
drop policy if exists "Allow public read access" on public.notes;
drop policy if exists "Allow public insert access" on public.notes;
drop policy if exists "Allow public update access" on public.notes;
drop policy if exists "Allow public delete access" on public.notes;
drop policy if exists "Allow user read access to own notes" on public.notes;
drop policy if exists "Allow user insert access to own notes" on public.notes;
drop policy if exists "Allow user update access to own notes" on public.notes;
drop policy if exists "Allow user delete access to own notes" on public.notes;

create policy "Allow user read access to own notes"
  on public.notes for select
  using (auth.uid() = user_id);

create policy "Allow user insert access to own notes"
  on public.notes for insert
  with check (auth.uid() = user_id);

create policy "Allow user update access to own notes"
  on public.notes for update
  using (auth.uid() = user_id);

create policy "Allow user delete access to own notes"
  on public.notes for delete
  using (auth.uid() = user_id);

-- Storage bucket for note images
insert into storage.buckets (id, name, public)
values ('note-images', 'note-images', true)
on conflict (id) do nothing;

-- Storage policies
drop policy if exists "Public read note images" on storage.objects;
drop policy if exists "Authenticated upload note images" on storage.objects;
drop policy if exists "Authenticated delete note images" on storage.objects;
drop policy if exists "Authenticated update note images" on storage.objects;

create policy "Public read note images"
  on storage.objects for select
  using (bucket_id = 'note-images');

create policy "Authenticated upload note images"
  on storage.objects for insert
  with check (bucket_id = 'note-images' and auth.role() = 'authenticated');

create policy "Authenticated delete note images"
  on storage.objects for delete
  using (bucket_id = 'note-images' and auth.role() = 'authenticated');

create policy "Authenticated update note images"
  on storage.objects for update
  using (bucket_id = 'note-images' and auth.role() = 'authenticated');

-- Refresh Supabase API schema cache after column/policy changes.
select pg_notify('pgrst', 'reload schema');
