-- 여행 기록(일기)에 장소 칸 추가
--   location   : 장소 이름 (예: 쓰텐카쿠) — 사용자가 적거나 구글 지도 후보에서 고른 이름
--   place_link : 구글 지도에서 고른 경우 그 장소 링크 (place id가 들어 있는 google.com/maps 주소만)
-- 공개 보기(public_trip)에도 장소 이름을 함께 보여 줘요 (링크는 빼요).

alter table public.journal_entries
  add column if not exists location text check (location is null or char_length(location) <= 120),
  add column if not exists place_link text check (place_link is null or (char_length(place_link) <= 500 and place_link like 'https://www.google.com/maps/%'));

create or replace function public.public_trip(p_token text)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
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
    'journal', coalesce((select jsonb_agg(jsonb_build_object('d', j.day, 'tm', to_char(j.at_time, 'HH24:MI'), 'text', j.body, 'loc', j.location,
                                                             'pic', case when j.photo_path is not null then t.id::text || '/' || j.photo_path end)
                                          order by j.day, j.at_time nulls first, j.created_at)
                         from public.journal_entries j where j.trip_id = t.id), '[]'::jsonb),
    'photos', coalesce((select jsonb_agg(t.id::text || '/' || ph.path order by ph.position, ph.created_at)
                        from public.trip_photos ph where ph.trip_id = t.id), '[]'::jsonb)
  )
  from public.trips t
  left join public.profiles p on p.id = t.owner_id
  where p_token is not null and length(p_token) >= 32 and t.public_token = p_token
$function$;
