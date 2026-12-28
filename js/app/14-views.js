/* 여행 노트 — 다른 화면
 * 여행 돌아보기(세계 지도), 새 여행, 설정, 공유·초대, 로그인, 공개 링크
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
/* 다녀온 여행 지도 */
let WORLD = null,
  WLOAD = null;
function loadWorld() {
  if (WORLD) return Promise.resolve(WORLD);
  if (WLOAD) return WLOAD;
  WLOAD = new Promise((res, rej) => {
    window.jsVectorMap = {
      addMap: (n, d) => {
        WORLD = d;
        res(d);
      }
    };
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/jsvectormap@1.5.3/dist/maps/world.js';
    sc.onerror = () => {
      WLOAD = null;
      rej();
    };
    document.head.append(sc);
  });
  return WLOAD;
}
function wpt(lat, lng) {
  const W = WORLD,
    R = 6381372,
    rd = Math.PI / 180,
    c = W.projection.centralMeridian,
    x = R * (lng - c) * rd,
    y = (-R * Math.log(Math.tan((45 + 0.4 * lat) * rd))) / 0.8,
    ins = W.insets[0],
    b = ins.bbox;
  if (x < b[0].x || x > b[1].x) return null;
  return {
    x: ((x - b[0].x) / (b[1].x - b[0].x)) * ins.width + ins.left,
    y: ((y - b[0].y) / (b[1].y - b[0].y)) * ins.height + ins.top
  };
}
function wData() {
  const done = D.trips.filter(t => t.status === 'done'),
    plan = D.trips.filter(t => t.status === 'plan');
  const vis = new Set(done.flatMap(t => t.stops.map(s => s.co))),
    pl = new Set(plan.flatMap(t => t.stops.map(s => s.co)).filter(c => !vis.has(c)));
  const cities = new Map();
  done.forEach(t =>
    t.stops.forEach(s => {
      const k = s.co + '|' + s.c,
        p = cityPos(s);
      const o = cities.get(k) || { n: s.c, co: s.co, lat: p.lat, lon: p.lon, trips: [] };
      if (!o.trips.includes(t)) o.trips.push(t);
      cities.set(k, o);
    })
  );
  return { done, plan, vis, pl, cities };
}
const WKO = {
  GL: '그린란드',
  _2: '소말릴란드',
  _1: '코소보',
  _0: '북키프로스',
  PR: '푸에르토리코',
  PS: '팔레스타인',
  EH: '서사하라',
  FK: '포클랜드 제도',
  KP: '북한',
  TF: '프랑스령 남방 및 남극 지역'
};
const wName = k => CO[k]?.n || WKO[k] || WORLD?.paths[k]?.name || k;
let WV = null;
const WB = () => [0, 0, WORLD.width, WORLD.height];
function wSet(v) {
  WV = v;
  const sv = $('#wsvg');
  if (!sv) return;
  sv.setAttribute('viewBox', v.join(' '));
  const k = v[2] / WORLD.width;
  sv.querySelectorAll('.wd circle').forEach(c =>
    c.setAttribute('r', (c.classList.contains('in') ? 2.2 : 5.5) * k)
  );
  const full = $('.wfull');
  if (full) full.hidden = k > 0.97;
  sv.classList.toggle('zoomed', k < 0.97);
  const zb = document.querySelectorAll('.wzb button');
  if (zb.length) {
    zb[0].disabled = k < 0.03;
    zb[1].disabled = k > 0.97;
  }
}
function wClamp(v) {
  const b = WB(),
    w = Math.min(b[2], Math.max(18, v[2])),
    h = (w * b[3]) / b[2];
  let x = v[0] + (v[2] - w) / 2,
    y = v[1] + (v[3] - h) / 2;
  x = Math.max(b[0] - w * 0.2, Math.min(b[0] + b[2] - w * 0.8, x));
  y = Math.max(b[1] - h * 0.2, Math.min(b[1] + b[3] - h * 0.8, y));
  if (w >= b[2] - 0.5) {
    x = b[0];
    y = b[1];
  }
  return [x, y, w, h];
}
function wZoomAt(cx, cy, f) {
  const v = WV || WB(),
    w = v[2] / f,
    h = v[3] / f;
  wAnim(wClamp([cx - (cx - v[0]) / f, cy - (cy - v[1]) / f, w, h]));
}
function wSvgPt(e) {
  const sv = $('#wsvg'),
    pt = sv.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  return pt.matrixTransform(sv.getScreenCTM().inverse());
}
let WCT = null,
  WP = null;
