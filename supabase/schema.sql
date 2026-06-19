-- Run this in your Supabase SQL Editor (Dashboard > SQL > New query)

-- Notes table
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  title text not null,
  content text not null,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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
