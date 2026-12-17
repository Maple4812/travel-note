-- =====================================================================
-- 사진 저장소 (Supabase Storage)
--
-- 1) 'trip-photos' 버킷을 만들어요. 비공개라서 링크만 알아서는 볼 수 없어요.
--    파일은 "여행 서버 id/사진이름.jpg" 위치에 저장해요.
-- 2) 사진 권한 규칙: 그 여행의 멤버만 볼 수 있고, 편집자 이상만 올리거나 지울 수 있어요.
--    (여행 표의 권한 규칙과 같은 can_view / can_edit 함수를 써요)
-- 3) trip_photos 표에 사진 순서(position) 칸을 추가해요.
-- =====================================================================

-- 1) 버킷: 비공개, 사진 한 장 최대 5MB, 이미지 파일만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-photos', 'trip-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- 파일 위치의 첫 번째 폴더 이름(여행 서버 id)을 uuid로 바꿔 주는 도우미. 형식이 틀리면 null.
create or replace function public.photo_trip_id(p_name text)
returns uuid language sql immutable set search_path = public as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(p_name, '/', 1)::uuid end
$$;
revoke execute on function public.photo_trip_id(text) from public, anon;
grant execute on function public.photo_trip_id(text) to authenticated;

-- 2) 권한 규칙
create policy "여행 사진 보기" on storage.objects for select to authenticated
  using (bucket_id = 'trip-photos' and public.can_view(public.photo_trip_id(name)));

create policy "여행 사진 올리기" on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-photos' and public.can_edit(public.photo_trip_id(name)));

create policy "여행 사진 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-photos' and public.can_edit(public.photo_trip_id(name)));

-- 3) 사진 순서
alter table public.trip_photos add column if not exists position integer not null default 0;
