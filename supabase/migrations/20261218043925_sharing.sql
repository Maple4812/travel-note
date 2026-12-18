-- =====================================================================
-- 진짜 초대 · 공유
--
-- 1) 받은 초대 목록(my_invites): 내 이메일로 온 초대와 여행 제목·초대한 사람을 보여 줘요.
-- 2) 초대 수락(accept_invite): ⚠️ 보안 수정
--    예전에는 사용자가 직접 고칠 수 있는 프로필 이메일로 확인해서, 남의 초대를 가로챌 수 있었어요.
--    이제 로그인 서비스(Google 등)가 확인한 이메일(auth.jwt)만 써요.
--    이름만 있던 동행(경비용)에게 이메일을 붙여 초대한 경우도 수락할 수 있어서,
--    그 사람의 경비·N빵 기록이 그대로 이어져요.
-- 3) 초대 거절(decline_invite): 새 초대는 지우고, 동행에게 붙인 초대는 이메일만 떼요(경비 기록 보존).
-- 4) 링크로 참여(join_by_link): 확인된 이메일로 이미 초대받았으면 그 자리를 이어받고, 아니면 새로 들어가요.
-- =====================================================================

-- 1) 받은 초대
create or replace function public.my_invites()
returns table (member_id uuid, trip_id uuid, title text, start_date date, end_date date, role text, inviter text)
language sql stable security definer set search_path = public as $$
  select m.id, t.id, t.title, t.start_date, t.end_date, m.role, coalesce(nullif(p.name, ''), '친구')
  from public.trip_members m
  join public.trips t on t.id = m.trip_id
  left join public.profiles p on p.id = t.owner_id
  where m.user_id is null
    and m.email is not null
    and coalesce(auth.jwt()->>'email', '') <> ''
    and lower(m.email) = lower(auth.jwt()->>'email')
    and not exists (select 1 from public.trip_members x where x.trip_id = m.trip_id and x.user_id = auth.uid())
  order by t.start_date
$$;

-- 2) 초대 수락 (돌려주는 값이 바뀌어서 지우고 다시 만들어요)
drop function if exists public.accept_invite(uuid);
create function public.accept_invite(p_member uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(coalesce(auth.jwt()->>'email', ''));
  v_name  text;
  v_trip  uuid;
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  if v_email = '' then raise exception '이메일이 확인된 계정으로 로그인해 주세요'; end if;
  select name into v_name from public.profiles where id = auth.uid();
  update public.trip_members m
     set user_id = auth.uid(),
         status = 'accepted',
         display_name = case when coalesce(m.display_name, '') = '' then coalesce(v_name, '') else m.display_name end
   where m.id = p_member
     and m.user_id is null
     and lower(m.email) = v_email
     and not exists (select 1 from public.trip_members x where x.trip_id = m.trip_id and x.user_id = auth.uid())
  returning m.trip_id into v_trip;
  if v_trip is null then raise exception '수락할 수 있는 초대가 없어요'; end if;
  return v_trip;
end $$;

-- 3) 초대 거절
create or replace function public.decline_invite(p_member uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text := lower(coalesce(auth.jwt()->>'email', ''));
begin
  if auth.uid() is null or v_email = '' then raise exception '로그인이 필요해요'; end if;
  -- 새로 보낸 초대(대기 중)는 지우고
  delete from public.trip_members
   where id = p_member and user_id is null and status = 'pending' and lower(email) = v_email;
  if found then return; end if;
  -- 이름만 있던 동행에게 붙인 초대는 이메일만 떼요 (경비·N빵 기록은 그대로)
  update public.trip_members set email = null
   where id = p_member and user_id is null and lower(email) = v_email;
end $$;

-- 4) 링크로 참여
create or replace function public.join_by_link(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_trip  uuid;
  v_role  text;
  v_email text := lower(coalesce(auth.jwt()->>'email', ''));
  v_name  text;
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  select id, link_role into v_trip, v_role from public.trips where link_token = p_token and general_access = 'link';
  if v_trip is null then raise exception '링크가 만료됐거나 공유가 꺼져 있어요'; end if;
  if exists (select 1 from public.trip_members where trip_id = v_trip and user_id = auth.uid()) then return v_trip; end if;
  select name into v_name from public.profiles where id = auth.uid();
  -- 이미 이 이메일로 초대받은 자리가 있으면 이어받아요
  if v_email <> '' then
    update public.trip_members m
       set user_id = auth.uid(), status = 'accepted',
           display_name = case when coalesce(m.display_name, '') = '' then coalesce(v_name, '') else m.display_name end
     where m.trip_id = v_trip and m.user_id is null and lower(m.email) = v_email;
    if found then return v_trip; end if;
  end if;
  insert into public.trip_members (trip_id, user_id, email, display_name, role, status)
  values (v_trip, auth.uid(), nullif(v_email, ''), coalesce(v_name, ''), v_role, 'accepted');
  return v_trip;
end $$;

-- 로그인한 사용자만 부를 수 있게
revoke execute on function public.my_invites(), public.accept_invite(uuid), public.decline_invite(uuid), public.join_by_link(text) from public, anon;
grant execute on function public.my_invites(), public.accept_invite(uuid), public.decline_invite(uuid), public.join_by_link(text) to authenticated;
