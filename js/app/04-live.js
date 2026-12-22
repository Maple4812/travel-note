/* 여행 노트 — 실제 환율·날씨
 * Frankfurter 환율, Open-Meteo 날씨, 환율 그래프
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
/* 실제 환율 (Frankfurter, 대체: fawazahmed0 currency-api) — 하루 단위 데이터 */
const lsGet = (k, f) => {
    try {
      return JSON.parse(localStorage.getItem(k)) || f;
    } catch (e) {
      return f;
    }
  },
  lsSet = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
const FXK = 'tripnote-fx-v1';
let FXL = null;
function fxApply(o) {
  if (!o || !o.rates) return;
  for (const [c, v] of Object.entries(o.rates)) if (v > 0 && isFinite(v)) FXR[c] = v;
  FXL = { date: o.date, src: o.src };
}
async function loadFX() {
  if (!LIVE) return;
  const c = lsGet(FXK, null);
  if (c) {
    fxApply(c);
    if (Date.now() - c.t < 6 * 36e5) return;
  }
  const tries = [
    async () => {
      const r = await fetch('https://api.frankfurter.dev/v2/rates?base=KRW');
      if (!r.ok) throw 0;
      const a = await r.json(),
        rates = {};
      let date = '';
      for (const x of a)
        if (x.rate > 0) {
          rates[x.quote] = 1 / x.rate;
          if (x.date > date) date = x.date;
        }
      return { rates, date, src: 'Frankfurter' };
    },
    ...[
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/krw.min.json',
      'https://latest.currency-api.pages.dev/v1/currencies/krw.min.json'
    ].map(u => async () => {
      const r = await fetch(u);
      if (!r.ok) throw 0;
      const j = await r.json(),
        rates = {};
      for (const [k, v] of Object.entries(j.krw || {}))
        if (v > 0 && /^[a-z]{3}$/.test(k)) rates[k.toUpperCase()] = 1 / v;
      return { rates, date: j.date, src: 'currency-api' };
    })
  ];
  for (const f of tries) {
    try {
      const o = await f();
      if (Object.keys(o.rates).length < 5) continue;
      o.t = Date.now();
      lsSet(FXK, o);
      fxApply(o);
      liveRender();
      return;
    } catch (e) {}
  }
}
const FXSK = 'tripnote-fxs-v1',
  FXS = lsGet(FXSK, {}),
  FXSI = new Set(),
  FXSF = {};
const FXDAYS = { '1w': 7, '1m': 31, '3m': 92, '1y': 366 };
function fxLive(c, r) {
  const k = c + '|' + r,
    hit = FXS[k];
  if (hit && Date.now() - hit.t < 12 * 36e5) return hit;
  if (!FXSI.has(k) && !(FXSF[k] > Date.now())) {
    FXSI.add(k);
    (async () => {
      try {
        const u = fxu(c);
        const q = await fetch(
          `https://api.frankfurter.dev/v2/rates?base=KRW&quotes=${c}&from=${addD(TODAY, -FXDAYS[r])}${r === '1y' ? '&group=week' : ''}`
        );
        if (!q.ok) throw 0;
        const m = new Map();
        for (const x of await q.json()) if (x.rate > 0 && x.quote === c) m.set(x.date, u / x.rate);
        const P = [...m]
          .sort((a, b) => (a[0] < b[0] ? -1 : 1))
          .map(([d, v]) => ({ v, t: pd(d).getTime() }));
        if (P.length < 2) throw 0;
        FXS[k] = { P, t: Date.now() };
        lsSet(FXSK, FXS);
      } catch (e) {
        FXSF[k] = Date.now() + 10 * 6e4;
      }
      FXSI.delete(k);
      liveRender();
    })();
  }
  return hit || null;
}
/* 실제 날씨 (노르웨이 기상청 MET Norway, GitHub 버전에서만) — 열흘 안쪽은 예보, 그 밖은 평년 기후로 추정.
   기상청은 요청에 앱 이름을 밝혀야 해서, Supabase의 중계 함수(supabase/functions/weather)를 거쳐 받아요. */
