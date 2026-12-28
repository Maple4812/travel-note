"""다녀온 여행 지도, 설정의 계정 삭제."""
import pytest

from conftest import WORLD_JS
from helpers import login, wait_until


@pytest.mark.skipif(not WORLD_JS.exists(), reason='세계 지도 파일이 없어요 (tests/README.md 참고)')
def test_world_map_zoom_and_drag(local_app, errors):
    pg = local_app('osaka', 1440, 950)
    pg.evaluate("TN_APP.commit((D, S) => { S.view = 'past' })")
    assert wait_until(pg, "!!document.querySelector('#wsvg')", timeout=8000)
    vb = lambda: [float(x) for x in pg.evaluate("document.querySelector('#wsvg').getAttribute('viewBox')").split()]
    box = pg.locator('#wsvg').bounding_box()
    cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    full = vb()

    # 다 보이는 상태에서는 끌어도 움직이지 않아요
    pg.mouse.move(cx, cy)
    pg.mouse.down()
    pg.mouse.move(cx - 150, cy + 40, steps=8)
    pg.mouse.up()
    pg.wait_for_timeout(200)
    assert vb() == full

    # 휠로 확대하면 보이는 범위가 좁아지고, 그때는 끌어서 옮길 수 있어요
    for _ in range(3):
        pg.mouse.wheel(0, -150)
        pg.wait_for_timeout(60)
    pg.wait_for_timeout(400)
    zoomed = vb()
    assert zoomed[2] < full[2]
    pg.mouse.move(cx, cy)
    pg.mouse.down()
    pg.mouse.move(cx - 150, cy + 40, steps=8)
    pg.mouse.up()
    pg.wait_for_timeout(200)
    assert vb()[:2] != zoomed[:2]
    assert not errors


def test_delete_account_needs_typed_confirmation(device, fake_db, errors):
    _, pg = device('u1')
    login(pg)
    pg.evaluate("TN_APP.commit((D, S) => { S.view = 'settings' })")
    pg.wait_for_timeout(300)
    assert pg.evaluate("document.querySelector('[data-me=email]').readOnly")
    pg.click('[data-act=delacct]')
    pg.wait_for_timeout(200)
    assert pg.evaluate("document.getElementById('delAcGo').disabled"), "'삭제'를 입력하기 전엔 누를 수 없어요"
    pg.fill('#delAc', '삭제')
    pg.wait_for_timeout(100)
    assert not pg.evaluate("document.getElementById('delAcGo').disabled")
    pg.click('#delAcGo')
    # 서버 계정이 지워지고, 로그아웃되고, 이 기기에 남은 서버 여행(sid 있는 것)도 지워져요
    assert wait_until(pg, "!!document.querySelector('#gate')", timeout=8000), '로그아웃되어야 해요'
    pg.wait_for_load_state()
    pg.wait_for_timeout(800)
    assert pg.evaluate("(JSON.parse(localStorage.getItem('tripnote-v4') || '{\"trips\":[]}').trips || []).filter(t => t.sid).length") == 0
    assert getattr(fake_db, 'deleted', None) == ['u1']
    assert not errors
