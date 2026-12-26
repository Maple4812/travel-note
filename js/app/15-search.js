/* 여행 노트 — 빠른 검색
 * Ctrl/⌘+K 검색창
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
/* 빠른 검색 (Ctrl/⌘+K, '/', 위쪽 검색 버튼): 섹션·여행·일정·경비·기록·준비물을 찾아서 바로 이동 */
const SECK = {
  dates: '날짜 기간 디데이 D-day 출발',
  places: '여행지 도시 경로 나라',
  flight: '항공권 비행기 항공 티켓 공항',
  weather: '날씨 기온 비 우산 눈 예보',
  fx: '환율 환전 통화 엔 달러 유로 돈',
  hotel: '숙소 호텔 숙박 체크인',
  spots: '추천 장소 관광 명소 볼거리',
  food: '식당 맛집 음식 밥 카페',
  sched: '일정표 시간표 스케줄 타임테이블 계획',
  review: '기록 일기 사진 별점 메모 공유',
  budget: '경비 정산 지출 가계부 N빵 엔빵 돈',
  pack: '준비물 짐 체크리스트 챙길',
  docs: '문서 여권 비자 서류 예약 확인서'
};
const qcho = s =>
  [...s]
    .map(c => {
      const k = c.charCodeAt(0) - 0xac00;
      return k >= 0 && k < 11172
        ? 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(k / 588)]
        : c;
    })
    .join('');
const qnorm = s =>
  String(s || '')
    .toLowerCase()
    .replace(/\s+/g, '');
