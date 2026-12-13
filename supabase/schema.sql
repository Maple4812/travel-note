-- =====================================================================
-- 여행 노트 — Supabase 데이터베이스 설계 (1차)
--
-- 사용법: Supabase 대시보드 → SQL Editor → 이 파일 전체를 붙여 넣고 Run.
-- 처음 한 번만 실행하는 파일이에요. 나중에 바꿀 때는 새 파일(마이그레이션)을 만들어요.
--
-- 설계 원칙
--   1) 여러 사람이 함께 보고 고치는 것(일정, 경비, 준비물, 기록)은 각각 표로 나눠요.
--   2) 아직 자주 바뀌는 설정(항공권 검색 조건, 숙소 예약 기록 등)은 우선 jsonb 칸에 통째로 넣어요.
--      화면이 안정되면 그때 표로 쪼개도 늦지 않아요.
--   3) 모든 표에 행 단위 보안(RLS)을 켜서, 그 여행의 멤버만 데이터를 볼 수 있게 해요.
--   4) 여권 사본 같은 '여행 문서'는 서버에 올리지 않아요. 지금처럼 기기에만 저장해요.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 0. 공통 준비
-- ---------------------------------------------------------------------

-- 고칠 때마다 updated_at을 자동으로 바꿔 주는 함수
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;


-- ---------------------------------------------------------------------
-- 1. 사용자 프로필
--    로그인 정보(auth.users)는 Supabase가 관리하고, 앱에서 보여 줄 이름·설정만 여기에 둬요.
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default '',
  email       text,
  avatar_url  text,
  settings    jsonb not null default '{}'::jsonb,   -- 화면 모드, 대시보드 카드 순서 등
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- 새로 가입하면 프로필을 자동으로 만들어요 (카카오·구글 이름을 가져와요)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email,''), '@', 1)),
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- 2. 여행
-- ---------------------------------------------------------------------
create table public.trips (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references public.profiles(id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 100),
  start_date      date not null,
  end_date        date not null,
  status          text not null default 'plan' check (status in ('plan','done')),
  keep_planning   boolean not null default false,       -- 날짜가 지나도 계획 중으로 두기
  -- 공유 설정 (구글 문서처럼)
  general_access  text not null default 'restricted' check (general_access in ('restricted','link')),
  link_role       text not null default 'viewer' check (link_role in ('viewer','editor')),
  link_token      text unique default replace(gen_random_uuid()::text, '-', ''),
  -- 경비·기록
  budget_per_person bigint not null default 0 check (budget_per_person >= 0),  -- 원 단위
  rating          smallint check (rating between 0 and 5),
  memo            text not null default '',
  cover_mode      text not null default 'auto' check (cover_mode in ('auto','pick','default')),
  cover_path      text,                                  -- Storage에 올린 대표 사진 경로
  -- 아직 자주 바뀌는 설정은 통째로 (나중에 표로 쪼갤 수 있어요)
  flight_prefs    jsonb not null default '{}'::jsonb,    -- 출발·도착 공항, 인원 등 (앱의 fp)
  flight_booking  jsonb not null default '{}'::jsonb,    -- 예약한 항공편 기록 (fbook)
  hotel_prefs     jsonb not null default '{}'::jsonb,    -- 객실·인원, 날마다 숙소 다름 (hp)
  hotel_booking   jsonb not null default '{}'::jsonb,    -- 도시·구간별 숙소 기록 (hbook)
  hotel_switch    jsonb not null default '{}'::jsonb,    -- 숙소를 옮기는 날 (hsw)
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (end_date >= start_date)
);
create index trips_owner_idx on public.trips(owner_id);
create trigger trips_touch before update on public.trips
  for each row execute function public.touch_updated_at();


