-- Migration: คุณสมบัติรายตำแหน่ง ประกาศตัวจริง และประเภทงาน (หน้า #jobs)
-- รันต่อจาก supabase-migrate-jobs.sql ใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม
alter table public.gov_jobs
  -- ไฟล์ประกาศรับสมัครของหน่วยงาน
  add column if not exists announce_url text check (announce_url ~ '^https?://'),
  -- บรรทัดละ 1 ตำแหน่ง: ตำแหน่ง | อัตรา | คุณสมบัติ | เงินเดือน | กลุ่ม (วิศวกรรม, สายช่าง หรือ ทุกสาขา)
  add column if not exists details text check (char_length(details) <= 12000),
  -- เงื่อนไขรวมของประกาศ บรรทัดละ 1 ข้อ
  add column if not exists notes text check (char_length(notes) <= 4000),
  -- ภาค ก.: ocsc = ใช้ผลของ ก.พ., either = ใช้ผลของ ก.พ. หรือของหน่วยงาน, own = ไม่ต้องใช้ผล ก.พ.
  add column if not exists exam_a text not null default 'ocsc' check (exam_a in ('ocsc', 'either', 'own')),
  -- civil = ข้าราชการ, uniform = ตำรวจ ทหาร, enterprise = รัฐวิสาหกิจ, contract = พนักงานราชการและสัญญาจ้าง
  add column if not exists kind text not null default 'civil' check (kind in ('civil', 'uniform', 'enterprise', 'contract'));
