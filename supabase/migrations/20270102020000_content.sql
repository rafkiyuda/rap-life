-- rap-life: menu Konten. Daftar video YouTube (opini, seri, deep dive), materinya, status produksi,
-- dan jurnal per episode. Aman dijalanin ulang.
--
-- Materinya sendiri nggak ditaruh di repo (repo ini public). Isi video masuk lewat database aja.

create table if not exists public.content_videos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  sort         int not null default 0,            -- urutan tampil / rilis
  kind         text not null default 'seri' check (kind in ('opini', 'seri', 'deep-dive', 'tutorial', 'live', 'short')),
  code         text,                              -- label pendek, misal 'Ep 2' atau 'Deep dive'
  title        text not null,
  alt_titles   text[] not null default '{}',      -- pilihan judul lain
  hook         text,                              -- 15-30 detik pertama
  summary      text,                              -- pesan utama / hasil di akhir video
  duration     text,                              -- misal '15 menit'
  status       text not null default 'draft' check (status in ('ide', 'draft', 'rekam', 'edit', 'tayang')),
  segments     jsonb not null default '[]',       -- [{time, title, detail}]
  concepts     jsonb not null default '[]',       -- [{name, tech, nonit}]
  extra        text,                              -- materi tambahan bebas (boleh banyak baris)
  publish_on   date,                              -- rencana / tanggal tayang
  video_url    text,
  source_url   text,                              -- asal materinya, misal dokumen draft
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists content_videos_user_sort on public.content_videos (user_id, sort);

alter table public.content_videos enable row level security;
drop policy if exists "owner only" on public.content_videos;
create policy "owner only" on public.content_videos for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.content_videos to authenticated;
revoke all on public.content_videos from anon;

-- Jurnal: catatan per episode yang ditulis dari waktu ke waktu.
create table if not exists public.content_journal (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  video_id    uuid not null references public.content_videos (id) on delete cascade,
  written_on  date not null default current_date,
  tag         text check (tag in ('ide', 'riset', 'latihan', 'rekam', 'evaluasi')),
  body        text not null check (length(body) between 1 and 20000),
  created_at  timestamptz not null default now()
);

create index if not exists content_journal_video on public.content_journal (video_id, created_at desc);
create index if not exists content_journal_user on public.content_journal (user_id);

alter table public.content_journal enable row level security;
drop policy if exists "owner only" on public.content_journal;
create policy "owner only" on public.content_journal for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.content_videos v where v.id = video_id and v.user_id = (select auth.uid()))
  );
grant select, insert, update, delete on public.content_journal to authenticated;
revoke all on public.content_journal from anon;
