-- Migration: แอดมินแบบกำหนดวันหมดอายุ + เจ้าของระบบเป็นคนแต่งตั้งแอดมิน
-- รันใน SQL Editor ได้หลายครั้ง ไม่ลบข้อมูลเดิม
--   profiles.admin_until  วันหมดสิทธิ์แอดมิน (ว่าง = เป็นแอดมินตลอด)
--   profiles.is_owner     เจ้าของระบบ มีสิทธิ์แต่งตั้ง/ถอนแอดมินคนเดียว
--   สิทธิ์สมาชิก "ใช้งานได้ตลอด" เก็บเป็น access.expires_at = 9999-12-31 (ไม่ต้องแก้ตาราง)

alter table public.profiles add column if not exists admin_until timestamptz;
alter table public.profiles add column if not exists is_owner boolean not null default false;

-- เจ้าของระบบ = แอดมินคนแรกที่สมัคร (ถ้ายังไม่มีเจ้าของ)
update public.profiles set is_owner = true, is_admin = true, admin_until = null
where id = (select id from public.profiles where is_admin order by created_at limit 1)
  and not exists (select 1 from public.profiles where is_owner);

-- แอดมินที่หมดอายุแล้วจะไม่มีสิทธิ์แอดมินอีก
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin and (admin_until is null or admin_until > now())
                   from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_owner from public.profiles where id = auth.uid()), false);
$$;

-- เฉพาะเจ้าของระบบแก้ is_admin / admin_until ได้ และไม่มีใครเปลี่ยน is_owner ผ่านเว็บได้
-- (รันจาก SQL Editor ไม่มี auth.uid() จึงแก้ได้ตามปกติ)
create or replace function public.guard_admin_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if new.is_owner is distinct from old.is_owner then
    raise exception 'เปลี่ยนเจ้าของระบบผ่านเว็บไม่ได้';
  end if;
  if (new.is_admin is distinct from old.is_admin or new.admin_until is distinct from old.admin_until)
     and not public.is_owner() then
    raise exception 'เฉพาะเจ้าของระบบเท่านั้นที่แต่งตั้งหรือถอนแอดมินได้';
  end if;
  if old.is_owner and (not new.is_admin or new.admin_until is not null) then
    raise exception 'ถอนสิทธิ์แอดมินของเจ้าของระบบไม่ได้';
  end if;
  return new;
end $$;

drop trigger if exists guard_admin_fields on public.profiles;
create trigger guard_admin_fields before update on public.profiles
  for each row execute function public.guard_admin_fields();

-- แอดมินทั่วไปลบบัญชีเจ้าของหรือแอดมินคนอื่นไม่ได้
drop policy if exists "profiles admin delete" on public.profiles;
create policy "profiles admin delete" on public.profiles
  for delete using (public.is_admin() and not is_owner and (not is_admin or public.is_owner()));

select 'ok' as result,
       (select email from public.profiles where is_owner limit 1) as owner,
       (select count(*) from public.profiles where is_admin) as admins;
