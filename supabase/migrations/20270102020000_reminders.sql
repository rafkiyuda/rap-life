-- rap-life: pengingat lewat notifikasi HP kalau ada jadwal yang belum dicentang.
-- Cara kerjanya:
--   1. HP yang nyalain notifikasi nyimpen "alamat push"-nya di push_subscriptions.
--   2. pg_cron manggil /api/reminders di app tiap 5 menit.
--   3. App ngecek makan, skincare, latihan, timbang, dan to-do berjam yang udah lewat
--      X menit (default 30, bisa diubah di Atur) tapi belum dicentang, terus kirim notifikasi.
--   4. reminder_log nyatet yang udah dikirim, jadi satu jadwal cuma diingetin sekali.
-- Aman dijalanin ulang.

-- ---------------------------------------------------------------
-- Setting pengingat (per user)
-- ---------------------------------------------------------------
alter table public.settings add column if not exists reminders_on boolean not null default true;
alter table public.settings add column if not exists reminder_delay_min int not null default 30;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'settings_reminder_delay_check') then
    alter table public.settings
      add constraint settings_reminder_delay_check check (reminder_delay_min between 0 and 240);
  end if;
end $$;

-- ---------------------------------------------------------------
-- Alamat push tiap HP / browser yang nyalain notifikasi
-- ---------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
drop policy if exists "owner only" on public.push_subscriptions;
create policy "owner only" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.push_subscriptions to authenticated;
revoke all on public.push_subscriptions from anon;

-- ---------------------------------------------------------------
-- Catatan pengingat yang udah dikirim. Cuma dipakai server (service role).
-- item_key contoh: 'meal:<id>', 'todo:<id>', 'skincare:pagi', 'latihan:<id>', 'timbang:<id>'
-- ---------------------------------------------------------------
create table if not exists public.reminder_log (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references auth.users on delete cascade,
  item_key text not null,
  for_date date not null,
  sent_at  timestamptz not null default now(),
  unique (user_id, item_key, for_date)
);

create index if not exists reminder_log_sent_at on public.reminder_log (sent_at);

alter table public.reminder_log enable row level security;
revoke all on public.reminder_log from anon, authenticated;

-- ---------------------------------------------------------------
-- Jadwal tiap 5 menit: pg_cron + pg_net manggil /api/reminders.
-- URL dan secret-nya disimpan di Supabase Vault (nggak ditaruh di repo karena repo ini public):
--   select vault.create_secret('https://<domain-app>/api/reminders', 'rap_life_reminder_url');
--   select vault.create_secret('<isi CRON_SECRET yang sama kayak di Vercel>', 'rap_life_cron_secret');
-- Selama dua secret itu belum ada, fungsi di bawah diem aja (nggak ngapa-ngapain).
-- ---------------------------------------------------------------
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.run_reminders()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
  secret text;
begin
  select decrypted_secret into target from vault.decrypted_secrets where name = 'rap_life_reminder_url' limit 1;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'rap_life_cron_secret' limit 1;
  if target is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := target,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end;
$$;

revoke all on function public.run_reminders() from public, anon, authenticated;

select cron.schedule('rap-life-reminders', '*/5 * * * *', 'select public.run_reminders()');

-- Catatan lama (lebih dari 30 hari) dibersihin tiap hari jam 03.00 WIB (20.00 UTC).
select cron.schedule(
  'rap-life-reminder-log-cleanup',
  '0 20 * * *',
  $$delete from public.reminder_log where sent_at < now() - interval '30 days'$$
);
