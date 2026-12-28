-- 휴지통: 여행·일정·경비·여행 기록을 지우면 30일 동안 보관하고 되돌릴 수 있게 해요.
--
-- 지울 때 DB가 직접(트리거) 지워지는 내용을 통째로 복사해 둬요. 그래서 어느 기기에서 어떻게 지워도 빠짐없이 남아요.
-- - 여행 통째: 여행 주인만 보고 되돌릴 수 있어요. 일정·경비·나눌 사람·기록·멤버·사진 목록·채팅까지 함께 보관해요.
-- - 일정·경비·기록: 그 여행 멤버가 보고, 편집할 수 있는 사람이 되돌릴 수 있어요.
-- 앱은 이 표를 읽기만 하고, 넣기는 트리거가, 되돌리기·영구 삭제는 아래 함수가 해요.
-- 사진 파일은 30일 뒤 정리할 때 앱이 지워요 (주인은 지운 여행의 사진 폴더를 볼 수 있고 지울 수 있어요).

create table public.trash (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('trip', 'event', 'expense', 'journal')),
  item_id     uuid not null,               -- 지워진 줄의 원래 id
  trip_id     uuid not null,               -- 속한 여행 (여행 자체면 item_id와 같아요)
  trip_title  text not null default '',
  title       text not null default '',    -- 목록에 보일 이름
  owner_id    uuid,                        -- 여행 주인 (여행 통째를 볼 수 있는 사람)
  payload     jsonb not null,              -- 되돌릴 때 쓰는 원래 내용
  deleted_by  uuid default auth.uid(),
  deleted_at  timestamptz not null default now()
);
create index trash_trip_idx on public.trash (trip_id);
create index trash_owner_idx on public.trash (owner_id) where kind = 'trip';
create index trash_item_idx on public.trash (item_id);

alter table public.trash enable row level security;
create policy "보기" on public.trash for select to authenticated using (
  (kind = 'trip' and owner_id = auth.uid())
  or (kind <> 'trip' and public.can_view(trip_id))
);
-- 넣기·고치기·지우기 정책은 일부러 만들지 않아요 (트리거와 함수만 할 수 있어요)
revoke insert, update, delete on public.trash from anon, authenticated;
grant select on public.trash to authenticated;

-- ---------- 지울 때 복사해 두기 ----------
-- 여행을 지우면 일정 등은 연쇄 삭제(cascade)돼요. 그때 하나하나 따로 휴지통에 넣지 않도록
-- 트리거 깊이(pg_trigger_depth)로 '직접 지운 것'만 넣어요.
-- 계정 삭제로 여행이 연쇄 삭제될 때도 보관하지 않아요 (계정 삭제는 정말 지우는 거예요).

create or replace function public.trash_trip()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 then return old; end if;
  insert into public.trash (kind, item_id, trip_id, trip_title, title, owner_id, payload)
  values ('trip', old.id, old.id, old.title, old.title, old.owner_id, jsonb_build_object(
    'trip',       to_jsonb(old),
    'stops',      coalesce((select jsonb_agg(to_jsonb(x)) from public.trip_stops x where x.trip_id = old.id), '[]'),
    'members',    coalesce((select jsonb_agg(to_jsonb(x)) from public.trip_members x where x.trip_id = old.id), '[]'),
    'categories', coalesce((select jsonb_agg(to_jsonb(x)) from public.event_categories x where x.trip_id = old.id), '[]'),
    'events',     coalesce((select jsonb_agg(to_jsonb(x)) from public.events x where x.trip_id = old.id), '[]'),
    'expenses',   coalesce((select jsonb_agg(to_jsonb(x)) from public.expenses x where x.trip_id = old.id), '[]'),
    'splits',     coalesce((select jsonb_agg(to_jsonb(s)) from public.expense_splits s
                              join public.expenses e on e.id = s.expense_id where e.trip_id = old.id), '[]'),
    'packing',    coalesce((select jsonb_agg(to_jsonb(x)) from public.packing_items x where x.trip_id = old.id), '[]'),
    'journal',    coalesce((select jsonb_agg(to_jsonb(x)) from public.journal_entries x where x.trip_id = old.id), '[]'),
    'photos',     coalesce((select jsonb_agg(to_jsonb(x)) from public.trip_photos x where x.trip_id = old.id), '[]'),
    'messages',   coalesce((select jsonb_agg(to_jsonb(x)) from public.trip_messages x where x.trip_id = old.id), '[]')
  ));
  return old;
