-- =====================================================================
-- 여행 채팅·노트 (오른쪽 아래 버튼)
--
-- 혼자 쓰는 여행에서는 노트, 동행이 생기면 같은 창이 채팅이 돼요.
-- 혼자 적어 둔 노트도 같은 표에 있어서, 동행이 들어오면 채팅 위쪽에 그대로 보여요.
--
-- - 보기: 그 여행을 볼 수 있는 사람(주인·편집자·뷰어) 모두
-- - 쓰기: 그 여행을 볼 수 있는 사람 모두 (뷰어도 채팅은 할 수 있어요), 쓴 사람은 반드시 나
-- - 지우기: 내가 쓴 것만
-- - 고치기: 없어요 (지우고 다시 써요)
-- - card: 일정·경비를 채팅에 공유할 때의 정보 {t:'ev'|'exp', sid, title, sub, d}
-- =====================================================================

create table public.trip_messages (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  author_id   uuid references public.profiles(id) on delete set null default auth.uid(),
  body        text not null default '' check (char_length(body) <= 4000),
  card        jsonb check (card is null or (jsonb_typeof(card) = 'object' and pg_column_size(card) <= 4000)),
  created_at  timestamptz not null default now() check (created_at <= now() + interval '10 minutes'),
  check (char_length(body) > 0 or card is not null)
);
create index trip_messages_trip_idx on public.trip_messages (trip_id, created_at);
create index trip_messages_author_idx on public.trip_messages (author_id);

alter table public.trip_messages enable row level security;

create policy "채팅 보기" on public.trip_messages for select to authenticated
  using (public.can_view(trip_id));
create policy "채팅 쓰기" on public.trip_messages for insert to authenticated
  with check (author_id = auth.uid() and public.can_view(trip_id));
create policy "내 채팅 지우기" on public.trip_messages for delete to authenticated
  using (author_id = auth.uid() and public.can_view(trip_id));

revoke all on public.trip_messages from anon, public;
grant select, insert, delete on public.trip_messages to authenticated;

-- 새 메시지가 바로 보이도록 실시간 알림에 추가
alter publication supabase_realtime add table public.trip_messages;
