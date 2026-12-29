"""휴지통: 지운 여행·일정·경비·기록을 30일 동안 되돌리기."""
from helpers import add_trip, login, settle, trip, wait_until, writes

MEMBERS = [{'id': 'me', 'name': '나', 'role': 'owner', 'st': 'ok'},
           {'id': 'm2', 'name': '철수', 'role': 'editor', 'st': 'ok'}]
T = "D.trips.find(t => t.title === '휴지통 시험')"


def sample(**kw):
    return trip(id='tt', title='휴지통 시험', members=MEMBERS, status='done', start='2024-05-01', end='2024-05-03',
                stops=[{'co': 'JP', 'c': '오사카', 'from': '2024-05-01', 'to': '2024-05-03'}],
                ev=[{'id': 'e1', 'd': '2024-05-01', 's': '10:00', 'e': '11:00', 'title': '오사카성', 'cat': 'see'}],
                exp=[{'id': 'x1', 'x': '항공', 'a': 500000, 'cur': 'KRW', 'cat': '교통', 'd': '',
                      'payer': 'me', 'split': ['me', 'm2']}],
                jr=[{'id': 'j1', 'd': '2024-05-01', 'at': 1, 'tm': '12:00', 'text': '타코야키 맛집', 'pic': ''}], **kw)


def open_sec(pg, sec):
    pg.evaluate(f"TN_APP.commit((D, S) => {{ S.view = 'trip'; S.id = ({T}).id; S.sec = '{sec}' }})")
    pg.wait_for_timeout(200)


def delete_expense(pg):
    open_sec(pg, 'budget')
    pg.evaluate(f"document.querySelector('[data-dx=\"' + ({T}).exp[0].id + '\"]').click()")
    pg.wait_for_timeout(100)
    pg.click('#md [data-ok="1"]')
    pg.wait_for_timeout(150)


def click_undo(pg):
    pg.click('#toast .ta')


def open_trash(pg):
    pg.evaluate("TN_APP.commit((D, S) => { S.view = 'settings' })")
    pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-act=trash]').click()")
    assert wait_until(pg, "!document.querySelector('#trL')?.innerText.includes('불러오는 중')")
    return pg.evaluate("[...document.querySelectorAll('#trL .trr b')].map(b => b.textContent)")


# ---------- 이 기기에서만 쓸 때 ----------

def test_local_undo_and_trash_list(local_app, errors):
    pg = local_app('basic')
    pg.evaluate('t => TN_APP.commit(D => { D.trips.unshift(t) })', sample())
    delete_expense(pg)
    assert pg.evaluate(f'({T}).exp.length') == 0
    click_undo(pg)
    pg.wait_for_timeout(150)
    assert pg.evaluate(f'({T}).exp.map(x => x.x)') == ['항공'], '되돌리기 알림으로 바로 돌아와요'

    delete_expense(pg)
    names = open_trash(pg)
    assert names == ['항공']
    pg.click('[data-trr]')
    pg.wait_for_timeout(200)
    assert pg.evaluate(f'({T}).exp.length') == 1
    assert open_trash(pg) == []
    assert not errors


def test_local_trip_delete_and_permanent_delete(local_app, errors):
    pg = local_app('basic')
    pg.evaluate('t => TN_APP.commit(D => { D.trips.unshift(t) })', sample())
    pg.evaluate("TN_APP.commit(D => { D.trips = D.trips.filter(t => t.title !== '휴지통 시험') })")
    # 앱의 삭제 버튼과 같은 길: 이 기기 휴지통에 넣기
    pg.evaluate("trashPut('trip', TN_APP.data().trips[0] && {id:'tt', title:'휴지통 시험'}, {id:'tt', title:'휴지통 시험', stops:[], members:[], ev:[], exp:[], pack:[]})")
    assert open_trash(pg) == ['휴지통 시험']
    btn = pg.locator('[data-trx]').first
    btn.click()
    assert '한 번 더' in btn.inner_text(), '영구 삭제는 두 번 눌러야 해요'
    btn.click()
    assert wait_until(pg, "document.querySelectorAll('#trL .trr').length === 0")
    assert not errors


# ---------- 계정에 올린 여행 ----------

def setup_synced(device, fake_db):
    _, a = device('u1')
    login(a)
    add_trip(a, sample())
    settle(a, fake_db)
    return a