end $$;

create or replace function public.trash_item()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  k text := case tg_table_name when 'events' then 'event' when 'expenses' then 'expense' else 'journal' end;
  ttl text;
  pl jsonb := jsonb_build_object('row', to_jsonb(old));
begin
  if pg_trigger_depth() > 1 then return old; end if;
  if k = 'expense' then
    pl := pl || jsonb_build_object('splits', coalesce(
      (select jsonb_agg(to_jsonb(s)) from public.expense_splits s where s.expense_id = old.id), '[]'));
  end if;
  ttl := case when k = 'journal'
              then left(coalesce(nullif(to_jsonb(old)->>'body', ''), to_jsonb(old)->>'day'), 60)
              else to_jsonb(old)->>'title' end;
  insert into public.trash (kind, item_id, trip_id, trip_title, title, owner_id, payload)
  select k, old.id, old.trip_id, coalesce(t.title, ''), coalesce(ttl, ''), t.owner_id, pl
  from public.trips t where t.id = old.trip_id;
  return old;
end $$;

create trigger trips_to_trash before delete on public.trips
  for each row execute function public.trash_trip();
create trigger events_to_trash before delete on public.events
  for each row when (not old.is_auto) execute function public.trash_item();
create trigger expenses_to_trash before delete on public.expenses
  for each row execute function public.trash_item();
create trigger journal_to_trash before delete on public.journal_entries
  for each row execute function public.trash_item();

-- ---------- 권한 확인 ----------
create or replace function public.trash_can_manage(r public.trash)
returns boolean language sql stable security definer set search_path = public as $$
  select case when r.kind = 'trip' then r.owner_id = auth.uid() else public.can_edit(r.trip_id) end
$$;

