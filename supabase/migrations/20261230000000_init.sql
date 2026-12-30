-- rap-life: skema awal
-- Jalanin sekali di Supabase SQL Editor (atau `supabase db push`).
-- Semua tabel punya kolom user_id yang otomatis keisi auth.uid(),
-- dan RLS bikin tiap baris cuma bisa dibaca/diubah sama pemiliknya.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- Pengaturan pribadi (berat awal, target, gaji target, dll)
-- ---------------------------------------------------------------
create table if not exists public.settings (
  user_id          uuid primary key default auth.uid() references auth.users on delete cascade,
  display_name     text,
  height_cm        numeric(5,1),
  start_weight_kg  numeric(5,2),
  target_weight_kg numeric(5,2),
  target_date      date,
  monthly_income   bigint,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Bulking
-- ---------------------------------------------------------------
create table if not exists public.weight_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  logged_on  date not null,
  weight_kg  numeric(5,2) not null check (weight_kg > 0 and weight_kg < 400),
  note       text,
  created_at timestamptz not null default now(),
  unique (user_id, logged_on)
);

create table if not exists public.meal_slots (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  slot_time  time,
  sort       int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_checks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  slot_id    uuid not null references public.meal_slots on delete cascade,
  checked_on date not null,
  created_at timestamptz not null default now(),
  unique (slot_id, checked_on)
);

-- days: 0 = Minggu, 1 = Senin, ... 6 = Sabtu
create table if not exists public.exercises (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  sets       int,
  reps       text,
  days       smallint[] not null default '{1,3,6}',
  phase      text not null default 'rumah' check (phase in ('rumah', 'gym')),
  sort       int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.workout_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  exercise_id uuid not null references public.exercises on delete cascade,
  done_on     date not null,
  created_at  timestamptz not null default now(),
  unique (exercise_id, done_on)
);

-- ---------------------------------------------------------------
-- Skincare
-- ---------------------------------------------------------------
create table if not exists public.skincare_products (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  brand      text,
  category   text,
  opened_on  date,
  notes      text,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.skincare_steps (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  routine    text not null check (routine in ('pagi', 'malam')),
  name       text not null,
  product_id uuid references public.skincare_products on delete set null,
  days       smallint[] not null default '{0,1,2,3,4,5,6}',
  sort       int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.skincare_checks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  step_id    uuid not null references public.skincare_steps on delete cascade,
  checked_on date not null,
  created_at timestamptz not null default now(),
  unique (step_id, checked_on)
);

-- ---------------------------------------------------------------
-- Budget
-- ---------------------------------------------------------------
create table if not exists public.budget_categories (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  name           text not null,
  kind           text not null default 'pengeluaran' check (kind in ('pengeluaran', 'pemasukan')),
  monthly_budget bigint check (monthly_budget is null or monthly_budget >= 0),
  sort           int not null default 0,
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  unique (user_id, name)
);

-- Budget khusus bulan tertentu (misal bulking Jan beda dari Feb-Mei).
-- month selalu tanggal 1 di bulan itu.
create table if not exists public.budget_overrides (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null references public.budget_categories on delete cascade,
  month       date not null check (extract(day from month) = 1),
  amount      bigint not null check (amount >= 0),
  unique (category_id, month)
);

create table if not exists public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null references public.budget_categories on delete restrict,
  amount      bigint not null check (amount > 0),
  occurred_on date not null,
  note        text,
  created_at  timestamptz not null default now()
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, occurred_on);
create index if not exists weight_logs_user_date_idx on public.weight_logs (user_id, logged_on);

-- ---------------------------------------------------------------
-- Row level security: tiap tabel cuma buat pemiliknya
-- ---------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'settings', 'weight_logs', 'meal_slots', 'meal_checks', 'exercises', 'workout_logs',
    'skincare_products', 'skincare_steps', 'skincare_checks',
    'budget_categories', 'budget_overrides', 'transactions'
  ] loop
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

-- ---------------------------------------------------------------
-- Data awal, diisi otomatis pas pertama kali login.
-- Jalan sebagai user yang login (security invoker), jadi RLS tetap berlaku.
-- Angka pribadi (berat, gaji) sengaja nggak ada di sini karena repo ini public;
-- isinya lewat halaman Pengaturan di app.
-- ---------------------------------------------------------------
create or replace function public.seed_defaults()
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  bulking_id uuid;
begin
  if uid is null then
    raise exception 'harus login dulu';
  end if;
  if exists (select 1 from public.settings where user_id = uid) then
    return false;
  end if;

  insert into public.settings (user_id) values (uid);

  insert into public.meal_slots (name, slot_time, sort) values
    ('Sarapan + susu',     '09:00', 1),
    ('Camilan',            '11:30', 2),
    ('Makan siang',        '13:00', 3),
    ('Camilan sore',       '16:30', 4),
    ('Makan malam',        '20:00', 5),
    ('Susu sebelum tidur', '23:59', 6);

  insert into public.exercises (name, sets, reps, days, phase, sort) values
    ('Pemanasan',        null, '5 menit',        '{1,3,6}', 'rumah', 0),
    ('Push up',          3,    '8-12 (boleh pakai lutut)', '{1,3,6}', 'rumah', 1),
    ('Squat',            3,    '12-15',          '{1,3,6}', 'rumah', 2),
    ('Lunges',           3,    '10 per kaki',    '{1,3,6}', 'rumah', 3),
    ('Dips kursi',       3,    '8-12',           '{1,3,6}', 'rumah', 4),
    ('Glute bridge',     3,    '12-15',          '{1,3,6}', 'rumah', 5),
    ('Plank',            3,    '30-45 detik',    '{1,3,6}', 'rumah', 6),
    ('Pendinginan + stretching', null, '5 menit', '{1,3,6}', 'rumah', 7);

  insert into public.skincare_steps (routine, name, sort) values
    ('pagi',  'Cuci muka',   1),
    ('pagi',  'Moisturizer', 2),
    ('pagi',  'Sunscreen',   3),
    ('malam', 'Cuci muka',   1),
    ('malam', 'Moisturizer', 2);

  insert into public.budget_categories (name, kind, monthly_budget, sort) values
    ('Gaji',               'pemasukan',   null,    0),
    ('Pemasukan lain',     'pemasukan',   null,    1),
    ('Makan harian',       'pengeluaran', null,   10),
    ('Bulking',            'pengeluaran', 2100000, 11),
    ('Gym',                'pengeluaran', null,   12),
    ('Transport',          'pengeluaran', null,   13),
    ('Tagihan',            'pengeluaran', null,   14),
    ('Pulsa & internet',   'pengeluaran', null,   15),
    ('Langganan',          'pengeluaran', null,   16),
    ('Lomba',              'pengeluaran', null,   17),
    ('Skincare',           'pengeluaran', null,   18),
    ('Les bahasa Inggris', 'pengeluaran', null,   19),
    ('Hiburan',            'pengeluaran', null,   20),
    ('Bulanan ortu',       'pengeluaran', 500000, 21),
    ('Lain-lain',          'pengeluaran', null,   22);

  -- Januari 2027 versi hemat, Feb-Mei menu lengkap
  select id into bulking_id from public.budget_categories where user_id = uid and name = 'Bulking';
  insert into public.budget_overrides (category_id, month, amount) values
    (bulking_id, '2027-01-01', 400000);

  return true;
end;
$$;

revoke all on function public.seed_defaults() from public, anon;
grant execute on function public.seed_defaults() to authenticated;