let WAN = 0;
function wAnim(to) {
  const id = ++WAN,
    from = WV || WB(),
    t0 = performance.now(),
    dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 480;
  const step = now => {
    if (id !== WAN) return;
    const p = Math.min(1, (now - t0) / dur),
      e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    wSet(from.map((f, i) => f + (to[i] - f) * e));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/* 휠로 확대·축소: 마우스가 있는 곳을 중심으로 바로 바꿔요 (애니메이션 없이 휠을 따라가요) */
function wZoomNow(cx, cy, f) {
  WAN++;
  const v = WV || WB();
  wSet(wClamp([cx - (cx - v[0]) / f, cy - (cy - v[1]) / f, v[2] / f, v[3] / f]));
}
function wZoomClient(x, y, dy) {
  const sv = $('#wsvg');
  if (!sv || !WORLD) return;
  const p = wSvgPt({ clientX: x, clientY: y });
  wZoomNow(p.x, p.y, Math.exp(-dy * 0.0022));
}
/* 지도 칸 안에서 스스로 스크롤되는 곳(나라 정보·여행 목록)을 찾아요 */
function wScroller(el) {
  while (el && !el.classList?.contains('wbox')) {
    if (
      el.scrollHeight > el.clientHeight + 1 &&
      /(auto|scroll)/.test(getComputedStyle(el).overflowY)
    )
      return el;
    el = el.parentElement;
  }
  return null;
}
document.addEventListener(
  'wheel',
  e => {
    if (!e.target.closest?.('.wbox') || !WORLD) return;
    if (e.target.closest('.wpan')) {
      const sc = wScroller(e.target);
      if (sc && !e.ctrlKey) {
        e.preventDefault();
        sc.scrollTop += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      } else e.preventDefault();
      return;
    }
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    wZoomClient(e.clientX, e.clientY, Math.max(-240, Math.min(240, dy)));
  },
  { passive: false }
);
/* 휠 신호 없이 화면을 직접 스크롤하는 마우스 프로그램(부드러운 스크롤)용: 지도 위에 있는 동안 일정 칸을 잠그고
   보이지 않는 칸으로 스크롤을 받아 확대·축소로 바꿔요 (채팅 창과 같은 방식) */
const WDS = { on: false, mid: 0, prev: 0, sp: null, last: 0, t: 0, rc: 0, x: 0, y: 0 };
function wdsOff() {
  clearTimeout(WDS.t);
  clearTimeout(WDS.rc);
  if (!WDS.on) return;
  WDS.on = false;
  const H = document.documentElement,
    B = document.body,
    v = $('#view');
  H.scrollTop = 0;
  WDS.sp?.remove();
  H.style.overflowY = '';
  H.style.scrollbarWidth = '';
  B.style.position = '';
  B.style.inset = '';
  if (v) v.style.overflowY = '';
}
function wdsOn() {
  clearTimeout(WDS.t);
  if (WDS.on || document.body.style.position === 'fixed' || matchMedia('(max-width:820px)').matches)
    return;
  const H = document.documentElement,
    B = document.body,
    v = $('#view');
  if (!WDS.sp) {
    WDS.sp = document.createElement('div');
    WDS.sp.setAttribute('aria-hidden', 'true');
    WDS.sp.style.cssText = 'height:400vh;width:1px;pointer-events:none;visibility:hidden';
  }
  WDS.on = true;
  B.style.position = 'fixed';
  B.style.inset = '0';
  H.style.overflowY = 'auto';
  H.style.scrollbarWidth = 'none';
  H.append(WDS.sp);
  if (v) v.style.overflowY = 'hidden';
  WDS.mid = Math.round((H.scrollHeight - innerHeight) / 2);
  H.scrollTop = WDS.mid;
  WDS.prev = H.scrollTop;
}
function wdsLeave(now) {
  clearTimeout(WDS.t);
  if (!WDS.on) return;
  if (!now && Date.now() - WDS.last < 450) {
    WDS.t = setTimeout(() => wdsLeave(), 120);
    return;
  }
  wdsOff();
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || !e.target.closest?.('.wbox')) return;
  WDS.x = e.clientX;
  WDS.y = e.clientY;
  wdsOn();
});
document.addEventListener(
  'pointermove',
  e => {
    if (WDS.on) {
      WDS.x = e.clientX;
      WDS.y = e.clientY;
    }
  },
  { passive: true }
);
document.addEventListener('pointerout', e => {
  if (!WDS.on || !e.target.closest?.('.wbox') || e.relatedTarget?.closest?.('.wbox')) return;
  wdsLeave(!!e.relatedTarget?.closest?.('#chat'));
});
document.addEventListener(
  'scroll',
  e => {
    if (!WDS.on || e.target !== document) return;
    if (!$('#wsvg')) {
      wdsOff();
      return;
    }
    const H = document.documentElement,
      cur = H.scrollTop,
      d = cur - WDS.prev;
    WDS.prev = cur;
    if (Math.abs(d) < 0.5) return;
    WDS.last = Date.now();
    const ov = document.elementFromPoint(WDS.x, WDS.y);
    if (ov && ov.closest('.wpan')) {
      const sc = wScroller(ov);
      if (sc) sc.scrollTop += d;
    } else wZoomClient(WDS.x, WDS.y, Math.max(-240, Math.min(240, d)));
    const room = H.scrollHeight - innerHeight;
    clearTimeout(WDS.rc);
    if (cur < innerHeight * 0.5 || cur > room - innerHeight * 0.5) {
      H.scrollTop = WDS.mid;
      WDS.prev = H.scrollTop;
    } else
      WDS.rc = setTimeout(() => {
        if (WDS.on) {
          H.scrollTop = WDS.mid;
          WDS.prev = H.scrollTop;
        }
      }, 500);
  },
  true
);
function wZoom(k) {
  const sv = $('#wsvg'),
    el = sv?.querySelector(`path[data-wc="${k}"]`);
  if (!el) return;
  const W = wData(),
    pts = [...W.cities.values()]
      .filter(c => c.co === k)
      .map(c => wpt(c.lat, c.lon))
      .filter(Boolean),
    base = WB(),
    asp = base[2] / base[3];
  let cx, cy, w, h;
  if (pts.length) {
    const xs = pts.map(p => p.x),
      ys = pts.map(p => p.y);
    cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const bb = el.getBBox();
    w = Math.max((Math.max(...xs) - Math.min(...xs)) * 1.8, Math.min(bb.width * 1.3, 160), 70);
    h = Math.max((Math.max(...ys) - Math.min(...ys)) * 1.8, 40);
  } else {
    const bb = el.getBBox();
    cx = bb.x + bb.width / 2;
    cy = bb.y + bb.height / 2;
    w = Math.max(bb.width * 1.4, 70);
    h = bb.height * 1.4;
  }
  if (h * asp > w) w = h * asp;
  w = Math.min(w, base[2]);
  h = w / asp;
  wAnim([cx - w / 2, cy - h / 2, w, h]);
  wPanel(k);
  sv.querySelectorAll('path.sel').forEach(p => p.classList.remove('sel'));
  el.classList.add('sel');
}
function wReset() {
  wAnim(WB());
  const pn = $('#wpan');
  if (pn) {
    pn.classList.remove('on');
    pn.innerHTML = '';
  }
  $('#wsvg')
    ?.querySelectorAll('path.sel')
    .forEach(p => p.classList.remove('sel'));
}
function tcard(t) {
  return `<button class="wtc" data-go="trip:${esc(t.id)}"><span class="wcv">${cover(t)}</span><span class="wtb"><b>${esc(t.title)}</b><small>${t.start.slice(0, 4)}. ${md(t.start)} – ${md(t.end)} · ${t.stops.map(s => esc(s.c)).join(', ')}</small>${t.status === 'done' ? `<small class="st">${'★'.repeat(t.rate || 0)}<span>${'★'.repeat(5 - (t.rate || 0))}</span></small>` : '<small class="chip t" style="justify-self:start">계획 중</small>'}</span>${ic('arr', 16)}</button>`;
}
function wPanel(k) {
  const pn = $('#wpan');
  if (!pn) return;
  if (k === 'KP') {
    pn.innerHTML = `<div class="wph"><b>북한</b><span class="chip" style="background:color-mix(in srgb,var(--red) 15%,transparent);color:var(--red)">출입 금지</span><span class="sp"></span><button class="ib" data-wreset aria-label="닫기">${ic('x', 16)}</button></div><p class="nope">여기는 가면 안 돼요!</p><p class="sub" style="margin:4px 0 2px">통일부 승인 없이는 갈 수 없는 곳이에요. 다른 나라를 골라 보세요.</p>`;
    pn.classList.remove('on');
    void pn.offsetWidth;
    pn.classList.add('on', 'shake');
    setTimeout(() => pn.classList.remove('shake'), 600);
    $('#wsvg path[data-wc="KP"]')?.classList.add('nopef');
    setTimeout(() => $('#wsvg path[data-wc="KP"]')?.classList.remove('nopef'), 900);
    return;
  }
  const W = wData(),
    nm = wName(k),
    dt = W.done.filter(t => t.stops.some(s => s.co === k)),
    pt = W.plan.filter(t => t.stops.some(s => s.co === k)),
    cs = [...W.cities.values()].filter(c => c.co === k);
  pn.innerHTML = `<div class="wph"><b>${esc(nm)}</b>${dt.length ? `<span class="chip a">다녀옴 ${dt.length}번</span>` : pt.length ? '<span class="chip t">계획 중</span>' : ''}<span class="sp"></span><button class="ib" data-wreset aria-label="닫기">${ic('x', 16)}</button></div>
 ${cs.length ? `<div class="wcs">${cs.map(c => `<span class="chip">${esc(c.n)}${c.trips.length > 1 ? ' · ' + c.trips.length + '번' : ''}</span>`).join('')}</div>` : ''}
 ${dt.length || pt.length ? `<div class="wtl">${[...dt.sort((a, b) => b.start.localeCompare(a.start)), ...pt].map(tcard).join('')}</div>` : `<p class="sub" style="margin:6px 0 10px">아직 가 보지 않은 나라예요.</p>${CO[k] ? `<button class="btn sm ac" data-wplan="${k}">${ic('plus', 14)}${esc(nm)} 여행 계획하기</button>` : ''}`}`;
  pn.classList.add('on');
}
async function drawWorld() {
  const el = $('#wmap');
  if (!el) return;
  try {
    await loadWorld();
  } catch (e) {
    el.innerHTML = '<p class="sub" style="padding:20px">지도를 불러오지 못했어요.</p>';
    return;
  }
  if (!$('#wmap')) return;
  const W = wData();
  WV = WB();
  const paths = Object.entries(WORLD.paths)
    .map(
      ([k, v]) =>
        `<path d="${v.path}" data-wc="${k}" class="${W.vis.has(k) ? 'v' : W.pl.has(k) ? 'p' : ''}"><title>${esc(wName(k))}${W.vis.has(k) ? ' · 다녀옴' : W.pl.has(k) ? ' · 계획 중' : ''}</title></path>`
    )
    .join('');
  const dots = [...W.cities.values()]
    .map((c, i) => {
      const p = wpt(c.lat, c.lon);
      return p
        ? `<g class="wd" style="animation-delay:${300 + i * 80}ms"><circle cx="${p.x}" cy="${p.y}" r="5.5"/><circle cx="${p.x}" cy="${p.y}" r="2.2" class="in"/><title>${esc(c.n)} · ${esc(c.trips.map(t => t.title).join(', '))}</title></g>`
        : '';
    })
    .join('');
  el.innerHTML = `<div class="wbox"><svg id="wsvg" viewBox="${WV.join(' ')}" role="img" aria-label="다녀온 나라 지도"><rect class="wsea" x="-2000" y="-2000" width="5000" height="5000" data-wreset/>${paths}${dots}</svg><button class="btn sm wfull" data-wreset hidden>${ic('back', 14)}전체 보기</button><div class="wzb"><button data-wz="1" aria-label="확대" title="확대">+</button><button data-wz="-1" aria-label="축소" title="축소">−</button></div><div class="wpan" id="wpan"></div></div>
 <div class="wleg"><span><i class="v"></i>다녀온 나라 ${W.vis.size}곳</span>${W.pl.size ? `<span><i class="p"></i>계획 중 ${W.pl.size}곳</span>` : ''}<span><i class="d"></i>다녀온 도시 ${W.cities.size}곳</span><button class="winfo" data-act="wlist" aria-label="나라·도시 목록 보기" title="나라·도시 목록 보기">i</button><span class="sub wtip">나라 누르기 · 두 번 눌러 확대 · 끌어서 이동</span></div>`;
}
function wList() {
  const W = wData(),
    byCo = k => [...W.cities.values()].filter(c => c.co === k);
  const row = (k, trips, cities) =>
    `<button class="wlr" data-wgo="${k}"><span class="wln"><b>${esc(CO[k]?.n || k)}</b><small>${trips.length}번 · 최근 ${trips
      .map(t => t.start)
      .sort()
      .at(-1)
      .slice(0, 7)
      .replace(
        '-',
        '.'
      )}</small></span><span class="wcs">${cities.map(c => `<span class="chip">${esc(c.n)}</span>`).join('')}</span></button>`;
  const vis = [...W.vis]
    .map(k => [k, W.done.filter(t => t.stops.some(s => s.co === k))])
    .sort((a, b) => b[1].length - a[1].length || CO[a[0]].n.localeCompare(CO[b[0]].n, 'ko'));
  const pl = [...new Set(W.plan.flatMap(t => t.stops.map(s => s.co)))].map(k => [
    k,
    W.plan.filter(t => t.stops.some(s => s.co === k))
  ]);
  modal(`<h3>나의 여행 지도</h3><p class="mut" style="font-size:14px">나라를 누르면 지도에서 그 나라로 이동해요.</p>
 <div class="pls" style="padding-left:0">다녀온 나라 ${W.vis.size}곳 · 도시 ${W.cities.size}곳</div>${vis.map(([k, ts]) => row(k, ts, byCo(k))).join('') || '<p class="empty">아직 다녀온 여행이 없어요.</p>'}
 ${pl.length ? `<div class="pls" style="padding-left:0;margin-top:8px">계획 중</div>${pl.map(([k, ts]) => `<button class="wlr" data-wgo="${k}"><span class="wln"><b>${esc(CO[k]?.n || k)}</b><small>${ts.map(t => esc(t.title)).join(', ')}</small></span><span class="wcs">${[...new Set(ts.flatMap(t => t.stops.filter(s => s.co === k).map(s => s.c)))].map(c => `<span class="chip t">${esc(c)}</span>`).join('')}</span></button>`).join('')}` : ''}
 <div class="mf"><button class="btn" data-act="close">닫기</button></div>`);
}
/* 공유(초대) */
const RN = { owner: '소유자', editor: '편집자', viewer: '뷰어' };
function invite() {
  const t = T();
  const live = !!(window.TN_AUTH && S.user),
    can = !live || t.own !== false;
  const pend = m =>
    live ? m.id !== 'me' && m.role !== 'owner' && !!m.email && !m.linked : m.st === 'pending';
  const link = live && t.ltok && window.TN_SYNC ? TN_SYNC.joinUrl(t) : '';
  modal(`<h3>‘${esc(t.title)}’ 공유</h3><p class="mut" style="font-size:14px">${live ? '초대한 이메일로 로그인하면 초대가 보이고, 수락하면 이 여행을 함께 볼 수 있어요. 아래 링크를 직접 보내 줘도 돼요.' : '이메일로 초대를 보내면, 상대가 수락한 뒤에 이 여행 계획에 접근할 수 있어요.'}</p>
 ${can ? `<form id="invF" style="display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:8px;margin:14px 0 6px"><input id="iE" type="email" placeholder="친구 이메일 추가" required aria-label="이메일"><select id="iR" aria-label="권한"><option value="editor">편집자</option><option value="viewer">뷰어</option></select><button class="btn ac" style="grid-column:1/-1">초대 보내기</button></form>` : `<p class="note" style="margin:12px 0">멤버 초대와 권한 변경은 여행을 만든 사람만 할 수 있어요.</p>`}
 <div class="pls" style="padding-left:0">액세스 권한이 있는 사람</div>
 ${t.members.map(m => `<div class="mem">${avatar(t, m)}<span>${esc(mName(t, m.id))}${m.id === 'me' ? ' (나)' : ''}<small>${esc(m.email || (live && m.id !== 'me' && !m.linked ? '이름만 있는 동행 · 경비 나누기용' : ''))}${pend(m) ? ' · 초대 대기 중' : ''}</small></span>${m.role === 'owner' ? '<span class="mut" style="font-size:14px">소유자</span>' : m.id === 'me' || !can ? `<span class="mut" style="font-size:14px">${RN[m.role] || ''}</span>` : `${!live && m.st === 'pending' ? `<button class="btn sm" data-accept="${m.id}" title="시제품용: 상대가 수락한 상황을 흉내 내요">수락 처리</button>` : ''}${live && !m.email && !m.linked ? `<button class="btn sm" data-invm="${m.id}">이메일로 초대</button>` : ''}<select data-role="${m.id}" aria-label="권한"><option value="editor" ${m.role === 'editor' ? 'selected' : ''}>편집자</option><option value="viewer" ${m.role === 'viewer' ? 'selected' : ''}>뷰어</option><option value="remove">액세스 삭제</option></select>`}</div>`).join('')}
 <div class="pls" style="padding-left:0;margin-top:8px">일반 액세스</div>
 <div class="acc"><span class="ico">${ic(t.access === 'link' ? 'globe' : 'lock')}</span><div><select id="acc" aria-label="일반 액세스" ${t.role === 'viewer' ? 'disabled' : ''}><option value="restricted" ${t.access !== 'link' ? 'selected' : ''}>제한됨</option><option value="link" ${t.access === 'link' ? 'selected' : ''}>링크가 있는 모든 사용자</option></select><div class="sub">${t.access === 'link' ? '로그인한 사람은 링크로 들어올 수 있어요' : '초대받은 사람만 열 수 있어요'}</div></div>${t.access === 'link' ? `<select id="lrole" aria-label="링크 권한" ${t.role === 'viewer' ? 'disabled' : ''}><option value="viewer" ${t.lrole !== 'editor' ? 'selected' : ''}>뷰어</option><option value="editor" ${t.lrole === 'editor' ? 'selected' : ''}>편집자</option></select>` : ''}</div>
 <div class="mf">${live ? (link ? `<button class="btn" data-copy="${esc(link)}">${ic('share', 16)}링크 복사</button>` : `<button class="btn" disabled title="계정에 저장되면 링크가 생겨요">${ic('share', 16)}링크 준비 중</button>`) : `<button class="btn" data-copy="https://tripnote.example/t/${esc(t.id)}">${ic('share', 16)}링크 복사</button>`}<span class="sp"></span><button class="btn ac" data-act="close">완료</button></div>
 <p class="note">${live ? (t.access === 'link' ? '링크를 받은 사람은 로그인하면 바로 이 여행에 들어와요. ' : '링크로 들어오게 하려면 일반 액세스를 ‘링크가 있는 모든 사용자’로 바꿔 주세요. ') + '초대한 이메일로 로그인하면 초대가 보여요.' : '시제품이라 실제 메일은 가지 않아요. 실제 서비스에서는 로그인·메일 발송 서버가 초대와 권한을 처리해요.'}</p>`);
}
function inviteMember(t, m) {
  modal(`<h3>‘${esc(m.name || '동행')}’님을 이메일로 초대</h3><p class="mut" style="font-size:14px">이 이메일로 로그인해 초대를 수락하면, 지금까지 ${esc(m.name || '이 동행')}님 앞으로 적힌 경비와 N빵 기록이 그대로 이어져요.</p>
 <form id="invmF" data-mid="${esc(m.id)}" style="display:grid;gap:8px;margin:14px 0 6px"><input id="imE" type="email" placeholder="이메일 주소" required aria-label="이메일"><button class="btn ac">초대하기</button></form><div class="mf"><button class="btn" data-act="close">취소</button></div>`);
}
function pastView() {
  const ps = D.trips
    .filter(t => t.status === 'done')
    .sort((a, b) => b.start.localeCompare(a.start));
  const cities = new Set(ps.flatMap(t => t.stops.map(s => s.co + s.c))),
    cos = new Set(ps.flatMap(t => t.stops.map(s => s.co)));
  return `<div class="wrap dt"><div class="pvh"><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">여행 돌아보기</h1><button class="btn ac" data-act="newpast">${ic('plus', 16)}지난 여행 기록하기</button></div><div class="wmap" id="wmap"><p class="sub" style="padding:20px">지도를 불러오는 중…</p></div><div class="stats"><div><span class="sub">다녀온 여행</span><b>${ps.length}번</b></div><div><span class="sub">나라</span><b>${cos.size}곳</b></div><div><span class="sub">도시</span><b>${cities.size}곳</b></div><div><span class="sub">여행한 날</span><b>${ps.reduce((a, t) => a + nights(t) + 1, 0)}일</b></div></div>
 <div class="grid">${ps.length ? ps.map((t, i) => `<button class="pcard" style="--i:${i}" data-go="trip:${esc(t.id)}"><div class="cv">${cover(t)}</div><div class="bd"><b style="font-size:17px">${esc(t.title)}</b><span class="sub">${t.start.slice(0, 4)}. ${md(t.start)} – ${md(t.end)} · ${t.stops.map(s => esc(s.c)).join(', ')}</span><span style="color:#f5a623">${'★'.repeat(t.rate || 0)}<span style="color:var(--line)">${'★'.repeat(5 - (t.rate || 0))}</span></span></div></button>`).join('') : '<p class="empty">여행 날짜가 지나면 자동으로 여기에 쌓여요.</p>'}</div></div>`;
}
const coverSrc = t => (t.coverMode === 'none' ? '' : t.coverPic || allPics(t)[0] || '');
function coverModal(t) {
  const pics = allPics(t),
    mode = t.coverPic ? 'custom' : t.coverMode === 'none' ? 'none' : 'auto',
    st = {
      custom: '직접 고른 사진이에요.',
      none: '기본 그림으로 고정했어요. 기록에 사진이 있어도 바뀌지 않아요.',
      auto: pics.length
        ? '기록 사진 중 첫 번째를 자동으로 쓰고 있어요.'
        : '기본 그림이에요. 기록에 사진을 올리면 자동으로 그 사진으로 바뀌어요.'
    }[mode];
  modal(`<h3>대표 사진</h3><p class="mut" style="font-size:14px">여행 돌아보기와 지도에서 이 여행을 대표하는 사진이에요.</p><div class="cvp">${cover(t)}</div><p class="sub" style="margin:8px 0 0">${st}</p>
 <div class="share"><label class="btn ac" style="cursor:pointer">${ic('img', 16)}사진 올리기<input type="file" id="cvIn" accept="image/*" style="display:none"></label>${mode !== 'auto' ? `<button class="btn" data-cvmode="auto">기록 사진에서 자동으로</button>` : ''}${mode !== 'none' ? `<button class="btn" data-cvmode="none">기본 그림으로</button>` : ''}</div>
 ${pics.length ? `<div class="tph" style="margin-top:16px">기록 사진에서 고르기</div><div class="cvg">${pics.map((p, i) => `<button class="${mode === 'custom' && t.coverPic === p ? 'on' : ''}" data-cvpick="${i}" aria-label="사진 ${i + 1}을 대표 사진으로"><img src="${esc(p)}" alt=""></button>`).join('')}</div>` : '<p class="note">여행 기록에 사진을 올리면 여기서 골라 대표 사진으로 쓸 수 있어요.</p>'}
 <div class="mf"><button class="btn" data-act="close">완료</button></div>`);
}
function cover(t) {
  const r = rng(t.id);
  const cs = t.stops.map(s => ci(s).cl);
  let g = `<rect width="400" height="120" fill="${cs[0]}"/>`;
  for (let i = 0; i < 14; i++) {
    const x = i * 30 + r() * 10,
      h = 30 + r() * 60,
      w = 18 + r() * 18;
    g += `<rect x="${x}" y="${120 - h}" width="${w}" height="${h}" fill="${cs[i % cs.length]}" style="filter:brightness(${0.72 + r() * 0.2})"/>`;
  }
  {
    const src = coverSrc(t);
    if (src)
      return `<img src="${esc(src)}" alt="" style="width:100%;height:100%;object-fit:cover">`;
  }
  g += `<circle cx="${300 + r() * 60}" cy="${30 + r() * 15}" r="16" fill="#fff" opacity=".85"/>`;
  return `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice">${g}</svg>`;
}
function newView() {
  const f = S.nf,
    c = f.dest && ci(f.dest),
    past = !!f.past;
  return `<div class="wrap dt" style="max-width:640px"><div class="seg nfm" role="tablist"><button type="button" class="${past ? '' : 'on'}" data-nfmode="plan">새 여행 계획하기</button><button type="button" class="${past ? 'on' : ''}" data-nfmode="past">지난 여행 기록하기</button></div><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">${past ? '지난 여행 기록하기' : '새 여행 계획하기'}</h1><p class="mut">${past ? '예전에 다녀온 여행도 사진과 이야기로 남겨 두세요. 이름과 여행지, 다녀온 날짜만 정하면 바로 여행 기록 화면이 열려요.' : '이름과 첫 여행지, 날짜만 정하면 대시보드가 만들어져요. 친구는 만든 뒤에 ‘공유’로 초대하세요.'}</p>
 <form id="newF" style="display:grid;gap:14px;margin-top:18px"><label>여행 이름<input id="nT" data-nf="t" value="${esc(f.t)}" placeholder="${past ? '예: 2019 여름 바르셀로나' : '예: 봄 교토 벚꽃 여행'}" required></label>
 <div class="lb"><span>첫 여행지</span><button type="button" class="dest" data-pickfor="new">${ic('pin', 16)}${c ? `${esc(c.n)} <small>${esc(c.co)}</small>` : '<span class="mut" style="font-weight:500">나라와 도시를 고르세요</span>'}<span style="margin-left:auto" class="mut">${ic('srch', 16)}</span></button></div>
 <div class="lb"><span>${past ? '다녀온 날짜' : '여행 기간'}</span>${dbtn('new', `${past ? f.s.slice(0, 4) + '. ' : ''}${mdw(f.s)} – ${mdw(f.e)}`, `${diff(f.s, f.e)}박 ${diff(f.s, f.e) + 1}일`)}</div>
 <button class="btn ac" style="min-height:48px;font-size:16px">${past ? '여행 기록 시작하기' : '대시보드 만들기'}</button></form></div>`;
}
function setView() {
  const s = D.set;
  return `<div class="wrap dt set"><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">설정</h1>
 <div class="sec"><h3>계정</h3><div class="form2"><label>이름<input data-me="name" value="${esc(D.me.name)}"></label><label>이메일<input type="email" data-me="email" value="${esc(D.me.email)}" ${S.user ? 'readonly title="로그인한 계정의 이메일이라 여기서 바꿀 수 없어요"' : ''}></label></div>${window.TN_AUTH ? (S.user ? `<div class="srw"><span>연결된 로그인<small>${esc(S.user.email || '이메일 없음')} · ${{ kakao: '카카오', google: 'Google' }[S.user.provider] || S.user.provider}로 로그인했어요</small></span><button class="btn sm dg" data-act="logout">로그아웃</button></div>` : `<div class="srw"><span>로그인<small>로그인하면 여러 기기에서 쓰고 친구와 함께 고칠 수 있어요</small></span><button class="btn sm ac" data-act="login">로그인</button></div>`) : `<div class="srw"><span>연결된 로그인<small>카카오 · Google 로그인은 실제 서비스(GitHub 버전)에서 동작해요</small></span><span class="chip">예시</span></div>`}</div>
 <div class="sec"><h3>환경설정</h3><div class="srw"><span>화면 모드<small>시스템을 고르면 기기 설정을 따라가요</small></span><div class="seg">${[
   ['system', '시스템'],
   ['light', '라이트'],
   ['dark', '다크']
 ]
   .map(
     ([k, n]) =>
       `<button class="${(s.theme || 'system') === k ? 'on' : ''}" data-thm="${k}">${n}</button>`
   )
   .join(
     ''
   )}</div></div><div class="srw"><span>온도 단위</span><div class="seg"><button class="${s.unit === 'C' ? 'on' : ''}" data-unit="C">°C</button><button class="${s.unit === 'F' ? 'on' : ''}" data-unit="F">°F</button></div></div>
 </div>
 
 <div class="sec"><h3>데이터</h3><div class="srw"><span>최근 지운 항목<small>지운 여행·일정·경비·기록을 ${TRDAYS}일 동안 되돌릴 수 있어요</small></span><button class="btn sm" data-act="trash">보기</button></div>${
   window.TN_SYNC && S.user
     ? (() => {
         const n = D.trips.filter(t => t.localOnly || !t.acct).length,
           m = D.trips.filter(t => t.acct && t.sid).length;
         return `<div class="srw"><span>계정에 저장된 여행 ${m}개<small>${n ? `이 기기에만 있는 여행이 ${n}개 있어요` : '이 기기의 여행이 모두 계정에 저장돼 있어요'}</small></span>${n ? `<button class="btn sm ac" data-act="sync-upload">계정에 올리기</button>` : ''}</div><div class="srw"><span>받은 초대<small>친구가 내 이메일로 보낸 여행 초대를 확인해요</small></span><button class="btn sm" data-act="sync-invites">초대 확인</button></div>`;
       })()
     : ''
 }${LOGIN ? `<div class="srw"><span>예시 여행 추가하기<small>둘러보기용 예시 여행 3개를 내 여행에 더해요. 지금 여행은 그대로예요</small></span><button class="btn sm" data-act="reset">추가</button></div>` : `<div class="srw"><span>예시 데이터로 초기화<small>이 브라우저에 저장된 여행을 예시 여행으로 바꿔요</small></span><button class="btn sm" data-act="reset">초기화</button></div>`}${window.TN_SYNC && S.user && TN_SYNC.deleteAccount ? `<div class="srw"><span>계정 삭제<small>내 계정과 내가 만든 여행·사진·기록이 모두 지워지고 되돌릴 수 없어요</small></span><button class="btn sm dg" data-act="delacct">계정 삭제</button></div>` : ''}</div>
 <div class="sec"><h3>정보</h3><div class="srw"><span>이용약관 · 개인정보 처리방침</span><span style="display:flex;gap:8px"><a class="btn sm" href="terms.html" target="_blank" rel="noopener">이용약관</a><a class="btn sm" href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a></span></div>
 <div class="srw"><span>데이터 출처<small>날씨: MET Norway (CC BY 4.0) · 환율: Frankfurter(유럽중앙은행 자료) · 지도·장소: Google Maps · 일부 위치 찾기: © OpenStreetMap 기여자 (ODbL)</small></span></div></div></div>`;
}
/* 도시가 하나도 없는 여행(저장 오류 등)이 화면을 멈추지 않게, 임시 도시 칸을 넣어요. 이 칸은 서버에 올리지 않고, 도시를 고르면 진짜 도시가 돼요 */
function fixStops() {
  D.trips.forEach(t => {
    if (!Array.isArray(t.stops) || !t.stops.length)
      t.stops = [{ co: 'KR', c: '', from: t.start, to: t.end, _ph: 1 }];
  });
}
const link = t => (window.TN_SYNC && TN_SYNC.viewUrl ? TN_SYNC.viewUrl(t) : '');
/* 공개 보기 링크: 로그인 없이 여행 요약·일정·기록·사진을 볼 수 있는 페이지 (GitHub 버전) */
function pubBox(t) {
  const live = !!(window.TN_SYNC && TN_SYNC.setPublic && S.user);
  if (!live)
    return '<p class="mut">로그인하면 로그인 없이도 볼 수 있는 공개 링크를 만들어 보낼 수 있어요.</p>';
  if (!t.sid)
    return '<p class="mut">이 여행이 계정에 저장되면 로그인 없이 볼 수 있는 공개 링크를 만들 수 있어요.</p>';
  const u = link(t);
  if (u)
    return `<p class="mut">링크를 받은 사람은 로그인 없이 이 여행의 일정, 기록, 사진을 볼 수 있어요. 경비·동행 이메일·준비물·예약 정보·일정 메모는 보이지 않아요.</p><div class="pubu"><input readonly value="${esc(u)}" aria-label="공개 링크" onfocus="this.select()"><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">미리 보기</a>${t.own !== false ? '<button class="btn" data-pub="off">공개 끄기</button>' : ''}</div>`;
  return t.own !== false
    ? `<p class="mut">로그인 없이 일정·기록·사진을 볼 수 있는 공개 링크를 만들어 보낼 수 있어요.</p><button class="btn ac" data-pub="on" style="margin:4px 0 10px">공개 링크 만들기</button>`
    : '<p class="mut">여행을 만든 사람이 공개 링크를 켜면 여기서 링크를 복사할 수 있어요.</p>';
}

