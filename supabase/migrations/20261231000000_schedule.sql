-- rap-life: jadwal berulang dengan jam (latihan, timbang, dll)
-- Jalanin sekali di Supabase SQL Editor setelah migration pertama.

create table if not exists public.schedule_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  title      text not null,
  kind       text not null default 'lain' check (kind in ('latihan', 'timbang', 'skincare', 'makan', 'lain')),
  days       smallint[] not null default '{0,1,2,3,4,5,6}', -- 0 = Minggu ... 6 = Sabtu
  start_time time,
  end_time   time,
  notes      text,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.schedule_items enable row level security;
drop policy if exists "owner only" on public.schedule_items;
create policy "owner only" on public.schedule_items for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.schedule_items to authenticated;
revoke all on public.schedule_items from anon;

-- Jadwal awal buat user yang udah ada (aman dijalanin ulang)
insert into public.schedule_items (user_id, title, kind, days, start_time, end_time)
select s.user_id, v.title, v.kind, v.days::smallint[], v.start_time::time, v.end_time::time
from public.settings s
cross join (values
  ('Latihan', 'latihan', '{1,3}', '18:30', '19:30'),
  ('Latihan', 'latihan', '{6}',   '19:00', '20:00'),
  ('Timbang badan', 'timbang', '{0}', '09:00', null)
) as v(title, kind, days, start_time, end_time)
where not exists (select 1 from public.schedule_items x where x.user_id = s.user_id);

-- User baru: seed_defaults() juga ngisi jadwal ini
create or replace function public.seed_schedule_defaults()
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.schedule_items (title, kind, days, start_time, end_time)
  select * from (values
    ('Latihan', 'latihan', '{1,3}'::smallint[], '18:30'::time, '19:30'::time),
    ('Latihan', 'latihan', '{6}'::smallint[],   '19:00'::time, '20:00'::time),
    ('Timbang badan', 'timbang', '{0}'::smallint[], '09:00'::time, null::time)
  ) v
  where not exists (select 1 from public.schedule_items where user_id = auth.uid());
$$;

revoke all on function public.seed_schedule_defaults() from public, anon;
grant execute on function public.seed_schedule_defaults() to authenticated;
