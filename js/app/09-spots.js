/* 여행 노트 — 추천 장소·식당·동선
 * 추천 장소, 식당, 하루 동선 계산과 지도
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
const SPOT = {};
SPOT_RAW.split('\n').forEach(l => {
  const [c, r] = l.split('|');
  if (!r) return;
  SPOT[c.trim()] = r.split(';').map((x, i) => {
    const [n, lo, cat, ds, hr] = x.split('~');
    return { k: c.trim() + '#' + i, n, lo, cat, ds, hr: +hr };
  });
});
const SPC = {
  명소: '#f2522e',
  '사찰·신사': '#c2410c',
  '궁·유적': '#a16207',
  박물관: '#7c3aed',
  자연: '#15803d',
  전망: '#0369a1',
  '시장·거리': '#d23f84',
  테마파크: '#e0962b',
  해변: '#0891b2'
};
const gmq = q => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`;
const durTxt = m => {
  m = Math.round(m);
  const h = Math.floor(m / 60),
    n = m % 60;
  return h ? (n ? `${h}시간 ${n}분` : `${h}시간`) : `${n}분`;
};
const hrs = h => (h < 1 ? `${Math.round(h * 60)}분` : `${h}시간`);
const SPK = {};
SPOT_GEO.split('\n').forEach(l => {
  const [c, r] = l.split('|');
  (r || '').split(';').forEach((p, i) => {
    const x = SPOT[c.trim()]?.[i];
    if (x) {
      x.ll = p.split(',').map(Number);
    }
  });
});
Object.values(SPOT)
  .flat()
  .forEach(x => (SPK[x.k] = x));
Object.keys(EXG).forEach(
  c =>
    (EXG[c] = EXG[c].split(';').map(x => {
      const [n, a, b] = x.split(',');
      return { n, ll: [+a, +b] };
    }))
);
const nz = s =>
  String(s || '')
    .toLowerCase()
    .replace(/[\s·・\-_,.()'’]/g, '');
function gMatch(v, cs) {
  const a = nz(v);
  if (a.length < 2) return null;
  let best = null,
    bs = 0;
  for (const c of cs) {
    const C = (SPOT[c] || []).concat(EXG[c] || []);
    for (const x of C) {
      if (!x.ll) continue;
      const nm = [x.n];
      if (x.lo) {
        nm.push(x.lo);
        const f = x.lo.split(' ')[0];
        if (/[^\x00-\x7f]/.test(f)) nm.push(f);
      }
      for (const n of nm) {
        const b = nz(n);
        if (b.length < 2) continue;
        let s = 0;
        if (a === b) s = 4;
        else if (a.includes(b)) s = 2 + b.length / 100;
        else if (b.includes(a)) s = 2 + a.length / 100;
        else {
          let k = 0;
          while (k < a.length && k < b.length && a[k] === b[k]) k++;
          if (k >= 5) s = 1 + k / 100;
        }
        if (s > bs) {
          bs = s;
          best = { ...x, c };
        }
      }
    }
    if (best) return best;
  }
  return null;
}
/* 위치 찾기: 앱에 있는 장소 이름 → 일정에 붙은 지도 링크의 좌표 → OpenStreetMap에서 찾아 이 브라우저에 기억해 둔 좌표 순서로 봐요 */
const GEOK = 'tripnote-geo-v1';
let GEO = null;
/* Google에서 받은 좌표(s:'g')는 Google 약관에 따라 30일이 지나면 지워요 */
const geoDB = () =>
  (GEO ??= (() => {
    let o = {};
    try {
      o = JSON.parse(localStorage.getItem(GEOK)) || {};
    } catch (e) {}
    let n = 0;
    for (const k in o) {
      const r = o[k];
      if (r && (r.s === 'g' || k.startsWith('pid:')) && !(Date.now() - (r.at || 0) < 30 * 864e5)) {
        delete o[k];
        n++;
      }
    }
    if (n)
      try {
        localStorage.setItem(GEOK, JSON.stringify(o));
      } catch (e) {}
    return o;
  })());
