-- Migration: add multiple courses (มสธ. 40101 / 41215 / 41216 / English)
-- Safe to run more than once.
alter table public.sheets add column if not exists course text not null default 'exam-b';

-- all.pdf (รวมเล่มภาค ข.) needs every ภาค ข. sheet only, not the new courses
create or replace function public.has_all_sheets() returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) from public.access a join public.sheets t on t.sheet = a.sheet
          where a.user_id = auth.uid() and a.expires_at > now()
            and t.sheet <> 'plan' and t.course = 'exam-b')
       = (select count(*) from public.sheets where sheet <> 'plan' and course = 'exam-b')
     and (select count(*) from public.sheets where sheet <> 'plan' and course = 'exam-b') > 0;
$$;

-- allow PDF names with a hyphen too (e.g. sheet-40101-u9.pdf)
drop policy if exists "pdf read by access" on storage.objects;
create policy "pdf read by access" on storage.objects for select using (
  bucket_id = 'pdf' and (
    public.is_admin()
    or (name ~ '^sheet-[a-z0-9-]+\.pdf$' and public.has_access(substring(name from '^sheet-([a-z0-9-]+)\.pdf$')))
    or (name = 'all.pdf' and public.has_all_sheets())
  ));

select 'ok' as result, count(*) as sheets from public.sheets;
