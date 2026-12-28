"""공유 링크(?join=…)로 친구가 여행에 들어오기."""
from helpers import add_trip, login, settle, trip, wait_until


def test_friend_joins_with_link_and_sees_trip(device, fake_db, base_url, errors):
    _, owner = device('u1')
    login(owner)
    add_trip(owner, trip(id='ts', title='같이 가는 여행', access='link', lrole='editor'))
    settle(owner, fake_db)
    assert wait_until(owner, "!!(D.trips.find(t => t.title === '같이 가는 여행') || {}).ltok")
    url = owner.evaluate("TN_SYNC.joinUrl(D.trips.find(t => t.title === '같이 가는 여행'))")
    assert '?join=' in url

    ctx, friend = device('u2', seed='basic')
    friend.goto(url.replace(url.split('/?')[0], base_url))
    friend.wait_for_timeout(500)
    assert 'join=' not in friend.url, '토큰은 주소창에서 바로 지워요'
    login(friend)
    assert wait_until(friend, "!!D.trips.find(t => t.title === '같이 가는 여행' && t.sid)", timeout=15000)
    roles = {m['user_id']: m['role'] for m in fake_db.t['trip_members']}
    assert roles.get('u2') == 'editor'
    assert not errors


def test_link_does_not_work_when_sharing_is_off(device, fake_db, base_url, errors):
    _, owner = device('u1')
    login(owner)
    add_trip(owner, trip(id='tp', title='비공개 여행', access='restricted'))
    settle(owner, fake_db)
    tok = [t['link_token'] for t in fake_db.t['trips'] if t['title'] == '비공개 여행'][0]

    _, friend = device('u2')
    friend.goto(f'{base_url}/?join={tok}')
    friend.wait_for_timeout(500)
    login(friend)
    friend.wait_for_timeout(2000)
    assert not friend.evaluate("D.trips.some(t => t.title === '비공개 여행')")
    assert not any(m.get('user_id') == 'u2' for m in fake_db.t['trip_members'])
    assert not errors