def test_undo_after_server_delete_restores_with_splits(device, fake_db, errors):
    a = setup_synced(device, fake_db)
    assert len(fake_db.t['expense_splits']) == 2
    delete_expense(a)
    settle(a, fake_db)
    assert fake_db.t['expenses'] == [] and len(fake_db.t['trash']) == 1, '서버 휴지통에 들어가요'
    click_undo(a)
    settle(a, fake_db)
    assert [e['title'] for e in fake_db.t['expenses']] == ['항공']
    assert len(fake_db.t['expense_splits']) == 2, '나눌 사람도 같이 돌아와요'
    assert fake_db.t['trash'] == []
    assert wait_until(a, f"({T}).exp.length === 1"), '이 기기에도 한 번만 보여요 (중복 없음)'
    n = len(fake_db.log)
    a.wait_for_timeout(2000)
    assert writes(fake_db, n) == []
    assert not errors


def test_event_and_linked_expense_come_back_together(device, fake_db, errors):
    a = setup_synced(device, fake_db)
    # 일정에 연결된 경비를 만들어 두고 (일정 화면에서 비용을 넣은 것과 같아요)
    a.evaluate(f"TN_APP.commit(D => {{ const t = {T}; t.exp.push({{id:'lx', x:'입장료', a:600, cur:'JPY', cat:'관광', d:'2024-05-01', payer:'me', split:['me'], src: evKey(t.ev[0])}}) }})")
    settle(a, fake_db)
    eid = a.evaluate(f'({T}).ev[0].id')
    a.evaluate(f"TN_APP.commit((D, S) => {{ S.view = 'trip'; S.id = ({T}).id; S.sec = 'sched'; S.ef = {{id: '{eid}'}} }})")
    a.evaluate("document.body.insertAdjacentHTML('beforeend', '<button id=__d data-act=delev></button>'); document.getElementById('__d').click()")
    settle(a, fake_db)
    assert [e['title'] for e in fake_db.t['events']] == []
    assert sorted(x['kind'] for x in fake_db.t['trash']) == ['event', 'expense']
    click_undo(a)
    settle(a, fake_db)
    assert [e['title'] for e in fake_db.t['events']] == ['오사카성']
    assert sorted(e['title'] for e in fake_db.t['expenses']) == ['입장료', '항공']
    assert not errors


def test_deleted_trip_restored_from_other_device_without_removing_photos(device, fake_db, errors):
    a = setup_synced(device, fake_db)
    a.evaluate(f"TN_APP.commit(D => {{ D.trips = D.trips.filter(t => t !== {T}) }})")
    settle(a, fake_db)
    assert not any(t['title'] == '휴지통 시험' for t in fake_db.t['trips'])
    assert [x['kind'] for x in fake_db.t['trash']] == ['trip']
    assert not any(o[0] == 'remove' and o[1] == '__storage' for o in fake_db.log), '사진 파일은 30일 동안 남겨 둬요'

    _, b = device('u1')
    login(b)
    assert open_trash(b) == ['휴지통 시험']
    b.click('[data-trr]')
    assert wait_until(b, f'!!({T}) && ({T}).ev.length >= 1 && ({T}).exp.length === 1', timeout=15000)
    assert len(fake_db.t['expense_splits']) == 2
    a.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert wait_until(a, f'!!({T})', timeout=15000), '처음 기기에도 다시 나타나요'
    assert not errors


def test_viewer_sees_but_cannot_restore(device, fake_db, errors):
    a = setup_synced(device, fake_db)
    delete_expense(a)
    settle(a, fake_db)
    sid = fake_db.t['trips'][0]['id']
    fake_db.t['trip_members'].append({'id': 'v1', 'trip_id': sid, 'user_id': 'u3', 'role': 'viewer',
                                      'status': 'accepted', 'display_name': '보기만', 'email': None})
    _, c = device('u3')
    login(c)
    assert open_trash(c) == ['항공'], '멤버라면 무엇이 지워졌는지는 볼 수 있어요'
    c.click('[data-trr]')
    assert wait_until(c, "(document.querySelector('#toast')?.innerText || '').includes('편집할 수 있는 사람만')")
    assert fake_db.t['expenses'] == []
    assert not errors
