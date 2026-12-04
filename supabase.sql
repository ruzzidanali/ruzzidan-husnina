-- Ruzzidan & Husnina wedding invitation: tables + row-level security
create extension if not exists pgcrypto;

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  phone text not null check (char_length(phone) between 9 and 16),
  attendance text not null check (attendance in ('hadir','tidak_hadir')),
  pax smallint not null default 1 check (pax between 1 and 10),
  created_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  message text not null check (char_length(message) between 1 and 500),
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;
alter table public.wishes enable row level security;

-- Guests may add an RSVP but never read, change or delete any.
create policy "guests insert rsvps" on public.rsvps
  for insert to anon with check (true);

-- Guests may add a wish and read only approved wishes.
create policy "guests insert wishes" on public.wishes
  for insert to anon with check (approved = true);
create policy "guests read approved wishes" on public.wishes
  for select to anon using (approved = true);

-- Table privileges (RLS only applies after these). Guests can add RSVPs and wishes and read wishes.
grant insert on public.rsvps to anon;
grant insert, select on public.wishes to anon;
revoke truncate, references, trigger on public.rsvps, public.wishes from anon, authenticated;