const LIVE = LOGIN || !!(window.TN_CONFIG && TN_CONFIG.live);
const WXK = 'tripnote-wx-v2',
  WXC = lsGet(WXK, {}),
  WXQ = new Map(),
  WXF = {},
  WXI = new Set();
let WXT = 0;
const WX_DAYS = 9;
const wxUrl = () => {
  const u = (window.TN_CONFIG && TN_CONFIG.supabaseUrl) || '';
  return u ? u.replace(/\/$/, '') + '/functions/v1/weather' : '';
};
/* 기상청 날씨 코드(symbol_code) → 앱의 네 가지 날씨 */
const metK = s =>
  !s
    ? ''
    : /snow|sleet/.test(s)
      ? 'snow'
      : /rain|thunder/.test(s)
        ? 'rain'
        : /cloud|fog/.test(s) && !/fair|partly/.test(s)
          ? 'cloud'
          : /partlycloudy/.test(s)
            ? 'cloud'
            : 'sun';
function wxLive(st, d) {
  if (!LIVE || !wxUrl()) return null;
  const c = ci(st);
  if (c.lat == null) return null;
  const n = diff(TODAY, d);
  if (n < 0 || n > WX_DAYS) return null;
  const loc = c.lat.toFixed(2) + ',' + c.lon.toFixed(2),
    tz = tzOf(st),
    hit = WXC[loc + '|' + tz + '|' + d],
    fresh = WXC[loc + '|' + tz + '|t'] > Date.now() - 2 * 36e5;
  if (hit && fresh) return hit;
  const g = loc + '|' + tz;
  if (!WXI.has(g) && !(WXF[g] > Date.now())) {
    WXQ.set(g, 1);
    clearTimeout(WXT);
    WXT = setTimeout(wxFlush, 30);
  }
  return hit || null;
}
/* 받은 시간별 예보를 현지 날짜로 묶어 하루 최고·최저 기온, 날씨, 강수량을 만들어요 */
function wxDaily(series, tz) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23'
    }),
    D = {};
  for (const [ms, temp, sym, mm] of series) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x => [x.type, x.value])),
      day = `${p.year}-${p.month}-${p.day}`,
      hr = +p.hour;
    const o =
      D[day] ||
      (D[day] = {
        hi: -99,
        lo: 99,
        n: 0,
        mm: 0,
        mmKnown: false,
        k: { sun: 0, cloud: 0, rain: 0, snow: 0 }
      });
    if (temp != null) {
      o.hi = Math.max(o.hi, temp);
      o.lo = Math.min(o.lo, temp);
      o.n++;
    }
    if (mm != null) {
      o.mm += mm;
      o.mmKnown = true;
    }
    const k = metK(sym);
    if (k) o.k[k] += hr >= 7 && hr <= 20 ? 2 : 1;
  }
  const out = {};
  for (const [day, o] of Object.entries(D)) {
    if (o.n < 3) continue;
    const K = o.k;
    const k =
      K.snow >= 2 ? 'snow' : K.rain >= 3 || o.mm >= 2 ? 'rain' : K.cloud > K.sun ? 'cloud' : 'sun';
    out[day] = {
      hi: Math.round(o.hi),
      lo: Math.round(o.lo),
      k,
      mm: o.mmKnown ? Math.round(o.mm * 10) / 10 : null,
      s: 'f'
    };
  }
  return out;
}
async function wxFlush() {
  const jobs = [...WXQ.keys()];
  WXQ.clear();
  let got = false;
  await Promise.all(
    jobs.map(async g => {
      const [loc, tz] = g.split('|'),
        [la, lo] = loc.split(',');
      WXI.add(g);
      try {
        const r = await fetch(`${wxUrl()}?lat=${la}&lon=${lo}`);
        if (!r.ok) throw 0;
        const j = await r.json();
        const days = wxDaily(j.series || [], tz);
        Object.keys(WXC).forEach(k => {
          if (k.startsWith(g + '|')) delete WXC[k];
        });
        for (const [day, v] of Object.entries(days)) WXC[g + '|' + day] = v;
        WXC[g + '|t'] = Date.now();
        got = true;
      } catch (e) {
        WXF[g] = Date.now() + 10 * 6e4;
      }
      WXI.delete(g);
    })
  );
  if (got) {
    const ks = Object.keys(WXC);
    if (ks.length > 800)
      Object.keys(WXC).forEach(k => {
        if (k.endsWith('|t') && WXC[k] < Date.now() - 864e5) {
          const g = k.slice(0, -2);
          Object.keys(WXC).forEach(x => {
            if (x.startsWith(g + '|')) delete WXC[x];
          });
        }
      });
    lsSet(WXK, WXC);
    liveRender();
  }
}
/* 백그라운드 데이터가 도착했을 때: 입력 중이면 잠시 미뤘다가 다시 그림 */
const isBusy = () =>
  !!DG ||
  !!S.cp ||
  !!(
    document.activeElement &&
    document.activeElement.matches &&
    document.activeElement.matches(
      'input:not(#chIn),textarea:not(#chIn),select,[contenteditable="true"]'
    )
  ) ||
  !!document.querySelector('#ov.on #md form');
