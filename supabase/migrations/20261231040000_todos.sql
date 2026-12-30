-- rap-life: to-do list sederhana (judul, tanggal & jam opsional, catatan).
-- Aman dijalanin ulang.
create table if not exists public.todos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  title      text not null,
  notes      text,
  tag        text, -- misal 'Ide konten', 'Kerja', 'Pribadi'
  due_date   date,
  due_time   time,
  done       boolean not null default false,
  done_at    timestamptz,
  created_at timestamptz not null default now()
);

alter table public.todos add column if not exists tag text;

create index if not exists todos_user_due on public.todos (user_id, due_date);

alter table public.todos enable row level security;
drop policy if exists "owner only" on public.todos;
create policy "owner only" on public.todos for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.todos to authenticated;
revoke all on public.todos from anon;
