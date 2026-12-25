-- Migration: ติดตามประกาศงานราชการ (หน้า #jobs) ต้องรันหลัง supabase-migrate-jobs.sql
-- รันใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม
create table if not exists public.gov_job_follows (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id bigint not null references public.gov_jobs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);
create index if not exists gov_job_follows_job_idx on public.gov_job_follows (job_id);
alter table public.gov_job_follows enable row level security;

revoke all on public.gov_job_follows from anon, authenticated;
grant select, insert, delete on public.gov_job_follows to authenticated;

-- สมาชิกเห็นและแก้ได้เฉพาะรายการของตัวเอง
drop policy if exists "job follows own" on public.gov_job_follows;
create policy "job follows own" on public.gov_job_follows
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