const geoSave = () => {
  try {
    localStorage.setItem(GEOK, JSON.stringify(GEO));
  } catch (e) {}
};
const geoKey = (v, c) => (c + '|' + v).replace(/\s+/g, ' ').trim().toLowerCase();
function linkLL(u) {
  if (!u) return null;
  const m =
    u.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/) ||
    u.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/) ||
    u.match(/[?&](?:q|query|ll|destination|center)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  return m ? [+m[1], +m[2]] : null;
}
const geoText = e => (e.loc && !isU(e.loc) && e.loc.trim().length > 1 ? e.loc.trim() : '');
// 제목(예: '점심')으로는 찾지 않아요
function geoOf(t, e) {
  if (e.sp && SPK[e.sp]?.ll) return { ...SPK[e.sp], c: e.sp.split('#')[0] };
  const c = stopOn(t, e.d).c,
    cs = [...new Set([c, ...t.stops.map(s => s.c)])];
  {
    const pid = pidOf(e.link),
      r = pid && geoDB()['pid:' + pid];
    if (r && r.ll && Date.now() - r.at < 30 * 864e5)
      return { ll: r.ll, n: e.loc || e.title, lo: e.loc || e.title, c, pid };
  }
  for (const v of [e.loc, e.title]) {
    if (!v || isU(v)) continue;
    const r = gMatch(v, cs);
    if (r) return r;
  }
  const ll = linkLL(e.link || (isU(e.loc) ? e.loc : ''));
  if (ll)
    return {
      ll,
      n: e.loc && !isU(e.loc) ? e.loc : e.title,
      lo: e.loc && !isU(e.loc) ? e.loc : e.title,
      c
    };
  const v = geoText(e);
  if (v) {
    const r = geoDB()[geoKey(v, c)];
    if (r && r.ll && !(r.s === 'g' && Date.now() - r.at > 30 * 864e5))
      return { ll: r.ll, n: v, lo: v, c, osm: r.s !== 'g' };
  }
  return null;
}
/* Google 위치 검색 (브라우저 키에 Geocoding API가 켜져 있을 때). 한국어 장소 이름을 잘 찾아요. 꺼져 있으면 OpenStreetMap만 써요 */
let GGEO = 1;
async function gGeo(q, c0) {
  if (!GGEO) return null;
  try {
    await gmpLoad();
  } catch (e) {
    GGEO = 0;
    return null;
  }
  try {
    const r = await new google.maps.Geocoder().geocode({
      address: q,
      language: 'ko',
      bounds: { south: c0.lat - 0.6, west: c0.lon - 0.6, north: c0.lat + 0.6, east: c0.lon + 0.6 }
    });
    const ll = (r.results || [])
      .map(x => [x.geometry.location.lat(), x.geometry.location.lng()])
      .find(ll => km(ll, [c0.lat, c0.lon]) <= 80);
    return ll || null;
  } catch (e) {
    if (/REQUEST_DENIED|OVER_QUERY_LIMIT/.test(String(e && (e.code || e.message)))) GGEO = 0;
    return null;
  }
}
/* OpenStreetMap(Nominatim) 검색: 1초에 1번, 찾은 결과와 못 찾은 결과(7일) 모두 기억해서 같은 장소는 다시 묻지 않아요 */
const GEOP = new Set();
let geoQ = Promise.resolve();
function geoFill(t, d) {
  const db = geoDB(),
    now = Date.now(),
    todo = [];
  t.ev
    .filter(e => e.d === d && e.cat !== 'fly')
    .forEach(e => {
      if (geoOf(t, e)) return;
      const pid = pidOf(e.link);
      if (pid && window.TN_CONFIG && TN_CONFIG.mapsKey) {
        const k = 'pid:' + pid;
        if (!GEOP.has(k)) {
          GEOP.add(k);
          todo.push({ k, pid });
        }
        return;
      }
      const v = geoText(e);
      if (!v) return;
      const s = stopOn(t, e.d),
        k = geoKey(v, s.c),
        r = db[k];
      const canG = !!(GGEO && window.TN_CONFIG && TN_CONFIG.mapsKey);
      if (r && r.ll && !(r.s === 'g' && now - r.at > 30 * 864e5)) return;
      if (r && !r.ll && (r.g || !canG) && now - r.at < 7 * 864e5) return;
      if (GEOP.has(k)) return;
      GEOP.add(k);
      todo.push({ k, v, s });
    });
  if (!todo.length) return null;
  return (geoQ = geoQ.then(async () => {
    let found = 0;
    for (const x of todo) {
      if (x.pid) {
        try {
          await gmpLoad();
          const { Place } = await google.maps.importLibrary('places');
          const pl = new Place({ id: x.pid });
          await pl.fetchFields({ fields: ['location'] });
          db[x.k] = { ll: [pl.location.lat(), pl.location.lng()], at: Date.now(), s: 'g' };
          found++;
        } catch (e) {}
        GEOP.delete(x.k);
        continue;
      }
      const c0 = ci(x.s),
        en = EN[x.s.c];
      const ask = async q => {
        const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=ko&viewbox=${c0.lon - 0.6},${c0.lat + 0.6},${c0.lon + 0.6},${c0.lat - 0.6}&q=${enc(q)}`;
        const r = await fetch(u);
        if (!r.ok) throw 0;
        const j = await r.json();
        await new Promise(z => setTimeout(z, 1100));
        return j.map(o => [+o.lat, +o.lon]).find(ll => km(ll, [c0.lat, c0.lon]) <= 80);
      };
      try {
        let ll = await gGeo(x.v, c0),
          src = 'g';
        if (!ll) {
          src = 'o';
          ll = await ask(x.v);
          if (!ll && en) ll = await ask(x.v + ' ' + en);
        }
        db[x.k] = ll ? { ll, at: Date.now(), s: src } : { at: Date.now(), g: GGEO ? 1 : 0 };
        if (ll) found++;
      } catch (e) {}
      GEOP.delete(x.k);
    }
    geoSave();
    return found;
  }));
}
const km = (a, b) => {
  const R = 6371,
    r = Math.PI / 180,
    x =
      Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
      Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const FIXC = ['stay', 'food', 'fly', 'move'];
const isFix = e => FIXC.includes(e.cat) || e.auto || /예약/.test((e.memo || '') + e.title);
function routeInfo(t, d) {
  const es = t.ev.filter(e => e.d === d).sort((a, b) => tm(a.s) - tm(b.s) || tm(a.e) - tm(b.e));
  const rows = [],
    segs = [[]];
  let unkBetween = false;
  es.forEach(e => {
    const hasLoc = !!((e.loc && e.loc.trim()) || e.link || e.sp);
    if (e.cat === 'fly') {
      rows.push({ e, mv: 1 });
      if (segs[segs.length - 1].length) segs.push([]);
      unkBetween = false;
      return;
    } // 비행기: 도시가 바뀌니 여기서 끊어요
    if (e.cat === 'move' && !hasLoc) {
      rows.push({ e, mv: 1 });
      return;
    } // 도착지 없는 이동: 건너뛰기만 (동선은 이어요)
    const g = geoOf(t, e);
    rows.push({ e, g, nl: !hasLoc && !g });
    if (g) {
      const sg = segs[segs.length - 1];
      sg.push({ e, g, ub: unkBetween && sg.length > 0 });
      unkBetween = false;
    } else if (hasLoc && e.cat !== 'stay' && segs[segs.length - 1].length) unkBetween = true;
  });
  const legs = [];
  segs.forEach(sg => {
    for (let i = 1; i < sg.length; i++) {
      const a = sg[i - 1],
        b = sg[i];
      legs.push({ a, b, ub: b.ub });
    }
  });
  let sug = null;
  segs.forEach(sg => {
    if (sug || sg.length < 3) return;
    const pos = sg.map((x, i) => (isFix(x.e) ? -1 : i)).filter(i => i >= 0);
    if (pos.length < 2 || pos.length > 7) return;
    const tot = o => {
      let s = 0;
      for (let i = 1; i < o.length; i++) s += km(o[i - 1].g.ll, o[i].g.ll);
      return s;
    };
    const cur = tot(sg);
    let best = cur,
      bo = null;
    const mv = pos.map(i => sg[i]);
    const perm = (arr, l = []) => {
      if (!arr.length) {
        const o = sg.slice();
        pos.forEach((p, j) => (o[p] = l[j]));
        const v = tot(o);
        if (v < best - 1e-6) {
          best = v;
          bo = o;
        }
        return;
      }
      arr.forEach((x, i) =>
        perm(
          arr.filter((_, j) => j !== i),
          l.concat(x)
        )
      );
    };
    perm(mv);
    if (bo && cur - best >= 1 && (cur - best) / cur >= 0.2) {
      const slots = pos.map(p => sg[p].e).map(e => tm(e.s));
      const plan = pos.map((p, j) => {
        const e = bo[p].e,
          du = tm(e.e) - tm(e.s);
        return { id: e.id, s: slots[j], e: slots[j] + du };
      });
      const ids = new Set(plan.map(x => x.id));
      const ok =
        plan.every(
          x =>
            x.e <= 1439 &&
            !t.ev.some(o => o.d === d && !ids.has(o.id) && tm(o.s) < x.e && tm(o.e) > x.s)
        ) && plan.every((x, i) => plan.every((y, j) => i === j || y.s >= x.e || y.e <= x.s));
      sug = {
        cur,
        best,
        order: bo,
        plan,
        ok,
        moved: pos.filter(p => bo[p] !== sg[p]).map(p => bo[p].e)
      };
    }
  });
  const pts = segs.flat();
  return {
    rows,
    segs,
    legs,
    sug,
    pts,
    unk: rows.filter(r => !r.mv && !r.g && !r.nl && r.e.cat !== 'stay')
  };
}
function dayLink(t, d) {
  const city = stopOn(t, d).c;
  const L = [];
  t.ev
    .filter(e => e.d === d && e.cat !== 'fly' && e.cat !== 'move')
    .sort((a, b) => tm(a.s) - tm(b.s))
    .forEach(e => {
      const g = geoOf(t, e);
      const q = g ? `${g.lo || g.n} ${g.c}` : e.loc && !isU(e.loc) ? `${e.loc} ${city}` : '';
      if (q && L[L.length - 1] !== q) L.push(q);
    });
  if (L.length < 2) return '';
  const wp = L.slice(1, -1).slice(0, 8);
  return `https://www.google.com/maps/dir/?api=1&origin=${enc(L[0])}&destination=${enc(L[L.length - 1])}${wp.length ? '&waypoints=' + enc(wp.join('|')) : ''}`;
}
function rtMap(R, t) {
  const P = R.pts;
  if (!P.length) return '';
  const W = 460,
    H = 230,
    pd = 30;
  const lat0 = P.reduce((a, x) => a + x.g.ll[0], 0) / P.length,
    cs = Math.cos((lat0 * Math.PI) / 180);
  const xy = P.map(x => [x.g.ll[1] * cs, -x.g.ll[0]]);
  let x0 = Math.min(...xy.map(p => p[0])),
    x1 = Math.max(...xy.map(p => p[0])),
    y0 = Math.min(...xy.map(p => p[1])),
    y1 = Math.max(...xy.map(p => p[1]));
  const span0 = Math.max(x1 - x0, y1 - y0, 0.004);
  const sc = Math.min(
    (W - 2 * pd) / Math.max(x1 - x0, span0 * 0.3),
    (H - 2 * pd) / Math.max(y1 - y0, span0 * 0.3)
  );
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  const pr = ll => [W / 2 + (ll[1] * cs - cx) * sc, H / 2 + (-ll[0] - cy) * sc];
  let g = '';
  if (R.sug) {
    for (const sg of [R.sug.order]) {
      for (let i = 1; i < sg.length; i++) {
        const a = pr(sg[i - 1].g.ll),
          b = pr(sg[i].g.ll);
        g += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#1aa36b" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round" opacity=".8"/>`;
      }
    }
  }
  R.legs.forEach(l => {
    const a = pr(l.a.g.ll),
      b = pr(l.b.g.ll),
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = Math.hypot(dx, dy);
    g += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--ac)" stroke-width="3" ${l.ub ? 'stroke-dasharray="6 5"' : ''} stroke-linecap="round"/>`;
    if (L > 34) {
      const mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2,
        an = (Math.atan2(dy, dx) * 180) / Math.PI;
      g += `<path d="M-5,-5 L4,0 L-5,5" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(${mx},${my}) rotate(${an})"/>`;
    }
  });
  const seen = {},
    boxes = [];
  P.forEach((x, i) => {
    let [a, b] = pr(x.g.ll);
    const k = Math.round(a / 8) + '_' + Math.round(b / 8);
    seen[k] = (seen[k] || 0) + 1;
    if (seen[k] > 1) {
      a += 10 * (seen[k] - 1);
      b -= 10 * (seen[k] - 1);
    }
    const c = catOf(t, x.e.cat).c,
      lab = x.e.title.length > 9 ? x.e.title.slice(0, 9) + '…' : x.e.title,
      right = a < W - 110,
      lw = lab.length * 12.5 + 4,
      bx = right ? [a + 14, a + 14 + lw] : [a - 14 - lw, a - 14],
      hit =
        boxes.some(q => bx[0] < q[1] && bx[1] > q[0] && Math.abs(q[2] - b) < 16) ||
        P.some((y, j) => {
          if (j === i) return false;
          const [c2, d2] = pr(y.g.ll);
          return c2 > bx[0] - 8 && c2 < bx[1] + 8 && Math.abs(d2 - b) < 12;
        });
    if (!hit) boxes.push([bx[0], bx[1], b]);
    g += `<g><circle cx="${a}" cy="${b}" r="11" fill="${c}" stroke="var(--bg)" stroke-width="2.5"/><text x="${a}" y="${b + 4}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">${i + 1}</text>${hit ? '' : `<text x="${right ? a + 16 : a - 16}" y="${b + 4}" text-anchor="${right ? 'start' : 'end'}" font-size="12.5" font-weight="700" fill="var(--ink)" paint-order="stroke" stroke="var(--bg)" stroke-width="4">${esc(lab)}</text>`}</g>`;
  });
  const kpp = (1 / sc) * 111.32;
  const nice = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].find(v => v / kpp >= 50) || 100;
  const bw = nice / kpp;
  return `<svg class="rtmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="하루 동선 지도">${g}<g transform="translate(14,${H - 14})"><line x1="0" y1="0" x2="${bw}" y2="0" stroke="var(--mut)" stroke-width="2"/><line x1="0" y1="-4" x2="0" y2="0" stroke="var(--mut)" stroke-width="2"/><line x1="${bw}" y1="-4" x2="${bw}" y2="0" stroke="var(--mut)" stroke-width="2"/><text x="${bw + 6}" y="4" font-size="11" fill="var(--mut)">${nice < 1 ? nice * 1000 + 'm' : nice + 'km'}</text></g>${R.sug ? `<g transform="translate(${W - 150},${H - 14})" font-size="11" fill="var(--mut)"><line x1="0" y1="-4" x2="18" y2="-4" stroke="var(--ac)" stroke-width="3"/><text x="22" y="0">지금</text><line x1="58" y1="-4" x2="76" y2="-4" stroke="#1aa36b" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/><text x="80" y="0">추천 순서</text></g>` : ''}</svg>`;
}
/* 하루 동선 창: 왼쪽 구글 지도(키가 있을 때, 없으면 간단한 그림) + 오른쪽 일정 목록 */
function routeModal(t, d) {
  S.rtd = d;
  const gp = geoFill(t, d);
  if (gp)
    gp.then(n => {
      if (n && S.rtd === d && $('#ov').classList.contains('on') && $('#md .rtw')) routeModal(t, d);
    });
  const days = span(t.start, t.end),
    R = routeInfo(t, d),
    city = stopOn(t, d).c,
    lk = dayLink(t, d),
    osm = R.rows.some(r => r.g && r.g.osm),
    hasKey = !!(window.TN_CONFIG && TN_CONFIG.mapsKey);
  const legH = l =>
    `<div class="rtl ${l.ub ? 'unk' : ''}">${l.ub ? '<span class="rts">사이에 위치를 찾지 못한 일정이 있어요</span>' : ''}<a href="${esc(gdir(l.a.g.lo || l.a.g.n, l.b.g.lo || l.b.g.n, l.b.g.c))}" target="_blank" rel="noopener">${ic('pin', 13)}다음 장소까지 길찾기</a></div>`;
  const idx = new Map(R.pts.map((x, i) => [x.e.id, i + 1]));
  let body = '';
  R.rows.forEach(r => {
    const e = r.e,
      c = catOf(t, e.cat).c;
    const lg = R.legs.find(l => l.b.e.id === e.id);
    if (lg) body += legH(lg);
    body += `<div class="rte ${r.g ? '' : 'no'} ${r.nl || r.mv ? 'dim' : ''}" style="--c:${c}" ${r.g ? `data-rtpt="${idx.get(e.id) - 1}" role="button" tabindex="0"` : ''}><span class="rtn">${r.g ? idx.get(e.id) : r.mv ? ic('arr', 13) : r.nl ? '·' : '?'}</span><span class="rtt"><b>${esc(e.title)}</b><small>${e.s}–${shw(e.e)}${r.g ? ' · ' + esc(r.g.n) : r.mv ? ' · 이동' : e.cat === 'stay' ? '' : r.nl ? ' · 위치 없음' : ' · 위치를 찾지 못했어요'}</small></span>${!r.g && !r.mv ? `<button type="button" class="btn sm rtfix" data-rtedit="${e.id}">위치 정하기</button>` : ''}</div>`;
  });
  const sg = R.sug;
  const mapBox = R.pts.length
    ? `<div class="rtgm" id="rtgm">${rtMap(R, t)}</div>`
    : `<div class="rtgm empty">${ic('pin', 26)}<span>이날은 위치를 아는 일정이 없어요</span></div>`;
  modal(`<div class="rtw"><div class="rthd"><h3>하루 동선</h3><button class="icon" data-act="close" aria-label="닫기">${ic('x', 18)}</button></div>
 <div class="rtd">${days.map((x, i) => `<button class="${x === d ? 'on' : ''}" data-route="${x}"><b>${i + 1}일차</b><small>${md(x)}</small></button>`).join('')}</div>
 <p class="mut rtsum">${mdw(d)} · ${esc(city)} · ${R.pts.length < 2 ? '위치를 아는 일정이 2개 이상이면 순서대로 이어 드려요' : `장소 ${R.pts.length}곳을 일정 순서대로 이었어요`}</p>
 <div class="rtg">${mapBox}<div class="rtside">
 ${sg ? `<div class="rtsug"><b>${ic('pin', 15)}이 순서로 다니면 왔다 갔다 하는 길이 줄어요</b><span>${sg.order.map((x, i) => esc(x.e.title)).join(' → ')}</span>${sg.ok ? `<button class="btn sm ac" data-act="rtapply">이 순서로 바꾸기</button><small class="mut">‘${sg.moved.map(e => esc(e.title)).join('’, ‘')}’의 시간만 서로 바꿔요. 식사·숙소·예약한 일정은 그대로 둬요.</small>` : `<small class="mut">일정 길이가 달라서 바꾸면 다른 일정과 겹쳐요. 일정표에서 직접 옮겨 보세요.</small>`}</div>` : ''}
 <div class="rtlist">${body || '<p class="empty">이날은 일정이 없어요.</p>'}</div>
 ${gp ? `<p class="note">${ic('pin', 13)} 위치를 모르는 장소를 지도에서 찾는 중이에요…</p>` : ''}${R.unk.length && !gp ? `<p class="note">위치를 찾지 못한 일정은 지도에서 빠져요. 위치 칸에 정확한 장소 이름·주소를 적거나 구글 지도 링크를 붙여 넣어 보세요.</p>` : ''}${osm ? `<p class="note" style="font-size:11.5px">일부 위치: © OpenStreetMap 기여자</p>` : ''}
 <p class="note">${sg ? '추천 순서는 장소 사이 직선거리만 비교한 거예요. ' : ''}실제 이동 경로와 시간은 길찾기에서 확인하세요.</p></div></div>
 <div class="mf">${lk ? `<a class="btn" href="${esc(lk)}" target="_blank" rel="noopener">${ic('pin', 16)}구글 지도에서 하루 동선 보기</a>` : ''}<span class="sp"></span><button class="btn" data-act="close">닫기</button></div></div>`);
  if (hasKey && R.pts.length)
    gmpLoad()
      .then(() => drawRtMap(R, t, d))
      .catch(() => {});
}
let RTM = null;
/* 지도는 한 번 만들면 계속 다시 써요 (날짜를 바꾸거나 위치를 찾아 다시 그릴 때 새 지도를 만들지 않아 지도 요청이 늘지 않아요) */
let RTBOX = null,
  RTMAP = null,
  RTOBJ = [];
async function drawRtMap(R, t, d) {
  const el = $('#rtgm');
  if (!el || S.rtd !== d) return;
  const { Map, InfoWindow } = await google.maps.importLibrary('maps');
  if (!$('#rtgm') || S.rtd !== d) return;
  el.innerHTML = '';
  el.classList.add('gmon');
  if (!RTBOX) {
    RTBOX = document.createElement('div');
    RTBOX.className = 'rtgmb';
    RTMAP = new Map(RTBOX, {
      disableDefaultUI: true,
      zoomControl: true,
      fullscreenControl: true,
      gestureHandling: 'greedy',
      clickableIcons: false
    });
  }
  el.appendChild(RTBOX);
  RTOBJ.forEach(o => o.setMap(null));
  RTOBJ = [];
  const m = RTMAP;
  const iw = RTM?.iw || new InfoWindow(),
    b = new google.maps.LatLngBounds(),
    mk = [];
  iw.close();
  R.pts.forEach((x, i) => {
    const pos = { lat: x.g.ll[0], lng: x.g.ll[1] },
      c = catOf(t, x.e.cat).c;
    b.extend(pos);
    const k = new google.maps.Marker({
      map: m,
      position: pos,
      zIndex: 100 + i,
      title: `${i + 1}. ${x.e.title}`,
      label: { text: String(i + 1), color: '#fff', fontWeight: '800', fontSize: '12px' },
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 13,
        fillColor: c,
        fillOpacity: 1,
        strokeColor: '#fff',
        strokeWeight: 2.5,
        labelOrigin: new google.maps.Point(0, 0)
      }
    });
    k.addListener('click', () => rtFocus(i));
    mk.push(k);
    RTOBJ.push(k);
  });
  R.legs.forEach(l => {
    const a = R.pts.indexOf(l.a),
      z = R.pts.indexOf(l.b);
    if (a < 0 || z < 0) return;
    RTOBJ.push(
      new google.maps.Polyline({
        map: m,
        path: [mk[a].getPosition(), mk[z].getPosition()],
        strokeColor: '#1c7ed6',
        strokeOpacity: l.ub ? 0 : 0.85,
        strokeWeight: 3.5,
        geodesic: true,
        icons: [
          ...(l.ub
            ? [
                {
                  icon: {
                    path: 'M 0,-1 0,1',
                    strokeOpacity: 0.9,
                    strokeColor: '#e8590c',
                    scale: 3
                  },
                  offset: '0',
                  repeat: '12px'
                }
              ]
            : []),
          {
            icon: {
              path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: 3,
              fillColor: l.ub ? '#e8590c' : '#1c7ed6',
              fillOpacity: 1,
              strokeWeight: 0
            },
            offset: '55%'
          }
        ]
      })
    );
  });
  if (R.pts.length === 1) {
    m.setCenter(b.getCenter());
    m.setZoom(15);
  } else m.fitBounds(b, 56);
  RTM = { m, iw, mk, R, t };
}
function rtFocus(i) {
  const M = RTM,
    x = M && M.R.pts[i];
  document.querySelectorAll('.rte.hl').forEach(e => e.classList.remove('hl'));
  const row = document.querySelector(`.rte[data-rtpt="${i}"]`);
  if (row) {
    row.classList.add('hl');
    row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  if (!x || !M.mk[i] || !$('#rtgm.gmon')) return;
  M.m.panTo(M.mk[i].getPosition());
  M.iw.setContent(
    `<div style="font:600 13px/1.4 system-ui;max-width:220px">${i + 1}. ${esc(x.e.title)}<div style="font-weight:400;color:#666">${x.e.s}–${shw(x.e.e)} · ${esc(x.g.n)}</div></div>`
  );
  M.iw.open({ map: M.m, anchor: M.mk[i] });
}
function spDay(t, s) {
  const ds = span(s.from, s.to);
  let c = ds.length > 2 ? ds.slice(1, -1) : ds;
  const n = d => t.ev.filter(e => e.d === d && e.cat === 'see').length;
  return c.slice().sort((a, b) => n(a) - n(b) || a.localeCompare(b))[0];
}
function spotsSec(t) {
  const st = t.stops;
  if (!st.some(s => s.c === S.spCity)) S.spCity = (st.find(s => SPOT[s.c]) || st[0]).c;
  const s = st.find(x => x.c === S.spCity),
    L = SPOT[s.c] || [];
  const cats = [...new Set(L.map(x => x.cat))];
  if (S.spc && !cats.includes(S.spc)) S.spc = '';
  const F = L.filter(x => !S.spc || x.cat === S.spc);
  let h = `<div class="dh"><h2>추천 장소</h2></div><p class="mut">도시마다 많이 찾는 대표 관광지를 모아 두었어요. 평점과 리뷰, 영업시간은 구글 지도에서 확인하고, 마음에 들면 바로 일정에 넣어 보세요.</p>`;
  if (st.length > 1)
    h += `<div class="spcity">${st.map(x => `<button class="${x.c === s.c ? 'on' : ''}" data-spcity="${esc(x.c)}"><i class="dot" style="background:${ci(x).cl}"></i>${esc(x.c)}<small>${SPOT[x.c] ? SPOT[x.c].length + '곳' : '정리 전'}</small></button>`).join('')}</div>`;
  if (!L.length)
    return (
      h +
      `<div class="spnone">${ic('star', 28)}<b>${esc(s.c)}은(는) 아직 정리된 관광지가 없어요</b><p class="mut">구글 지도에서 인기 명소를 찾아보고, 일정표에서 직접 추가할 수 있어요.</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><a class="btn ac" href="${gmq(s.c + ' 관광 명소')}" target="_blank" rel="noopener">${ic('pin', 16)}구글 지도에서 관광 명소 보기</a><button class="btn" data-act="newev">${ic('plus', 16)}직접 일정 추가</button></div></div>`
    );
  h += `<div class="spf"><button class="${S.spc ? '' : 'on'}" data-spc="">전체 <small>${L.length}</small></button>${cats.map(c => `<button class="${S.spc === c ? 'on' : ''}" data-spc="${esc(c)}" style="--c:${SPC[c] || 'var(--ac)'}"><i></i>${esc(c)} <small>${L.filter(x => x.cat === c).length}</small></button>`).join('')}</div>`;
  h += `<div class="spg">${F.map((x, i) => {
    const ev = t.ev.find(e => e.sp === x.k);
    return `<div class="spc" style="--i:${i};--c:${SPC[x.cat] || 'var(--ac)'}"><div class="sph"><span class="spn">${String(L.indexOf(x) + 1).padStart(2, '0')}</span><span class="chip" style="background:color-mix(in srgb,var(--c) 14%,transparent);color:var(--c)">${esc(x.cat)}</span><span class="mut" style="font-size:13px;margin-left:auto">${ic('clk', 13)} 약 ${hrs(x.hr)}</span></div>
  <h3>${esc(x.n)}</h3><small class="mut lo">${esc(x.lo)}</small><p>${esc(x.ds)}</p>
  <div class="spb"><a class="btn sm" href="${gmq(x.lo + ' ' + s.c)}" target="_blank" rel="noopener">${ic('pin', 15)}지도·평점 보기</a>${ev ? `<button class="btn sm ok" data-spev="${ev.id}" title="일정에 있어요 · 눌러서 보기">${ic('chk', 15)}일정 ${md(ev.d)} ${ev.s}</button>` : `<button class="btn sm ac" data-spadd="${esc(x.k)}">${ic('plus', 15)}일정에 추가</button>`}</div></div>`;
  }).join('')}</div>
 <p class="note">관광지 목록은 여행 노트가 직접 정리한 것이고 평점은 담지 않았어요. 영업시간·휴무·공사 여부는 방문 전에 지도에서 꼭 확인하세요.</p>`;
  return h;
}
const FTY = [
  '전체',
  '현지 음식',
  '면 요리',
  '해산물',
  '고기·바비큐',
  '길거리 음식',
  '카페·디저트',
  '술집'
];
/* 타베로그(한국어판) 지역별 검색: 도시 → 현(都道府県) 주소, 종류 → 검색어 */
const TABE = {
  도쿄: 'tokyo',
  오사카: 'osaka',
  교토: 'kyoto',
  후쿠오카: 'fukuoka',
  삿포로: 'hokkaido',
  오키나와: 'okinawa',
  나고야: 'aichi',
  요코하마: 'kanagawa',
  나라: 'nara',
  고베: 'hyogo',
  하코네: 'kanagawa',
  가나자와: 'ishikawa'
};
const TABEW = {
  '면 요리': '라멘',
  해산물: '해산물',
  '고기·바비큐': '야키니쿠',
  '길거리 음식': '타코야키',
  '카페·디저트': '카페',
  술집: '이자카야'
};
const tabelog = (c, ty) =>
  `https://tabelog.com/kr/${TABE[c] ? TABE[c] + '/' : ''}rstLst/${TABEW[ty] ? '?sw=' + enc(TABEW[ty]) : ''}`;
/* 식당: 서버 함수(places)가 Google Places에서 그때그때 받아 와요. 결과는 이 화면의 메모리에만 두고 저장하지 않아요 (Google 약관) */
const FOODC = {};
const FKIND = ty => (ty === '카페·디저트' ? 'cafe' : ty === '술집' ? 'bar' : 'restaurant');
function foodLoad(k, body) {
  const A = window.TN_AUTH;
  FOODC[k] = { st: 'load' };
  const done = v => {
    FOODC[k] = v;
    if (S.view === 'trip') {
      S.ks = 1;
      render();
    }
  };
  A.client.functions
    .invoke('places', { body })
    .then(async r => {
      if (r.error) {
        let m = '식당 정보를 불러오지 못했어요';
        try {
          const j = await r.error.context.json();
          if (j && j.error) m = j.error;
        } catch (e) {}
        done({ st: 'err', msg: m });
      } else done({ st: 'ok', list: (r.data && r.data.places) || [] });
    })
    .catch(() => done({ st: 'err', msg: '인터넷 연결을 확인해 주세요' }));
}
/* 식당 자세히: 식당을 누르면 Google Places UI Kit(Place Details 요소)를 창으로 띄워요.
   목록을 볼 땐 요청이 없고, 누를 때만 1번 (Places UI Kit 요청, 한 달 10,000번 무료).
   키는 config.js의 mapsKey (브라우저용 공개 키, 우리 사이트 주소로만 쓰게 묶어 둔 것) */
let GMP = null;
function gmpLoad() {
  const k = window.TN_CONFIG && TN_CONFIG.mapsKey;
  if (!k) return Promise.reject(new Error('nokey'));
  if (GMP) return GMP;
  GMP = new Promise((res, rej) => {
    window.__tnGmp = () => res();
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${enc(k)}&v=weekly&loading=async&language=ko&region=KR&callback=__tnGmp`;
    s.async = true;
    s.onerror = () => rej(new Error('load'));
    document.head.appendChild(s);
  })
    .then(() => google.maps.importLibrary('places'))
    .catch(e => {
      GMP = null;
      throw e;
    });
  return GMP;
}
function foodDetail(p, i) {
  modal(`<div class="fdm"><h3>${esc(p.name)}</h3><p class="mut" style="font-size:13px;margin:2px 0 0">${esc([p.type, p.addr].filter(Boolean).join(' · '))}</p>
 <div class="fdmb" id="fdmb"><div class="fdml"><i class="spin"></i>사진과 정보를 불러오는 중…</div></div>
 <div class="mf"><a class="btn" href="${esc(p.url || gmq(p.name))}" target="_blank" rel="noopener">${ic('pin', 15)}구글 지도에서 열기</a><span class="sp"></span><button class="btn" data-act="close">닫기</button><button class="btn ac" data-foadd="${i}">${ic('plus', 15)}일정에 추가</button></div></div>`);
  const fail = m => {
    const b = $('#fdmb');
    if (b)
      b.innerHTML = `<div class="fdml err">${ic('img', 20)}<span>${esc(m)}</span><span class="mut">구글 지도에서 열어 사진을 볼 수 있어요.</span></div>`;
  };
  gmpLoad()
    .then(() => {
      const box = $('#fdmb');
      if (!box) return;
      const el = document.createElement('gmp-place-details'),
        rq = document.createElement('gmp-place-details-place-request');
      rq.setAttribute('place', p.id);
      el.append(rq, document.createElement('gmp-place-all-content'));
      el.addEventListener('gmp-load', () => {
        box.classList.add('ok');
        box.closest('.fdm')?.classList.add('ok');
        const l = box.querySelector('.fdml');
        if (l) l.remove();
      });
      el.addEventListener('gmp-error', () => fail('사진과 정보를 불러오지 못했어요'));
      box.append(el);
    })
    .catch(e =>
      fail(
        e.message === 'nokey'
          ? '구글 지도 키가 아직 설정되지 않았어요'
          : '구글 지도를 불러오지 못했어요'
      )
    );
}
function foodCard(p, i, c0) {
  const km = p.lat != null && c0 ? dist(c0.lat, c0.lon, p.lat, p.lon) : null;
  return `<div class="fcd" style="--i:${i}" data-fodet="${i}" tabindex="0" role="button" aria-label="${esc(p.name)} 사진·정보 보기"><div class="fch"><b>${esc(p.name)}</b>${p.type ? `<span>${esc(p.type)}</span>` : ''}</div>
 <div class="fcm">${p.rating != null ? `<span class="fst">★ ${p.rating.toFixed(1)}</span><span class="mut">리뷰 ${p.count.toLocaleString()}</span>` : '<span class="mut">평점 없음</span>'}${p.price ? `<span>${'₩'.repeat(Math.min(p.price, 4))}</span>` : ''}${p.open === true ? '<span class="chip t">영업 중</span>' : p.open === false ? '<span class="chip">영업 종료</span>' : ''}${km != null ? `<span class="mut">${km < 1 ? Math.round(km * 1000) + 'm' : km.toFixed(1) + 'km'}</span>` : ''}</div>
 ${p.addr ? `<div class="fca">${esc(p.addr)}</div>` : ''}<div class="fcx">${ic('img', 14)}눌러서 사진·영업시간 보기</div>
 <div class="spb"><a class="btn sm" href="${esc(p.url || gmq(p.name))}" target="_blank" rel="noopener">${ic('pin', 15)}지도에서 보기</a><button class="btn sm ac" data-foadd="${i}">${ic('plus', 15)}일정에 추가</button></div></div>`;
}
function foodSec(t) {
  const F = S.fo || (S.fo = { base: '', sort: 'rate', ty: '전체', pr: '', open: 0 });
  const st = t.stops;
  if (!st.some(s => s.c === F.base)) F.base = st[0].c;
  const s = st.find(x => x.c === F.base);
  const locs = [
    ...new Set(
      t.ev
        .filter(
          e =>
            stopOn(t, e.d).c === s.c &&
            e.loc &&
            !isU(e.loc) &&
            !['fly', 'move'].includes(e.cat) &&
            !/공항|airport/i.test(e.loc)
        )
        .map(e => e.loc)
    )
  ].slice(0, 8);
  if (F.near && !locs.includes(F.near)) F.near = '';
  const kw = (F.ty === '전체' ? '맛집' : F.ty) + ' ' + (F.near ? F.near + ' ' : '') + s.c;
  const jp = s.co === 'JP';
  const A = window.TN_AUTH,
    live = !!(A && A.client),
    c0 = ci(s);
  let list = '',
    chip = '서버 연결 후 표시';
  S.foList = null;
  const sk = `<div class="fdg">${[0, 1, 2, 3, 4, 5].map(i => `<div class="fsk" style="--i:${i}"><i class="ph"></i><div><i class="ln" style="width:62%"></i><i class="ln" style="width:40%"></i><i class="ln s" style="width:78%"></i></div></div>`).join('')}</div>`;
  if (!live) list = sk;
  else if (!S.user) {
    chip = '로그인 필요';
    list = `<div class="spnone">${ic('user', 22)}<b>로그인하면 실제 식당이 나와요</b></div>`;
  } else {
    const k = [
      s.co,
      s.c,
      F.near || '',
      F.ty,
      F.pr || '',
      F.open ? 1 : 0,
      F.sort === 'near' ? 'n' : ''
    ].join('|');
    let c = FOODC[k];
    if (!c) {
      const q =
        (F.ty === '전체' ? '맛집' : F.ty.replace('·', ' ')) +
        ' ' +
        (F.near ? F.near + ' 근처 ' : '') +
        s.c;
      foodLoad(k, {
        q,
        lat: c0.lat,
        lon: c0.lon,
        radius: F.near ? 3000 : 8000,
        sort: F.sort,
        open: !!F.open,
        price: +F.pr || 0,
        kind: FKIND(F.ty)
      });
      c = FOODC[k];
    }
    if (c.st === 'load') {
      chip = '불러오는 중…';
      list = sk;
    } else if (c.st === 'err') {
      chip = '오류';
      list = `<div class="spnone">${ic('fork', 22)}<b>${esc(c.msg)}</b><button class="btn sm" data-act="foodre">다시 시도</button></div>`;
    } else {
      const L = c.list.slice();
      if (F.sort === 'rate')
        L.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.count - a.count);
      else if (F.sort === 'rev') L.sort((a, b) => b.count - a.count);
      S.foList = L;
      chip = `${L.length}곳`;
      list = L.length
        ? `<div class="fdg">${L.map((p, i) => foodCard(p, i, F.near ? null : c0)).join('')}</div><p class="gattr" aria-label="Google Maps">Google Maps</p>`
        : `<div class="spnone">${ic('fork', 22)}<b>조건에 맞는 곳을 찾지 못했어요</b><span class="mut">가격대나 영업 중 조건을 풀어 보세요</span></div>`;
    }
  }
  return `<div class="dh"><h2>식당</h2><button class="btn sm" data-act="foodev">${ic('plus', 16)}식사 일정 직접 추가</button></div>
 ${live ? '' : `<div class="fdb">${ic('fork', 18)}<span><b>식당 정보는 준비 중이에요.</b> 서버를 연결하면 구글 평점·리뷰 수·영업시간이 있는 실제 식당이 이 자리에 나와요. 지금은 아래 조건으로 구글 지도를 열어 볼 수 있어요.</span></div>`}
 <div class="fdf"><div class="lb"><span>어느 근처에서 찾을까요?</span><div class="spcity" style="margin:0">${st.map(x => `<button class="${x.c === s.c ? 'on' : ''}" data-fo="base|${esc(x.c)}">${esc(x.c)}</button>`).join('')}</div>${locs.length ? `<div class="spf" style="margin:8px 0 0"><button class="${F.near ? '' : 'on'}" data-fo="near|">도시 전체</button>${locs.map(l => `<button class="${F.near === l ? 'on' : ''}" data-fo="near|${esc(l)}">${ic('pin', 12)}${esc(l)} 근처</button>`).join('')}</div>` : ''}</div>
  <div class="fdr"><div class="lb"><span>정렬</span><div class="seg">${[
    ['rate', '평점순'],
    ['rev', '리뷰 많은 순'],
    ['near', '가까운 순']
  ]
    .map(
      ([k, l]) => `<button class="${F.sort === k ? 'on' : ''}" data-fo="sort|${k}">${l}</button>`
    )
    .join('')}</div></div>
  <div class="lb"><span>가격대</span><div class="seg">${[
    ['', '전체'],
    ['1', '₩'],
    ['2', '₩₩'],
    ['3', '₩₩₩']
  ]
    .map(([k, l]) => `<button class="${F.pr === k ? 'on' : ''}" data-fo="pr|${k}">${l}</button>`)
    .join('')}</div></div>
  <label class="fdo"><input type="checkbox" data-fo="open|" ${F.open ? 'checked' : ''}>지금 영업 중인 곳만</label></div>
  <div class="lb"><span>종류</span><div class="spf" style="margin:0">${FTY.map(x => `<button class="${F.ty === x ? 'on' : ''}" data-fo="ty|${esc(x)}">${esc(x)}</button>`).join('')}</div></div></div>
 <div class="fdl"><div class="dh" style="margin:0 0 8px"><h3 style="margin:0;flex:1">${esc(F.near ? F.near + ' 근처' : s.c)} · ${esc(F.ty === '전체' ? '모든 종류' : F.ty)}</h3><span class="chip">${esc(chip)}</span></div>
  ${list}</div>
 <div class="fdx"><a class="btn ${live ? '' : 'ac'}" href="${gmq(kw)}" target="_blank" rel="noopener">${ic('pin', 16)}구글 지도에서 ‘${esc(kw)}’ 보기</a>${jp ? `<a class="btn" href="${tabelog(s.c, F.ty)}" target="_blank" rel="noopener">${ic('srch', 16)}타베로그에서 찾기</a>` : ''}</div>
 <p class="note">${live ? '영업 여부는 지금 현지 시각 기준이에요. 방문 전에 지도에서 영업시간·휴무를 한 번 더 확인하세요.' : '정렬·가격대·영업 중 필터는 서버 연결 뒤 실제 결과에 적용돼요. 구글 지도 링크에는 지역과 종류만 반영돼요.'}</p>`;
}
function spAdd(t, key) {
  const [c] = key.split('#');
  const x = (SPOT[c] || []).find(y => y.k === key),
    s = t.stops.find(y => y.c === c);
  if (!x || !s) return;
  const d = spDay(t, s),
    dur = Math.max(30, Math.min(600, Math.round(x.hr * 2) * 30)),
    m = freeAt(t, d, dur);
  evForm(
    {
      d,
      s: ft(m),
      e: ft(Math.min(1439, m + dur)),
      cat: 'see',
      title: x.n,
      loc: x.n,
      memo: x.ds,
      sp: x.k
    },
    true
  );
}

/* ---------- 클릭 처리 (추천 장소·식당·동선) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(88, function clickSpots(e, b, d, t) {
  if (d.act === 'rtapply') {
    const R = routeInfo(t, S.rtd),
      sg = R.sug;
    if (!sg?.ok) return;
    const snap = sg.plan.map(x => {
      const e = t.ev.find(y => y.id === x.id);
      return { id: x.id, s: e.s, e: e.e };
    });
    sg.plan.forEach(x => {
      const e = t.ev.find(y => y.id === x.id);
      e.s = ft(x.s);
      e.e = ft(Math.min(x.e, 1439));
      evHide(t, e);
      e.auto = 0;
    });
    save();
    closeM();
    S.ks = 1;
    render();
    toast('동선에 맞게 순서를 바꿨어요', '되돌리기', () => {
      snap.forEach(x => {
        const e = t.ev.find(y => y.id === x.id);
        if (e) {
          e.s = x.s;
          e.e = x.e;
        }
      });
      save();
      S.ks = 1;
      render();
    });
    return;
  }
  if (d.spadd) return spAdd(t, d.spadd);
  if (d.spc !== undefined) {
    S.spc = d.spc;
    S.ks = 1;
    return render();
  }
  if (d.spcity) {
    S.spCity = d.spcity;
    S.spc = '';
    S.ks = 1;
    return render();
  }
  if (d.spev) {
    const ev = t.ev.find(x => x.id === d.spev);
    return ev && evView(ev);
  }
  if (d.fo !== undefined) {
    const [k, v] = d.fo.split('|');
    const F = S.fo;
    if (k === 'open') {
      F.open = b.checked ? 1 : 0;
    } else {
      F[k] = v;
      if (k === 'base') F.near = '';
    }
    S.ks = 1;
    return render();
  }
  return NEXT;
});

onClick(97, function clickSpots2(e, b, d, t) {
  if (d.act === 'foodev') {
    const day =
      S.focus && S.focus >= t.start && S.focus <= t.end ? S.focus : span(t.start, t.end)[0];
    const m = freeAt(t, day, 60);
    return evForm(
      { d: day, s: ft(Math.max(m, 720)), e: ft(Math.max(m, 720) + 60), cat: 'food' },
      true
    );
  }
  return NEXT;
});
