# supabase 폴더

데이터베이스 구조는 **마이그레이션 파일**로 관리해요. 파일 이름 앞의 숫자(날짜·시간) 순서대로 적용돼요.

| 파일 | 내용 | 실제 DB 적용 |
|---|---|---|
| `migrations/20261213080000_initial_schema.sql` | 표 11개, 권한 규칙(RLS), 트리거, 초대·링크 함수 | ✅ 2026-12-13 (SQL Editor) |
| `migrations/20261213090000_grants.sql` | 로그인한 사용자가 표를 쓸 수 있게 GRANT | ✅ 2026-12-13 (SQL Editor) |
| `migrations/20261217114348_security_hardening.sql` | 보안 점검 경고 반영 (anon 접근 회수, 함수 권한 정리) | ✅ 2026-12-17 (커넥터, 기록됨) |
| `migrations/20261217120740_photo_storage.sql` | 사진 저장소 `trip-photos` 버킷과 권한 규칙, 사진 순서 칸 | ✅ 2026-12-17 (커넥터, 기록됨) |
| `migrations/20261218043925_sharing.sql` | 받은 초대·거절 함수, 초대 수락·링크 참여를 확인된 이메일 기준으로 (보안 수정) | ✅ 2026-12-18 (커넥터, 기록됨) |
| `migrations/20261218050556_realtime.sql` | 여행 관련 표 10개를 Realtime 발행 목록에 추가 (실시간 반영) | ✅ 2026-12-18 (커넥터, 기록됨) |
| `migrations/20261218064052_public_view.sql` | 로그인 없이 보는 공개 보기 링크 (public_token, set_public_link, public_trip, 공개 여행 사진 읽기) | ✅ 2026-12-18 (커넥터, 기록됨) |
| `migrations/20261222055918_trip_messages.sql` | 여행 채팅·노트 표 (trip_messages), 권한(볼 수 있는 사람은 읽기·쓰기, 내 것만 지우기), 실시간 알림 | ✅ 2026-12-22 (커넥터, 기록됨) |
| `migrations/20261226113549_expense_split_mode.sql` | 경비 나누는 방식 칸 `split_mode` 추가 (null = 한 명이 대신 냄·정산, each = 각자 냄·정산 없음) | ✅ 2026-12-26 (커넥터, 기록됨) |
| `migrations/20261228054052_security_account.sql` | 보안: 편집자가 여행 주인(owner_id)을 바꾸지 못하게, 멤버 행의 계정 연결(user_id)·주인 역할은 초대 수락·링크 참여 함수만 바꾸게. 계정 삭제 함수 `delete_my_account()` | ✅ 2026-12-28 (커넥터, 기록됨) |
| `migrations/20261228080854_journal_location.sql` | 여행 기록(일기)에 장소 칸 `location`, 구글 지도 장소 링크 `place_link` 추가, 공개 보기(public_trip)에 장소 이름 포함 | ✅ 2026-12-28 (커넥터, 기록됨) |
| `migrations/20261228235847_trash.sql` | 휴지통: `trash` 표(30일 보관), 여행·일정·경비·기록을 지울 때 트리거로 보관, 되돌리기 `restore_trash`·`restore_deleted`, 영구 삭제 `delete_trash`, 30일 지난 목록 `trash_expired`, 지운 여행 사진 폴더 정리 권한, 계정 삭제 시 휴지통도 삭제 | ✅ 2026-12-29 (커넥터, 기록됨) |

## Edge Function

| 함수 | 하는 일 | 상태 |
|---|---|---|
| `functions/weather` | 노르웨이 기상청(MET Norway) 예보 중계. 기상청은 요청에 앱 이름(User-Agent)을 요구하는데 브라우저는 그걸 못 바꿔서, 이 함수가 대신 받아 와요. 로그인 없이 부를 수 있어요(`verify_jwt = false`). 브라우저 응답 허용(CORS)은 우리 사이트 주소만. | ✅ 2026-12-22 배포 (커넥터, verify_jwt 꺼짐) · ✅ 2026-12-28 v3 (CORS 제한) |
| `functions/places` | 식당 찾기 중계 (Google Places API (New) 텍스트 검색). API 키는 비밀 값 `GOOGLE_PLACES_KEY`에만 있고 브라우저에는 없어요. 로그인한 사람만 부를 수 있어요 (토큰을 함수 안에서 확인, 한 사람 하루 60번). 결과는 저장하지 않아요 (Google 약관). 사진 필드와 사진 넘겨주기 기능은 쓰지 않아서 뺐어요. CORS는 우리 사이트 주소만. | ✅ 2026-12-25 배포 (v3) · ✅ 2026-12-28 v4 (사진 제거·CORS 제한) |

## 규칙

1. **이미 적용된 파일은 고치지 않아요.** 바꿀 게 생기면 새 마이그레이션 파일을 추가해요.
2. 새 마이그레이션은 PR로 올리고, 무엇이 바뀌는지 확인한 뒤 실제 DB에 적용해요.
   커넥터로 적용하면 Supabase가 버전 번호를 새로 붙이니, 적용 뒤 파일 이름을 그 번호로 맞춰요.
   ⚠️ 마이그레이션을 **먼저 적용한 다음** 앱 코드 PR을 Merge해요. 반대로 하면 그 사이에 앱이 없는 표·함수를 찾다가 오류가 나요.
3. 비밀 키(`sb_secret_…`)와 데이터베이스 비밀번호는 절대 이 저장소에 넣지 않아요.

## 처음 두 파일에 대해

처음 두 파일은 Supabase CLI가 아니라 SQL Editor로 적용해서, Supabase의 마이그레이션 기록에는 남아 있지 않아요.
나중에 CLI(`supabase db push`)를 쓰게 되면, 먼저 아래 명령으로 "이미 적용됨"이라고 알려 줘야 두 번 실행되지 않아요.

```bash
npx supabase migration repair --status applied 20261213080000 20261213090000
```
