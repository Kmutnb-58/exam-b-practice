-- Migration: แยกประเภทการจ้างของประกาศงานราชการ (หน้า #jobs)
-- รันต่อจาก supabase-migrate-jobs-details.sql ใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม
alter table public.gov_jobs add column if not exists kind_note text check (char_length(kind_note) <= 120);
alter table public.gov_jobs drop constraint if exists gov_jobs_kind_check;
-- civil = ข้าราชการ, gov = พนักงานราชการ, temp = ลูกจ้าง, enterprise = พนักงานรัฐวิสาหกิจ,
-- uniform = ทหาร ตำรวจ, other = อื่น ๆ (contract = ค่าเดิมก่อนแยกประเภท ไม่ใช้แล้ว)
alter table public.gov_jobs add constraint gov_jobs_kind_check
  check (kind in ('civil', 'gov', 'temp', 'enterprise', 'uniform', 'other', 'contract'));
