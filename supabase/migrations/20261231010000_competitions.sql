-- rap-life: lomba, tahapannya, dan acara lain (meeting dll)
-- Jalanin sekali di Supabase SQL Editor. Aman dijalanin ulang.
-- Datanya (lomba kamu) nggak ditaruh di repo karena repo ini public; isi lewat app atau SQL terpisah.

create table if not exists public.competitions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users on delete cascade,
  slug                text not null,                -- id pendek buat referensi, misal 'iaf28'
  short_name          text not null,                -- label chip di kalender, misal 'IAF'
  name                text not null,
  organizer           text,
  category            text,
  status              text not null default 'active' check (status in ('active', 'done', 'dropped')),
  link                text,
  notes               text,
  created_at          timestamptz not null default now(),
  unique (user_id, slug)
);

-- Satu baris per tahapan. Kalau tahapannya rentang (misal submit 4–10 Jan), isi end_date.
create table if not exists public.competition_stages (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  competition_id uuid not null references public.competitions on delete cascade,
  label          text not null,
  date           date not null,
  end_date       date check (end_date is null or end_date >= date),
  start_time     time,
  end_time       time,
  location       text,
  done           boolean not null default false,
  created_at     timestamptz not null default now()
);

create index if not exists competition_stages_user_date_idx on public.competition_stages (user_id, date);

-- Acara lain di kalender: meeting, kelas, rencana pribadi
create table if not exists public.events (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  title          text not null,
  kind           text not null default 'meeting' check (kind in ('meeting', 'kelas', 'pribadi', 'lain')),
  date           date not null,
  end_date       date check (end_date is null or end_date >= date),
  start_time     time,
  end_time       time,
  location       text,
  notes          text,
  competition_id uuid references public.competitions on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists events_user_date_idx on public.events (user_id, date);

do $$
declare
  t text;
begin
  foreach t in array array['competitions', 'competition_stages', 'events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "owner only" on public.%I', t);
    execute format(
      'create policy "owner only" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