-- ---------- 되돌리기 ----------
create or replace function public.restore_trash(p_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  r public.trash;
  p jsonb;
  x public.trash;
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  select * into r from public.trash where id = p_id for update;
  if not found then raise exception '이미 되돌렸거나 휴지통에서 지워졌어요'; end if;
  if not public.trash_can_manage(r) then
    raise exception '%', case when r.kind = 'trip' then '여행 주인만 되돌릴 수 있어요'
                              else '이 여행을 편집할 수 있는 사람만 되돌릴 수 있어요' end;
  end if;
  p := r.payload;

  if r.kind = 'trip' then
    if exists (select 1 from public.trips where id = r.item_id) then raise exception '이미 있는 여행이에요'; end if;
    perform set_config('tn.public_link', '1', true);  -- 공개 링크 토큰도 원래대로
    insert into public.trips select * from jsonb_populate_record(null::public.trips, p->'trip');
    perform set_config('tn.public_link', '', true);
    delete from public.trip_members where trip_id = r.item_id;  -- 자동으로 들어간 주인 줄 대신 원래 멤버로
    insert into public.trip_members select * from jsonb_populate_recordset(null::public.trip_members, p->'members');
    insert into public.trip_stops select * from jsonb_populate_recordset(null::public.trip_stops, p->'stops');
    insert into public.event_categories select * from jsonb_populate_recordset(null::public.event_categories, p->'categories');
    insert into public.events select * from jsonb_populate_recordset(null::public.events, p->'events');
    insert into public.expenses select * from jsonb_populate_recordset(null::public.expenses, p->'expenses');
    insert into public.expense_splits select * from jsonb_populate_recordset(null::public.expense_splits, p->'splits');
    insert into public.packing_items select * from jsonb_populate_recordset(null::public.packing_items, p->'packing');
    insert into public.journal_entries select * from jsonb_populate_recordset(null::public.journal_entries, p->'journal');
    insert into public.trip_photos select * from jsonb_populate_recordset(null::public.trip_photos, p->'photos');
    insert into public.trip_messages select * from jsonb_populate_recordset(null::public.trip_messages, p->'messages');
  else
    if not exists (select 1 from public.trips where id = r.trip_id) then
      raise exception '여행이 지워져 있어요. 여행을 먼저 되돌려 주세요';
    end if;
    if r.kind = 'event' then
      insert into public.events select * from jsonb_populate_record(null::public.events, p->'row')
        on conflict (id) do nothing;
      -- 일정과 함께 지워진 연결 경비도 같이 되돌려요
      for x in select * from public.trash
               where kind = 'expense' and trip_id = r.trip_id
                 and payload->'row'->>'source' = 'ev:' || r.item_id::text
      loop
        insert into public.expenses select * from jsonb_populate_record(null::public.expenses, x.payload->'row')
          on conflict (id) do nothing;
        insert into public.expense_splits
          select s.* from jsonb_populate_recordset(null::public.expense_splits, x.payload->'splits') s
          where exists (select 1 from public.trip_members m where m.id = s.member_id)
          on conflict do nothing;
        delete from public.trash where id = x.id;
      end loop;
    elsif r.kind = 'expense' then
      insert into public.expenses select * from jsonb_populate_record(null::public.expenses, p->'row')
        on conflict (id) do nothing;
      insert into public.expense_splits
        select s.* from jsonb_populate_recordset(null::public.expense_splits, p->'splits') s
        where exists (select 1 from public.trip_members m where m.id = s.member_id)
        on conflict do nothing;
    else
      insert into public.journal_entries select * from jsonb_populate_record(null::public.journal_entries, p->'row')
        on conflict (id) do nothing;
    end if;
  end if;

  delete from public.trash where id = p_id;
  return r.trip_id;
end $$;

-- 방금 지운 것 되돌리기 (앱의 '되돌리기' 알림): 원래 id로 찾아요
create or replace function public.restore_deleted(p_kind text, p_item uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from public.trash where kind = p_kind and item_id = p_item
  order by deleted_at desc limit 1;
  if v is null then return null; end if;
  return public.restore_trash(v);
end $$;

-- ---------- 영구 삭제 ----------
create or replace function public.delete_trash(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r public.trash;
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  select * into r from public.trash where id = p_id;
  if not found then return; end if;
  if not public.trash_can_manage(r) then raise exception '지울 권한이 없어요'; end if;
  delete from public.trash where id = p_id;
  if r.kind = 'trip' then
    -- 그 여행 안에서 따로 지웠던 항목들도 함께 정리해요
    delete from public.trash where kind <> 'trip' and trip_id = r.item_id;
  end if;
end $$;

-- 30일 지난 것 (앱이 로그인할 때 사진 파일을 지운 뒤 delete_trash로 정리해요)
create or replace function public.trash_expired()
returns table (id uuid, kind text, trip_id uuid, photo_path text)
language sql stable security definer set search_path = public as $$
  select t.id, t.kind, t.trip_id, t.payload->'row'->>'photo_path'
  from public.trash t
  where t.deleted_at < now() - interval '30 days' and public.trash_can_manage(t)
$$;

revoke all on function public.restore_trash(uuid), public.restore_deleted(text, uuid),
  public.delete_trash(uuid), public.trash_expired(), public.trash_can_manage(public.trash),
  public.trash_trip(), public.trash_item() from public, anon;
grant execute on function public.restore_trash(uuid), public.restore_deleted(text, uuid),
  public.delete_trash(uuid), public.trash_expired() to authenticated;

-- ---------- 사진 파일: 지운 여행의 주인은 그 폴더를 보고 지울 수 있어요 (30일 뒤 정리용) ----------
create or replace function public.trashed_trip_owner(p_trip uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.trash
                 where kind = 'trip' and item_id = p_trip and owner_id = auth.uid())
$$;
revoke all on function public.trashed_trip_owner(uuid) from public, anon;
grant execute on function public.trashed_trip_owner(uuid) to authenticated;

create policy "지운 여행 사진 보기" on storage.objects for select to authenticated
  using (bucket_id = 'trip-photos' and public.trashed_trip_owner(public.photo_trip_id(name)));
create policy "지운 여행 사진 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-photos' and public.trashed_trip_owner(public.photo_trip_id(name)));

-- ---------- 계정을 지우면 내 여행의 휴지통도 지워요 ----------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception '로그인이 필요해요'; end if;
  update public.trip_members
     set user_id = null, email = null
   where user_id = v and role <> 'owner';
  delete from public.trash where owner_id = v;
  delete from auth.users where id = v;
end $$;