function liveRender() {
  clearTimeout(liveRender.t);
  liveRender.t = setTimeout(
    () => {
      if (S.boot) return;
      if (isBusy()) return liveRender();
      S.ks = 1;
      render();
    },
    isBusy() ? 1500 : 60
  );
}
function wx(st, d) {
  const L = wxLive(st, d);
  if (L) return { hi: L.hi, lo: L.lo, k: L.k, mm: L.mm, src: 'f' };
  const c = ci(st),
    m = pd(d).getMonth(),
    r = rng(st.c + d);
  const hi = Math.round(c.hi[m] + (r() - 0.5) * 4);
  const lo = hi - Math.round(5 + r() * 4);
  const x = r(),
    p = c.wet[m];
  const k = x < p * 0.6 ? 'rain' : x < p + 0.15 ? 'cloud' : 'sun';
  return {
    hi,
    lo,
    k,
    pop: Math.round(k === 'rain' ? 55 + r() * 35 : k === 'cloud' ? 20 + r() * 25 : r() * 12),
    src: 'e'
  };
}
const deg = v => (D.set.unit === 'F' ? Math.round((v * 9) / 5 + 32) + '°' : v + '°');
const ico = k =>
  k === 'snow'
    ? '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.2A3.6 3.6 0 0 1 17.5 15z" fill="#a9b1bd"/><g fill="#7fb6e6"><circle cx="8" cy="19" r="1.3"/><circle cx="12" cy="21" r="1.3"/><circle cx="16" cy="19" r="1.3"/></g></svg>'
    : k === 'sun'
      ? '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#f5a623"/><g stroke="#f5a623" stroke-width="2" stroke-linecap="round"><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g></svg>'
      : `<svg width="24" height="24" viewBox="0 0 24 24"><path d="M7 17a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.2A3.6 3.6 0 0 1 17.5 17z" fill="#a9b1bd"/>${k === 'rain' ? '<g stroke="#3b8fd9" stroke-width="2" stroke-linecap="round"><path d="M9 19l-1 3M13 19l-1 3M17 19l-1 3"/></g>' : ''}</svg>`;
