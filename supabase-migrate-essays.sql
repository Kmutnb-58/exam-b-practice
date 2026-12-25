-- Migration: ข้อสอบอัตนัยจำลอง + ส่งงาน (41215)
-- รันใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม โจทย์กับธงอยู่ใน content แถว read-41215-essay (ไม่อยู่ใน repo)
create table if not exists public.essay_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  sheet text not null references public.sheets(sheet),
  essay_id text not null check (char_length(essay_id) <= 40),
  set_id text check (char_length(set_id) <= 60),              -- <ชุด>-<เวลาเริ่ม> เมื่อส่งจากชุดสอบจับเวลา
  body text not null check (char_length(btrim(body)) between 1 and 30000),
  seconds integer check (seconds >= 0),
  submitted_at timestamptz not null default now(),
  self_score jsonb,                                           -- {r: หลักกฎหมาย 0-8, v: วินิจฉัย 0-8, c: สรุป 0-4}
  teacher_score jsonb,
  teacher_note text check (char_length(teacher_note) <= 10000),
  graded_by text,
  graded_at timestamptz
);
create index if not exists essay_submissions_user_idx on public.essay_submissions (user_id, sheet, submitted_at desc);
create index if not exists essay_submissions_queue_idx on public.essay_submissions (sheet, submitted_at) where graded_at is null;
alter table public.essay_submissions enable row level security;

drop policy if exists "essay read" on public.essay_submissions;
create policy "essay read" on public.essay_submissions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "essay send" on public.essay_submissions;
create policy "essay send" on public.essay_submissions for insert to authenticated
  with check (user_id = (select auth.uid()) and (public.is_admin() or public.has_access(sheet))
    and teacher_score is null and teacher_note is null and graded_by is null and graded_at is null);
drop policy if exists "essay update" on public.essay_submissions;
create policy "essay update" on public.essay_submissions for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));

-- คำตอบที่ส่งแล้วแก้ไม่ได้ · เจ้าของให้คะแนนตัวเองได้ · ช่องอาจารย์แก้ได้เฉพาะแอดมิน
create or replace function public.guard_essay_submission() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then new.submitted_at := now(); return new; end if;
  if (new.user_id, new.sheet, new.essay_id, new.set_id, new.body, new.seconds, new.submitted_at)
     is distinct from (old.user_id, old.sheet, old.essay_id, old.set_id, old.body, old.seconds, old.submitted_at) then
    raise exception 'งานที่ส่งแล้วแก้ไขไม่ได้ ให้ส่งฉบับใหม่';
  end if;
  if new.self_score is distinct from old.self_score and old.user_id <> auth.uid() then
    raise exception 'ให้คะแนนตัวเองได้เฉพาะงานของตน';
  end if;
  if (new.teacher_score, new.teacher_note, new.graded_by, new.graded_at)
     is distinct from (old.teacher_score, old.teacher_note, old.graded_by, old.graded_at) and not public.is_admin() then
    raise exception 'เฉพาะแอดมินเท่านั้นที่ตรวจงานได้';
  end if;
  return new;
end $$;
drop trigger if exists guard_essay_submission on public.essay_submissions;
create trigger guard_essay_submission before insert or update on public.essay_submissions
  for each row execute function public.guard_essay_submission();

revoke all on table public.essay_submissions from anon;
revoke all on table public.essay_submissions from authenticated;
grant select, insert, update on table public.essay_submissions to authenticated;
revoke execute on function public.guard_essay_submission() from public, anon, authenticated;

insert into public.sheets (sheet, title, ord, qcount, sections, course)
values ('41215-essay', 'ข้อสอบอัตนัยจำลอง + ส่งงาน (ข้อละ 20 คะแนน)', 200, 0, 0, 'stou-41215')
on conflict (sheet) do nothing;
