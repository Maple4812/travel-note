/* 여행 노트 — 여행 대시보드
 * 카드, 즐겨찾기·접기, 지금 패널, 경로 그림, 카드 배치 바꾸기
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
let LD = null;
document.addEventListener('pointerdown', e => {
  if (!S.lay || e.button > 0) return;
  const c = e.target.closest('#cgrid .card');
  if (!c) return;
  e.preventDefault();
  const r = c.getBoundingClientRect();
  LD = { el: c, gx: e.clientX - r.left, gy: e.clientY - r.top, sc: $('#view'), y: e.clientY };
  c.setPointerCapture(e.pointerId);
  c.classList.add('drag');
  document.body.classList.add('ldrag');
});
const ldPos = (x, y) => {
  const c = LD.el;
  c.style.transform = 'none';
  const r = c.getBoundingClientRect();
  c.style.transform = `translate(${x - LD.gx - r.left}px,${y - LD.gy - r.top}px) scale(1.03)`;
};
document.addEventListener('pointermove', e => {
  if (!LD) return;
  const c = LD.el;
  LD.y = e.clientY;
  ldPos(e.clientX, e.clientY);
  const inR = (el, x, y) => {
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  if (LD.lock && !(LD.lock.isConnected && inR(LD.lock, e.clientX, e.clientY))) LD.lock = null;
  const others = [...c.parentNode.children].filter(x => x !== c);
  const tg = others.find(x => {
    if (x === LD.lock || x.style.transition) return false;
    const r = x.getBoundingClientRect(),
      mx = r.width * 0.18,
      my = r.height * 0.18;
    return (
      e.clientX > r.left + mx &&
      e.clientX < r.right - mx &&
      e.clientY > r.top + my &&
      e.clientY < r.bottom - my
    );
  });
  if (tg && performance.now() - (LD.t || 0) > 140) {
    const before = new Map(others.map(x => [x, x.getBoundingClientRect()]));
    const cs = [...c.parentNode.children],
      a = cs.indexOf(c),
      b = cs.indexOf(tg);
    if (b > a) tg.after(c);
    else tg.before(c);
    LD.t = performance.now();
    LD.lock = tg;
    others.forEach(x => {
      const o = before.get(x),
        n = x.getBoundingClientRect(),
        dx = o.left - n.left,
        dy = o.top - n.top;
      if (!dx && !dy) return;
      x.style.transition = 'none';
      x.style.transform = `translate(${dx}px,${dy}px)`;
      x.getBoundingClientRect();
      x.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)';
      x.style.transform = '';
      x.addEventListener(
        'transitionend',
        () => {
          x.style.transition = '';
        },
        { once: true }
      );
      setTimeout(() => {
        x.style.transition = '';
      }, 300);
    });
    ldPos(e.clientX, e.clientY);
  }
  if (!LD.as) {
    const tick = () => {
      if (!LD) return;
      const v = LD.sc;
      if (LD.y < 90) v.scrollTop -= 10;
      else if (LD.y > innerHeight - 70) v.scrollTop += 10;
      LD.as = requestAnimationFrame(tick);
    };
    LD.as = requestAnimationFrame(tick);
  }
});
const ldEnd = () => {
  if (!LD) return;
  const c = LD.el;
  cancelAnimationFrame(LD.as);
  c.classList.remove('drag');
  c.style.transform = '';
  document.body.classList.remove('ldrag');
  const keys = [...document.querySelectorAll('#cgrid .card')].map(x => x.dataset.ck);
  LD = null;
  saveCardOrd(keys);
  S.ks = 1;
  render();
};
document.addEventListener('pointerup', ldEnd);
document.addEventListener('pointercancel', ldEnd);
let RP = [];
function drawRoute() {
  const s = $('#rsv');
  if (!s) return;
  const pts = RP;
  const W = s.clientWidth,
    H = s.clientHeight;
  if (!W) return;
  const m = W < 520 ? 26 : 56,
    y = H - 56;
  const xs = pts.map((p, i) => m + (i * (W - 2 * m)) / (pts.length - 1));
  let g = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const x1 = xs[i],
      x2 = xs[i + 1],
      h = Math.min(70, (x2 - x1) * 0.35);
    g += `<path d="M${x1},${y} Q${(x1 + x2) / 2},${y - h * 2} ${x2},${y}" fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-dasharray="7 5" style="animation:dash 1.4s linear infinite"/>`;
    if (i === 0)
      g += `<g transform="translate(${(x1 + x2) / 2},${y - h}) scale(1.3)"><path d="M-11,0 L9,-1 L13,0 L9,1 Z M-2,-1 L-7,-8 L-4,-8 L3,-1 Z M-2,1 L-7,8 L-4,8 L3,1 Z M-10,0 L-13,-4 L-11,-4 L-7,0 Z" fill="var(--ink)"/></g>`;
  }
  const small = W < 520 || pts.length > 6;
  pts.forEach((p, i) => {
    const x = xs[i],
      end = i === 0 || i === pts.length - 1;
    const anc = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
    g += `<circle cx="${x}" cy="${y}" r="${end ? 6 : 9}" fill="${end ? 'var(--bg)' : p.c}" stroke="${end ? 'var(--ink)' : 'var(--bg)'}" stroke-width="${end ? 2.5 : 3}"/>`;
    g += `<text x="${x}" y="${y + 28}" text-anchor="${anc}" font-weight="800" font-size="${small ? 13 : 16}" fill="var(--ink)">${esc(p.n)}</text>`;
    if (!small)
      g += `<text x="${x}" y="${y + 46}" text-anchor="${anc}" font-size="13" fill="var(--mut)">${esc(md(p.d))} · ${esc(p.s)}</text>`;
  });
  s.innerHTML = g;
}
const PLAN_K = [
  'dates',
  'places',
  'flight',
  'weather',
  'fx',
  'hotel',
  'spots',
  'food',
  'sched',
  'review',
  'budget',
  'pack',
  'docs'
];
function cardOrder(t) {
  const L = secList(t),
    o = D.set?.cardOrd;
  if (!o) return L;
  const pos = k => {
    const i = o.indexOf(k);
    return i < 0 ? 100 + PLAN_K.indexOf(k) : i;
  };
  return L.slice().sort((a, b) => pos(a[0]) - pos(b[0]));
}
function saveCardOrd(keys) {
  const full = (D.set.cardOrd || PLAN_K).filter(k => PLAN_K.includes(k));
  PLAN_K.forEach(k => {
    if (!full.includes(k)) full.push(k);
  });
  const set = new Set(keys);
  const slots = full.map((k, i) => (set.has(k) ? i : -1)).filter(i => i >= 0);
  slots.forEach((s, j) => (full[s] = keys[j]));
  D.set.cardOrd = full;
  save();
}
/* 대시보드 일정표 카드: 오늘·내일(여행 전에는 첫날·둘째 날)을 나란히 */
function schedCard(t) {
  const n = nowInfo(t),
    days = span(t.start, t.end),
    inT = n.d >= t.start && n.d <= t.end,
    pre = n.d < t.start;
  const d0 = inT ? n.d : t.start,
    d1 = days[days.indexOf(d0) + 1],
    lab = inT ? ['오늘', '내일'] : pre ? ['첫날', '둘째 날'] : ['1일차', '2일차'];
  const col = (d, l, today) => {
    if (!d)
      return `<div class="sdc end"><div class="sdh"><b>${l}</b></div><p class="sde">${ic('flag', 18)}여행 마지막 날이에요</p></div>`;
    const es = t.ev.filter(e => e.d === d).sort((a, b) => tm(a.s) - tm(b.s)),
      nx = today ? es.find(e => tm(e.s) > n.m) : null,
      show = es.slice(0, 6);
    const row = e => {
      const s = tm(e.s),
        en = tm(e.e),
        st = today ? (en <= n.m ? 'past' : s <= n.m ? 'now' : e === nx ? 'next' : '') : '';
      const sc = st ? 's-' + st : '';
      return `<li><button type="button" class="sdi ${sc}" data-ev="${e.id}" style="--c:${catOf(t, e.cat).c}"><span class="sdt">${e.s}<small>${e.e}</small></span><span class="sdb"><b>${esc(e.title)}</b><small>${[e.loc && !isU(e.loc) ? esc(e.loc) : '', durTxt(en - s)].filter(Boolean).join(' · ')}</small></span>${st === 'now' ? '<span class="chip t">진행 중</span>' : st === 'next' ? `<span class="chip">${until(s - n.m)} 뒤</span>` : ''}</button></li>`;
    };
    return `<div class="sdc${today ? ' today' : ''}"><div class="sdh"><b>${l}</b><span>${mdw(d)} · ${esc(stopOn(t, d).c)}</span><span class="sp"></span><span class="chip">${es.length}개</span></div>
  ${es.length ? `<ol class="sdl">${show.map(row).join('')}</ol>${es.length > show.length ? `<button type="button" class="sdm" data-calday="${d}">+${es.length - show.length}개 더 보기</button>` : ''}` : `<div class="sde">${ic('cal', 18)}<span>아직 일정이 없어요</span><button type="button" class="btn sm" data-calday="${d}">${ic('plus', 14)}일정 넣기</button></div>`}</div>`;
  };
  return `<div class="sub">${pre ? `D-${diff(n.d, t.start)} · ` : ''}전체 ${t.ev.length}개 일정 · ${days.length}일</div><div class="sdg">${col(d0, lab[0], inT)}${col(d1, lab[1], false)}</div>`;
}
function cards(t, keys, off) {
  const done = t.status === 'done',
    days = span(t.start, t.end),
    dd = diff(TODAY, t.start),
    cu = curs(t);
  const sum = {
    dates: `<div class="big num">${md(t.start)} – ${md(t.end)}</div><div class="sub">${nights(t)}박 ${nights(t) + 1}일 · ${done ? '다녀온 여행' : dd > 0 ? 'D-' + dd : dd === 0 ? '오늘 출발' : '여행 중'}</div>`,
    places: `<div class="rows">${t.stops.map(s => `<div><span><i class="dot" style="background:${ci(s).cl};margin-right:7px"></i>${esc(s.c)} <span class="mut">${esc(ci(s).co)}</span></span><span class="mut nw">${md(s.from)}–${md(s.to)}</span></div>`).join('')}</div>`,
    flight: (() => {
      const b = t.fbook || {},
        p = fpOf(t);
      return b.od
        ? `<div class="fl"><span class="tm">${b.od}</span><span class="mut">→</span><span class="tm">${b.oa ? shw(b.oa) : '?'}</span></div><div class="sub">${esc(b.air || '')} ${esc(b.no || '')} · 예약 완료${b.rd ? ` · 오는 편 ${b.rd}` : ''}</div>`
        : `<div class="big">${p.from} → ${esc(p.to || '?')}</div><div class="sub">${p.adult + p.child + p.infant}명 · 눌러서 인원 고르고 검색하기</div>`;
    })(),
    weather: `<div class="wx">${days
      .slice(0, 5)
      .map(d => {
        const w = wx(stopOn(t, d), d);
        return `<div><small class="mut">${md(d)}</small>${ico(w.k)}<b>${deg(w.hi)}</b><small class="mut">${deg(w.lo)}</small></div>`;
      })
      .join('')}</div>`,
    fx: cu.length
      ? `<div class="rows">${cu.map(c => `<div><span>${fxu(c).toLocaleString()} ${c}</span><b class="nw num">${won(FXR[c] * fxu(c))}</b></div>`).join('')}</div><div class="sub">${FXL ? `${FXL.date} 기준 환율` : '예시 환율'}</div>`
      : '<p class="empty">국내 여행이라 환전이 필요 없어요.</p>',
    hotel: `<div class="rows">${t.stops
      .map((s, i) => {
        const nm = hsegs(t, i)
          .map(g => t.hbook?.[g.key]?.name)
          .filter(Boolean);
        return `<div><span>${esc(s.c)}</span><span class="${nm.length ? '' : 'mut'}" style="text-align:right">${nm.length ? esc(nm.join(' → ')) : diff(s.from, s.to) < 1 ? '당일 이동' : '예약 전'}</span></div>`;
      })
      .join('')}</div>`,
    sched: schedCard(t),
    budget: `<div class="big num">${won(totK(t))}</div><div class="sub">${okM(t).length > 1 ? `1인당 ${won(totK(t) / okM(t).length)} · ${t.exp.length}건 · 정산 ${xfers(t).length}건 남음` : `${t.exp.length}건 · 혼자 쓴 내역`}</div>`,
    spots: (() => {
      const L = t.stops.filter(s => SPOT[s.c]);
      const n = t.ev.filter(e => e.sp).length;
      return L.length
        ? `<div class="big num">${L.reduce((a, s) => a + SPOT[s.c].length, 0)}<span style="font-size:16px;font-weight:600">곳</span></div><div class="sub">${L.map(s => esc(s.c)).join('·')} 대표 관광지${n ? ` · ${n}곳 일정에 넣음` : ''}</div>`
        : '<p class="empty">이 도시는 아직 정리된 관광지가 없어요. 구글 지도로 찾아볼 수 있어요.</p>';
    })(),
    food: `<div class="sub">${esc(t.stops.map(s => s.c).join('·'))} ${window.TN_AUTH ? '식당을 구글 지도 평점·영업 여부와 함께 찾아볼 수 있어요. 눌러서 근처·종류·가격대로 골라 보세요.' : '식당은 서버 연결 후 평점·영업시간과 함께 보여 드릴 예정이에요. 지금은 구글 지도로 연결돼요.'}</div>`,
    docs: `<div class="big num">${t.docN || 0}<span style="font-size:16px;font-weight:600">개</span></div><div class="sub">여권 사본·e티켓·바우처를 이 기기에만 보관해요</div>`,
    pack: (() => {
      const n = t.pack.filter(p => p.d).length;
      return `<div class="big num">${n}/${t.pack.length}</div><div class="bar"><i style="width:${t.pack.length ? (n / t.pack.length) * 100 : 0}%"></i></div><div class="sub">${
        t.pack
          .filter(p => !p.d)
          .slice(0, 3)
          .map(p => esc(p.x))
          .join(', ') || '모두 챙겼어요'
      }</div>`;
    })(),
    review: (() => {
      const j = (t.jr || []).slice().sort((a, b) => b.at - a.at)[0];
      return `<div class="rv">${'★'.repeat(t.rate || 0)}<span>${'★'.repeat(5 - (t.rate || 0))}</span></div><div class="sub">${j ? `<b style="color:var(--ink)">${mdw(j.d)}</b> ${esc(j.text.slice(0, 70))}` : esc(t.memo || (done ? '아직 기록이 없어요. 눌러서 별점과 메모를 남겨 보세요.' : '여행하면서 바로바로 일기와 사진을 남겨 보세요.'))}</div><div class="sub">기록 ${(t.jr || []).length}개 · 사진 ${allPics(t).length}장</div>`;
    })()
  };
  const F = new Set(D.set.cardFav || []);
  return cardOrder(t)
    .filter(x => !keys || keys.includes(x[0]))
    .map(
      ([k, l, i], n) =>
        `<div class="card ${k === 'sched' ? 'wf' : ''} ${S.lay ? 'edit' : ''}" style="--i:${n + (off || 0)}" data-sec="${k}" data-ck="${k}" role="button" tabindex="0">${S.lay ? `<span class="grip" aria-hidden="true">⋮⋮</span>` : ''}<div class="ch"><span class="ic">${ic(i)}</span>${l}${S.lay ? '' : `<span class="cb"><button type="button" class="cbt ${F.has(k) ? 'on' : ''}" data-fav="${k}" title="${F.has(k) ? '즐겨찾기 해제' : '즐겨찾기'}" aria-label="${l} ${F.has(k) ? '즐겨찾기 해제' : '즐겨찾기'}" aria-pressed="${F.has(k)}">${ic('star', 15)}</button><button type="button" class="cbt" data-fold="${k}" title="접기" aria-label="${l} 접기"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 14l6-6 6 6"/></svg></button></span>`}<span class="go">${ic('arr', 16)}</span></div>${sum[k]}</div>`
    )
    .join('');
}
function nowPanel(t) {
  const n = nowInfo(t);
  if (n.d < t.start || n.d > t.end) return '';
  const days = span(t.start, t.end),
    di = days.indexOf(n.d) + 1,
    es = t.ev.filter(e => e.d === n.d).sort((a, b) => tm(a.s) - tm(b.s));
  const cur = es.filter(e => tm(e.s) <= n.m && n.m < tm(e.e)),
    nx = es.find(e => tm(e.s) > n.m),
    tm1 = days[di] ? t.ev.filter(e => e.d === days[di]).sort((a, b) => tm(a.s) - tm(b.s))[0] : null,
    done = es.filter(e => tm(e.e) <= n.m).length;
  const last = cur[0] || [...es].reverse().find(e => tm(e.e) <= n.m),
    c = stopOn(t, n.d).c;
  const card = (e, lab) =>
    `<button class="npe" data-ev="${e.id}" style="--c:${catOf(t, e.cat).c}"><b>${esc(e.title)}</b><span>${lab}</span></button>`;
  return `<section class="nowp"><div class="nph"><span class="live"></span><b>여행 ${di}일차 · ${mdw(n.d)} ${ft(n.m)}</b><span class="mut">${esc(c)} 현지 시간${(() => {
    const x = tzDiff(stopOn(t, n.d), n.d);
    return x
      ? ` · 한국 ${ft((((n.m - x) % 1440) + 1440) % 1440)}${n.m - x < 0 ? ' (전날)' : n.m - x >= 1440 ? ' (다음 날)' : ''}`
      : '';
  })()}</span><span class="sp"></span>${n.sim ? `<span class="chip">미리 보기</span><button class="btn sm" data-act="simstep">+1시간</button><button class="btn sm" data-act="simoff">끄기</button>` : ''}<button class="btn sm ac" data-calday="${n.d}">${ic('clk', 14)}오늘 일정표</button></div>
 <div class="npg"><div><small>지금</small>${cur.length ? cur.map(e => card(e, `${e.s}–${shw(e.e)} · ${until(tm(e.e) - n.m)} 남음${e.loc ? ' · ' + esc(e.loc) : ''}`)).join('') : '<p class="npx">비어 있는 시간이에요</p>'}</div>
 <div><small>다음</small>${nx ? card(nx, `${until(tm(nx.s) - n.m)} 뒤 · ${nx.s}${nx.loc ? ' · ' + esc(nx.loc) : ''}`) + (last?.loc && nx.loc && !isU(last.loc) && !isU(nx.loc) && last.loc !== nx.loc ? `<a class="npd" href="${esc(gdir(last.loc, nx.loc, c))}" target="_blank" rel="noopener">${ic('pin', 13)}${esc(last.loc)} → ${esc(nx.loc)} 길찾기</a>` : '') : `<p class="npx">오늘 남은 일정이 없어요${tm1 ? `<br><span class="mut">내일 첫 일정 · ${tm1.s} ${esc(tm1.title)}</span>` : ''}</p>`}</div></div>
 <div class="npb"><span>오늘 일정 ${es.length}개 중 ${done}개 지남</span><div class="bar"><i style="width:${es.length ? (done / es.length) * 100 : 0}%"></i></div></div></section>`;
}
function tripView() {
  const t = T();
  if (!t) {
    S.view = 'past';
    return pastView();
  }
  const vw = t.role === 'viewer' && window.TN_AUTH && S.user ? viewerNote(t) : '';
  if (S.sec)
    return `<div class="dlay">${subNav(t)}<div class="wrap dt dmain">${vw}${detail(t)}</div></div>`;
  RP = [
    { n: '서울', s: 'ICN', d: t.start },
    ...t.stops.map(s => ({ n: s.c, s: `${diff(s.from, s.to)}박`, d: s.from, c: ci(s).cl })),
    { n: '서울', s: 'ICN', d: t.end }
  ];
  const plan = t.status === 'plan';
  return `${vw ? `<div class="wrap" style="padding-bottom:0">${vw}</div>` : ''}<section class="hero"><div class="hrow"><div style="flex:1 1 320px"><h1>${esc(t.title)}</h1><div class="meta"><span class="nw">${mdw(t.start)} – ${mdw(t.end)}</span><span>${t.stops.map(s => esc(s.c)).join(' · ')}</span>${plan ? `<b>${diff(TODAY, t.start) > 0 ? 'D-' + diff(TODAY, t.start) : '여행 중'}</b>` : '<span>다녀온 여행</span>'}</div></div>
 <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div class="avs">${t.members.map(m => avatar(t, m)).join('')}</div>${plan ? `<button class="btn" data-act="invite">${ic('user', 16)}공유</button>` : `<button class="btn" data-act="unfinish">${ic('undo', 16)}계획 중으로 되돌리기</button><button class="btn" data-act="replan">이 여행으로 새 계획</button>`}<button class="btn" data-act="cover" title="대표 사진">${ic('img', 16)}<span class="hide-s">대표 사진</span></button><button class="btn dg" data-act="deltrip" aria-label="여행 삭제" title="여행 삭제">${ic('trash', 16)}<span class="hide-s">삭제</span></button></div></div>${glance(t)}</section>
 <div class="wrap">${plan ? nowPanel(t) : ''}${t.auto && !plan ? `<div class="banner"><span>여행 날짜가 지나서 여행 돌아보기로 옮겼어요. 별점과 메모를 남겨 보세요.</span><button class="btn sm" data-act="unfinish">계획 중으로 되돌리기</button></div>` : ''}<div class="layb ${S.lay ? 'on' : ''}">${S.lay ? `<span>${ic('star', 15)}카드를 끌어서 순서를 바꾸세요. 편집하는 동안은 카드 크기를 같게 보여 드려요. 모든 여행에 똑같이 적용돼요.</span><span class="sp"></span><button class="btn sm" data-lay="reset">기본 배치로</button><button class="btn sm ac" data-lay="off">완료</button>` : `<button class="btn sm ghost" data-lay="on">${ic('gear', 15)}배치 바꾸기</button><span class="sp"></span><button type="button" class="sq slq" data-act="qs" title="빠른 검색 (Ctrl+K)">${ic('srch', 15)}<span>찾기</span><kbd>${/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd></button>`}</div>${dashGrid(t)}${
   plan
     ? `<p class="note">${LIVE ? '날씨·환율은 실제 데이터예요. 항공권·숙소는 예약 사이트로 연결해 주고, 예약한 내용은 직접 기록해 두면 돼요.' : '항공권·숙소·날씨·환율은 시제품용 예시 데이터예요.'} 날짜가 지나면 자동으로 여행 돌아보기로 옮겨져요. <button class="btn sm" data-act="finish" style="margin-left:8px">지금 여행 완료로 표시</button>${(() => {
         const n = nowInfo(t);
         return n.d < t.start || n.d > t.end
           ? ` <button class="btn sm" data-act="simon" style="margin-left:4px">여행 중 화면 미리 보기</button>`
           : '';
       })()}</p>`
     : ''
 }</div>`;
}
/* 대시보드: 즐겨찾기 카드는 위로, 접어 둔 카드는 아래 한 줄로 (모든 여행에 똑같이 적용) */
function dashGrid(t) {
  if (S.lay) return `<div class="grid editing" id="cgrid">${cards(t)}</div>`;
  const F = new Set(D.set.cardFav || []),
    Fo = new Set(D.set.cardFold || []),
    all = cardOrder(t).map(x => x[0]);
  const fav = all.filter(k => F.has(k) && !Fo.has(k)),
    rest = all.filter(k => !F.has(k) && !Fo.has(k)),
    fold = all.filter(k => Fo.has(k));
  return `${fav.length ? `<h3 class="gh">${ic('star', 15)}즐겨찾기</h3><div class="grid">${cards(t, fav)}</div>${rest.length ? '<h3 class="gh">전체</h3>' : ''}` : ''}
 ${rest.length ? `<div class="grid" id="cgrid">${cards(t, rest, fav.length)}</div>` : ''}
 ${
   fold.length
     ? `<div class="folds"><span class="mut">접어 둔 카드</span>${fold
         .map(k => {
           const [, l, i] = SECM[k];
           return `<span class="fchip"><button type="button" data-sec="${k}">${ic(i, 14)}${l}</button><button type="button" class="cbt" data-fold="${k}" title="펼치기" aria-label="${l} 펼치기">+</button></span>`;
         })
         .join('')}</div>`
     : ''
 }`;
}
const allPics = t => [...(t.pics || []), ...(t.jr || []).filter(j => j.pic).map(j => j.pic)];
function glance(t) {
  const days = span(t.start, t.end),
    segs = [];
  days.forEach(d => {
    const s = stopOn(t, d),
      k = s.co + s.c;
    if (segs.length && segs.at(-1).k === k) segs.at(-1).n++;
    else segs.push({ k, s, n: 1 });
  });
  const band = segs
    .map(
      (g, i) =>
        `<div class="gb" style="grid-column:span ${g.n};--c:${ci(g.s).cl};--i:${i}" title="${esc(g.s.c)} · ${g.n}일"><b>${esc(g.s.c)}</b>${g.n > 1 ? `<small>${g.n}일</small>` : ''}</div>`
    )
    .join('');
  const done = t.status === 'done';
  const cells = days
    .map((d, i) => {
      const wd = pd(d).getDay(),
        dl = `<small class="${wd === 0 ? 'su' : wd === 6 ? 'sa' : ''}">${md(d)} ${WK[wd]}</small>`;
      if (done) {
        const pic = (t.jr || []).find(j => j.d === d && j.pic)?.pic,
          ne = t.ev.filter(e => e.d === d).length,
          nj = (t.jr || []).filter(j => j.d === d).length;
        return `<button class="gd past" style="--i:${i}" data-calday="${d}" title="${mdw(d)} · 일정 ${ne}개${nj ? ` · 기록 ${nj}개` : ''}">${dl}${pic ? `<img class="gpic" src="${pic}" alt="">` : `<span class="gday">${i + 1}일차</span>`}<b class="gcnt">${ne || nj ? [ne && `일정 ${ne}`, nj && `기록 ${nj}`].filter(Boolean).join(' · ') : '—'}</b></button>`;
      }
      const w = wx(stopOn(t, d), d);
      return `<button class="gd ${d === TODAY ? 'tdy' : ''}" style="--i:${i}" data-calday="${d}" title="${mdw(d)} 일정표 열기">${dl}${ico(w.k)}<b>${deg(w.hi)}</b></button>`;
    })
    .join('');
  return `<div class="glw"><div class="gl" style="grid-template-columns:repeat(${days.length},minmax(58px,1fr))">${band}${cells}</div></div>`;
}
function xfers(t) {
  const bal = {};
  t.members.forEach(m => (bal[m.id] = 0));
  t.exp
    .filter(e => !e.done && e.split.length && e.mode !== 'each')
    .forEach(e => {
      const k = toK(e.a, e.cur),
        each = k / e.split.length;
      bal[e.payer] = (bal[e.payer] || 0) + k;
      e.split.forEach(id => (bal[id] = (bal[id] || 0) - each));
    });
  const cr = Object.entries(bal)
      .filter(x => x[1] > 0.5)
      .map(x => [...x])
      .sort((a, b) => b[1] - a[1]),
    db = Object.entries(bal)
      .filter(x => x[1] < -0.5)
      .map(x => [...x])
      .sort((a, b) => a[1] - b[1]);
  const out = [];
  while (cr.length && db.length) {
    const a = cr[0],
      b = db[0],
      x = Math.min(a[1], -b[1]);
    out.push({ from: b[0], to: a[0], k: x });
    a[1] -= x;
    b[1] += x;
    if (a[1] < 0.5) cr.shift();
    if (b[1] > -0.5) db.shift();
  }
  return out;
}

/* ---------- 클릭 처리 (여행 대시보드) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(20, function clickDashboard(e, b, d, t) {
  if (d.act === 'simon') {
    S.sim = { d: t.start, m: 630 };
    S.ks = 0;
    toast('여행 첫날 10:30이라고 가정하고 보여 드려요');
    return render();
  }
  if (d.act === 'simoff') {
    S.sim = null;
    return render();
  }
  if (d.act === 'simstep') {
    const days = span(t.start, t.end);
    S.sim.m += 60;
    if (S.sim.m >= 1440) {
      const i = days.indexOf(S.sim.d);
      if (days[i + 1]) {
        S.sim.d = days[i + 1];
        S.sim.m = 420;
      } else S.sim.m = 1439;
    }
    S.ks = 1;
    return render();
  }
  return NEXT;
});

onClick(37, function clickDashboard2(e, b, d, t) {
  if (S.lay && b.closest('#cgrid .card')) return;
  if (d.fav || d.fold) {
    const key = d.fav ? 'cardFav' : 'cardFold',
      k = d.fav || d.fold,
      s = new Set(D.set[key] || []),
      on = !s.has(k);
    on ? s.add(k) : s.delete(k);
    D.set[key] = [...s];
    save();
    S.ks = 1;
    render();
    const l = SECM[k] ? SECM[k][1] : '';
    return toast(
      d.fav
        ? on
          ? `‘${l}’을(를) 즐겨찾기에 올렸어요`
          : `‘${l}’ 즐겨찾기를 해제했어요`
        : on
          ? `‘${l}’을(를) 접어 뒀어요. 맨 아래에서 다시 펼칠 수 있어요`
          : `‘${l}’을(를) 다시 펼쳤어요`
    );
  }
  return NEXT;
});

onClick(40, function clickDashboard3(e, b, d, t) {
  if (d.calday) {
    setSec('sched');
    S.focus = d.calday;
    S.vday = d.calday;
    return render();
  }
  return NEXT;
});

onClick(59, function clickDashboard4(e, b, d, t) {
  if (d.route) return routeModal(t, d.route);
  return NEXT;
});

onClick(63, function clickDashboard5(e, b, d, t) {
  if (d.lay) {
    if (d.lay === 'on') {
      S.lay = true;
    } else if (d.lay === 'off') {
      S.lay = false;
      toast('배치를 저장했어요. 모든 여행 대시보드에 똑같이 적용돼요');
    } else if (d.lay === 'reset') {
      delete D.set.cardOrd;
      save();
      toast('기본 배치로 되돌렸어요');
    }
    S.ks = 1;
    return render();
  }
  return NEXT;
});
