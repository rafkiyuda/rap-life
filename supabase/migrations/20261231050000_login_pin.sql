-- rap-life: catatan percobaan PIN, buat ngerem tebak-tebakan PIN.
-- Cuma diakses server pakai service role key; nggak ada policy buat anon atau user.
-- Aman dijalanin ulang.
create table if not exists public.login_attempts (
  id  bigint generated always as identity primary key,
  ok  boolean not null,
  at  timestamptz not null default now()
);

create index if not exists login_attempts_at on public.login_attempts (at);

alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from anon, authenticated;
