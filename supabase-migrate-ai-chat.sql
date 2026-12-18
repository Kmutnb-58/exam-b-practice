-- โควตาแชต AI ต่อวัน (ใช้โดย edge function ai-chat เท่านั้น)
create table if not exists public.ai_chat_usage (
  who text not null,
  day date not null default (now() at time zone 'Asia/Bangkok')::date,
  n int not null default 0,
  primary key (who, day)
);
alter table public.ai_chat_usage enable row level security;
create or replace function public.ai_chat_hit(p_who text, p_limit int)
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  insert into ai_chat_usage(who, day, n) values (p_who, (now() at time zone 'Asia/Bangkok')::date, 1)
  on conflict (who, day) do update set n = ai_chat_usage.n + 1
  returning n into v;
  return v;
end $$;
revoke all on function public.ai_chat_hit(text, int) from public, anon, authenticated;
