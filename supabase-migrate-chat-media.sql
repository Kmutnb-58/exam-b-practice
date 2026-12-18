-- Migration: แชตแอดมินส่งรูป ไฟล์ ข้อความเสียง และสติกเกอร์ได้
-- รันใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม
alter table public.support_messages add column if not exists kind text not null default 'text';
alter table public.support_messages add column if not exists file_path text;
alter table public.support_messages add column if not exists file_name text;
alter table public.support_messages add column if not exists file_size int;
alter table public.support_messages add column if not exists file_type text;
alter table public.support_messages drop constraint if exists support_messages_body_check;
alter table public.support_messages drop constraint if exists support_messages_kind_check;
alter table public.support_messages add constraint support_messages_kind_check check (
  kind in ('text', 'image', 'file', 'voice', 'sticker')
  and char_length(body) <= 2000
  and (case when kind = 'text' then char_length(btrim(body)) >= 1
            when kind = 'sticker' then char_length(body) between 1 and 40
            else file_path is not null end));
alter table public.support_messages alter column body set default '';

-- ไฟล์แนบเก็บใน bucket "chat" แยกโฟลเดอร์ตามสมาชิก: <user_id>/<ไฟล์>  (สูงสุด 10 MB)
insert into storage.buckets (id, name, public, file_size_limit)
values ('chat', 'chat', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

drop policy if exists "chat read" on storage.objects;
create policy "chat read" on storage.objects for select using (
  bucket_id = 'chat' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "chat upload" on storage.objects;
create policy "chat upload" on storage.objects for insert with check (
  bucket_id = 'chat' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- กล่องข้อความแอดมินแสดงชนิดของข้อความล่าสุด
drop function if exists public.support_inbox();
create function public.support_inbox()
returns table (user_id uuid, full_name text, email text, last_body text, last_kind text, last_at timestamptz, last_from_admin boolean, unread int)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.full_name, p.email, l.body, l.kind, l.created_at, l.from_admin,
         (select count(*)::int from support_messages u where u.user_id = m.user_id and not u.from_admin and not u.seen)
  from (select distinct user_id from support_messages) m
  join profiles p on p.id = m.user_id
  cross join lateral (select body, kind, created_at, from_admin from support_messages x
                      where x.user_id = m.user_id order by created_at desc limit 1) l
  where public.is_admin()
  order by l.created_at desc;
$$;
revoke all on function public.support_inbox() from public, anon;
grant execute on function public.support_inbox() to authenticated;

select 'ok' as result;
