-- rap-life: catatan per tahapan lomba (misal "lagi di Daejeon"), dipakai buat jelasin bentrok.
-- Aman dijalanin ulang.
alter table public.competition_stages add column if not exists note text;
