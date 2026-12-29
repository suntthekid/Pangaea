-- ห้องเล่นของเกม ศึกร้อยด่าน: เข้าถึงได้ผ่านฟังก์ชันที่ต้องรู้รหัสห้องเท่านั้น
create table public.quest_rooms (
  id text primary key,
  rev bigint not null default 0,
  created_at timestamptz not null default now(),
  touched_at timestamptz not null default now()
);
create table public.quest_docs (
  room text not null references public.quest_rooms(id) on delete cascade,
  path text not null check (path ~ '^((players|history)/(red|blue)|seasons/[0-9]{10,16})$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) <= 60000),
  updated_at timestamptz not null default now(),
  primary key (room, path)
);
create index quest_rooms_created on public.quest_rooms (created_at);
alter table public.quest_rooms enable row level security;
alter table public.quest_docs enable row level security;
revoke all on public.quest_rooms, public.quest_docs from anon, authenticated;

create function public.quest_create_room() returns text
language plpgsql security definer set search_path = '' as $$
declare v text := left(replace(gen_random_uuid()::text, '-', ''), 24);
begin
  if (select count(*) from public.quest_rooms where created_at > now() - interval '1 day') >= 500 then
    raise exception 'too_many_rooms';
  end if;
  insert into public.quest_rooms (id) values (v);
  return v;
end $$;

-- คืน null ถ้าไม่มีห้อง, คืนแค่ rev ถ้าไม่มีอะไรใหม่
create function public.quest_read(p_room text, p_rev bigint default -1) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when r.rev = p_rev then jsonb_build_object('rev', r.rev)
    else jsonb_build_object('rev', r.rev, 'docs', coalesce(
      (select jsonb_object_agg(d.path, d.data - 'full') from public.quest_docs d where d.room = r.id), '{}'::jsonb)) end
  from public.quest_rooms r where r.id = p_room
$$;

-- p_data เป็น null คือลบ
create function public.quest_write(p_room text, p_path text, p_data jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  update public.quest_rooms set rev = rev + 1, touched_at = now() where id = p_room returning rev into v;
  if v is null then raise exception 'no_room'; end if;
  if p_data is null then
    delete from public.quest_docs where room = p_room and path = p_path;
  else
    insert into public.quest_docs (room, path, data) values (p_room, p_path, p_data)
      on conflict (room, path) do update set data = excluded.data, updated_at = now();
    if p_path like 'seasons/%' then
      delete from public.quest_docs where room = p_room and path in (
        select path from public.quest_docs where room = p_room and path like 'seasons/%' order by updated_at desc offset 20);
    end if;
  end if;
  return v;
end $$;

-- จองฝ่าย: สำเร็จเฉพาะคนแรก
create function public.quest_claim(p_room text, p_seat text, p_data jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if p_seat is null or p_seat not in ('red', 'blue') then raise exception 'bad_seat'; end if;
  perform 1 from public.quest_rooms where id = p_room for update;
  if not found then raise exception 'no_room'; end if;
  insert into public.quest_docs (room, path, data) values (p_room, 'players/' || p_seat, p_data) on conflict do nothing;
  get diagnostics n = row_count;
  if n > 0 then update public.quest_rooms set rev = rev + 1, touched_at = now() where id = p_room; end if;
  return n > 0;
end $$;

revoke all on function public.quest_create_room(), public.quest_read(text, bigint), public.quest_write(text, text, jsonb), public.quest_claim(text, text, jsonb) from public;
grant execute on function public.quest_create_room(), public.quest_read(text, bigint), public.quest_write(text, text, jsonb), public.quest_claim(text, text, jsonb) to anon, authenticated;
