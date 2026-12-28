-- 보안 점검 반영 + 계정 삭제
--
-- 1) 여행 주인 바꾸기 막기
--    지금은 편집자도 trips 행을 고칠 수 있어서, API로 owner_id를 자기 자신으로 바꾼 뒤 여행을 지울 수 있었어요.
--    앱 사용자(authenticated) 요청으로는 owner_id가 바뀌지 않게 해요.
-- 2) 멤버 표 보호
--    주인은 멤버 행을 추가·수정할 수 있는데, 그때 user_id(계정 연결)를 남의 계정으로 채우면
--    그 사람이 동의하지 않았는데도 여행에 들어간 것처럼 되고, 그 사람의 프로필(이름·이메일)을 볼 수 있었어요.
--    계정 연결(user_id)은 초대 수락·링크 참여 함수만 할 수 있게 하고, 앱 요청으로는 주인 역할을 만들거나 바꿀 수 없게 해요.
-- 3) 계정 삭제 함수 delete_my_account()
--    내 계정을 지우면 프로필 → 내가 만든 여행(일정·경비·기록·채팅 등)이 함께 지워져요(외래 키 cascade).
--    남의 여행에 남은 내 멤버 행은 이메일과 계정 연결을 지우고 이름만 남겨요(그 여행의 경비 기록 때문이에요).
--    사진 파일은 앱이 이 함수를 부르기 전에 저장소에서 먼저 지워요.

-- 1) 여행 주인 바꾸기 막기
create or replace function public.guard_trip_owner()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and new.owner_id is distinct from old.owner_id then
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;

drop trigger if exists trips_guard_owner on public.trips;
create trigger trips_guard_owner before update on public.trips
  for each row execute function public.guard_trip_owner();

-- 2) 멤버 표 보호 (보안 정의자 함수·트리거 안에서는 current_user가 함수 주인이라 이 검사를 건너뛰어요)
create or replace function public.guard_trip_member()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.user_id is not null then
      raise exception '계정 연결은 초대 수락이나 링크 참여로만 할 수 있어요';
    end if;
    if new.role = 'owner' then
      raise exception '여행 주인은 추가할 수 없어요';
    end if;
  else
    if new.trip_id is distinct from old.trip_id or new.user_id is distinct from old.user_id then
      raise exception '멤버의 여행이나 계정 연결은 바꿀 수 없어요';
    end if;
    if (new.role = 'owner') is distinct from (old.role = 'owner') then
      raise exception '여행 주인 역할은 바꿀 수 없어요';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trip_members_guard on public.trip_members;
create trigger trip_members_guard before insert or update on public.trip_members
  for each row execute function public.guard_trip_member();

-- 3) 계정 삭제
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception '로그인이 필요해요'; end if;
  update public.trip_members
     set user_id = null, email = null
   where user_id = v and role <> 'owner';
  delete from auth.users where id = v;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
revoke all on function public.guard_trip_owner() from public, anon, authenticated;
revoke all on function public.guard_trip_member() from public, anon, authenticated;
