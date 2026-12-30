-- rap-life: jam buat rutinitas skincare (pagi/malam), boleh beda per hari.
-- Disimpan di schedule_items (kind 'skincare') dengan kolom routine baru.
-- Satu baris = satu jam untuk hari-hari tertentu. Aman dijalanin ulang.
alter table public.schedule_items add column if not exists routine text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'schedule_items_routine_check') then
    alter table public.schedule_items
      add constraint schedule_items_routine_check check (routine is null or routine in ('pagi', 'malam'));
  end if;
end $$;
