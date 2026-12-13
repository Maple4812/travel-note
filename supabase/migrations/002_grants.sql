-- =====================================================================
-- 002. 로그인한 사용자(authenticated)가 표를 읽고 쓸 수 있게 허락하기
--
-- 왜 필요한가요?
--   2026년 5월 30일 이후 새로 만든 Supabase 프로젝트는 public 스키마의 표를
--   앱(supabase-js)에 자동으로 열어 주지 않아요. GRANT를 직접 해 줘야 해요.
--   GRANT가 없으면 앱에서 "permission denied for table trips" 오류가 나요.
--
-- 안전한가요?
--   GRANT는 "표에 손댈 수 있는 자격"이고, 실제로 어떤 행을 볼 수 있는지는
--   schema.sql의 RLS 정책(여행 멤버만 보기 등)이 그대로 막아 줘요.
--   로그인하지 않은 사용자(anon)에게는 아무것도 열지 않아요.
--
-- 사용법: Supabase → SQL Editor → 이 파일 전체를 붙여 넣고 Run (여러 번 실행해도 괜찮아요)
-- =====================================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.trips,
  public.trip_members,
  public.trip_stops,
  public.event_categories,
  public.events,
  public.expenses,
  public.expense_splits,
  public.packing_items,
  public.journal_entries,
  public.trip_photos
to authenticated;

-- RLS 정책 안에서 쓰는 도우미 함수와 앱에서 부르는 함수
grant execute on function
  public.trip_role(uuid),
  public.can_view(uuid),
  public.can_edit(uuid),
  public.shares_trip(uuid),
  public.accept_invite(uuid),
  public.join_by_link(text)
to authenticated;

-- 확인용: 아래 결과에 표 11개가 authenticated와 함께 나오면 성공이에요
select table_name, string_agg(privilege_type, ', ' order by privilege_type) as 권한
from information_schema.role_table_grants
where grantee = 'authenticated' and table_schema = 'public'
group by table_name
order by table_name;
