-- ฝึกข้อสอบภาค ข. : ตั้งค่าฐานข้อมูล Supabase (รันครั้งเดียวใน SQL Editor)
-- สร้างตารางสมาชิก สิทธิ์รายชีท เนื้อหา และที่เก็บ PDF แบบล็อกสิทธิ์
-- รันซ้ำได้ ไม่ลบข้อมูลเดิม

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  phone text,
  is_admin boolean not null default false,
  admin_until timestamptz,             -- ว่าง = เป็นแอดมินตลอด
  is_owner boolean not null default false, -- เจ้าของระบบ (แต่งตั้งแอดมินได้คนเดียว)
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists admin_until timestamptz;
alter table public.profiles add column if not exists is_owner boolean not null default false;

create table if not exists public.access (
  user_id uuid not null references public.profiles on delete cascade,
  sheet text not null,                 -- '1'..'7' หรือ 'plan'
  expires_at timestamptz not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, sheet)
);

create table if not exists public.sheets (
  sheet text primary key,
  title text not null,
  ord int not null default 0,
  qcount int not null default 0,
  sections int not null default 0,
  course text not null default 'exam-b'
);
alter table public.sheets add column if not exists course text not null default 'exam-b';

create table if not exists public.content (
  id text primary key,                 -- 'quiz-3', 'read-3'
  sheet text not null references public.sheets on delete cascade,
  kind text not null check (kind in ('quiz', 'read')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- helper functions ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin and (admin_until is null or admin_until > now())
                   from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_owner from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.has_access(s text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.access
                 where user_id = auth.uid() and sheet = s and expires_at > now());
$$;

create or replace function public.has_all_sheets() returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) from public.access a join public.sheets t on t.sheet = a.sheet
          where a.user_id = auth.uid() and a.expires_at > now()
            and t.sheet <> 'plan' and t.course = 'exam-b')
       = (select count(*) from public.sheets where sheet <> 'plan' and course = 'exam-b')
     and (select count(*) from public.sheets where sheet <> 'plan' and course = 'exam-b') > 0;
$$;

-- new sign-up -> profile row; the very first account becomes admin
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, is_admin, is_owner)
  values (new.id, new.email,
          new.raw_user_meta_data ->> 'full_name',
          new.raw_user_meta_data ->> 'phone',
          not exists (select 1 from public.profiles where is_admin),
          not exists (select 1 from public.profiles where is_owner))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- accounts that signed up before this script ran: create their profiles,
-- and if there is still no admin, make the earliest account the admin
insert into public.profiles (id, email, full_name, phone, created_at)
select u.id, u.email, u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'phone', u.created_at
from auth.users u
on conflict (id) do nothing;

update public.profiles set is_admin = true
where id = (select id from public.profiles order by created_at limit 1)
  and not exists (select 1 from public.profiles where is_admin);

update public.profiles set is_owner = true, is_admin = true, admin_until = null
where id = (select id from public.profiles where is_admin order by created_at limit 1)
  and not exists (select 1 from public.profiles where is_owner);

-- only the owner may appoint/remove admins; nobody changes is_owner from the web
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

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.access   enable row level security;
alter table public.sheets   enable row level security;
alter table public.content  enable row level security;

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "profiles admin delete" on public.profiles;
create policy "profiles admin delete" on public.profiles
  for delete using (public.is_admin() and not is_owner and (not is_admin or public.is_owner()));

drop policy if exists "access read own or admin" on public.access;
create policy "access read own or admin" on public.access
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "access admin write" on public.access;
create policy "access admin write" on public.access
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "sheets readable" on public.sheets;
create policy "sheets readable" on public.sheets for select using (true);
drop policy if exists "sheets admin write" on public.sheets;
create policy "sheets admin write" on public.sheets
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "content by access" on public.content;
create policy "content by access" on public.content
  for select using (public.is_admin() or public.has_access(sheet));
drop policy if exists "content admin write" on public.content;
create policy "content admin write" on public.content
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- private PDF bucket ----------
insert into storage.buckets (id, name, public) values ('pdf', 'pdf', false)
  on conflict (id) do nothing;

-- files: sheet-1.pdf .. sheet-7.pdf, sheet-plan.pdf, all.pdf (needs every sheet)
drop policy if exists "pdf read by access" on storage.objects;
create policy "pdf read by access" on storage.objects for select using (
  bucket_id = 'pdf' and (
    public.is_admin()
    or (name ~ '^sheet-[a-z0-9-]+\.pdf$' and public.has_access(substring(name from '^sheet-([a-z0-9-]+)\.pdf$')))
    or (name = 'all.pdf' and public.has_all_sheets())
  ));
drop policy if exists "pdf admin insert" on storage.objects;
create policy "pdf admin insert" on storage.objects for insert with check (bucket_id = 'pdf' and public.is_admin());
drop policy if exists "pdf admin update" on storage.objects;
create policy "pdf admin update" on storage.objects for update using (bucket_id = 'pdf' and public.is_admin());
drop policy if exists "pdf admin delete" on storage.objects;
create policy "pdf admin delete" on storage.objects for delete using (bucket_id = 'pdf' and public.is_admin());
