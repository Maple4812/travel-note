"""서로 다른 두 기기(브라우저)에서 같은 계정으로 쓸 때."""
from helpers import add_trip, login, settle, trip, wait_until, writes

FIND = "D.trips.find(t => t.title === '두 도시')"


def cities(pg):
    return pg.evaluate(f'(({FIND}) || {{}}).stops?.map(s => s.c) || null')


def test_new_trip_reaches_other_device(device, fake_db, errors):
    _, a = device('u1')
    login(a)
    add_trip(a, trip(id='tz', title='두 도시', stops=[
        {'co': 'JP', 'c': '도쿄', 'from': '2027-03-01', 'to': '2027-03-03'},
        {'co': 'JP', 'c': '오사카', 'from': '2027-03-03', 'to': '2027-03-05'}], end='2027-03-05'))
    settle(a, fake_db)
    assert [s['city'] for s in sorted(fake_db.t['trip_stops'], key=lambda x: x['position'])] == ['도쿄', '오사카']

    _, b = device('u1')
    login(b)
    assert wait_until(b, f'!!({FIND})')
    assert cities(b) == ['도쿄', '오사카']
    assert not errors


def test_city_change_and_removal_sync_without_empty_moment(device, fake_db, errors):
    _, a = device('u1')
    login(a)
    add_trip(a, trip(id='tz', title='두 도시', end='2027-03-05', stops=[
        {'co': 'JP', 'c': '도쿄', 'from': '2027-03-01', 'to': '2027-03-03'},
        {'co': 'JP', 'c': '오사카', 'from': '2027-03-03', 'to': '2027-03-05'}]))
    settle(a, fake_db)
    _, b = device('u1')
    login(b)
    assert wait_until(b, f'!!({FIND})')

    n = len(fake_db.log)
    a.evaluate(f"TN_APP.commit(D => {{ {FIND}.stops[1].c = '교토' }})")
    settle(a, fake_db)
    # 여행지는 덮어쓰기(upsert) → 남는 자리만 지우기. '전부 지우기'로 시작하면 안 돼요.
    ops = writes(fake_db, n, 'trip_stops')
    assert ops and ops[0][0] == 'upsert', ops
    assert wait_until(b, f"JSON.stringify(({FIND}).stops.map(s => s.c)) === '[\"도쿄\",\"교토\"]'")

    b.evaluate(f'TN_APP.commit(D => {{ const t = {FIND}; t.stops.pop(); t.stops[0].to = t.end }})')
    settle(b, fake_db)
    assert [s['city'] for s in fake_db.t['trip_stops']] == ['도쿄']
    assert wait_until(a, f"JSON.stringify(({FIND}).stops.map(s => s.c)) === '[\"도쿄\"]'")

    n = len(fake_db.log)
    a.wait_for_timeout(3000)
    assert writes(fake_db, n) == [], '가만히 있으면 서버에 쓰지 않아야 해요'
    assert not errors


def test_events_edit_and_delete_between_devices(device, fake_db, errors):
    _, a = device('u1')
    login(a)
    add_trip(a, trip(id='te', title='일정 시험', ev=[
        {'id': 'e1', 'd': '2027-03-01', 's': '10:00', 'e': '11:00', 'title': '아침 산책', 'cat': 'see'},
        {'id': 'e2', 'd': '2027-03-02', 's': '12:00', 'e': '13:00', 'title': '점심', 'cat': 'food'}]))
    settle(a, fake_db)
    _, b = device('u1')
    login(b)
    T = "D.trips.find(t => t.title === '일정 시험')"
    assert wait_until(b, f'!!({T}) && ({T}).ev.filter(e => !e.auto).length === 2')

    b.evaluate(f"TN_APP.commit(D => {{ const t = {T}; t.ev = t.ev.filter(e => e.title !== '점심');"
               f" t.ev.find(e => e.title === '아침 산책').title = '해돋이 산책' }})")
    settle(b, fake_db)
    assert sorted(x['title'] for x in fake_db.t['events']) == ['해돋이 산책']
    a.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert wait_until(a, f"JSON.stringify(({T}).ev.filter(e => !e.auto).map(e => e.title)) === '[\"해돋이 산책\"]'")
    assert not errors
