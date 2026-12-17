-- =====================================================================
-- 보안 다듬기 (Supabase 보안 점검 결과 반영)
--
-- 1) 로그인하지 않은 사용자(anon)의 표 접근 자격을 거둬요.
--    지금도 RLS 정책 때문에 아무것도 볼 수 없지만, 한 겹 더 막아 두는 거예요.
-- 2) 함수가 엉뚱한 스키마의 같은 이름 객체를 쓰지 않도록 search_path를 고정해요.
-- 3) 트리거 전용 함수(가입 시 프로필 만들기, 여행 만든 사람 등록)는
--    앱에서 직접 부를 수 없게 해요. 트리거는 그대로 동작해요.
-- 4) 권한 확인용 함수와 초대·링크 함수는 로그인한 사용자만 부를 수 있게 해요.
-- =====================================================================

-- 1) anon의 표 접근 자격 거두기
revoke all on
  public.profiles, public.trips, public.trip_members, public.trip_stops,
  public.event_categories, public.events, public.expenses, public.expense_splits,
  public.packing_items, public.journal_entries, public.trip_photos
from anon;

-- 2) search_path 고정
alter function public.touch_updated_at() set search_path = public;
alter function public.can_view(uuid)     set search_path = public;
alter function public.can_edit(uuid)     set search_path = public;

-- 3) 트리거 전용 함수는 아무도 직접 부를 수 없게
revoke execute on function public.handle_new_user()  from public, anon, authenticated;
revoke execute on function public.add_owner_member() from public, anon, authenticated;

-- 4) 나머지 함수는 로그인한 사용자만
revoke execute on function
  public.trip_role(uuid), public.shares_trip(uuid), public.can_view(uuid), public.can_edit(uuid),
  public.accept_invite(uuid), public.join_by_link(text)
from public, anon;
grant execute on function
  public.trip_role(uuid), public.shares_trip(uuid), public.can_view(uuid), public.can_edit(uuid),
  public.accept_invite(uuid), public.join_by_link(text)
to authenticated;
