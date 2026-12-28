"""경비 직접 추가: 개인 / N빵."""


def open_budget(pg):
    tid = pg.evaluate('TN_APP.data().trips.find(t => t.members && t.members.length > 2).id')
    pg.evaluate('id => TN_APP.commit((D, S) => { S.view = "trip"; S.id = id; S.sec = "budget" })', tid)
    pg.wait_for_timeout(200)
    return pg.evaluate('okM(T()).map(m => m.id)')


def state(pg):
    return pg.evaluate("""({
      mode: document.querySelector('[name=emode]:checked').value,
      listHidden: document.getElementById('eSpW').hidden,
      shown: [...document.querySelectorAll('[data-spm]')].filter(l => !l.hidden).map(l => l.dataset.spm),
      checked: [...document.querySelectorAll('[name=sp]:checked')].map(x => x.value),
      note: document.getElementById('eSpN').textContent })""")


def last_expense(pg):
    return pg.evaluate('(({x, a, payer, split}) => ({x, a, payer, split}))(T().exp.at(-1))')


def add(pg, title, amount):
    pg.fill('#eX', title)
    pg.fill('#eA', str(amount))
    pg.click('#expF button.ac')
    pg.wait_for_timeout(200)


def test_payer_is_left_out_of_settle_list(local_app, errors):
    pg = local_app('basic')
    m = open_budget(pg)
    s = state(pg)
    assert s['mode'] == 'split'
    assert m[0] not in s['shown'], '결제한 사람은 정산받을 사람 목록에 없어야 해요'
    pg.select_option('#eP', m[1])
    s = state(pg)
    assert m[1] not in s['shown'] and m[0] in s['shown']
    assert not errors


def test_personal_expense_has_only_payer(local_app, errors):
    pg = local_app('basic')
    m = open_budget(pg)
    pg.select_option('#eP', m[1])
    pg.click('label:has([name=emode][value=mine]) span')
    assert state(pg)['listHidden']
    add(pg, '택시', 3000)
    e = last_expense(pg)
    assert e == {'x': '택시', 'a': 3000, 'payer': m[1], 'split': [m[1]]}
    assert state(pg)['mode'] == 'mine', '마지막으로 고른 방식을 기억해요'
    assert not errors


def test_split_expense_payer_plus_chosen_people(local_app, errors):
    pg = local_app('basic')
    m = open_budget(pg)
    pg.click('label:has([name=emode][value=split]) span')
    pg.select_option('#eP', m[2])
    pg.click(f'[data-spm="{m[0]}"]')  # 한 명 빼기
    assert '2명' in state(pg)['note']
    add(pg, '저녁', 9000)
    e = last_expense(pg)
    assert e['payer'] == m[2]
    assert sorted(e['split']) == sorted([m[2]] + [x for x in m if x not in (m[0], m[2])])
    assert not errors


def test_split_needs_someone_to_settle_with(local_app, errors):
    pg = local_app('basic')
    m = open_budget(pg)
    pg.click('label:has([name=emode][value=split]) span')
    for x in m[1:]:
        pg.click(f'[data-spm="{x}"]')
    assert '한 명 이상' in state(pg)['note']
    n = pg.evaluate('T().exp.length')
    add(pg, '안 들어가야 함', 10)
    assert pg.evaluate('T().exp.length') == n
    assert not errors