const WXN = { sun: '맑음', cloud: '구름', rain: '비', snow: '눈' };
const WXS = { f: '예보', e: '평년' };
const FXR_RANGE = [
  ...(LIVE ? [] : [['1d', '1일', 48, 30]]),
  ['1w', '1주', 56, 180],
  ['1m', '1개월', 30, 1440],
  ['3m', '3개월', 90, 1440],
  ['1y', '1년', 52, 10080]
];
function fxSeries(c, r) {
  const R = FXR_RANGE.find(x => x[0] === r),
    n = R[2],
    step = R[3],
    u = fxu(c),
    end = FXR[c] * u;
  let s = 0;
  for (const ch of c + r) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const vol = { '1d': 0.0011, '1w': 0.0022, '1m': 0.0045, '3m': 0.0055, '1y': 0.012 }[r];
  const pts = [end];
  for (let i = 1; i < n; i++)
    pts.unshift(pts[0] * (1 + (rnd() - 0.5) * 2 * vol + (rnd() - 0.5) * vol * 0.3));
  const now = Date.now();
  return pts.map((v, i) => ({ v, t: now - (n - 1 - i) * step * 60000 }));
}
const fxT = (t, r) => {
  const d = new Date(t);
  return r === '1d'
    ? `${p2(d.getHours())}:${p2(d.getMinutes())}`
    : r === '1w' && !LIVE
      ? `${d.getMonth() + 1}.${d.getDate()} ${p2(d.getHours())}시`
      : `${String(d.getFullYear()).slice(2)}.${d.getMonth() + 1}.${d.getDate()}`;
};
const fxNote = () =>
  FXL
    ? `${FXL.date} 기준 환율이에요 (하루 한 번 갱신). 은행·환전소에서 실제로 바꿀 때는 수수료 때문에 조금 달라요. 환율 데이터: <a href="https://frankfurter.dev/" target="_blank" rel="noopener">${FXL.src === 'Frankfurter' ? 'Frankfurter' : 'currency-api'}</a>`
    : LIVE
      ? '환율을 불러오지 못해 예시 환율로 보여드리고 있어요.'
      : '예시 환율이에요. 실제 서비스에서는 환율 API로 매일 갱신해요.';
