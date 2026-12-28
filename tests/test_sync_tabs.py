"""같은 브라우저에 탭을 여러 개 열었을 때 (2026-12-28 두 번째 장애).

탭끼리 저장소를 나눠 쓰기 때문에, 서버와 주고받는 건 대표 탭 하나만 해야 해요.
"""
from helpers import add_trip, login, open_tab, settle, trip, wait_until, writes

T = "D.trips.find(t => t.title === '도쿄')"


def setup_two_tabs(device, base_url, fake_db):
    ctx, a = device('u1')
    login(a)
    add_trip(a, trip(id='tk', title='도쿄', start='2027-01-05', end='2027-01-07',
                     stops=[{'co': 'JP', 'c': '도쿄', 'from': '2027-01-05', 'to': '2027-01-07'}],
                     members=[{'id': 'me', 'name': '나', 'role': 'owner', 'st': 'ok'},
                              {'id': 'm2', 'name': '철수', 'role': 'editor', 'st': 'pending'}],
                     exp=[{'id': 'x1', 'x': '지하철', 'a': 300, 'cur': 'JPY', 'cat': '교통',
                           'd': '2027-01-05', 'payer': 'me', 'split': ['me', 'm2']}],
                     pack=[{'x': '여권', 'd': False}, {'x': '충전기', 'd': False}]))
    settle(a, fake_db)
    b = open_tab(ctx, base_url)
    assert wait_until(b, f'!!({T})')
    return ctx, a, b


def test_edit_in_one_tab_saves_once_and_reaches_other_tab(device, base_url, fake_db, errors):
    _, a, b = setup_two_tabs(device, base_url, fake_db)
    n = len(fake_db.log)
    a.wait_for_timeout(2500)
    assert writes(fake_db, n) == [], '탭 두 개를 가만히 두면 서버에 쓰지 않아요'

    n = len(fake_db.log)
    a.evaluate(f"TN_APP.commit(D => {{ const t = {T}; t.pack.push({{x: '우산', d: false}}); t.exp[0].split = ['me'] }})")
    settle(a, fake_db, quiet_ms=3000)
    w = writes(fake_db, n)
    assert w.count(('upsert', 'expenses')) == 1, f'한 번만 저장해야 해요 (핑퐁 없음): {w}'
    assert wait_until(b, f'({T}).pack.length === 3'), '다른 탭에도 바로 보여요'
    assert sorted(x['label'] for x in fake_db.t['packing_items']) == ['여권', '우산', '충전기']
    assert not errors


def test_deleting_trip_in_one_tab_really_deletes(device, base_url, fake_db, errors):
    _, a, b = setup_two_tabs(device, base_url, fake_db)
    a.evaluate("TN_APP.commit(D => { D.trips = D.trips.filter(t => t.title !== '도쿄') })")
    settle(a, fake_db, quiet_ms=3000)
    assert not any(t['title'] == '도쿄' for t in fake_db.t['trips']), '다른 탭이 되살리면 안 돼요'
    assert wait_until(b, f'!({T})')
    assert not errors


def test_other_tab_edits_and_takes_over_when_first_tab_closes(device, base_url, fake_db, errors):
    _, a, b = setup_two_tabs(device, base_url, fake_db)
    b.evaluate(f"TN_APP.commit(D => {{ {T}.memo = 'B에서 고침' }})")
    settle(a, fake_db)
    assert [t['memo'] for t in fake_db.t['trips'] if t['title'] == '도쿄'] == ['B에서 고침']

    a.close()
    b.wait_for_timeout(2500)
    b.evaluate(f"TN_APP.commit(D => {{ {T}.memo = 'A 닫은 뒤' }})")
    settle(b, fake_db)
    assert [t['memo'] for t in fake_db.t['trips'] if t['title'] == '도쿄'] == ['A 닫은 뒤']
    n = len(fake_db.log)
    b.wait_for_timeout(2500)
    assert writes(fake_db, n) == []
    assert not errors
