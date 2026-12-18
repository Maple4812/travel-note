-- =====================================================================
-- 로그인 없이 보는 공개 보기 페이지 (view.html?p=토큰)
--
-- 1) trips.public_token: 공개 링크의 열쇠. 비어 있으면(null) 공개 꺼짐.
--    초대 링크(link_token)와는 따로예요. 공개 링크로는 여행에 '참여'할 수 없고 보기만 해요.
-- 2) set_public_link(여행, 켜기/끄기): 여행 주인(owner)만 켜고 끌 수 있어요.
--    끄면 토큰이 지워져서 예전에 보낸 링크는 바로 안 열려요. 다시 켜면 새 링크가 생겨요.
--    편집자가 표를 직접 고쳐서 공개를 켜는 일은 트리거가 막아요.
-- 3) public_trip(토큰): 공개해도 되는 것만 돌려줘요.
--    보여 주는 것: 제목·날짜·도시 경로·별점·한 줄 메모·일정(제목·시간·장소·분류)·일기·사진·주인 이름
--    보여 주지 않는 것: 일정 메모와 링크, 경비, 동행 목록·이메일, 준비물, 항공권·숙소 예약 정보
-- 4) 사진: 공개 중인 여행의 사진만 로그인 없이 받을 수 있어요(링크로 받은 사진 경로가 있어야 해요).
-- =====================================================================

-- 1) 공개 토큰
alter table public.trips add column if not exists public_token text unique;

-- 2) 공개 켜기/끄기는 이 함수로만
create or replace function public.guard_public_token()
returns trigger language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('tn.public_link', true), '') = '1' then return new; end if;
  if tg_op = 'INSERT' then
    new.public_token := null;
  elsif new.public_token is distinct from old.public_token then
    new.public_token := old.public_token;   -- 직접 고친 건 조용히 무시해요
  end if;
  return new;
end $$;

drop trigger if exists trips_guard_public_token on public.trips;
create trigger trips_guard_public_token
  before insert or update on public.trips
  for each row execute function public.guard_public_token();

create or replace function public.set_public_link(p_trip uuid, p_on boolean)
returns text language plpgsql security definer set search_path = public as $$
declare v_tok text;
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  if public.trip_role(p_trip) is distinct from 'owner' then
    raise exception '여행을 만든 사람만 공개 링크를 켜고 끌 수 있어요';
  end if;
  perform set_config('tn.public_link', '1', true);
  if p_on then
    update public.trips
       set public_token = coalesce(public_token, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
     where id = p_trip
    returning public_token into v_tok;
  else
    update public.trips set public_token = null where id = p_trip;
    v_tok := null;
  end if;
  perform set_config('tn.public_link', '', true);
  return v_tok;
end $$;

-- 3) 공개 보기 데이터
create or replace function public.public_trip(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'title', t.title,
    'start', t.start_date,
    'end', t.end_date,
    'status', t.status,
    'rating', coalesce(t.rating, 0),
    'memo', t.memo,
    'owner', coalesce(nullif(p.name, ''), '여행자'),
    'cover', case when t.cover_path is not null then t.id::text || '/' || t.cover_path end,
    'stops', coalesce((select jsonb_agg(jsonb_build_object('co', s.country_code, 'c', s.city, 'from', s.date_from, 'to', s.date_to) order by s.position)
                       from public.trip_stops s where s.trip_id = t.id), '[]'::jsonb),
    'cats', coalesce((select jsonb_agg(jsonb_build_object('k', c.key, 'n', c.name, 'c', c.color))
                      from public.event_categories c where c.trip_id = t.id), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(jsonb_build_object('d', e.day, 's', to_char(e.start_time, 'HH24:MI'), 'e', to_char(e.end_time, 'HH24:MI'),
                                                            'x', e.title, 'cat', e.category, 'loc', e.location) order by e.day, e.start_time)
                        from public.events e where e.trip_id = t.id), '[]'::jsonb),
    'journal', coalesce((select jsonb_agg(jsonb_build_object('d', j.day, 'tm', to_char(j.at_time, 'HH24:MI'), 'text', j.body,
                                                             'pic', case when j.photo_path is not null then t.id::text || '/' || j.photo_path end)
                                          order by j.day, j.at_time nulls first, j.created_at)
                         from public.journal_entries j where j.trip_id = t.id), '[]'::jsonb),
    'photos', coalesce((select jsonb_agg(t.id::text || '/' || ph.path order by ph.position, ph.created_at)
                        from public.trip_photos ph where ph.trip_id = t.id), '[]'::jsonb)
  )
  from public.trips t
  left join public.profiles p on p.id = t.owner_id
  where p_token is not null and length(p_token) >= 32 and t.public_token = p_token
$$;

-- 공개 중인 여행인지 (사진 권한 규칙용)
create or replace function public.is_public_trip(p_trip uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.trips where id = p_trip and public_token is not null)
$$;

revoke execute on function public.set_public_link(uuid, boolean) from public, anon;
grant execute on function public.set_public_link(uuid, boolean) to authenticated;
revoke execute on function public.public_trip(text), public.is_public_trip(uuid) from public;
grant execute on function public.public_trip(text), public.is_public_trip(uuid) to anon, authenticated;
revoke execute on function public.guard_public_token() from public, anon, authenticated;
grant execute on function public.photo_trip_id(text) to anon;

-- 4) 공개 중인 여행의 사진은 로그인 없이도 받을 수 있게
create policy "공개 여행 사진 보기" on storage.objects for select to anon, authenticated
  using (bucket_id = 'trip-photos' and public.is_public_trip(public.photo_trip_id(name)));