-- ---------------------------------------------------------------------
-- 3. 여행 멤버 (초대 포함)
--    가입 전 친구도 이메일로 초대할 수 있게 user_id는 비어 있을 수 있어요.
-- ---------------------------------------------------------------------
create table public.trip_members (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  user_id     uuid references public.profiles(id) on delete set null,
  email       text,
  display_name text not null default '',          -- 경비에 표시할 이름 (예: 민지)
  role        text not null default 'editor' check (role in ('owner','editor','viewer')),
  status      text not null default 'pending' check (status in ('pending','accepted')),
  invited_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (trip_id, user_id),
  unique (trip_id, email)
);
create index trip_members_user_idx on public.trip_members(user_id);

-- 여행을 만들면 만든 사람을 owner 멤버로 자동 등록
create or replace function public.add_owner_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.trip_members (trip_id, user_id, email, display_name, role, status)
  select new.id, p.id, p.email, p.name, 'owner', 'accepted'
  from public.profiles p where p.id = new.owner_id;
  return new;
end $$;

create trigger trips_add_owner
  after insert on public.trips
  for each row execute function public.add_owner_member();


-- ---------------------------------------------------------------------
-- 4. 여행지 (날짜별 도시)
-- ---------------------------------------------------------------------
create table public.trip_stops (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  position      smallint not null,               -- 방문 순서
  country_code  char(2) not null,                -- 예: JP
  city          text not null,                   -- 예: 도쿄
  date_from     date not null,
  date_to       date not null,
  check (date_to >= date_from),
  unique (trip_id, position)
);
create index trip_stops_trip_idx on public.trip_stops(trip_id);


-- ---------------------------------------------------------------------
-- 5. 일정 분류 (기본 분류 외에 사용자가 만든 것만)
--    기본 분류(항공·이동·숙소·식사·관광·쇼핑·휴식·기타)는 앱 코드에 있어요.
-- ---------------------------------------------------------------------
create table public.event_categories (
  id        uuid primary key default gen_random_uuid(),
  trip_id   uuid not null references public.trips(id) on delete cascade,
  key       text not null,                       -- 일정에서 가리키는 이름표
  name      text not null,
  color     text not null default '#16808f',
  unique (trip_id, key)
);