/* ---------- 클릭 처리 (다른 화면) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(38, function clickViews(e, b, d, t) {
  if (d.act === 'invite') return invite();
  if (d.act === 'cover') return coverModal(t);
  return NEXT;
});

onClick(46, function clickViews2(e, b, d, t) {
  if (d.act === 'deltrip') {
    const others = t.members.filter(m => m.role !== 'owner').length,
      pics = allPics(t).length,
      jr = (t.jr || []).length;
    return modal(`<h3>‘${esc(t.title)}’을(를) 삭제할까요?</h3><p class="mut">${t.status === 'done' ? '다녀온 여행 기록' : '여행 계획'}과 안에 담긴 내용이 모두 지워져요. ${TRDAYS}일 동안은 설정 › 최근 지운 항목에서 되돌릴 수 있어요.</p>
  <div class="delx"><span>일정 <b>${t.ev.length}개</b> · 경비 <b>${t.exp.length}건</b> · 여행 일기 <b>${jr}개</b> · 사진 <b>${pics}장</b></span>${others ? `<span>함께하는 <b>${others}명</b>도 이 여행을 더 이상 볼 수 없어요.</span>` : ''}</div>
  <label style="margin-top:12px">확인을 위해 여행 이름을 입력해 주세요<input id="delName" autocomplete="off" placeholder="${esc(t.title)}"></label>
  <div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" id="delGo" data-act="delgo" style="background:var(--red);border-color:var(--red)" disabled>삭제하기</button></div>`);
  }
  if (d.act === 'delgo') {
    if ($('#delName').value.trim() !== t.title.trim()) return;
    const idx = D.trips.indexOf(t),
      snap = t;
    D.trips.splice(idx, 1);
    closeM();
    const nx = D.trips.find(x => x.status === snap.status);
    if (nx) {
      S.view = 'trip';
      S.id = nx.id;
    } else S.view = snap.status === 'done' ? 'past' : 'new';
    setSec('');
    render();
    const lid = trashPut('trip', snap, snap);
    return toast(`‘${snap.title}’을(를) 삭제했어요`, '되돌리기', () =>
      undoDel(
        'trip',
        snap,
        snap,
        () => {
          if (!D.trips.includes(snap)) D.trips.splice(Math.min(idx, D.trips.length), 0, snap);
          save();
        },
        lid,
        () => {
          const r = D.trips.find(x => x === snap || (snap.sid && x.sid === snap.sid));
          if (r) {
            S.view = 'trip';
            S.id = r.id;
            setSec(r.status === 'done' ? 'review' : '');
            render();
          }
        }
      )
    );
  }
  if (d.act === 'shareM') {
    setSec('review');
    return render();
  }
  if (d.act === 'finish') {
    t.status = 'done';
    t.keep = false;
    t.auto = false;
    t.rate = t.rate || 0;
    t.pics = t.pics || [];
    setSec('review');
    toast('여행 돌아보기로 옮겼어요');
    return render();
  }
  if (d.act === 'unfinish') {
    t.status = 'plan';
    t.keep = true;
    t.auto = false;
    setSec('');
    toast('계획 중인 여행으로 되돌렸어요');
    return render();
  }
  if (d.act === 'replan') {
    const off = diff(t.start, addD(TODAY, 30));
    const n = JSON.parse(JSON.stringify(t));
    Object.assign(n, {
      id: 't' + Date.now(),
      title: t.title + ' (다시)',
      status: 'plan',
      start: addD(t.start, off),
      end: addD(t.end, off),
      fbook: {},
      hbook: {},
      exp: [],
      pack: [{ x: '여권', d: false }],
      rate: 0,
      memo: '',
      pics: [],
      keep: false,
      auto: false,
      members: [own()],
      access: 'restricted'
    });
    n.stops.forEach(s => {
      s.from = addD(s.from, off);
      s.to = addD(s.to, off);
    });
    n.ev = n.ev.filter(x => !x.auto).map(x => ({ ...x, id: uid(), d: addD(x.d, off) }));
    D.trips.unshift(n);
    S.id = n.id;
    S.view = 'trip';
    setSec('');
    toast('이 여행을 바탕으로 새 계획을 만들었어요');
    return render();
  }
  if (d.act === 'reset') {
    if (LOGIN) {
      const add = seed().trips.filter(x => !D.trips.some(y => y.id === x.id));
      add.forEach(autoEv);
      D.trips.push(...add);
      save();
      S.view = 'trip';
      S.id = add[0] ? add[0].id : S.id;
      setSec('');
      toast(add.length ? `예시 여행 ${add.length}개를 추가했어요` : '예시 여행이 이미 있어요');
      return render();
    }
    D = seed();
    D.trips.forEach(autoEv);
    applyTheme();
    S.view = 'trip';
    S.id = 'jp26';
    setSec('');
    toast('초기화했어요');
    return render();
  }
  if (d.act === 'addstop') return picker('add');
  return NEXT;
});

onClick(75, function clickViews3(e, b, d, t) {
  if (d.act === 'login') {
    const A = window.TN_AUTH;
    if (!A) return;
    return modal(`<div class="lgm"><div class="logo lg"><i>${ic('pl', 22)}</i></div><h3>여행 노트 시작하기</h3><p class="mut">로그인하면 여행을 여러 기기에서 이어서 보고, 친구와 함께 고칠 수 있어요.</p>
  ${(A.providers || ['kakao', 'google']).includes('kakao') ? `<button class="btn kko" data-act="auth-kakao"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7l-1 3.7c-.1.4.3.7.6.5l4.3-2.9c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>카카오로 계속하기</button>` : ''}
  ${(A.providers || ['kakao', 'google']).includes('google') ? `<button class="btn ggl" data-act="auth-google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Google로 계속하기</button>` : ''}
  <p class="note">로그인하면 여행 계획·일정표·경비·준비물·기록과 사진이 계정에 저장돼요. 여권 같은 여행 문서는 이 기기에만 남아요.<br>계속하면 <a href="terms.html" target="_blank" rel="noopener">이용약관</a>과 <a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a>에 동의하는 것으로 봐요.</p><div class="mf"><button class="btn" data-act="close">나중에</button></div></div>`);
  }
  if (d.act === 'auth-kakao' || d.act === 'auth-google') {
    const A = window.TN_AUTH;
    if (!A) return;
    b.disabled = true;
    b.textContent = '이동하는 중…';
    A.signIn(d.act.slice(5)).catch(err => {
      toast('로그인을 시작하지 못했어요: ' + (err.message || err));
      b.disabled = false;
    });
    return;
  }
  if (d.invm) {
    const m = t.members.find(x => x.id === d.invm);
    return m && inviteMember(t, m);
  }
  if (d.act === 'sync-invites') {
    window.TN_SYNC?.showInvites();
    return;
  }
  return NEXT;
});

onClick(81, function clickViews4(e, b, d, t) {
  if (d.act === 'sync-upload') {
    window.TN_SYNC?.askAgain();
    return;
  }
  if (d.act === 'logout') {
    (async () => {
      try {
        if (window.TN_SYNC && TN_SYNC.stop) await TN_SYNC.stop();
        await window.TN_AUTH?.signOut();
      } catch (e) {
        toast('로그아웃하지 못했어요');
        return;
      }
      if (LOGIN) {
        D.trips = [];
        D.me = { ...ME };
        try {
          localStorage.setItem('tripnote-v4', JSON.stringify(D));
        } catch (e) {}
        Object.assign(S, home());
        S.sec = '';
        render();
        gate();
      }
      toast('로그아웃했어요');
    })();
    return;
  }
  return NEXT;
});

onClick(102, function clickViews5(e, b, d, t) {
  if (d.wz) {
    const v = WV || WB();
    return wZoomAt(v[0] + v[2] / 2, v[1] + v[3] / 2, +d.wz > 0 ? 2 : 0.5);
  }
  if (d.wc || d.wreset !== undefined) {
    if (S.wpan) return;
    if (d.wreset !== undefined && b.closest('.wfull,.wph')) return wReset();
    clearTimeout(WCT);
    const k = d.wc;
    WCT = setTimeout(() => {
      k ? wZoom(k) : wReset();
    }, 260);
    return;
  }
  if (d.act === 'wlist') return wList();
  if (d.wgo) {
    closeM();
    $('#wmap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return setTimeout(() => wZoom(d.wgo), 250);
  }
  if (d.wplan) {
    S.nf = {
      t: '',
      dest: { co: d.wplan, c: CO[d.wplan].cities[0].n },
      s: addD(TODAY, 30),
      e: addD(TODAY, 34)
    };
    S.view = 'new';
    return render();
  }
  return NEXT;
});

onClick(109, function clickViews6(e, b, d, t) {
  if (d.cvmode) {
    if (d.cvmode === 'auto') {
      delete t.coverPic;
      t.coverMode = 'auto';
    } else {
      delete t.coverPic;
      t.coverMode = 'none';
    }
    S.ks = 1;
    render();
    toast(d.cvmode === 'auto' ? '기록 사진에서 자동으로 골라요' : '기본 그림으로 바꿨어요');
    return coverModal(t);
  }
  if (d.cvpick !== undefined) {
    t.coverPic = allPics(t)[+d.cvpick];
    t.coverMode = 'custom';
    S.ks = 1;
    render();
    toast('대표 사진을 바꿨어요');
    return coverModal(t);
  }
  return NEXT;
});

onClick(119, function clickViews7(e, b, d, t) {
  if (d.accept) {
    const m = t.members.find(x => x.id === d.accept);
    m.st = 'ok';
    if (!m.name) m.name = m.email.split('@')[0];
    render();
    toast(`${m.name}님이 초대를 수락했어요`);
    return invite();
  }
  return NEXT;
});

onClick(121, function clickViews8(e, b, d, t) {
  if (d.rmstop) {
    const ri = +d.rmstop;
    t.stops.splice(ri, 1);
    t.stops[0].from = t.start;
    t.stops.at(-1).to = t.end;
    if (ri > 0 && ri < t.stops.length) t.stops[ri - 1].to = t.stops[ri].from;
    /* 지운 도시의 숙소 기록만 빼고, 뒤 도시들의 숙소 기록·옮기는 날·숙소 경비는 번호를 하나씩 당겨서 그대로 둬요 */
    const sh = k => {
      const m = String(k).match(/^(\d+)(.*)$/);
      if (!m) return k;
      const i = +m[1];
      return i === ri ? null : (i > ri ? i - 1 : i) + m[2];
    };
    const remap = o => {
      const n = {};
      Object.entries(o || {}).forEach(([k, v]) => {
        if (k === '_hide') {
          n._hide = v
            .map(x => {
              const m = x.match(/^h:([^:]+)(:.*)$/);
              if (!m) return x;
              const s2 = sh(m[1]);
              return s2 === null ? null : 'h:' + s2 + m[2];
            })
            .filter(Boolean);
          return;
        }
        const s2 = sh(k);
        if (s2 !== null) n[s2] = v;
      });
      return n;
    };
    t.hbook = remap(t.hbook);
    t.hsw = remap(t.hsw);
    t.exp = t.exp.filter(x => {
      const m = (x.src || '').match(/^hotel(.+)$/);
      if (!m) return true;
      const s2 = sh(m[1]);
      if (s2 === null) return false;
      x.src = 'hotel' + s2;
      return true;
    });
    if (t.fp) {
      t.fp.to = mainAps(t.stops[0])[0];
      t.fp.back = mainAps(t.stops.at(-1))[0];
    }
    autoEv(t);
    return render();
  }
  return NEXT;
});

