"""모든 여행 × 모든 화면을 PC·휴대폰 크기로 열어 봐요. 자바스크립트 오류가 하나도 없어야 해요."""
import pytest

SECTIONS = ['', 'dates', 'places', 'flight', 'hotel', 'weather', 'fx', 'sched',
            'budget', 'pack', 'docs', 'review', 'spots', 'food']
VIEWS = ['home', 'settings', 'new', 'world', 'past']


@pytest.mark.parametrize('seed', ['basic', 'osaka'])
@pytest.mark.parametrize('size', [(1500, 950), (390, 844)], ids=['pc', 'phone'])
def test_every_screen_opens_without_errors(local_app, errors, seed, size):
    pg = local_app(seed, *size)
    ids = pg.evaluate('TN_APP.data().trips.map(t => t.id)')
    for tid in ids:
        for sec in SECTIONS:
            pg.evaluate(
                '([id, s]) => TN_APP.commit((D, S) => { S.view = "trip"; S.id = id; S.sec = s })',
                [tid, sec],
            )
            pg.wait_for_timeout(60)
            assert not errors, f'{tid} / {sec or "개요"}: {errors[:2]}'
    for v in VIEWS:
        pg.evaluate('v => TN_APP.commit((D, S) => { S.view = v })', v)
        pg.wait_for_timeout(80)
        assert not errors, f'{v}: {errors[:2]}'


def test_schedule_event_popups_open(local_app, errors):
    pg = local_app('basic')
    tid = pg.evaluate('TN_APP.data().trips[0].id')
    pg.evaluate('id => TN_APP.commit((D, S) => { S.view = "trip"; S.id = id; S.sec = "sched" })', tid)
    pg.wait_for_timeout(200)
    evs = pg.locator('.ev[data-ev]')
    n = min(evs.count(), 12)
    assert n > 0, '일정표에 일정이 보여야 해요'
    for i in range(n):
        evs.nth(i).click()
        pg.wait_for_timeout(60)
        assert pg.evaluate("document.querySelector('#ov').classList.contains('on')"), '일정 창이 열려야 해요'
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(40)
    assert not errors


def test_trip_without_any_city_still_works(local_app, errors):
    """여행지(도시)가 하나도 없는 여행이 있어도 화면이 멈추면 안 돼요 (2026-12-28 장애)."""
    pg = local_app('osaka', extra={'tripnote-sbdone': '1'})
    pg.evaluate("""TN_APP.commit(D => { D.trips.push({id:'ns', title:'도시 없는 여행', start:'2024-01-01',
        end:'2024-01-03', status:'done', stops:[], members:[{id:'me',name:'나',role:'owner',st:'ok'}],
        ev:[], exp:[], pack:[], jr:[], pics:[], rate:0, fbook:{}, hbook:{}, cats:[]}) })""")
    pg.wait_for_timeout(200)
    pg.click('#tlist .nb.past >> text=도시 없는 여행')
    for sec in ['review'] + SECTIONS:
        pg.evaluate('s => TN_APP.commit((D, S) => { S.sec = s })', sec)
        pg.wait_for_timeout(60)
    pg.evaluate('TN_APP.commit((D, S) => { S.view = "past" })')
    pg.wait_for_timeout(150)
    assert not errors