-- ---------------------------------------------------------------------
-- 6. 일정
--    시간은 그 도시의 현지 시간 그대로 저장해요 (앱과 같은 방식).
-- ---------------------------------------------------------------------
create table public.events (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  day           date not null,
  start_time    time not null,
  end_time      time not null,                   -- 자정까지는 23:59
  title         text not null check (char_length(title) between 1 and 200),
  category      text not null default 'see',
  location      text not null default '',
  arrival_location text,                         -- 비행 일정의 도착 공항
  memo          text not null default '',
  link          text,
  spot_key      text,                            -- 추천 장소에서 넣었을 때 (예: 도쿄#0)
  is_auto       boolean not null default false,  -- 항공권·숙소 기록으로 자동 생긴 일정
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (end_time > start_time)
);
create index events_trip_day_idx on public.events(trip_id, day, start_time);
create trigger events_touch before update on public.events
  for each row execute function public.touch_updated_at();


-- ---------------------------------------------------------------------
-- 7. 경비와 N빵
-- ---------------------------------------------------------------------
create table public.expenses (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  title         text not null,
  amount        numeric(14,2) not null check (amount >= 0),
  currency      char(3) not null default 'KRW',
  payer_id      uuid references public.trip_members(id) on delete set null,  -- 낸 사람
  category      text not null default '기타',
  paid_on       date,                            -- 비어 있으면 '사전 결제'
  method        text check (method in ('card','cash')),
  settled       boolean not null default false,  -- 이 항목 정산 완료
  source        text,                            -- 자동 생성 출처 (flight, hotel0 …)
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (trip_id, source)
);
create index expenses_trip_idx on public.expenses(trip_id);
create trigger expenses_touch before update on public.expenses
  for each row execute function public.touch_updated_at();

-- 누구누구 나눠 내는지 (항목별 N빵)
create table public.expense_splits (
  expense_id  uuid not null references public.expenses(id) on delete cascade,
  member_id   uuid not null references public.trip_members(id) on delete cascade,
  primary key (expense_id, member_id)
);


-- ---------------------------------------------------------------------
-- 8. 준비물
-- ---------------------------------------------------------------------
create table public.packing_items (
  id        uuid primary key default gen_random_uuid(),
  trip_id   uuid not null references public.trips(id) on delete cascade,
  position  integer not null default 0,
  label     text not null,
  checked   boolean not null default false
);
create index packing_items_trip_idx on public.packing_items(trip_id, position);


-- ---------------------------------------------------------------------
-- 9. 여행 기록 (일기 + 사진)
-- ---------------------------------------------------------------------
create table public.journal_entries (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  author_id   uuid references public.profiles(id) on delete set null,
  day         date not null,
  at_time     time,                              -- '시간 없이'면 비워 둬요
  body        text not null default '',
  photo_path  text,                              -- Storage 경로
  created_at  timestamptz not null default now()
);
create index journal_entries_trip_idx on public.journal_entries(trip_id, day);

create table public.trip_photos (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  path        text not null,                     -- Storage 경로
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index trip_photos_trip_idx on public.trip_photos(trip_id);


-- =====================================================================
-- 10. 권한 (RLS: Row Level Security)
--     "이 사람이 이 여행의 멤버인가? 어떤 역할인가?"를 데이터베이스가 직접 검사해요.
--     앱 코드에서 실수로 빠뜨려도 남의 여행은 절대 안 보여요.
-- =====================================================================

-- 내 역할을 알려 주는 도우미 함수 (owner > editor > viewer)
create or replace function public.trip_role(p_trip uuid)
returns text language sql stable security definer set search_path = public as $$
  select role from public.trip_members
  where trip_id = p_trip and user_id = auth.uid() and status = 'accepted'
  limit 1
$$;

create or replace function public.can_view(p_trip uuid)
returns boolean language sql stable as $$
  select public.trip_role(p_trip) is not null
$$;

create or replace function public.can_edit(p_trip uuid)
returns boolean language sql stable as $$
  select public.trip_role(p_trip) in ('owner','editor')
$$;

alter table public.profiles         enable row level security;
alter table public.trips            enable row level security;
alter table public.trip_members     enable row level security;
alter table public.trip_stops       enable row level security;
alter table public.event_categories enable row level security;
alter table public.events           enable row level security;
alter table public.expenses         enable row level security;
alter table public.expense_splits   enable row level security;
alter table public.packing_items    enable row level security;
alter table public.journal_entries  enable row level security;
alter table public.trip_photos      enable row level security;

-- 프로필: 나와, 나와 같은 여행에 있는 사람만 볼 수 있어요. 고치는 건 내 것만.
create or replace function public.shares_trip(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.trip_members a
    join public.trip_members b on a.trip_id = b.trip_id
    where a.user_id = auth.uid() and a.status = 'accepted' and b.user_id = p_user
  )
$$;
create policy "프로필 보기" on public.profiles for select using (id = auth.uid() or public.shares_trip(id));
create policy "내 프로필 고치기" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- 여행
create policy "여행 보기"   on public.trips for select using (owner_id = auth.uid() or public.can_view(id));
create policy "여행 만들기" on public.trips for insert with check (owner_id = auth.uid());
create policy "여행 고치기" on public.trips for update using (public.can_edit(id)) with check (public.can_edit(id));
create policy "여행 지우기" on public.trips for delete using (owner_id = auth.uid());

-- 멤버: 멤버끼리 서로 보이고, 초대·역할 변경은 owner만. 내게 온 초대는 나도 볼 수 있어요.
create policy "멤버 보기" on public.trip_members for select using (
  public.can_view(trip_id)
  or user_id = auth.uid()
  or lower(email) = lower(auth.jwt()->>'email')
);
create policy "멤버 초대" on public.trip_members for insert with check (public.trip_role(trip_id) = 'owner');
create policy "멤버 고치기" on public.trip_members for update using (public.trip_role(trip_id) = 'owner');
create policy "멤버 빼기" on public.trip_members for delete using (
  (public.trip_role(trip_id) = 'owner' and role <> 'owner') or user_id = auth.uid()   -- 스스로 나가기도 가능
);

-- 여행 안의 데이터: 멤버는 보기, 편집자 이상은 쓰기
do $$
declare tbl text;
begin
  foreach tbl in array array['trip_stops','event_categories','events','expenses','packing_items','journal_entries','trip_photos'] loop
    execute format('create policy "보기" on public.%I for select using (public.can_view(trip_id))', tbl);
    execute format('create policy "추가" on public.%I for insert with check (public.can_edit(trip_id))', tbl);
    execute format('create policy "고치기" on public.%I for update using (public.can_edit(trip_id)) with check (public.can_edit(trip_id))', tbl);
    execute format('create policy "지우기" on public.%I for delete using (public.can_edit(trip_id))', tbl);
  end loop;
end $$;

-- N빵 표는 경비를 거쳐서 여행을 찾아요
create policy "보기" on public.expense_splits for select using (
  exists (select 1 from public.expenses e where e.id = expense_id and public.can_view(e.trip_id)));
create policy "추가" on public.expense_splits for insert with check (
  exists (select 1 from public.expenses e where e.id = expense_id and public.can_edit(e.trip_id)));
create policy "지우기" on public.expense_splits for delete using (
  exists (select 1 from public.expenses e where e.id = expense_id and public.can_edit(e.trip_id)));


-- =====================================================================
-- 11. 초대 수락 · 링크로 참여 (앱에서 supabase.rpc('함수이름')으로 불러요)
-- =====================================================================

-- 나에게 온 초대 수락
create or replace function public.accept_invite(p_member uuid)
returns void language plpgsql security definer set search_path = public as $$
declare my_email text;
begin
  select email into my_email from public.profiles where id = auth.uid();
  update public.trip_members
     set user_id = auth.uid(), status = 'accepted'
   where id = p_member and status = 'pending'
     and (user_id = auth.uid() or lower(email) = lower(my_email));
  if not found then raise exception '수락할 수 있는 초대가 없어요'; end if;
end $$;

-- 공유 링크로 참여 (일반 액세스가 '링크가 있는 모든 사용자'일 때만)
create or replace function public.join_by_link(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare t record; me record;
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  select id, link_role into t from public.trips where link_token = p_token and general_access = 'link';
  if not found then raise exception '링크가 만료됐거나 공유가 꺼져 있어요'; end if;
  select id, email, name into me from public.profiles where id = auth.uid();
  insert into public.trip_members (trip_id, user_id, email, display_name, role, status)
  values (t.id, me.id, me.email, me.name, t.link_role, 'accepted')
  on conflict (trip_id, user_id) do nothing;
  return t.id;
end $$;

-- 로그인한 사용자만 이 함수들을 부를 수 있게
revoke all on function public.accept_invite(uuid) from public;
revoke all on function public.join_by_link(text) from public;
grant execute on function public.accept_invite(uuid) to authenticated;
grant execute on function public.join_by_link(text) to authenticated;


-- =====================================================================
-- 12. 앱에서 표를 쓸 수 있게 허락 (GRANT)
--     2026년 5월 30일 이후 만든 프로젝트는 표를 앱에 자동으로 열어 주지 않아요.
--     실제로 어떤 행을 볼 수 있는지는 위의 RLS 정책이 막아 줘요.
-- =====================================================================
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.trips, public.trip_members, public.trip_stops,
  public.event_categories, public.events, public.expenses, public.expense_splits,
  public.packing_items, public.journal_entries, public.trip_photos
to authenticated;
grant execute on function
  public.trip_role(uuid), public.can_view(uuid), public.can_edit(uuid), public.shares_trip(uuid)
to authenticated;
