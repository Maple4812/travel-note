-- =====================================================================
-- 실시간 반영 (Supabase Realtime)
--
-- 여행 관련 표를 Realtime 발행 목록(supabase_realtime)에 넣어요.
-- 그러면 누가 일정·경비 등을 고칠 때 함께 쓰는 친구의 앱이 바로 알림을 받고 다시 불러와요.
--
-- 누가 어떤 알림을 받나요?
--   추가·수정 알림은 표의 권한 규칙(RLS)을 그대로 거쳐서, 그 여행의 멤버에게만 가요.
--   삭제 알림은 Realtime이 권한 규칙을 적용할 수 없어서 구독한 사람 모두에게 가지만,
--   지워진 행의 id만 담겨 있어요(내용은 없어요). 앱은 알림을 받으면 서버에서 다시 불러올 뿐이에요.
-- =====================================================================

alter publication supabase_realtime add table
  public.trips,
  public.trip_stops,
  public.trip_members,
  public.events,
  public.event_categories,
  public.expenses,
  public.expense_splits,
  public.packing_items,
  public.journal_entries,
  public.trip_photos;
