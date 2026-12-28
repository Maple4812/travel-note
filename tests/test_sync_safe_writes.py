"""저장이 중간에 끊겨도 목록이 비지 않아야 해요 (경비 나눌 사람이 사라졌던 일).

목록은 '새 것 먼저 넣고 → 빠진 것만 지우기' 순서로 저장해요.
"""
from helpers import add_trip, login, settle, trip, writes

T = "D.trips.find(t => t.title === '셋이서')"
MEMBERS = [{'id': 'me', 'name': '나', 'role': 'owner', 'st': 'ok'},
           {'id': 'm2', 'name': '철수', 'role': 'editor', 'st': 'ok'},
           {'id': 'm3', 'name': '영희', 'role': 'editor', 'st': 'ok'}]


def setup(device, fake_db):
    _, a = device('u1')
    login(a)
    add_trip(a, trip(id='t3', title='셋이서', members=MEMBERS,
                     cats=[{'k': 'c1', 'n': '맛집', 'c': '#ff0000'}],
                     exp=[{'id': 'x1', 'x': '항공', 'a': 900000, 'cur': 'KRW', 'cat': '교통', 'd': '',
                           'payer': 'me', 'split': ['me', 'm2', 'm3']}],
                     pack=[{'x': '여권', 'd': False}, {'x': '충전기', 'd': False}]))
    settle(a, fake_db)
    assert len(fake_db.t['expense_splits']) == 3
    return a


def edit(a, fake_db, js):
    n = len(fake_db.log)
    a.evaluate(f'TN_APP.commit(D => {{ const t = {T}; {js} }})')
    settle(a, fake_db)
    return n


def test_split_people_add_first_then_remove(device, fake_db, errors):
    a = setup(device, fake_db)
    n = edit(a, fake_db, "t.exp[0].split = ['me', 'm2']")
    assert writes(fake_db, n, 'expense_splits') == [('upsert', 'expense_splits'), ('delete', 'expense_splits')]
    assert len(fake_db.t['expense_splits']) == 2
    n = edit(a, fake_db, "t.exp[0].split = ['me', 'm2', 'm3']")
    assert writes(fake_db, n, 'expense_splits')[0] == ('upsert', 'expense_splits')
    assert len(fake_db.t['expense_splits']) == 3
    assert not errors


def test_packing_and_categories_never_start_with_delete(device, fake_db, errors):
    a = setup(device, fake_db)
    n = edit(a, fake_db, "t.pack.push({x: '우산', d: false}); t.cats.push({k: 'c2', n: '카페', c: '#00ff00'})")
    pk = writes(fake_db, n, 'packing_items')
    ct = writes(fake_db, n, 'event_categories')
    assert pk == [('insert', 'packing_items'), ('delete', 'packing_items')]
    assert ct == [('upsert', 'event_categories'), ('delete', 'event_categories')]
    assert sorted(x['label'] for x in fake_db.t['packing_items']) == ['여권', '우산', '충전기']
    assert sorted(x['key'] for x in fake_db.t['event_categories']) == ['c1', 'c2']

    edit(a, fake_db, "t.pack = []; t.cats = t.cats.filter(c => c.k !== 'c1')")
    assert fake_db.t['packing_items'] == [], '일부러 다 비운 건 그대로 비워져요'
    assert [x['key'] for x in fake_db.t['event_categories']] == ['c2']
    assert not errors


def test_lost_split_list_on_server_is_restored_from_device(device, fake_db, errors):
    a = setup(device, fake_db)
    fake_db.t['expense_splits'] = []  # 저장이 끊겨 서버 목록만 빈 상황
    a.reload()
    a.wait_for_timeout(1500)
    settle(a, fake_db)
    assert len(fake_db.t['expense_splits']) == 3, '이 기기의 목록으로 다시 올려야 해요'
    assert a.evaluate(f'JSON.stringify(({T}).exp[0].split)') == '["me","m2","m3"]'
    n = len(fake_db.log)
    a.wait_for_timeout(2500)
    assert writes(fake_db, n) == []
    assert not errors
