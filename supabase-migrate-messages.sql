-- Migration: กล่องข้อความ สมาชิก <-> แอดมิน (แทนแชต AI)
-- รันใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม
create table if not exists public.support_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,  -- เจ้าของบทสนทนา (สมาชิก)
  sender uuid not null default auth.uid() references public.profiles on delete set null,
  from_admin boolean not null default false,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  seen boolean not null default false,  -- อีกฝั่งเปิดอ่านแล้ว
  created_at timestamptz not null default now()
);
alter table public.support_messages alter column sender drop not null;
create index if not exists support_messages_user_idx on public.support_messages (user_id, created_at);
alter table public.support_messages enable row level security;

drop policy if exists "msg read" on public.support_messages;
create policy "msg read" on public.support_messages
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "msg send" on public.support_messages;
create policy "msg send" on public.support_messages
  for insert with check (
    sender = auth.uid() and seen = false and (
      (user_id = auth.uid() and not from_admin)
      or (public.is_admin() and from_admin)
    ));

-- ทำเครื่องหมายอ่านแล้ว: สมาชิกอ่านข้อความแอดมิน / แอดมินอ่านข้อความสมาชิก
create or replace function public.support_mark_seen(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user = auth.uid() then
    update support_messages set seen = true where user_id = p_user and from_admin and not seen;
  elsif public.is_admin() then
    update support_messages set seen = true where user_id = p_user and not from_admin and not seen;
  end if;
end $$;

-- รายการบทสนทนาสำหรับแอดมิน
create or replace function public.support_inbox()
returns table (user_id uuid, full_name text, email text, last_body text, last_at timestamptz, last_from_admin boolean, unread int)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.full_name, p.email, l.body, l.created_at, l.from_admin,
         (select count(*)::int from support_messages u where u.user_id = m.user_id and not u.from_admin and not u.seen)
  from (select distinct user_id from support_messages) m
  join profiles p on p.id = m.user_id
  cross join lateral (select body, created_at, from_admin from support_messages x
                      where x.user_id = m.user_id order by created_at desc limit 1) l
  where public.is_admin()
  order by l.created_at desc;
$$;

revoke all on function public.support_mark_seen(uuid) from public, anon;
revoke all on function public.support_inbox() from public, anon;
grant execute on function public.support_mark_seen(uuid) to authenticated;
grant execute on function public.support_inbox() to authenticated;

-- อัปเดตแบบเรียลไทม์
do $$ begin
  alter publication supabase_realtime add table public.support_messages;
exception when duplicate_object then null; end $$;

-- ปิดแชต AI เดิม
drop function if exists public.ai_chat_hit(text, int);
drop table if exists public.ai_chat_usage;

select 'ok' as result;