const fxFmt = v => (v >= 100 ? Math.round(v).toLocaleString() + '원' : v.toFixed(2) + '원');
function fxChart(cu) {
  if (!cu.length) return '';
  if (!cu.includes(S.fxc)) S.fxc = cu[0];
  const c = S.fxc,
    r = FXR_RANGE.some(x => x[0] === S.fxr) ? S.fxr : '1m',
    u = fxu(c);
  const LV = LIVE && fxLive(c, r),
    wait = LIVE && !LV && FXSI.has(c + '|' + r);
  if (wait)
    return `<section class="fxch"><div class="fxh"><div><h3>최근 환율 흐름</h3></div></div><p class="mut" style="padding:40px 0;text-align:center">환율 흐름을 불러오는 중…</p></section>`;
  let P = LV ? LV.P : fxSeries(c, r);
  if (LV && FXL && FXR[c]) {
    const now = { v: FXR[c] * u, t: pd(FXL.date).getTime() };
    P = P.at(-1).t < now.t ? [...P, now] : P.at(-1).t === now.t ? [...P.slice(0, -1), now] : P;
  }
  S.fxP = { P, r };
  const vs = P.map(x => x.v),
    lo = Math.min(...vs),
    hi = Math.max(...vs),
    pad = (hi - lo) * 0.12 || 1,
    y0 = lo - pad,
    y1 = hi + pad,
    W = 600,
    H = 200,
    L = 8,
    Rr = 8;
  const X = i => L + (i * (W - L - Rr)) / (P.length - 1),
    Y = v => H - 8 - ((v - y0) / (y1 - y0)) * (H - 16);
  const line = P.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(x.v).toFixed(1)}`).join('');
  const ch = ((P.at(-1).v - P[0].v) / P[0].v) * 100,
    up = ch >= 0;
  const hiI = vs.indexOf(hi),
    loI = vs.indexOf(lo);
  return `<section class="fxch"><div class="fxh"><div><h3>최근 환율 흐름</h3><span class="chip" style="margin-left:0">${LV ? (r === '1y' ? '주별 · ' : '일별 · ') + 'Frankfurter' : '예시 데이터'}</span></div>${cu.length > 1 ? `<div class="seg">${cu.map(x => `<button class="${x === c ? 'on' : ''}" data-fxc="${x}">${x}</button>`).join('')}</div>` : ''}</div>
 <div class="fxnow"><b class="num">${fxFmt(P.at(-1).v)}</b><span class="mut">${u.toLocaleString()} ${c} 기준</span><span class="fxd ${up ? 'up' : 'dn'}">${up ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}% <small>${FXR_RANGE.find(x => x[0] === r)[1]} 전보다</small></span></div>
 <div class="seg fxrs">${FXR_RANGE.map(([k, l]) => `<button class="${k === r ? 'on' : ''}" data-fxr="${k}">${l}</button>`).join('')}</div>
 <div class="fxw"><svg id="fxsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="fxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".22"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs>
 ${[0.25, 0.5, 0.75].map(f => `<line x1="0" x2="${W}" y1="${H * f}" y2="${H * f}" stroke="var(--line)" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/>`).join('')}
 <path d="${line}L${X(P.length - 1)},${H}L${X(0)},${H}Z" fill="url(#fxg)"/><path d="${line}" fill="none" stroke="var(--ac)" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
 <line id="fxcur" x1="0" x2="0" y1="0" y2="${H}" stroke="var(--mut)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" style="display:none"/></svg>
 <i class="fxdot" id="fxdot" style="display:none"></i><div class="fxtip" id="fxtip" style="display:none"></div>
 <span class="fxy t">${fxFmt(y1 - pad)}</span><span class="fxy b">${fxFmt(y0 + pad)}</span></div>
 <div class="fxx"><span>${fxT(P[0].t, r)}</span><span>${fxT(P[Math.floor(P.length / 2)].t, r)}</span><span>${r === '1d' ? '지금' : fxT(P.at(-1).t, r)}</span></div>
 <div class="fxst"><div><small>기간 최고</small><b>${fxFmt(hi)}</b><span>${fxT(P[hiI].t, r)}</span></div><div><small>기간 최저</small><b>${fxFmt(lo)}</b><span>${fxT(P[loI].t, r)}</span></div><div><small>평균</small><b>${fxFmt(vs.reduce((a, b) => a + b, 0) / vs.length)}</b><span>${FXR_RANGE.find(x => x[0] === r)[1]}</span></div></div>
 ${LV ? '' : `<p class="note" style="margin:8px 0 0">${LIVE ? '환율 흐름을 불러오지 못해 예시 그래프로 보여드리고 있어요.' : '지금은 흐름을 보여 주기 위한 예시 그래프예요. 환율 API를 연결하면 같은 자리에 실제 추이가 나와요.'}</p>`}</section>`;
}
function fxHover(e) {
  const sv = $('#fxsvg'),
    F = S.fxP;
  if (!sv || !F) return;
  const r = sv.getBoundingClientRect(),
    P = F.P;
  const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const i = Math.round(x * (P.length - 1));
  const vs = P.map(p => p.v),
    lo = Math.min(...vs),
    hi = Math.max(...vs),
    pad = (hi - lo) * 0.12 || 1,
    y0 = lo - pad,
    y1 = hi + pad;
  const px = (8 + (i * (600 - 16)) / (P.length - 1)) / 600,
    py = (200 - 8 - ((P[i].v - y0) / (y1 - y0)) * 184) / 200;
  const cur = $('#fxcur'),
    dot = $('#fxdot'),
    tip = $('#fxtip');
  cur.style.display = '';
  cur.setAttribute('x1', px * 600);
  cur.setAttribute('x2', px * 600);
  dot.style.display = '';
  dot.style.left = px * 100 + '%';
  dot.style.top = py * 100 + '%';
  tip.style.display = '';
  tip.innerHTML = `<b>${fxFmt(P[i].v)}</b><span>${fxT(P[i].t, F.r)}</span>`;
  tip.style.left = Math.min(Math.max(px * r.width, 60), r.width - 60) + 'px';
}
function fxOut() {
  ['#fxcur', '#fxdot', '#fxtip'].forEach(s => {
    const e = $(s);
    if (e) e.style.display = 'none';
  });
}
document.addEventListener('pointermove', e => {
  if (e.target.closest?.('.fxw')) fxHover(e);
  else if (S.fxP && $('#fxtip')?.style.display === '') fxOut();
});

/* ---------- 클릭 처리 (실제 환율·날씨) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(58, function clickLive(e, b, d, t) {
  if (d.fxc) {
    S.fxc = d.fxc;
    S.ks = 1;
    return render();
  }
  if (d.fxr) {
    S.fxr = d.fxr;
    S.ks = 1;
    return render();
  }
  return NEXT;
});