function qsMatch(q, kw) {
  if (!q) return true;
  const k = qnorm(kw);
  if (k.includes(q)) return true;
  return /^[ㄱ-ㅎ]+$/.test(q) && qcho(k).includes(q);
}
function qsItems() {
  const out = [],
    t = S.view === 'trip' ? T() : null,
    add = o => out.push(o);
  if (t) {
    secList(t).forEach(([k, l, i]) =>
      add({
        g: '이 여행',
        l,
        sub: '',
        i,
        kw: l + ' ' + (SECK[k] || ''),
        go: () => {
          setSec(k);
        }
      })
    );
    t.stops.forEach(s =>
      add({
        g: '여행지',
        l: s.c,
        sub: `${ci(s).co} · ${md(s.from)}–${md(s.to)}`,
        i: 'pin',
        kw: s.c + ' ' + ci(s).co,
        go: () => setSec('places'),
        c: 1
      })
    );
    t.ev.forEach(e =>
      add({
        g: '일정',
        l: e.title,
        sub: `${mdw(e.d)} ${e.s}${e.loc ? ' · ' + e.loc : ''}`,
        i: 'clk',
        kw: `${e.title} ${e.loc || ''} ${e.memo || ''}`,
        go: () => {
          setSec('sched');
          S.focus = e.d;
          S.vday = e.d;
        },
        c: 1
      })
    );
    t.exp.forEach(e =>
      add({
        g: '경비',
        l: e.x,
        sub: `${money(e.a, e.cur)}${e.d ? ' · ' + mdw(e.d) : ' · 사전 결제'}`,
        i: 'won',
        kw: `${e.x} ${e.cat || ''}`,
        go: () => setSec('budget'),
        c: 1
      })
    );
    (t.jr || []).forEach(
      j =>
        j.text &&
        add({
          g: '기록',
          l: j.text.length > 40 ? j.text.slice(0, 40) + '…' : j.text,
          sub: mdw(j.d),
          i: 'pen',
          kw: j.text,
          go: () => setSec('review'),
          c: 1
        })
    );
    t.pack.forEach(x =>
      add({
        g: '준비물',
        l: x.x,
        sub: x.d ? '챙김' : '아직',
        i: 'chk',
        kw: x.x,
        go: () => setSec('pack'),
        c: 1
      })
    );
  }
  D.trips
    .filter(x => x !== t)
    .sort((a, b) => b.start.localeCompare(a.start))
    .forEach(x =>
      add({
        g: '여행',
        l: x.title,
        sub: `${md(x.start)}–${md(x.end)} · ${x.stops.map(s => s.c).join(' · ')}${x.status === 'done' ? ' · 다녀온 여행' : ''}`,
        i: x.status === 'done' ? 'hist' : 'pl',
        kw: x.title + ' ' + x.stops.map(s => s.c + ' ' + ci(s).co).join(' '),
        go: () => {
          S.view = 'trip';
          S.id = x.id;
          S.sec = '';
        }
      })
    );
  [
    ['new', '새 여행 계획하기', 'plus', '새 여행 만들기 추가'],
    ['past', '여행 돌아보기', 'hist', '지난 여행 다녀온'],
    ['settings', '설정', 'gear', '설정 계정 로그아웃 테마 단위']
  ].forEach(([k, l, i, kw]) =>
    add({
      g: '이동',
      l,
      sub: '',
      i,
      kw: l + ' ' + kw,
      go: () => {
        const b = document.querySelector(`[data-go="${k}"]`);
        if (b) b.click();
      },
      nav: 1
    })
  );
  return out;
}
const QS = { on: false, i: 0, list: [] };
function qsOpen() {
  if (QS.on) return;
  closeM();
  QS.on = true;
  QS.i = 0;
  let el = $('#qs');
  if (!el) {
    el = document.createElement('div');
    el.id = 'qs';
    el.className = 'qs';
    document.body.append(el);
  }
  el.innerHTML = `<div class="qsb" role="dialog" aria-label="빠른 검색"><div class="qsi">${ic('srch', 18)}<input id="qsIn" placeholder="섹션, 일정, 경비, 기록, 여행 이름…" autocomplete="off" aria-label="검색어"><kbd>Esc</kbd></div><div class="qsl" id="qsL" role="listbox"></div><div class="qsf mut"><span>방향키 이동</span><span>Enter 열기</span><span>초성 검색 OK (예: ㅎㅇ → 환율)</span></div></div>`;
  el.classList.add('on');
  const inp = $('#qsIn');
  inp.addEventListener('input', () => {
    QS.i = 0;
    qsDraw();
  });
  inp.addEventListener('keydown', qsKey);
  qsDraw();
  setTimeout(() => inp.focus(), 0);
}
function qsClose() {
  QS.on = false;
  const el = $('#qs');
  if (el) el.classList.remove('on');
}
function qsDraw() {
  const raw = $('#qsIn').value.trim(),
    q = qnorm(raw),
    all = qsItems();
  let L = all.filter(o => (q ? qsMatch(q, o.kw) : !o.c));
  if (!q) {
    let tn = 0;
    L = L.filter(o => o.g !== '여행' || ++tn <= 6);
  }
  if (q) {
    const cnt = {};
    L = L.filter(o => (cnt[o.g] = (cnt[o.g] || 0) + 1) <= 6).slice(0, 40);
  }
  QS.list = L;
  if (QS.i >= L.length) QS.i = 0;
  let g = '',
    hs = '';
  const hl = s => {
    if (!raw) return esc(s);
    const i = s.toLowerCase().indexOf(raw.toLowerCase());
    return i < 0
      ? esc(s)
      : esc(s.slice(0, i)) +
          '<mark>' +
          esc(s.slice(i, i + raw.length)) +
          '</mark>' +
          esc(s.slice(i + raw.length));
  };
  const grid = !q;
  L.forEach((o, n) => {
    if (o.g !== g) {
      if (grid && g) hs += '</div>';
      g = o.g;
      hs += `<div class="qsg">${g}</div>` + (grid ? '<div class="qsgr">' : '');
    }
    hs += `<button type="button" class="qso ${grid ? 'tile' : ''} ${n === QS.i ? 'on' : ''}" data-qs="${n}" role="option" aria-selected="${n === QS.i}">${ic(o.i, grid ? 20 : 16)}<span><b>${hl(o.l)}</b>${o.sub && !grid ? `<small>${esc(o.sub)}</small>` : ''}</span></button>`;
  });
  if (grid && g) hs += '</div>';
  $('#qsL').innerHTML =
    hs || `<p class="empty" style="margin:18px">‘${esc(raw)}’에 맞는 결과가 없어요</p>`;
  const on = $('#qsL .qso.on');
  if (on) on.scrollIntoView({ block: 'nearest' });
}
function qsGo(n) {
  const o = QS.list[n];
  if (!o) return;
  qsClose();
  if (o.nav) return o.go();
  o.go();
  S.ks = 0;
  render();
}
function qsKey(e) {
  if (/^Arrow(Down|Up|Left|Right)$/.test(e.key)) {
    const grid = !$('#qsIn').value.trim();
    if (!grid && /Left|Right/.test(e.key)) return;
    e.preventDefault();
    const n = QS.list.length;
    if (!n) return;
    let st = /Down|Right/.test(e.key) ? 1 : -1;
    if (grid && /Up|Down/.test(e.key)) {
      const cur = $('#qsL .qso.on'),
        gr = cur && cur.parentElement,
        cols = gr ? getComputedStyle(gr).gridTemplateColumns.split(' ').length : 1;
      st *= cols;
      const nx = QS.i + st;
      if (nx < 0 || nx >= n) st = st > 0 ? 1 : -1;
      else {
        QS.i = nx;
        return qsDraw();
      }
    }
    QS.i = (QS.i + st + n) % n;
    qsDraw();
  } else if (e.key === 'Enter') {
    if (e.isComposing) return;
    e.preventDefault();
    qsGo(QS.i);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    qsClose();
  }
}
document.addEventListener(
  'click',
  e => {
    if (!QS.on) return;
    const o = e.target.closest('[data-qs]');
    if (o) {
      e.stopPropagation();
      return qsGo(+o.dataset.qs);
    }
    if (e.target.id === 'qs') {
      e.stopPropagation();
      qsClose();
    }
  },
  true
);
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
    if (S.boot || $('#gate')) return;
    e.preventDefault();
    QS.on ? qsClose() : qsOpen();
  } else if (
    e.key === '/' &&
    !QS.on &&
    !e.target.closest('input,textarea,select,[contenteditable="true"]') &&
    !$('#ov').classList.contains('on') &&
    !S.boot &&
    !$('#gate')
  ) {
    e.preventDefault();
    qsOpen();
  }
});

/* ---------- 클릭 처리 (빠른 검색) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(22, function clickSearch(e, b, d, t) {
  if (d.act === 'qs') return qsOpen();
  return NEXT;
});
