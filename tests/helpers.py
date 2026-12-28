"""시험에서 같이 쓰는 작은 도구들."""
import time


def wait_until(page, js, timeout=10000, step=100):
    """조건(자바스크립트 식)이 참이 될 때까지 기다려요. 고정 시간 대기보다 덜 흔들려요."""
    end = time.time() + timeout / 1000
    while time.time() < end:
        try:
            if page.evaluate(js):
                return True
        except Exception:
            pass
        page.wait_for_timeout(step)
    return False


def login(pg):
    """구글 로그인 버튼 → (처음이면) '이 기기 여행 올리기'는 건너뛰기 → 로그인 완료까지."""
    pg.click('#gate [data-act="auth-google"]')
    for _ in range(40):
        if pg.query_selector('#uplNo'):
            pg.click('#uplNo')
            break
        if not pg.query_selector('#gate'):
            break
        pg.wait_for_timeout(100)
    pg.wait_for_selector('#gate', state='detached', timeout=15000)
    assert wait_until(pg, "typeof S !== 'undefined' && !!S.user")
    pg.wait_for_timeout(800)


def open_tab(ctx, base_url):
    """같은 브라우저(같은 저장소)에 탭 하나 더."""
    pg = ctx.new_page()
    pg.goto(base_url + '/')
    assert wait_until(pg, "typeof S !== 'undefined' && !!S.user", timeout=15000)
    pg.wait_for_timeout(800)
    return pg


def writes(db, since=0, table=None):
    """가짜 서버가 받은 '쓰기' 요청 [(op, table)]. 읽기·실시간 확인은 빼요."""
    return [
        (o[0], o[1])
        for o in db.log[since:]
        if o[0] not in ('select', 'ver', 'list') and (table is None or o[1] == table)
    ]


def settle(page, db, quiet_ms=1500, timeout=15000):
    """서버 쓰기가 quiet_ms 동안 멈출 때까지 기다려요."""
    end = time.time() + timeout / 1000
    n = len(writes(db))
    last = time.time()
    while time.time() < end:
        page.wait_for_timeout(200)
        m = len(writes(db))
        if m != n:
            n, last = m, time.time()
        elif (time.time() - last) * 1000 >= quiet_ms:
            return True
    return False


# 시험에서 자주 쓰는 여행 만들기 (이 기기 데이터에 바로 넣어요)
def add_trip(pg, trip):
    pg.evaluate('t => TN_APP.commit(D => { D.trips.unshift(t) })', trip)


def trip(**kw):
    base = {
        'id': 't' + str(int(time.time() * 1000) % 100000),
        'title': '시험 여행',
        'start': '2027-03-01',
        'end': '2027-03-03',
        'status': 'plan',
        'stops': [{'co': 'JP', 'c': '오사카', 'from': '2027-03-01', 'to': '2027-03-03'}],
        'members': [{'id': 'me', 'name': '나', 'role': 'owner', 'st': 'ok'}],
        'access': 'restricted',
        'lrole': 'viewer',
        'fbook': {},
        'hbook': {},
        'cats': [],
        'ev': [],
        'exp': [],
        'pack': [],
    }
    base.update(kw)
    return base
