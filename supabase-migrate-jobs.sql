-- Migration: งานราชการที่ต้องผ่าน ก.พ. (หน้า #jobs)
-- รันใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม
create table if not exists public.gov_jobs (
  id bigint generated always as identity primary key,
  agency text not null check (char_length(btrim(agency)) between 2 and 200),
  positions text not null check (char_length(btrim(positions)) between 2 and 2000),  -- บรรทัดละ 1 ตำแหน่ง
  total int check (total > 0),                      -- จำนวนอัตรารวม
  opens date not null,
  closes date not null,
  apply_url text check (apply_url ~ '^https?://'),  -- เว็บรับสมัครของหน่วยงาน
  source_url text check (source_url ~ '^https?://'),-- หน้าที่ใช้ตรวจข้อมูล
  course text,                                      -- วิชาเตรียมสอบในเว็บ เช่น 'cdd'
  published boolean not null default true,          -- false = ร่าง เห็นเฉพาะแอดมิน
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (closes >= opens),
  unique (agency, opens)
);
create index if not exists gov_jobs_closes_idx on public.gov_jobs (closes);
alter table public.gov_jobs enable row level security;

grant select on public.gov_jobs to anon, authenticated;
grant insert, update, delete on public.gov_jobs to authenticated;

-- ทุกคนเห็นประกาศที่เผยแพร่ แม้ยังไม่สมัครสมาชิก
drop policy if exists "jobs read" on public.gov_jobs;
create policy "jobs read" on public.gov_jobs
  for select using (published or public.is_admin());
drop policy if exists "jobs admin write" on public.gov_jobs;
create policy "jobs admin write" on public.gov_jobs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
