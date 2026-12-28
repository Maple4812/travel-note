/* 여행 노트 — 선택 팝업
 * 날짜·시간·공항·여행지 고르기
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
/* 날짜 선택 팝업 */
const dbtn = (key, label, sub = '', icn = 'cal') =>
  `<button type="button" class="dbtn" data-cal="${key}">${ic(icn, 16)}<span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
const dlab = (t, d) => (!d || d < t.start ? '사전 결제' : mdw(d));
function setTrip(t, a, b) {
  t.start = a;
  t.end = b;
  t.stops.forEach(s => {
    if (s.from < a) s.from = a;
    if (s.to > b) s.to = b;
    if (s.from > b) s.from = b;
    if (s.to < s.from) s.to = s.from;
  });
  t.stops[0].from = a;
  t.stops.at(-1).to = b;
  autoEv(t);
}
function openCal(key, el) {
  const t = T();
  let c;
  if (key === 'tS' || key === 'tE')
    c = { mode: 'time', which: key === 'tS' ? 's' : 'e', v: $(key === 'tS' ? '#eS' : '#eE').value };
  else if (key.startsWith('tm:')) {
    const id = key.slice(3);
    c = {
      mode: 'time',
      simple: true,
      which: 's',
      hid: '#' + id,
      v: $('#' + id).value || '09:00',
      title: TTL[id] || (id.startsWith('hci') ? '체크인 시간' : '체크아웃 시간')
    };
  } else if (key === 'trip') c = { mode: 'range', a: t.start, b: t.end, min: null };
  else if (key === 'new')
    c = { mode: 'range', a: S.nf.s, b: S.nf.e, min: S.nf.past ? null : TODAY };
  else if (key.startsWith('hsw:')) {
    const i = +key.slice(4),
      s = t.stops[i];
    c = {
      mode: 'day',
      cur: '',
      title: `${s.c}에서 숙소를 옮기는 날`,
      lo: s.from,
      hi: s.to,
      hswI: i
    };
  } else {
    const [k, i, f] = key.split(':');
    const cur =
      k === 'stop'
        ? t.stops[i][f]
        : k === 'exp'
          ? $('#eDt').value
          : k === 'jr'
            ? $('#jD').value
            : $('#eD').value;
    c = {
      mode: 'day',
      cur,
      title:
        k === 'stop'
          ? `${t.stops[i].c} ${f === 'from' ? '도착하는 날' : '떠나는 날'}`
          : k === 'exp'
            ? '결제한 날'
            : k === 'jr'
              ? '어느 날의 기록인가요?'
              : '일정 날짜',
      pre: k === 'exp'
    };
  }
  S.cp = { key, step: 'a', hv: null, m: (c.a || c.cur || t.start).slice(0, 7), ...c };
  if (c.mode === 'time') S.cp.m = '';
  document.querySelectorAll('.dbtn.open').forEach(x => x.classList.remove('open'));
  el.classList.add('open');
  S.cpEl = el;
  drawCal();
  placePop();
}
function placePop() {
  const p = $('#pop'),
    el = S.cpEl;
  p.classList.add('on');
  $('#popbd').classList.add('on');
  if (innerWidth <= 600 || !el) return;
  const r = el.getBoundingClientRect(),
    w = p.offsetWidth,
    h = p.offsetHeight;
  const x = Math.min(Math.max(12, r.left), innerWidth - w - 12);
  let y = r.bottom + 6;
  if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 6);
  p.style.left = x + 'px';
  p.style.top = y + 'px';
}
function closePop() {
  S.cp = null;
  $('#pop').classList.remove('on');
  $('#popbd').classList.remove('on');
  document.querySelectorAll('.dbtn.open').forEach(x => x.classList.remove('open'));
}
const tbigH = (c, v, st) => {
  const mid = v === '23:59',
    dur = c.simple ? 0 : tm(v) - tm(st) + (mid ? 1 : 0);
  return `${shw(v)}${c.which === 'e' && dur > 0 ? `<small>${Math.floor(dur / 60) ? Math.floor(dur / 60) + '시간 ' : ''}${dur % 60 ? (dur % 60) + '분' : ''}</small>` : c.which === 'e' && !c.simple ? '<small>시작보다 뒤로 골라 주세요</small>' : ''}`;
};
const WIH = 40,
  WH = {};
const wmod = (a, n) => ((a % n) + n) % n;
function whDraw(k) {
  const w = WH[k];
  if (!w) return;
  const base = Math.round(w.pos);
  let s = '';
  for (let o = -3; o <= 3; o++) {
    const i = base + o;
    if (!w.loop && (i < 0 || i >= w.items.length)) continue;
    const ii = wmod(i, w.items.length),
      y = 80 + (i - w.pos) * WIH,
      d = Math.abs(i - w.pos);
    s += `<div class="whi ${d < 0.5 ? 'on' : ''}" style="transform:translateY(${y}px) scale(${1 - Math.min(d, 3) * 0.06});opacity:${Math.max(0.25, 1 - d * 0.28)}" data-wo="${i}">${w.items[ii]}</div>`;
  }
  w.el.innerHTML = s;
}
function whVal(k) {
  const w = WH[k];
  return w.loop
    ? wmod(Math.round(w.pos), w.items.length)
    : Math.max(0, Math.min(w.items.length - 1, Math.round(w.pos)));
}
function whGo(k, to, ms = 200) {
  const w = WH[k];
  if (!w.loop) to = Math.max(0, Math.min(w.items.length - 1, to));
  cancelAnimationFrame(w.raf);
  const from = w.pos,
    t0 = performance.now();
  const st = now => {
    const p = Math.min(1, (now - t0) / ms),
      e = 1 - Math.pow(1 - p, 3);
    w.pos = from + (to - from) * e;
    whDraw(k);
    if (p < 1) w.raf = requestAnimationFrame(st);
    else {
      w.pos = to;
      w.raf = 0;
      w.tgt = null;
      whDraw(k);
      whRead();
    }
  };
  w.raf = requestAnimationFrame(st);
}
function whInit() {
  const c = S.cp;
  document.querySelectorAll('#pop .whs').forEach(el => {
    const k = el.dataset.wh,
      w = (WH[k] = {
        el,
        items: JSON.parse(el.dataset.items),
        pos: +el.dataset.sel,
        loop: el.dataset.loop === '1',
        acc: 0,
        last: 0
      });
    whDraw(k);
    el.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        if (e.deltaMode === 1) d *= 33;
        else if (e.deltaMode === 2) d *= 200;
        let st = 0;
        if (Math.abs(d) >= 50) {
          st = Math.sign(d);
          w.acc = 0;
        } else {
          w.acc += d;
          st = Math.trunc(w.acc / 60);
          w.acc -= st * 60;
        }
        if (!st) return;
        if (w.tgt == null || !w.raf) w.tgt = Math.round(w.pos);
        w.tgt += st;
        if (!w.loop) w.tgt = Math.max(0, Math.min(w.items.length - 1, w.tgt));
        whGo(k, w.tgt, 160);
      },
      { passive: false }
    );
    el.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      e.preventDefault();
      cancelAnimationFrame(w.raf);
      w.raf = 0;
      w.tgt = null;
      el.setPointerCapture(e.pointerId);
      w.dr = {
        y: e.clientY,
        p: w.pos,
        mv: false,
        hist: [[performance.now(), e.clientY]],
        it: e.target.closest('[data-wo]')
      };
    });
    el.addEventListener('pointermove', e => {
      const d = w.dr;
      if (!d) return;
      const dy = e.clientY - d.y;
      if (Math.abs(dy) > 4) d.mv = true;
      if (!d.mv) return;
      w.pos = d.p - dy / WIH;
      if (!w.loop) w.pos = Math.max(-0.4, Math.min(w.items.length - 0.6, w.pos));
      d.hist.push([performance.now(), e.clientY]);
      if (d.hist.length > 6) d.hist.shift();
      whDraw(k);
    });
    const up = e => {
      const d = w.dr;
      if (!d) return;
      w.dr = null;
      if (!d.mv) {
        if (d.it) whGo(k, +d.it.dataset.wo);
        return;
      }
      const now = performance.now(),
        rec = d.hist.filter(x => now - x[0] < 90);
      let v = 0;
      if (rec.length > 1) {
        const a = rec[0],
          b = rec[rec.length - 1];
        v = (-(b[1] - a[1]) / Math.max(16, b[0] - a[0]) / WIH) * 1000;
      }
      const extra = Math.abs(v) < 6 ? 0 : Math.max(-4, Math.min(4, v * 0.1));
      whGo(k, Math.round(w.pos + extra), 220 + Math.abs(extra) * 40);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}
function whRead() {
  const c = S.cp;
  if (!c || c.mode !== 'time' || !WH.h) return;
  const v = `${p2(whVal('h') + whVal('ap') * 12)}:${p2(whVal('m') * 5)}`;
  if (v !== c.v) tApply(v, false);
}
function tApply(v, redraw) {
  const c = S.cp,
    st = c.simple ? '' : $('#eS').value;
  if (c.simple) {
    $(c.hid).value = v;
    if (c.hid === '#jTm') S.jTm = v;
  } else if (c.which === 's') {
    const old = tm(st),
      dur = Math.max(30, tm($('#eE').value) - old);
    $('#eS').value = v;
    const ne = ft(Math.min(tm(v) + dur, 1440));
    $('#eE').value = ne;
    document.querySelector('[data-cal="tE"] span').textContent = shw(ne);
  } else if (v === '23:59' || tm(v) > tm(st)) $('#eE').value = v;
  c.v = v;
  S.cpEl.querySelector('span').textContent = shw(
    c.which === 'e' && !c.simple && v !== '23:59' && tm(v) <= tm(st) ? $('#eE').value : v
  );
  if (redraw) return drawCal();
  const tb = $('#tbig');
  if (tb) {
    tb.innerHTML = tbigH(c, v, st);
    tb.classList.toggle('bad', c.which === 'e' && !c.simple && v !== '23:59' && tm(v) <= tm(st));
  }
  document.querySelector('#pop .wheel')?.classList.remove('off');
  document.querySelector('#pop [data-tadd="mid"]')?.classList.remove('on');
}
function drawCal() {
  const c = S.cp,
    t = T();
  let h;
  if (c.mode === 'time') {
    const v = c.v || '09:00',
      H = v === '23:59' ? 24 : +v.slice(0, 2),
      M = v === '23:59' ? 0 : +v.slice(3);
    const st = c.simple ? '' : $('#eS').value;
    const dur = tm(v) - tm(st) + (v === '23:59' ? 1 : 0);
    const mid = v === '23:59',
      H0 = mid ? 0 : +v.slice(0, 2),
      M0 = mid ? 0 : +v.slice(3);
    const bad = c.which === 'e' && !mid && tm(v) <= tm(st);
    const col = (k, items, sel) =>
      `<div class="whs" data-wh="${k}" data-sel="${sel}" data-loop="${k === 'ap' ? 0 : 1}" data-items='${JSON.stringify(items)}'></div>`;
    h = `<div class="cph"><b class="l">${c.simple ? esc(c.title) : c.which === 's' ? '시작 시간' : '끝나는 시간'}</b><button class="ib" data-cpx aria-label="닫기">${ic('x', 16)}</button></div>
  <div class="tbig ${bad ? 'bad' : ''}" id="tbig">${tbigH(c, v, st)}</div>
  <div class="wheel ${mid ? 'off' : ''}"><i class="whband"></i>${col('ap', ['오전', '오후'], H0 >= 12 ? 1 : 0)}${col('h', ['12', ...[...Array(11)].map((_, i) => String(i + 1))], H0 % 12)}${col(
    'm',
    [...Array(12)].map((_, i) => p2(i * 5)),
    Math.round(M0 / 5) % 12
  )}</div>
  <p class="whn">끌거나 마우스 휠로 돌려서 고르세요</p>
  ${
    c.which === 'e'
      ? `<div class="tadd"><span class="tph" style="width:100%;margin:0">시작(${st})부터</span>${[
          [30, '30분'],
          [60, '1시간'],
          [90, '1시간 30분'],
          [120, '2시간'],
          [180, '3시간']
        ]
          .map(([n, l]) => `<button data-tadd="${n}">+${l}</button>`)
          .join('')}<button data-tadd="mid" class="${mid ? 'on' : ''}">자정까지</button></div>`
      : ''
  }
  <div class="cpf"><button class="btn sm ac" data-tok style="margin-left:auto;min-width:88px">완료</button></div>`;
  } else if (c.mode === 'day') {
    const days = span(t.start, t.end);
    h = `<div class="cph"><b class="l">${esc(c.title)}</b><button class="ib" data-cpx aria-label="닫기">${ic('x', 16)}</button></div><p class="sub" style="margin:0 0 10px">${c.lo ? `이 날 체크아웃하고 새 숙소에 체크인해요. ${md(c.lo)} 다음 날부터 ${md(c.hi)} 전날까지 고를 수 있어요.` : `${mdw(t.start)} – ${mdw(t.end)} 여행 기간 중 하루를 고르세요.`}</p>
  <div class="tdl">${c.pre ? `<button class="wide ${!c.cur ? 'on' : ''}" data-cd=""><small>여행 전에 미리 낸 돈</small><b style="font-size:15px">사전 결제</b></button>` : ''}${days
    .map((d, i) => {
      const s = stopOn(t, d),
        w = pd(d).getDay();
      const off = c.lo && (d <= c.lo || d >= c.hi || (t.hsw?.[c.hswI] || []).includes(d));
      return `<button class="${d === c.cur ? 'on' : ''}" data-cd="${d}" ${off ? 'disabled' : ''}><small><i class="dot" style="background:${ci(s).cl}"></i>${i + 1}일차 · ${esc(s.c)}</small><b>${md(d)}</b><em style="${d !== c.cur && w === 0 ? 'color:var(--red)' : d !== c.cur && w === 6 ? 'color:var(--ac)' : ''}">${WK[w]}</em></button>`;
    })
    .join('')}</div>`;
  } else {
    const [y, m] = c.m.split('-').map(Number);
    const off = new Date(y, m - 1, 1).getDay(),
      n = new Date(y, m, 0).getDate();
    const b = c.b || (c.step === 'b' && c.hv && c.hv > c.a ? c.hv : null);
    let cells =
      [...WK]
        .map((w, i) => `<span class="w ${i === 0 ? 'su' : i === 6 ? 'sa' : ''}">${w}</span>`)
        .join('') + '<span></span>'.repeat(off);
    for (let d = 1; d <= n; d++) {
      const ds = `${y}-${p2(m)}-${p2(d)}`,
        wd = (off + d - 1) % 7;
      const cls = [
        wd === 0 ? 'su' : wd === 6 ? 'sa' : '',
        ds === TODAY ? 'td' : '',
        ds === c.a ? 'a' : '',
        (b && ds === b) || (!b && ds === c.a) ? 'b' : '',
        b && ds > c.a && ds < b ? 'in' : ''
      ].join(' ');
      cells += `<button class="cd ${cls}" data-cd="${ds}" ${c.min && ds < c.min ? 'disabled' : ''}><span>${d}</span></button>`;
    }
    const nn = c.b ? diff(c.a, c.b) : 0;
    h = `<div class="cps"><div class="${c.step === 'a' ? 'on' : ''}"><small>출발</small><b>${c.a ? mdw(c.a) : '선택'}</b></div><div class="${c.step === 'b' ? 'on' : ''}"><small>귀국</small><b>${c.b ? mdw(c.b) : '선택'}</b></div></div>
  <div class="cph"><button class="ib" data-cm="-1" aria-label="이전 달">${ic('back', 18)}</button><b>${y}년 ${m}월</b><button class="ib" data-cm="1" aria-label="다음 달">${ic('arr', 18)}</button></div>
  <div class="cg">${cells}</div>
  <div class="cpf"><span class="sum">${c.b ? `${nn}박 ${nn + 1}일` : '귀국일을 고르세요'}</span><button class="btn sm" data-cpx>취소</button><button class="btn sm ac" data-cpa ${c.b ? '' : 'disabled'}>적용</button></div>`;
  }
  $('#pop').innerHTML = h;
  if (c.mode === 'time') whInit();
}
/* 공항 찾기 */
const APT = { from: '출발 공항', to: '도착 공항', back: '돌아올 때 출발 공항' };
function apFind(k) {
  S.apk = k;
  const t = T(),
    st = k === 'to' ? t.stops[0] : k === 'back' ? t.stops.at(-1) : { co: 'KR', c: '서울' };
  modal(
    `<h3>${APT[k]} 고르기</h3><p class="mut" style="font-size:14px">${k === 'from' ? '국내 공항 중에서 고르거나, 검색으로 다른 공항을 찾을 수 있어요.' : `${esc(st.c)} 근처와 ${esc(CO[st.co]?.n || '')}의 공항이에요. 다른 나라 공항은 검색하세요.`}</p><div style="position:relative;margin:12px 0 6px"><input id="apq" placeholder="공항·도시 이름이나 코드 (예: 하네다, HND)" autocomplete="off" style="width:100%;padding-left:38px" aria-label="공항 검색"><span style="position:absolute;left:12px;top:12px;color:var(--mut)">${ic('srch', 18)}</span></div><div class="pl" id="apl"></div><div class="mf"><button class="btn" data-act="close">닫기</button></div>`
  );
  drawAp('');
  setTimeout(() => $('#apq')?.focus(), 60);
}
function drawAp(q) {
  const k = S.apk,
    t = T(),
    f = fpOf(t),
    st = k === 'to' ? t.stops[0] : k === 'back' ? t.stops.at(-1) : { co: 'KR', c: '서울' },
    p = cityPos(st),
    cur = f[k];
  const row = a => {
    const km = Math.round(dist(p.lat, p.lon, a.lat, a.lon));
    return `<button class="pi ${a.c === cur ? 'cur' : ''}" data-apick="${a.c}"><b>${esc(a.n)}</b><span class="mut">${a.c}${a.city ? ' · ' + esc(a.city) : ''}${k !== 'from' || a.co !== 'KR' ? ` · 약 ${km.toLocaleString()}km` : ''}</span>${a.c === cur ? '<span class="chip t">선택됨</span>' : ''}</button>`;
  };
  let h = '';
  if (q.trim()) {
    const Q = q.trim();
    const L = APS.filter(
      a =>
        a.c.toLowerCase().includes(Q.toLowerCase()) ||
        match(a.n.replace(/국제공항|공항/g, ''), Q) ||
        (a.city && match(a.city, Q)) ||
        (CO[a.co] && match(CO[a.co].n, Q))
    )
      .sort((a, b) => dist(p.lat, p.lon, a.lat, a.lon) - dist(p.lat, p.lon, b.lat, b.lon))
      .slice(0, 40);
    h = L.length
      ? `<div class="pls">검색 결과</div>` + L.map(row).join('')
      : `<p class="empty" style="padding:10px">‘${esc(Q)}’에 맞는 공항이 없어요.</p>`;
  } else if (k === 'from') {
    h =
      `<div class="pls">대한민국 공항</div>` +
      APS.filter(a => a.co === 'KR')
        .map(row)
        .join('');
  } else {
    const near = APS.filter(a => dist(p.lat, p.lon, a.lat, a.lon) <= 300).sort(
      (a, b) => dist(p.lat, p.lon, a.lat, a.lon) - dist(p.lat, p.lon, b.lat, b.lon)
    );
    const ns = new Set(near.map(a => a.c));
    const rest = APS.filter(a => a.co === st.co && !ns.has(a.c)).sort((a, b) =>
      a.n.localeCompare(b.n, 'ko')
    );
    h =
      (near.length
        ? `<div class="pls">${esc(st.c)} 근처 (300km 이내)</div>` + near.map(row).join('')
        : '') +
      (rest.length
        ? `<div class="pls">${esc(CO[st.co].n)}의 다른 공항</div>` + rest.map(row).join('')
        : '');
  }
  $('#apl').innerHTML = h;
}
/* 여행지 선택 */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = s =>
  [...s]
    .map(ch => {
      const c = ch.charCodeAt(0) - 44032;
      return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch;
    })
    .join('');
const match = (n, q) => {
  const nn = n.toLowerCase().replace(/\s/g, ''),
    qq = q.toLowerCase().replace(/\s/g, '');
  return nn.includes(qq) || (/^[ㄱ-ㅎ]+$/.test(qq) && cho(nn).includes(qq));
};
function picker(target) {
  S.pk = { target, co: null, q: '', ct: '전체' };
  modal(
    `<h3>여행지 선택</h3><p class="mut" style="font-size:14px">나라를 고른 다음 도시를 고르세요. 검색은 나라·도시 이름이나 초성(예: ㅂㄹㅅㄹㄴ)도 돼요.</p><div style="position:relative;margin:12px 0 10px"><input id="pq" placeholder="나라나 도시 검색" autocomplete="off" style="width:100%;padding-left:38px" aria-label="검색"><span style="position:absolute;left:12px;top:12px;color:var(--mut)">${ic('srch', 18)}</span></div><div class="cts" id="pct"></div><div class="pl" id="pl"></div><div class="mf"><button class="btn" data-act="close">닫기</button></div>`
  );
  drawPick();
  setTimeout(() => $('#pq')?.focus(), 60);
}
function drawPick() {
  const p = S.pk,
    q = p.q.trim();
  $('#pct').innerHTML =
    q || p.co
      ? ''
      : CTS.map(
          c => `<button class="chip ${p.ct === c ? 'a' : ''}" data-ct="${c}">${c}</button>`
        ).join('');
  let h = '';
  if (q) {
    const cm = [],
      km = [];
    Object.values(CO).forEach(co => {
      if (
        match(co.n, q) ||
        co.id.toLowerCase() === q.toLowerCase() ||
        co.cur.toLowerCase() === q.toLowerCase()
      )
        km.push(co);
      co.cities.forEach(c => {
        if (match(c.n, q)) cm.push([co, c]);
      });
    });
    h =
      (cm.length
        ? `<div class="pls">도시</div>` +
          cm
            .slice(0, 40)
            .map(
              ([co, c]) =>
                `<button class="pi" data-pc="${co.id}" data-pcn="${esc(c.n)}"><b>${esc(c.n)}</b><span class="mut">${esc(co.n)} · ${co.ct}</span></button>`
            )
            .join('')
        : '') +
      (km.length
        ? `<div class="pls">나라</div>` +
          km
            .slice(0, 20)
            .map(
              co =>
                `<button class="pi" data-pco="${co.id}"><b>${esc(co.n)}</b><span class="mut">${co.cities.length}개 도시 · ${co.cur}</span>${ic('arr', 16)}</button>`
            )
            .join('')
        : '');
    if (!h)
      h = `<p class="empty" style="padding:10px 10px 4px">“${esc(q)}”에 맞는 곳이 목록에 없어요.</p>`;
    if (q.length >= 2)
      h += `<button class="pi pix" data-pcx="1">${ic('plus', 16)}<b>‘${esc(q)}’ 목록에 없는 곳 찾아서 추가</b><span class="mut">지도에서 찾아요</span></button>`;
  } else if (p.co) {
    const co = CO[p.co];
    h =
      `<div style="padding:4px 2px"><button class="btn sm" data-pco="">${ic('back', 16)}모든 나라</button></div><div class="pls">${esc(co.n)} · ${co.cur} · ${co.ct}</div>` +
      co.cities
        .map(
          c =>
            `<button class="pi" data-pc="${co.id}" data-pcn="${esc(c.n)}"><b>${esc(c.n)}</b></button>`
        )
        .join('') +
      `<form id="pcF" class="add" style="grid-template-columns:minmax(0,1fr) auto;padding:0 2px 4px"><input id="pcN" placeholder="목록에 없는 ${esc(co.n)} 도시 직접 입력" required aria-label="도시 이름"><button class="btn">추가</button></form>`;
  } else {
    const list = Object.values(CO)
      .filter(c => p.ct === '전체' || c.ct === p.ct)
      .sort((a, b) => a.n.localeCompare(b.n, 'ko'));
    h =
      `<div class="pls">${list.length}개 나라 · 가나다순</div>` +
      list
        .map(
          co =>
            `<button class="pi" data-pco="${co.id}"><b>${esc(co.n)}</b><span class="mut">${co.cities
              .map(c => c.n)
              .slice(0, 3)
              .join(', ')}${co.cities.length > 3 ? ' 외' : ''}</span>${ic('arr', 16)}</button>`
        )
        .join('');
  }
  $('#pl').innerHTML = h;
}
function choose(co, c) {
  const p = S.pk,
    t = T();
  $('#ov').classList.remove('on');
  if (p.target === 'new') {
    S.nf.dest = { co, c };
    return render();
  }
  if (p.target === 'add') {
    const l = t.stops.at(-1);
    t.stops.push({ co, c, from: l.to, to: t.end });
    if (t.fp) t.fp.back = mainAps(t.stops.at(-1))[0];
  } else {
    const i = +p.target,
      s = t.stops[i];
    s.co = co;
    s.c = c;
    delete s._ph;
    if (t.hbook)
      Object.keys(t.hbook).forEach(k => {
        if (k === String(i) || k.startsWith(i + '_')) delete t.hbook[k];
      });
    if (t.hsw) delete t.hsw[i];
    if (t.fp) {
      if (i === 0) t.fp.to = mainAps(s)[0];
      if (i === t.stops.length - 1) t.fp.back = mainAps(s)[0];
    }
    autoEv(t);
  }
  toast(`${c}(${CO[co].n})로 정했어요`);
  render();
}

/* ---------- 클릭 처리 (선택 팝업) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(4, function clickPickers(e, b, d, t) {
  if (d.cal) return openCal(d.cal, b);
  if (d.cpx !== undefined) return closePop();
  if (d.cm) {
    const [y, m] = S.cp.m.split('-').map(Number),
      n = new Date(y, m - 1 + +d.cm, 1);
    S.cp.m = `${n.getFullYear()}-${p2(n.getMonth() + 1)}`;
    return drawCal();
  }
  if (d.cd !== undefined) {
    const c = S.cp;
    if (c.mode === 'range') {
      if (c.step === 'a') {
        c.a = d.cd;
        c.b = null;
        c.step = 'b';
      } else if (d.cd < c.a) {
        c.a = d.cd;
      } else {
        c.b = d.cd;
        c.step = 'a';
      }
      return drawCal();
    }
    if (c.key.startsWith('hsw:')) {
      const i = c.hswI;
      t.hsw = t.hsw || {};
      t.hsw[i] = [...new Set([...(t.hsw[i] || []), d.cd])].sort();
      closePop();
      autoEv(t);
      toast(`${mdw(d.cd)}에 숙소를 옮겨요`);
      S.ks = 1;
      return render();
    }
    const [k, i, f] = c.key.split(':');
    if (k === 'stop') {
      const s = t.stops[i];
      s[f] = d.cd;
      if (s.to < s.from) {
        if (f === 'from') s.to = s.from;
        else s.from = s.to;
      }
      closePop();
      toast('날짜를 바꿨어요');
      return render();
    }
    const hid = k === 'exp' ? $('#eDt') : k === 'jr' ? $('#jD') : $('#eD');
    hid.value = d.cd;
    if (k === 'jr') S.jD = d.cd;
    S.cpEl.querySelector('span').textContent = d.cd ? mdw(d.cd) : '여행 전 (사전 결제)';
    if (k === 'exp') S.expD = d.cd;
    closePop();
    return;
  }
  if (d.tok !== undefined) {
    const c = S.cp;
    if (c && c.which === 'e' && !c.simple) {
      const st = $('#eS').value,
        v = c.v;
      if (v !== '23:59' && tm(v) <= tm(st)) {
        toast('끝 시간은 시작보다 뒤여야 해요');
        return;
      }
    }
    return closePop();
  }
  if (d.tadd !== undefined) {
    const c = S.cp,
      st = $('#eS').value;
    tApply(d.tadd === 'mid' ? '23:59' : ft(Math.min(tm(st) + +d.tadd, 1439)), true);
    return;
  }
  if (d.cpa !== undefined) {
    const c = S.cp;
    if (!c.b) return;
    if (c.key === 'trip') {
      setTrip(t, c.a, c.b);
      toast(`여행 기간을 ${nights(t)}박 ${nights(t) + 1}일로 바꿨어요`);
    } else {
      S.nf.s = c.a;
      S.nf.e = c.b;
    }
    closePop();
    return render();
  }
  return NEXT;
});

onClick(66, function clickPickers2(e, b, d, t) {
  if (d.apfind) return apFind(d.apfind);
  if (d.apick) {
    const o = fpOf(t);
    o[S.apk] = d.apick;
    t.fp = o;
    if (t.fbook?.od || t.fbook?.rd) autoEv(t);
    closeM();
    S.ks = 1;
    toast(`${APT[S.apk]}: ${apName(d.apick)}`);
    return render();
  }
  return NEXT;
});

onClick(114, function clickPickers3(e, b, d, t) {
  if (d.act === 'cancelpick') return clearPick();
  if (d.pickfor !== undefined) return picker(d.pickfor);
  if (d.pco !== undefined) {
    S.pk.co = d.pco || null;
    S.pk.q = '';
    $('#pq').value = '';
    return drawPick();
  }
  if (d.ct) {
    S.pk.ct = d.ct;
    return drawPick();
  }
  if (d.pc) return choose(d.pc, d.pcn);
  return NEXT;
});