onClick(127, function clickViews9(e, b, d, t) {
  if (d.unit) {
    D.set.unit = d.unit;
    S.ks = 1;
    return render();
  }
  if (d.thm) {
    D.set.theme = d.thm;
    applyTheme();
    S.ks = 1;
    toast(
      d.thm === 'system'
        ? '기기 설정을 따라가요'
        : d.thm === 'dark'
          ? '다크 모드로 바꿨어요'
          : '라이트 모드로 바꿨어요'
    );
    return render();
  }
  if (d.copy) return copy(d.copy, d.cmsg || '링크를 복사했어요');
  if (d.pub) {
    if (d.pub === 'off' && !d.ok)
      return modal(
        `<h3>공개 링크를 끌까요?</h3><p class="mut">이미 보낸 링크는 더 이상 열리지 않아요. 다시 켜면 새 링크가 만들어져요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-pub="off" data-ok="1">공개 끄기</button></div>`
      );
    b.disabled = true;
    TN_SYNC.setPublic(t, d.pub === 'on')
      .then(() => {
        closeM();
        save();
        S.ks = 1;
        render();
        toast(d.pub === 'on' ? '공개 링크를 만들었어요' : '공개 링크를 껐어요');
      })
      .catch(e => {
        b.disabled = false;
        toast(e.message || '공개 설정을 바꾸지 못했어요');
      });
    return;
  }
  if (d.share === 'link') return copy(link(t), '링크를 복사했어요');
  return NEXT;
});
