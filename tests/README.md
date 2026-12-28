# 자동 시험

앱을 진짜 브라우저(화면 없는 크롬)로 열어서 눌러 보고, 결과가 맞는지 확인해요.
PR을 올리거나 main에 머지하면 GitHub에서 자동으로 돌고(`.github/workflows/test.yml`), 실패하면 PR에 빨간 ✗가 떠요.

- 실제 Supabase·Google·CDN에는 **접속하지 않아요.** 바깥 인터넷은 전부 막혀 있어요.
- 로그인이나 서버 저장이 필요한 시험은 `fakes/`의 **가짜 Supabase**를 써요. 비밀값은 필요 없어요.
- `js/config.js`는 읽지 않아요. 시험할 때는 가짜 설정으로 바꿔 끼워요.
- 시험 데이터(`data/`)의 이름과 이메일은 모두 지어낸 거예요 (`@example.com`).

## 무엇을 시험하나

| 파일 | 내용 |
| --- | --- |
| `test_ui_sweep.py` | 모든 여행 × 모든 화면을 PC·휴대폰 크기로 열기, 일정 창 열기, 도시 없는 여행 |
| `test_expense_form.py` | 경비 직접 추가: 개인 / N빵, 결제한 사람, 정산받을 사람 |
| `test_sync_devices.py` | 두 기기: 새 여행·도시 바꾸기/빼기·일정 고치기/지우기가 서로 반영, 가만히 있으면 저장 0번 |
| `test_sync_tabs.py` | 같은 브라우저 탭 2개: 저장 한 번만(핑퐁 없음), 지운 여행이 안 되살아남, 대표 탭 이어받기 |
| `test_sync_safe_writes.py` | 목록 저장 순서(새 것 먼저 → 빠진 것만 지우기), 서버의 빈 나눌 사람 목록 복구 |
| `test_security.py` | 서버에서 온 HTML·`javascript:` 링크가 실행되지 않음 |
| `test_share_link.py` | 공유 링크로 친구 참여, 공유를 끈 여행은 링크로 못 들어옴 |
| `test_world_and_account.py` | 다녀온 여행 지도 확대·끌기, 계정 삭제 확인 절차 |

## 내 컴퓨터에서 돌리기

파이썬 3.10 이상과 Node.js(npm)가 있으면 돼요. 저장소 폴더에서:

```bash
pip install -r tests/requirements.txt
python -m playwright install chromium
npm install --prefix tests/.cache --no-save jsvectormap@1.5.3   # 지도 시험용 (없으면 지도 시험만 건너뜀)
python -m pytest
```

파일 하나만: `python -m pytest tests/test_sync_tabs.py`
이름으로 골라서: `python -m pytest -k share`
진행 상황을 자세히: `python -m pytest -v`

## 시험 추가하는 법

`tests/test_무엇.py` 파일을 만들고 `test_`로 시작하는 함수를 쓰면 돼요. 자주 쓰는 준비물:

- `local_app(seed)`: 로그인 없이 이 기기에서만 쓰는 앱 페이지. `seed`는 `'basic'` 또는 `'osaka'`.
- `device(uid)`: 가짜 서버에 붙는 기기 하나. `(브라우저, 페이지)`를 돌려줘요. 기기마다 저장소가 따로예요.
- `fake_db`: 가짜 서버. `fake_db.t['표 이름']`으로 서버에 들어간 줄을 볼 수 있어요.
- `errors`: 페이지에서 난 자바스크립트 오류 목록. 시험 끝에 `assert not errors`.
- `helpers.py`: `login(페이지)`, `open_tab(브라우저, base_url)`, `settle(페이지, fake_db)`(저장이 멈출 때까지 기다리기), `writes(fake_db, 시작)`(서버가 받은 쓰기 목록), `trip(...)`(시험용 여행).

```python
from helpers import add_trip, login, settle, trip

def test_example(device, fake_db, errors):
    _, pg = device('u1')
    login(pg)
    add_trip(pg, trip(title='예시'))
    settle(pg, fake_db)
    assert [t['title'] for t in fake_db.t['trips']] == ['예시']
    assert not errors
```

장애나 버그를 고칠 때는 **먼저 그 증상을 다시 만드는 시험을 쓰고**(고치기 전에는 실패), 고친 뒤 통과하는 걸 확인하면 같은 문제가 다시 생기지 않아요.

## 가짜 서버가 흉내 내는 것

`fakes/fake_db.py`(서버)와 `fakes/fake_supabase.js`(브라우저 쪽 라이브러리)가 짝이에요.
표 읽기·쓰기, 여행 멤버만 볼 수 있는 권한, 실시간 알림, 사진 저장소, 초대·공유 링크·계정 삭제 같은 DB 함수를 흉내 내요.
앱이 Supabase의 새 기능(새 필터, 새 DB 함수)을 쓰기 시작하면 여기에도 같이 넣어 줘야 해요.
실제 DB의 권한 규칙(RLS) 자체는 이 시험으로 확인하지 않아요.
