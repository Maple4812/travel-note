"""다른 사람이 서버에 이상한 값을 넣어도 내 화면에서 코드가 실행되면 안 돼요 (XSS)."""
from helpers import add_trip, login, settle, trip, wait_until

XSS = '<img src=x onerror="window.__xss=1">'
T = "D.trips.find(t => t.sid && t.title.includes('img'))"


def test_html_from_server_is_shown_as_text(device, fake_db, errors):
    _, a = device('u1')
    login(a)
    add_trip(a, trip(id='tx', title='보안 시험', status='done', start='2024-03-01', end='2024-03-03',
                     stops=[{'co': 'JP', 'c': '오사카', 'from': '2024-03-01', 'to': '2024-03-03'}],
                     ev=[{'id': 'e1', 'd': '2024-03-01', 's': '10:00', 'e': '11:00', 'title': '산책', 'cat': 'see'}],
                     exp=[{'id': 'x1', 'x': '라멘', 'a': 1000, 'cur': 'JPY', 'cat': '식비', 'd': '2024-03-01',
                           'payer': 'me', 'split': ['me']}],
                     jr=[{'id': 'j1', 'd': '2024-03-01', 'at': 1, 'tm': '12:00', 'text': '맛있었다',
                          'loc': '시장', 'lk': 'https://www.google.com/maps/search/?api=1&query=x'}],
                     pack=[{'x': '여권', 'd': False}]))
    settle(a, fake_db)

    # 다른 사람이 서버 값을 바꾼 것처럼
    for r in fake_db.t['trips']:
        r['title'] = '여행' + XSS
        r['memo'] = XSS
    for r in fake_db.t['events']:
        r['title'] = XSS
        r['location'] = XSS
    for r in fake_db.t['expenses']:
        r['title'] = XSS
    for r in fake_db.t['packing_items']:
        r['label'] = XSS
    for r in fake_db.t['journal_entries']:
        r['body'] = XSS
        r['location'] = XSS
        r['place_link'] = 'javascript:window.__xss=2'
    for r in fake_db.t['trip_members']:
        r['display_name'] = XSS
    fake_db.ver += 1
    fake_db.changes.append([fake_db.ver, 'trips', None, 'UPDATE'])

    a.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert wait_until(a, f'!!({T})', timeout=15000), '서버 값이 들어와야 해요'
    tid = a.evaluate(f'({T}).id')
    for sec in ['', 'review', 'sched', 'budget', 'pack', 'dates']:
        a.evaluate('([id, s]) => TN_APP.commit((D, S) => { S.view = "trip"; S.id = id; S.sec = s })', [tid, sec])
        a.wait_for_timeout(150)
    a.evaluate('TN_APP.commit((D, S) => { S.view = "home" })')
    a.wait_for_timeout(150)

    assert a.evaluate('window.__xss') is None, '서버에서 온 HTML이 실행되면 안 돼요'
    assert a.evaluate('document.querySelectorAll(\'a[href^="javascript:"]\').length') == 0
    assert a.evaluate(f'({T}).jr[0].lk || ""').startswith('javascript:') is False
    assert not errors
