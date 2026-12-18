/* 여행 노트 — 세부 화면
 * 항공권·숙소·추천 장소·식당·동선·준비물·여행 문서
 *
 * 화면 코드는 js/app/ 안의 파일 13개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
const PLUG_A = new Set(
    'JP US CA MX TW PH GU MP CU DO JM HT PA CR CO EC PE VE GT HN SV NI BS BZ'.split(' ')
  ),
  PLUG_G = new Set('GB IE HK MO SG MY AE QA SA BH KW OM MT CY KE TZ UG NG GH MV BN LK'.split(' ')),
  PLUG_I = new Set('AU NZ CN FJ PG AR TO WS'.split(' ')),
  PLUG_J = new Set(['CH', 'LI']),
  PLUG_MIX = new Set(['TH', 'VN', 'KH', 'LA', 'MM', 'IN', 'NP', 'BD', 'PK', 'ZA']);
function packSug(t) {
  const have = t.pack.map(p => p.x.replace(/\s/g, ''));
  const out = [],
    add = (x, why) => {
      if (!have.some(h => h.includes(x.split(/[ ·(]/)[0])) && !out.some(o => o.x === x))
        out.push({ x, why });
    };
  const cos = [...new Set(t.stops.map(s => s.co))],
    intl = cos.some(c => c !== 'KR'),
    days = span(t.start, t.end),
    ws = days.map(d => ({ d, ...wx(stopOn(t, d), d) })),
    lo = Math.min(...ws.map(w => w.lo)),
    hi = Math.max(...ws.map(w => w.hi)),
    rain = ws.filter(w => w.k === 'rain');
  if (intl) {
    add('여권', '해외여행 필수');
    add('여권 사본·여권 사진', '분실했을 때 재발급에 필요해요');
    add('eSIM 또는 유심·포켓 와이파이', '현지 데이터');
    add('여행자 보험', '해외 병원비 대비');
  } else add('신분증', '국내선·숙소 체크인');
  add('항공권·숙소 예약 내역', '오프라인으로도 볼 수 있게');
  curs(t).forEach(c =>
    add(
      `${CURN[c] || c} 소액 현금`,
      `${
        cos
          .filter(x => CO[x]?.cur === c)
          .map(x => CO[x].n)
          .join('·') || c
      } 교통·노점용`
    )
  );
  if (intl) add('트래블 카드', '해외 결제 수수료 절약');
  const plugs = new Map();
  cos.forEach(c => {
    const n = CO[c]?.n;
    if (PLUG_A.has(c))
      plugs.set('A타입(11자) 어댑터', (plugs.get('A타입(11자) 어댑터') || []).concat(n));
    else if (PLUG_G.has(c)) plugs.set('G타입 어댑터', (plugs.get('G타입 어댑터') || []).concat(n));
    else if (PLUG_I.has(c)) plugs.set('I타입 어댑터', (plugs.get('I타입 어댑터') || []).concat(n));
    else if (PLUG_J.has(c)) plugs.set('J타입 어댑터', (plugs.get('J타입 어댑터') || []).concat(n));
    else if (PLUG_MIX.has(c)) plugs.set('멀티 어댑터', (plugs.get('멀티 어댑터') || []).concat(n));
  });
  plugs.forEach((v, k) =>
    add(
      k,
      `${v.join('·')}은(는) 한국과 콘센트 모양이 달라요${k.startsWith('A') ? ' (전압 100~120V, 프리볼트인지 확인)' : ''}`
    )
  );
  add('보조배터리', '기내 반입만 돼요');
  add('충전기·케이블', '');
  add('상비약 (소화제·진통제·밴드)', '');
  add('편한 운동화', '');
  if (lo <= 5) add('두꺼운 외투·장갑', `아침 최저 ${deg(lo)}`);
  else if (lo <= 12) add('가벼운 겉옷', `아침 최저 ${deg(lo)}`);
  if (rain.length) add('접이식 우산', `${rain.map(w => md(w.d)).join(', ')} 비 예보`);
  if (hi >= 28) {
    add('선크림·선글라스·모자', `낮 최고 ${deg(hi)}`);
    add('얇고 시원한 옷', '');
  }
  if (
    cos.some(c =>
      [
        'TH',
        'KH',
        'LA',
        'MM',
        'IN',
        'LK',
        'AE',
        'SA',
        'QA',
        'OM',
        'VA',
        'IT',
        'MA',
        'ID',
        'EG',
        'TR',
        'NP',
        'BT'
      ].includes(c)
    ) &&
    t.ev.some(e =>
      /사원|사찰|왕궁|모스크|성당|바티칸|Wat|Temple|Mosque/i.test(e.title + (e.loc || ''))
    )
  )
    add('긴 바지·어깨를 덮는 옷', '사원·성당 방문 일정이 있어요');
  if (nights(t) >= 5) add('빨래망·여행용 세제', `${nights(t)}박 여행`);
  if (hpOf(t).child > 0 || fpOf(t).child > 0 || fpOf(t).infant > 0)
    add('아이 간식·상비약', '어린이 동반');
  return out;
}
function packModal(t) {
  const L = packSug(t);
  S.ps = L;
  modal(`<h3>이 여행에 맞는 준비물</h3><p class="mut" style="font-size:14px">여행지, 날씨, 일정을 보고 골랐어요. 이미 있는 항목은 빼 두었어요.</p>${L.length ? `<div class="psl">${L.map((x, i) => `<label class="psi"><input type="checkbox" name="ps" value="${i}" checked><span><b>${esc(x.x)}</b>${x.why ? `<small>${esc(x.why)}</small>` : ''}</span></label>`).join('')}</div>` : '<p class="empty" style="margin-top:12px">더 추천할 준비물이 없어요. 잘 챙기셨네요!</p>'}
 <div class="mf"><button class="btn" data-act="close">닫기</button>${L.length ? `<button class="btn ac" data-act="packadd">선택한 항목 추가</button>` : ''}</div>`);
}
/* 여행 문서 (IndexedDB, 이 기기에만) */
const DOCC = ['여권·신분증', '항공권', '숙소 바우처', '보험', '비자·입국', '기타'];
const IDB = (() => {
  let dbp;
  const open = () =>
    dbp ||
    (dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('tripnote-docs', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    }));
  const run = async (m, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const x = db.transaction('docs', m),
        q = fn(x.objectStore('docs'));
      x.oncomplete = () => res(q && q.result);
      x.onerror = () => rej(x.error);
      x.onabort = () => rej(x.error);
    });
  };
  return {
    all: async tid =>
      ((await run('readonly', st => st.getAll())) || [])
        .filter(d => d.tid === tid)
        .sort((a, b) => b.at - a.at),
    put: d => run('readwrite', st => st.put(d)),
    del: id => run('readwrite', st => st.delete(id)),
    get: id => run('readonly', st => st.get(id))
  };
})();
let DURLS = [];
const fsz = n =>
  n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
async function drawDocs(t) {
  const el = $('#docsArea');
  if (!el) return;
  let L;
  try {
    L = await IDB.all(t.id);
  } catch (e) {
    el.innerHTML = '<p class="empty">이 브라우저에서는 문서 보관함을 쓸 수 없어요.</p>';
    return;
  }
  DURLS.forEach(u => URL.revokeObjectURL(u));
  DURLS = [];
  t.docN = L.length;
  save();
  const url = b => {
    const u = URL.createObjectURL(b);
    DURLS.push(u);
    return u;
  };
  const grp = DOCC.map(c => [c, L.filter(d => d.cat === c)]).filter(g => g[1].length);
  el.innerHTML = `<div class="dwarn">${ic('lock', 16)}<span>문서는 서버에 올라가지 않고 <b>이 기기의 이 브라우저에만</b> 저장돼요. 여권처럼 민감한 문서는 다른 사람과 함께 쓰는 기기에는 올리지 마세요. 브라우저 데이터를 지우면 함께 지워져요.</span></div>
 <div class="dup"><label>종류<select id="docCat">${DOCC.map(c => `<option ${c === S.docCat ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label class="upl" style="margin:0;flex:1">${ic('doc')}사진이나 PDF 올리기<input type="file" id="docIn" accept="image/*,application/pdf" multiple></label></div>
 ${grp.length ? grp.map(([c, ds]) => `<div class="sec"><h3 style="font-size:17px">${c} <span class="mut" style="font-weight:500">${ds.length}</span></h3><div class="dgrid">${ds.map(d => `<div class="dcard"><button class="dth" data-docv="${d.id}" aria-label="${esc(d.name)} 보기">${d.type.startsWith('image/') ? `<img src="${url(d.blob)}" alt="">` : `<span class="pdf">PDF</span>`}</button><div class="dmeta"><b title="${esc(d.name)}">${esc(d.name)}</b><small>${new Date(d.at).toLocaleDateString('ko-KR')} · ${fsz(d.blob.size)}</small></div><button class="del" data-docdel="${d.id}" aria-label="삭제">${ic('trash', 15)}</button></div>`).join('')}</div></div>`).join('') : '<p class="empty" style="margin-top:16px;padding:22px;border:1.5px dashed var(--line);border-radius:14px;text-align:center">아직 보관한 문서가 없어요. 여권 사본, 항공권 e티켓, 숙소 바우처를 올려 두면 여행 중에 바로 꺼내 볼 수 있어요.</p>'}`;
}
function shrinkBig(f) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1800 / Math.max(img.width, img.height)),
        c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob(b => res(b || f), 'image/jpeg', 0.86);
    };
    img.onerror = () => res(f);
    img.src = URL.createObjectURL(f);
  });
}
async function addDocs(t, files) {
  const cat = $('#docCat')?.value || '기타';
  S.docCat = cat;
  let n = 0;
  for (const f of files) {
    if (f.type === 'application/pdf' && f.size > 15 * 1048576) {
      toast(`${f.name}은(는) 15MB가 넘어서 건너뛰었어요`);
      continue;
    }
    const blob = f.type.startsWith('image/') ? await shrinkBig(f) : f;
    try {
      await IDB.put({
        id: uid(),
        tid: t.id,
        cat,
        name: f.name.replace(/\.[^.]+$/, ''),
        type: blob.type || f.type,
        blob,
        at: Date.now()
      });
      n++;
    } catch (e) {
      toast('저장 공간이 부족해요');
      break;
    }
  }
  if (n) toast(`${cat}에 ${n}개를 보관했어요`);
  drawDocs(t);
}
let PDFL = null;
function loadPdf() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (PDFL) return PDFL;
  const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const add = u =>
    new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = u;
      sc.onload = res;
      sc.onerror = rej;
      document.head.append(sc);
    });
  PDFL = add(base + 'pdf.worker.min.js')
    .then(() => add(base + 'pdf.min.js'))
    .then(() => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
      return window.pdfjsLib;
    })
    .catch(e => {
      PDFL = null;
      throw e;
    });
  return PDFL;
}
async function viewDoc(id) {
  const d = await IDB.get(id);
  if (!d) return;
  const u = URL.createObjectURL(d.blob);
  DURLS.push(u);
  const pdf = !d.type.startsWith('image/');
  modal(
    `<h3>${esc(d.name)}</h3><p class="mut" style="font-size:14px">${esc(d.cat)} · ${new Date(d.at).toLocaleString('ko-KR')}</p>${pdf ? `<div class="dview pdfp" id="pdfp"><p class="sub" style="padding:24px;text-align:center">PDF를 여는 중…</p></div>` : `<div class="dview"><img src="${u}" alt="${esc(d.name)}"></div>`}<div class="mf"><button class="btn" data-act="close">닫기</button></div>`
  );
  if (!pdf) return;
  const box = $('#pdfp');
  try {
    const lib = await loadPdf(),
      doc = await lib.getDocument({ data: new Uint8Array(await d.blob.arrayBuffer()) }).promise;
    box.innerHTML = '';
    const n = Math.min(doc.numPages, 40);
    for (let i = 1; i <= n; i++) {
      if (!document.body.contains(box)) return;
      const pg = await doc.getPage(i),
        v1 = pg.getViewport({ scale: 1 }),
        sc = Math.min(3, ((box.clientWidth || 600) / v1.width) * (window.devicePixelRatio || 1)),
        vp = pg.getViewport({ scale: sc });
      const c = document.createElement('canvas');
      c.width = vp.width;
      c.height = vp.height;
      box.append(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      if (n > 1) {
        const l = document.createElement('p');
        l.className = 'pgn';
        l.textContent = `${i} / ${doc.numPages}쪽`;
        box.append(l);
      }
    }
    if (doc.numPages > n) {
      const l = document.createElement('p');
      l.className = 'sub';
      l.style.padding = '12px';
      l.textContent = `앞의 ${n}쪽까지만 보여 드려요.`;
      box.append(l);
    }
  } catch (e) {
    box.innerHTML = `<p class="sub" style="padding:24px;text-align:center">이 PDF를 열지 못했어요. 파일이 손상됐거나 암호가 걸려 있을 수 있어요.</p>`;
  }
}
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
function geoOf(t, e) {
  if (e.sp && SPK[e.sp]?.ll) return { ...SPK[e.sp], c: e.sp.split('#')[0] };
  const cs = [...new Set([stopOn(t, e.d).c, ...t.stops.map(s => s.c)])];
  for (const v of [e.loc, e.title]) {
    if (!v || isU(v)) continue;
    const r = gMatch(v, cs);
    if (r) return r;
  }
  return null;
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
    if (e.cat === 'fly' || e.cat === 'move') {
      rows.push({ e, mv: 1 });
      if (segs[segs.length - 1].length) segs.push([]);
      unkBetween = false;
      return;
    }
    const g = geoOf(t, e);
    rows.push({ e, g });
    if (g) {
      const sg = segs[segs.length - 1];
      sg.push({ e, g, ub: unkBetween && sg.length > 0 });
      unkBetween = false;
    } else if (e.cat !== 'stay' && segs[segs.length - 1].length) unkBetween = true;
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
  return { rows, segs, legs, sug, pts, unk: rows.filter(r => !r.mv && !r.g && r.e.cat !== 'stay') };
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
function routeModal(t, d) {
  S.rtd = d;
  const days = span(t.start, t.end),
    R = routeInfo(t, d),
    city = stopOn(t, d).c,
    lk = dayLink(t, d);
  const legH = l =>
    `<div class="rtl ${l.ub ? 'unk' : ''}">${l.ub ? '<span class="rts">사이에 위치를 모르는 일정이 있어요</span>' : ''}<a href="${esc(gdir(l.a.g.lo || l.a.g.n, l.b.g.lo || l.b.g.n, l.b.g.c))}" target="_blank" rel="noopener">${ic('pin', 13)}다음 장소까지 길찾기</a></div>`;
  let n = 0;
  const idx = new Map(R.pts.map((x, i) => [x.e.id, i + 1]));
  let body = '';
  R.rows.forEach(r => {
    const e = r.e,
      c = catOf(t, e.cat).c;
    const lg = R.legs.find(l => l.b.e.id === e.id);
    if (lg) body += legH(lg);
    body += `<div class="rte ${r.g ? '' : 'no'}" style="--c:${c}"><span class="rtn">${r.g ? idx.get(e.id) : r.mv ? ic('arr', 13) : '?'}</span><span class="rtt"><b>${esc(e.title)}</b><small>${e.s}–${shw(e.e)}${r.g ? ' · ' + esc(r.g.n) : r.mv ? ' · 이동 일정이라 점검에서 건너뛰어요' : e.cat === 'stay' ? '' : ' · 위치를 알 수 없어요'}</small></span></div>`;
  });
  const sg = R.sug;
  modal(`<h3>하루 동선</h3><div class="rtd">${days.map((x, i) => `<button class="${x === d ? 'on' : ''}" data-route="${x}"><b>${i + 1}일차</b><small>${md(x)}</small></button>`).join('')}</div>
 <p class="mut" style="margin:6px 0 10px;font-size:14px">${mdw(d)} · ${esc(city)} · ${R.pts.length < 2 ? '위치를 아는 일정이 2개 이상이면 지도에 순서를 그려 드려요' : `장소 ${R.pts.length}곳을 일정 순서대로 이었어요`}</p>
 ${R.pts.length ? rtMap(R, t) : ''}
 ${sg ? `<div class="rtsug"><b>${ic('pin', 15)}이 순서로 다니면 왔다 갔다 하는 길이 줄어요</b><span>${sg.order.map((x, i) => esc(x.e.title)).join(' → ')}</span>${sg.ok ? `<button class="btn sm ac" data-act="rtapply">이 순서로 바꾸기</button><small class="mut">‘${sg.moved.map(e => esc(e.title)).join('’, ‘')}’의 시간만 서로 바꿔요. 식사·숙소·예약한 일정은 그대로 둬요.</small>` : `<small class="mut">일정 길이가 달라서 바꾸면 다른 일정과 겹쳐요. 일정표에서 직접 옮겨 보세요.</small>`}</div>` : ''}
 <div class="rtlist">${body || '<p class="empty">이날은 일정이 없어요.</p>'}</div>
 ${R.unk.length ? `<p class="note">위치를 모르는 일정은 점검에서 빠져요. 추천 장소에서 넣거나, 위치에 잘 알려진 장소 이름(예: 센소지, 신주쿠)을 적으면 함께 점검돼요.</p>` : ''}
 <p class="note">${sg ? '추천 순서는 장소 사이 직선거리만 비교한 거예요. ' : ''}실제 이동 경로와 시간은 길찾기에서 확인하세요.</p>
 <div class="mf">${lk ? `<a class="btn" href="${esc(lk)}" target="_blank" rel="noopener">${ic('pin', 16)}구글 지도에서 하루 동선 보기</a>` : ''}<span class="sp"></span><button class="btn" data-act="close">닫기</button></div>`);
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
  return `<div class="dh"><h2>식당</h2><button class="btn sm" data-act="foodev">${ic('plus', 16)}식사 일정 직접 추가</button></div>
 <div class="fdb">${ic('fork', 18)}<span><b>식당 정보는 준비 중이에요.</b> 서버를 연결하면 구글 평점·리뷰 수·영업시간이 있는 실제 식당이 이 자리에 나와요. 지금은 아래 조건으로 구글 지도를 열어 볼 수 있어요.</span></div>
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
 <div class="fdl"><div class="dh" style="margin:0 0 8px"><h3 style="margin:0;flex:1">${esc(F.near ? F.near + ' 근처' : s.c)} · ${esc(F.ty === '전체' ? '모든 종류' : F.ty)}</h3><span class="chip">서버 연결 후 표시</span></div>
  <div class="fdg">${[0, 1, 2, 3, 4, 5].map(i => `<div class="fsk" style="--i:${i}"><i class="ph"></i><div><i class="ln" style="width:62%"></i><i class="ln" style="width:40%"></i><i class="ln s" style="width:78%"></i></div></div>`).join('')}</div></div>
 <div class="fdx"><a class="btn ac" href="${gmq(kw)}" target="_blank" rel="noopener">${ic('pin', 16)}구글 지도에서 ‘${esc(kw)}’ 보기</a>${jp ? `<a class="btn" href="https://www.google.com/search?q=${enc('site:tabelog.com ' + s.c + ' ' + (F.ty === '전체' ? '' : F.ty))}" target="_blank" rel="noopener">${ic('srch', 16)}타베로그에서 찾기</a>` : ''}</div>
 <p class="note">정렬·가격대·영업 중 필터는 서버 연결 뒤 실제 결과에 적용돼요. 구글 지도 링크에는 지역과 종류만 반영돼요.</p>`;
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
function detail(t) {
  return detail0(t, S.sec);
}
const viewerNote = t =>
  `<div class="vwn">${ic('lock', 16)}<span><b>보기 전용으로 공유받은 여행이에요.</b> 여기서 고친 내용은 저장되지 않고, 다시 불러올 때 원래대로 돌아가요.</span></div>`;
function detail0(t, k) {
  let h = `<div class="tabw" id="tabw"><button class="btn sm tbk" data-sec="" aria-label="대시보드">${ic('back', 16)}<span>대시보드</span></button><div class="tabsx"><button class="tar l" data-tabsc="-1" aria-label="왼쪽으로" tabindex="-1">${ic('back', 16)}</button><div class="tabs" id="tabs">${tabBar(t, k)}</div><button class="tar r" data-tabsc="1" aria-label="오른쪽으로" tabindex="-1">${ic('arr', 16)}</button></div></div>`;
  const days = span(t.start, t.end);
  if (k === 'dates') {
    const f = pd(t.start).getDay(),
      cells = [...Array(f).fill('')].concat(days);
    h += `<div class="dh"><h2>여행 날짜</h2></div><div class="lb" style="max-width:420px;margin:12px 0 16px"><span>여행 기간</span>${dbtn('trip', `${mdw(t.start)} – ${mdw(t.end)}`, `${nights(t)}박 ${nights(t) + 1}일`)}</div>
  <p class="mut">날짜를 누르면 그날 일정표로 이동해요.</p><div class="cal">${[...WK].map(w => `<span class="h">${w}</span>`).join('')}${cells
    .map(d => {
      if (!d) return '<span></span>';
      const n = t.ev.filter(e => e.d === d).length;
      const s = stopOn(t, d);
      return `<button data-calday="${d}" style="background:color-mix(in srgb,${ci(s).cl} 16%,transparent)"><b>${pd(d).getDate()}</b><br><small>${esc(s.c)}</small><br><small class="mut">${n ? n + '개 일정' : '비어 있음'}</small></button>`;
    })
    .join(
      ''
    )}</div><p class="note">${nights(t)}박 ${nights(t) + 1}일 · 도시를 옮기는 날은 다음 도시 색으로 표시돼요.</p>`;
  } else if (k === 'spots') h += spotsSec(t);
  else if (k === 'food') h += foodSec(t);
  else if (k === 'places') {
    h += `<div class="dh"><h2>여행지</h2><button class="btn sm ac" data-act="addstop">${ic('plus', 16)}도시 추가</button></div><p class="mut">나라를 먼저 고르고 도시를 고르거나, 검색으로 바로 찾을 수 있어요. 날짜마다 다른 도시를 정하면 항공권·숙소·날씨·환율이 함께 바뀌어요.</p>
  <div style="margin-top:14px">${t.stops.map((s, i) => `<div class="srow"><div class="lb"><span>나라 · 도시</span><button class="dest" data-pickfor="${i}">${ic('pin', 16)}${esc(s.c)} <small>${esc(ci(s).co)}</small><span style="margin-left:auto" class="mut">${ic('srch', 16)}</span></button></div><div class="lb"><span>도착</span>${dbtn(`stop:${i}:from`, mdw(s.from))}</div><div class="lb"><span>떠남</span>${dbtn(`stop:${i}:to`, mdw(s.to))}</div><button class="del" data-rmstop="${i}" aria-label="삭제" ${t.stops.length < 2 ? 'disabled' : ''}>${ic('x')}</button></div>`).join('')}</div>
  <div class="spots">${t.stops
    .map(s => {
      const c = ci(s);
      return `<div class="spot"><b>${esc(c.n)}</b><p>${esc(c.co)}${c.ap ? ' · 공항 ' + c.ap : ''} · 통화 ${c.cur} · 인천에서 약 ${c.hrs < 8 ? c.hrs.toFixed(1) : Math.round(c.hrs)}시간</p><p class="tzl">${ic('clk', 14)}지금 현지 ${ft(zP(tzOf(s)).m)} · ${tzLab(s, s.from)}</p></div>`;
    })
    .join('')}</div>`;
  } else if (k === 'flight') h += flightSec(t);
  else if (k === 'hotel') h += hotelSec(t);
  else if (k === 'weather') {
    const ws = days.map(d => ({ d, st: stopOn(t, d), ...wx(stopOn(t, d), d) }));
    const mn = Math.min(...ws.map(w => w.lo)) - 2,
      mx = Math.max(...ws.map(w => w.hi)) + 2;
    const tips = [];
    if (Math.min(...ws.map(w => w.lo)) < 6) tips.push('아침저녁이 추워요. 두꺼운 외투를 챙기세요.');
    if (ws.some(w => w.k === 'rain'))
      tips.push('비 예보가 있는 날이 있어요. 접이식 우산을 챙기세요.');
    if (ws.some(w => w.k === 'snow')) tips.push('눈 예보가 있어요. 미끄럽지 않은 신발을 챙기세요.');
    if (Math.max(...ws.map(w => w.hi)) > 30)
      tips.push('한낮 기온이 30도를 넘어요. 선크림과 물을 챙기세요.');
    h += `<div class="dh"><h2>여행 기간 날씨</h2></div>${tips.map(x => `<p class="chip a" style="white-space:normal;margin:4px 6px 4px 0;padding:6px 12px">${x}</p>`).join('')}<div style="margin-top:10px">${ws.map(w => `<div class="wrow"><span class="nw"><b>${mdw(w.d)}</b></span><span class="wc mut">${esc(w.st.c)}</span>${ico(w.k)}<div><div class="trk"><i style="left:${((w.lo - mn) / (mx - mn)) * 100}%;right:${100 - ((w.hi - mn) / (mx - mn)) * 100}%"></i></div><small class="mut">${WXN[w.k]} · ${deg(w.lo)} / ${deg(w.hi)}${LIVE ? ` · <span class="wsrc ${w.src}">${WXS[w.src]}</span>` : ''}</small></div><span class="mut num" style="text-align:right">☂ ${w.pop}%</span></div>`).join('')}</div><p class="note">${LIVE ? `16일 안쪽은 실제 예보, 지난 날짜는 관측 기록이에요. 그보다 먼 날짜는 평년 기후로 추정한 값이라, 출발이 가까워지면 예보로 바뀌어요. 날씨 데이터: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0)` : '평년 기후를 바탕으로 만든 예시예요. 실제 서비스는 출발 2주 전부터 날씨 API의 실제 예보로 바뀌어요.'}</p>`;
  } else if (k === 'fx') {
    const cu = curs(t);
    h +=
      `<div class="dh"><h2>환율</h2></div>` +
      (cu.length
        ? `<p class="mut">여행지에서 쓰는 통화예요. 금액을 입력하면 바로 바꿔 계산해요.</p><div class="fx">${cu
            .map(c => {
              const u = fxu(c);
              return `<div class="fxc"><div class="sub">${CURN[c] || c}</div><div class="big num">${u.toLocaleString()} ${c} = ${won(FXR[c] * u)}</div>
  <div class="conv"><input inputmode="decimal" data-fx="${c}:k" value="100000" aria-label="원화"><span class="mut">⇄</span><input inputmode="decimal" data-fx="${c}:l" value="${(100000 / FXR[c]).toFixed(ZD.has(c) ? 0 : 2)}" aria-label="${c}"></div><div class="sub" style="display:flex;justify-content:space-between;margin-top:4px"><span>KRW</span><span>${c}</span></div>
  <div class="sub" style="margin-top:10px">1인 경비 ${won(totK(t) / Math.max(1, okM(t).length))} ≈ ${money(fromK(totK(t) / Math.max(1, okM(t).length), c), c)}</div></div>`;
            })
            .join('')}</div>${fxChart(cu)}<p class="note">${fxNote()}</p>`
        : '<p class="empty">국내 여행이라 환전이 필요 없어요.</p>');
  } else if (k === 'sched') h += sched(t, days);
  else if (k === 'budget') h += budget(t);
  else if (k === 'pack') {
    const n = t.pack.filter(p => p.d).length;
    h += `<div class="dh"><h2>준비물</h2><span class="chip t">${n}/${t.pack.length} 완료</span><button class="btn sm ac" data-act="packsug">${ic('star', 14)}이 여행에 맞게 추천받기</button></div><div class="bar" style="margin:10px 0 6px"><i style="width:${t.pack.length ? (n / t.pack.length) * 100 : 0}%"></i></div>${t.pack.map((p, i) => `<div class="ck ${p.d ? 'd' : ''}"><input type="checkbox" id="pk${i}" data-pk="${i}" ${p.d ? 'checked' : ''}><label for="pk${i}" style="flex:1;color:var(--ink);font-size:15.5px;font-weight:400;display:block"><span>${esc(p.x)}</span></label><button type="button" class="del" data-dp="${i}" aria-label="삭제">${ic('x', 16)}</button></div>`).join('')}<form class="add" id="packF" style="grid-template-columns:minmax(0,1fr) auto"><input id="pX" placeholder="준비물 추가 (예: 상비약)" required aria-label="준비물"><button class="btn ac">추가</button></form>`;
  } else if (k === 'docs')
    h += `<div class="dh"><h2>여행 문서</h2></div><div id="docsArea"><p class="sub">불러오는 중…</p></div>`;
  else if (k === 'review') {
    const done = t.status === 'done';
    if (!S.jD || S.jD < t.start || S.jD > t.end)
      S.jD = TODAY >= t.start && TODAY <= t.end ? TODAY : done ? t.end : t.start;
    const jk = j =>
      j.tm === ''
        ? -1
        : j.tm
          ? tm(j.tm)
          : new Date(j.at).getHours() * 60 + new Date(j.at).getMinutes();
    const JS = D.set.jsort || 'time',
      JO = D.set.jold ? -1 : 1,
      up = JS === 'up';
    const js = (t.jr || [])
      .slice()
      .sort(
        (a, b) =>
          JO *
          (up
            ? (b.at || 0) - (a.at || 0)
            : b.d.localeCompare(a.d) || jk(b) - jk(a) || (b.at || 0) - (a.at || 0))
      );
    let last = '',
      tl = '';
    const upD = j => {
        const a = new Date(j.at || 0);
        return `${a.getMonth() + 1}월 ${a.getDate()}일`;
      },
      upT = j => {
        const a = new Date(j.at || 0);
        return `${p2(a.getHours())}:${p2(a.getMinutes())}`;
      };
    js.forEach(j => {
      const tt =
        j.tm !== undefined
          ? j.tm
          : (() => {
              const at = new Date(j.at);
              return `${p2(at.getHours())}:${p2(at.getMinutes())}`;
            })();
      if (up) {
        const g = upD(j);
        if (g !== last) {
          last = g;
          tl += `<div class="jday"><b>${g}</b><span class="mut">올린 기록</span></div>`;
        }
        tl += `<div class="je"><time title="올린 시각">${upT(j)}</time><div><small class="jmeta">${mdw(j.d)}${tt ? ' ' + shw(tt) : ''} · ${esc(stopOn(t, j.d).c)}</small><p>${esc(j.text)}</p>`;
      } else {
        if (j.d !== last) {
          last = j.d;
          tl += `<div class="jday"><b>${mdw(j.d)}</b><span class="mut">${span(t.start, t.end).indexOf(j.d) + 1}일차 · ${esc(stopOn(t, j.d).c)}</span></div>`;
        }
        tl += `<div class="je">${tt ? `<time>${shw(tt)}</time>` : '<time class="nt" title="시간 없음"></time>'}<div><p>${esc(j.text)}</p>`;
      }
      tl += `${j.pic ? `<img src="${esc(j.pic)}" alt="기록 사진">` : ''}</div><button class="del" data-dj="${j.id}" aria-label="삭제">${ic('x', 16)}</button></div>`;
    });
    h += `<div class="dh"><h2>여행 기록</h2></div><p class="mut">${done ? '다녀온 여행의 순간들이에요. 더 남기고 싶은 이야기가 있으면 이어서 적어 보세요.' : '여행 계획을 보면서, 또 여행 중에 바로바로 기록해 보세요. 여행이 끝나면 여행 돌아보기에서 그대로 볼 수 있어요.'}</p>
  <div class="twocol" style="margin-top:14px"><div><h3 style="font-size:19px;margin-bottom:8px">여행 일기</h3>
  <form class="jform" id="jF"><textarea id="jT" placeholder="${done ? '기억에 남는 순간을 적어 보세요' : '지금 이 순간을 남겨 보세요 (예: 첫 끼는 이치란 라멘!)'}" aria-label="기록 내용"></textarea><div class="jprev" id="jPrev">${S.jPic ? `<img src="${esc(S.jPic)}" alt="첨부 사진">` : ''}</div>
  <div class="jrow"><input type="hidden" id="jD" value="${S.jD}">${dbtn('jr', mdw(S.jD))}<input type="hidden" id="jTm" value="${S.jTm || nowT()}"><span class="jtm ${S.jNoT ? 'off' : ''}">${dbtn('tm:jTm', shw(S.jTm || nowT()), '', 'clk')}</span><label class="tog"><input type="checkbox" id="jNoT" ${S.jNoT ? 'checked' : ''}>시간 없이</label><label class="btn sm" style="cursor:pointer">${ic('img', 16)}사진<input type="file" id="jPic" accept="image/*" style="display:none"></label><span style="flex:1"></span><button class="btn ac">기록하기</button></div></form>
  ${js.length > 1 ? `<div class="jsort"><div class="seg"><button class="${up ? '' : 'on'}" data-jsort="time">시간순</button><button class="${up ? 'on' : ''}" data-jsort="up">업로드순</button></div><div class="seg"><button class="${JO > 0 ? 'on' : ''}" data-jsort="new">최신순</button><button class="${JO > 0 ? '' : 'on'}" data-jsort="old">오래된순</button></div></div>` : ''}
  ${tl || '<p class="empty" style="margin-top:14px">아직 기록이 없어요. 첫 기록을 남겨 보세요.</p>'}</div>
  <div><h3 style="font-size:17px;margin:6px 0">${done ? '별점' : '지금까지의 별점'}</h3><div class="stars">${[1, 2, 3, 4, 5].map(x => `<button class="${x <= (t.rate || 0) ? 'on' : ''}" data-rate="${x}" aria-label="${x}점">★</button>`).join('')}</div>
  <label style="margin-top:16px">한 줄 요약<textarea id="memo" style="min-height:80px" placeholder="이 여행을 한 줄로 남긴다면?">${esc(t.memo || '')}</textarea></label>
  <div class="sec"><h3>대표 사진</h3><button class="cvmini" data-act="cover"><span class="cvp">${cover(t)}</span><span><b>${t.coverPic ? '직접 고른 사진' : t.coverMode === 'none' ? '기본 그림' : allPics(t).length ? '기록 사진에서 자동' : '기본 그림'}</b><small>눌러서 바꾸기</small></span></button></div><div class="sec"><h3>사진</h3><label class="upl">${ic('img')}사진 올리기<input type="file" id="phIn" accept="image/*" multiple></label><div class="ph">${(t.pics || []).map((p, i) => `<div><img src="${esc(p)}" alt="여행 사진 ${i + 1}"><button class="del" data-dpic="${i}" aria-label="사진 삭제">${ic('x', 14)}</button></div>`).join('')}${(
    t.jr || []
  )
    .filter(j => j.pic)
    .map(j => `<div><img src="${esc(j.pic)}" alt="일기 사진"></div>`)
    .join('')}</div></div>
  <div class="sec"><h3>${done ? '내 여행 공유하기' : '친구에게 공유하기'}</h3>${pubBox(t)}<div class="share"><button class="btn" data-share="kakao">카카오톡</button><button class="btn" data-share="insta">인스타그램 DM</button><button class="btn" data-share="mail">메일</button>${link(t) ? '<button class="btn" data-share="link">링크 복사</button>' : ''}</div><p class="note" id="mailt"></p></div>
  ${done ? `<div class="sec"><h3>다음 여행</h3><p class="mut">도시와 일정 구성을 그대로 복사해 새 계획을 만들거나, 이 여행을 다시 계획 중으로 되돌릴 수 있어요.</p><div class="share"><button class="btn ac" data-act="replan">이 여행으로 새 계획</button><button class="btn" data-act="unfinish">${ic('undo', 16)}계획 중으로 되돌리기</button></div></div>` : ''}</div></div>`;
  }
  return h;
}
const APS = (() => {
  const m = {};
  APX.split(';').forEach(x => {
    const [c, n, la, lo] = x.split('|');
    if (n !== 'x') m[c] = { c, n, lat: +la, lon: +lo };
  });
  const pos = {};
  Object.values(CO).forEach(co =>
    co.cities.forEach(ct => {
      const k = AP[ct.n];
      if (k && !pos[k]) pos[k] = { lat: ct.lat, lon: ct.lon, city: ct.n };
    })
  );
  Object.entries(pos).forEach(([k, p]) => {
    if (!m[k]) m[k] = { c: k, n: `${p.city} 공항`, lat: p.lat, lon: p.lon, approx: 1 };
  });
  return Object.values(m);
})();
APS.forEach(a => {
  let best = 1e9,
    co = '';
  Object.values(CO).forEach(c =>
    c.cities.forEach(x => {
      const d = dist(a.lat, a.lon, x.lat, x.lon);
      if (d < best) {
        best = d;
        co = c.id;
      }
    })
  );
  a.co = co;
  a.city = '';
});
const MAIN2 = {
  도쿄: ['HND', 'NRT'],
  요코하마: ['HND', 'NRT'],
  하코네: ['HND', 'NRT'],
  상하이: ['PVG', 'SHA'],
  베이징: ['PEK', 'PKX'],
  타이베이: ['TPE', 'TSA'],
  방콕: ['BKK', 'DMK'],
  파타야: ['BKK', 'DMK'],
  런던: ['LHR', 'LGW'],
  옥스퍼드: ['LHR', 'LGW'],
  파리: ['CDG', 'ORY'],
  뉴욕: ['JFK', 'EWR'],
  이스탄불: ['IST', 'SAW'],
  밀라노: ['MXP', 'LIN'],
  로마: ['FCO', 'CIA'],
  시카고: ['ORD', 'MDW'],
  '워싱턴 D.C.': ['IAD', 'DCA'],
  서울: ['GMP', 'ICN']
};
APS.forEach(a => {
  a.city =
    (Object.entries(MAIN2).find(([k, v]) => v.includes(a.c)) ||
      Object.entries(AP).find(([k, v]) => v === a.c) ||
      [])[0] || '';
});
const mainAps = s => MAIN2[s.c] || [AP[s.c] || nearAps(s)[0].c];
const cityPos = s => {
  const co = CO[s.co],
    b = co && co.cities.find(x => x.n === s.c);
  return b || co?.cities[0] || { lat: 0, lon: 0 };
};
const DOMO = new Set(['ITM', 'UKB', 'LGA', 'DCA', 'MDW', 'OAK', 'SJC', 'LIN', 'BSL']);
function nearAps(s) {
  const p = cityPos(s),
    intl = s.co !== 'KR';
  const L = APS.map(a => ({
    ...a,
    km: Math.round(dist(p.lat, p.lon, a.lat, a.lon)),
    dom: intl && DOMO.has(a.c)
  })).sort((a, b) => a.dom - b.dom || a.km - b.km);
  const near = L.filter(a => a.km <= 260).slice(0, 6);
  const def = AP[s.c];
  if (def && !near.some(a => a.c === def)) {
    const d = L.find(a => a.c === def);
    if (d) near.push(d);
  }
  return near.length ? near : L.slice(0, 3);
}
const apName = c => (APS.find(a => a.c === c) || { n: c }).n;
const KRAP = {
  ICN: '인천',
  GMP: '김포',
  PUS: '김해(부산)',
  CJU: '제주',
  TAE: '대구',
  CJJ: '청주',
  KWJ: '광주',
  MWX: '무안'
};
const CABIN = [
  ['economy', '일반석'],
  ['premiumeconomy', '프리미엄 일반석'],
  ['business', '비즈니스'],
  ['first', '일등석']
];
const TSL = [
  ['any', '상관없음'],
  ['dawn', '새벽'],
  ['morning', '오전'],
  ['afternoon', '오후'],
  ['evening', '저녁']
];
const TSN = {
  dawn: '새벽(0–6시)',
  morning: '오전(6–12시)',
  afternoon: '오후(12–18시)',
  evening: '저녁(18–24시)'
};
const AGODA = { 도쿄: 5085, 방콕: 9395 };
const TRIPC = { 도쿄: 228, 방콕: 359, 발리: 723, 뉴욕: 633, 파리: 192, 하노이: 286, 상하이: 2 };
const enc = encodeURIComponent,
  ymd = d => d.replace(/-/g, ''),
  yy = d => d.slice(2).replace(/-/g, '');
const fpOf = t => {
  const n = Math.max(1, okM(t).length),
    kr = t.stops[0].co === 'KR';
  return Object.assign(
    {
      from: kr ? 'GMP' : 'ICN',
      to: mainAps(t.stops[0])[0],
      back: mainAps(t.stops.at(-1))[0],
      diff: false,
      adult: n,
      child: 0,
      ages: [],
      infant: 0,
      cabin: 'economy',
      direct: false,
      dt: 'any',
      rt: 'any'
    },
    t.fp || {}
  );
};
const hpOf = t =>
  Object.assign({ rooms: 1, adult: Math.max(1, okM(t).length), child: 0, ages: [] }, t.hp || {});
function flinks(t) {
  const f = fpOf(t),
    to = f.to || '',
    bk = (f.diff && f.back) || to,
    dom = KRAP[f.from] && KRAP[to];
  const kids = [...f.ages.slice(0, f.child), ...Array(f.infant).fill(1)];
  return [
    [
      '네이버 항공권',
      `https://flight.naver.com/flights/${dom ? 'domestic' : 'international'}/${f.from}-${to}-${ymd(t.start)}/${bk}-${f.from}-${ymd(t.end)}?adult=${f.adult}&child=${f.child}&infant=${f.infant}&fareType=Y`,
      '가는 곳과 돌아오는 곳이 달라도 그대로 반영돼요'
    ],
    [
      '스카이스캐너',
      `https://www.skyscanner.co.kr/transport/flights/${f.from.toLowerCase()}/${to.toLowerCase()}/${yy(t.start)}/${yy(t.end)}/?adultsv2=${f.adult}${kids.length ? '&childrenv2=' + kids.join('%7C') : ''}&cabinclass=economy&rtn=1`,
      bk !== to
        ? `왕복(${to})으로 열려요 · 돌아오는 곳이 다르면 ‘다구간’으로 바꿔 주세요`
        : '여러 항공사·여행사 가격 비교'
    ],
    [
      'Booking.com 항공',
      `https://flights.booking.com/flights/${f.from}.AIRPORT-${to}.AIRPORT/?type=ROUNDTRIP&adults=${f.adult}&cabinClass=ECONOMY${kids.length ? '&children=' + kids.join(',') : ''}&from=${f.from}.AIRPORT&to=${to}.AIRPORT&depart=${t.start}&return=${t.end}&sort=BEST`,
      bk !== to
        ? `왕복(${to})으로 열려요 · 다구간은 사이트에서 바꿔 주세요`
        : '항공권과 숙소를 한 계정으로'
    ]
  ];
}
function hlinks(t, s) {
  const h = hpOf(t),
    n = Math.max(1, diff(s.from, s.to)),
    en = EN[s.c],
    q = en || `${s.c} ${ci(s).co}`,
    ages = h.ages.slice(0, h.child),
    ag = AGODA[s.c],
    tr = TRIPC[s.c];
  return [
    [
      'Booking.com',
      `https://www.booking.com/searchresults.ko.html?ss=${enc(q)}&checkin=${s.from}&checkout=${s.to}&group_adults=${h.adult}&no_rooms=${h.rooms}&group_children=${h.child}${ages.map(a => '&age=' + a).join('')}`,
      '',
      1
    ],
    [
      '아고다',
      ag
        ? `https://www.agoda.com/ko-kr/search?city=${ag}&checkIn=${s.from}&checkOut=${s.to}&los=${n}&rooms=${h.rooms}&adults=${h.adult}&children=${h.child}${ages.length ? '&childAges=' + ages.join(',') : ''}&locale=ko-kr&currency=KRW`
        : en
          ? `https://www.agoda.com/ko-kr/search?textToSearch=${enc(en)}&checkIn=${s.from}&checkOut=${s.to}&los=${n}&rooms=${h.rooms}&adults=${h.adult}&children=${h.child}&locale=ko-kr&currency=KRW`
          : 'https://www.agoda.com/ko-kr/',
      ag || en ? '' : '이 도시는 아고다에서 직접 검색해 주세요',
      ag || en ? 1 : 0
    ],
    [
      '트립닷컴',
      tr
        ? `https://kr.trip.com/hotels/list?city=${tr}&cityName=${enc(en || s.c)}&provinceId=0&countryId=0&districtId=0&checkIn=${s.from}&checkOut=${s.to}&lat=0&lon=0&searchType=CT&crn=${h.rooms}&adult=${h.adult}&children=${h.child}&barCurr=KRW&locale=ko-KR&curr=KRW`
        : 'https://kr.trip.com/hotels/',
      tr ? '' : '이 도시는 트립닷컴에서 직접 검색해 주세요',
      tr ? 1 : 0
    ]
  ];
}
const stp = (k, f, v, min, max, lab, sub = '') =>
  `<div class="stp"><span>${lab}${sub ? `<small>${sub}</small>` : ''}</span><div><button type="button" data-stp="${k}:${f}:-1" ${v <= min ? 'disabled' : ''} aria-label="${lab} 줄이기">−</button><b>${v}</b><button type="button" data-stp="${k}:${f}:1" ${v >= max ? 'disabled' : ''} aria-label="${lab} 늘리기">+</button></div></div>`;
const ageSel = (k, o, mx = 17) =>
  o.child
    ? `<div class="ages">${[...Array(o.child)]
        .map(
          (_, i) =>
            `<label>어린이 ${i + 1} 나이<select data-age="${k}:${i}">${[...Array(mx - 1)]
              .map((_, a) => a + 2)
              .map(
                a =>
                  `<option value="${a}" ${(o.ages[i] ?? 7) == a ? 'selected' : ''}>만 ${a}세</option>`
              )
              .join('')}</select></label>`
        )
        .join('')}</div>`
    : '';
const apShort = c =>
  apName(c)
    .replace(/ ?국제공항$| ?공항$/, '')
    .replace(/^(.{2,})\s(.+)$/, '$1 $2');
const apPick = (k, codes, v) => {
  const L = codes.slice();
  if (v && !L.includes(v)) L.push(v);
  return `<div class="apc">${L.map(c => `<button type="button" class="apo ${c === v ? 'on' : ''}" data-apset="${k}:${c}"><b>${c}</b><span>${esc(apShort(c))}</span></button>`).join('')}<button type="button" class="apf" data-apfind="${k}">${ic('srch', 14)}다른 공항 찾기</button></div>`;
};
const tbtn = (id, v, lab) =>
  `<div class="lb"><span>${lab}</span><input type="hidden" id="${id}" value="${v || ''}">${dbtn('tm:' + id, v ? shw(v) : '시간 선택', '', 'clk')}</div>`;
const nowT = () => {
  const n = new Date();
  return `${p2(n.getHours())}:${p2(n.getMinutes())}`;
};
const TTL = {
  jTm: '기록 시간',
  fOD: '가는 편 출발',
  fOA: '가는 편 도착',
  fRD: '오는 편 출발',
  fRA: '오는 편 도착'
};
function flightSec(t) {
  const f = fpOf(t),
    b = t.fbook || {},
    a = ci(t.stops[0]),
    z = ci(t.stops.at(-1)),
    tot = f.adult + f.child + f.infant;
  return `<div class="dh"><h2>항공권</h2></div><p class="mut">조건을 고른 뒤 원하는 사이트를 누르면, 이 여행의 날짜와 인원이 채워진 검색 결과가 새 창으로 열려요. 예약을 마치면 아래에 기록해 두세요.</p>
 <div class="twocol" style="margin-top:14px;align-items:start"><div class="efrm" style="margin:0"><h3 style="font-size:17px;margin-bottom:10px">검색 조건</h3>
 <div class="apb"><div class="lb"><span>출발 공항</span>${apPick('from', t.stops[0].co === 'KR' ? ['GMP', 'ICN'] : ['ICN', 'GMP'], f.from)}</div>
 <div class="lb"><span>도착 공항 <small class="mut" style="font-weight:500">· ${esc(a.n)}</small></span>${apPick('to', mainAps(t.stops[0]), f.to)}</div>
 <label class="tog" style="margin-top:2px"><input type="checkbox" data-fchk="diff" ${f.diff ? 'checked' : ''}>돌아올 때는 다른 공항에서 출발해요</label>
 ${f.diff ? `<div class="lb aopen"><span>돌아올 때 출발 공항 <small class="mut" style="font-weight:500">· ${esc(z.n)}</small></span>${apPick('back', mainAps(t.stops.at(-1)), f.back)}</div>` : ''}</div>
 <div class="lb" style="margin-top:12px"><span>날짜 (여행 날짜 탭에서 바꿀 수 있어요)</span><div class="dbtn" style="cursor:default">${ic('cal', 16)}<span>${mdw(t.start)} 출발 · ${mdw(t.end)} 귀국</span><small>${nights(t)}박 ${nights(t) + 1}일</small></div></div>
 <div class="sec" style="margin-top:14px"><div class="tph">인원 · 총 ${tot}명</div>${stp('f', 'adult', f.adult, 1, 9, '성인', '만 12세 이상')}${stp('f', 'child', f.child, 0, 8, '어린이', '만 2–11세')}${stp('f', 'infant', f.infant, 0, f.adult, '유아', '만 2세 미만')}${ageSel('f', f, 11)}</div>
</div>
 <div><h3 style="font-size:17px;margin-bottom:8px">검색하러 가기</h3><div class="gol">${flinks(t)
   .map(
     ([n, u, d]) =>
       `<a class="go2 ${f.to ? '' : 'off'}" href="${esc(u)}" target="_blank" rel="noopener"><b>${n}</b><small>${d}</small>${ic('arr', 18)}</a>`
   )
   .join('')}</div>
 <p class="note">${apName(f.from).replace('국제공항', '')} → ${esc(apName(f.to))}${f.diff && f.back && f.back !== f.to ? ` · 돌아올 때 ${esc(apName(f.back))}` : ''} · ${tot}명 · ${mdw(t.start)} – ${mdw(t.end)}<br>좌석 등급, 출발 시간대, 직항 여부는 이동한 사이트에서 골라 주세요.</p>
 <form class="efrm" id="fbF"><h3 style="font-size:17px;margin-bottom:4px">예약한 항공편 기록 ${b.od ? '<span class="chip t">기록됨</span>' : ''}</h3><p class="sub" style="margin:0 0 10px">적어 두면 일정표에 비행 시간이 들어가고, 금액은 경비에 더해져요.</p>
 <div class="g2" style="margin:0"><label>항공사<input id="fAir" value="${esc(b.air || '')}" placeholder="예: 대한항공"></label><label>편명<input id="fNo" value="${esc(b.no || '')}" placeholder="예: KE703"></label></div>
 <div class="g2">${tbtn('fOD', b.od, '가는 편 출발')}${tbtn('fOA', b.oa, '가는 편 도착')}${tbtn('fRD', b.rd, '오는 편 출발')}${tbtn('fRA', b.ra, '오는 편 도착')}</div><p class="note" style="margin:6px 0 0">출발·도착 시각은 각 공항의 현지 시각으로 적어 주세요. 시차는 자동으로 계산해요.${(() => {
   const o = fdur(t, b.od, b.oa, 'Asia/Seoul', tzOf(t.stops[0]), t.start),
     r = fdur(t, b.rd, b.ra, tzOf(t.stops[t.stops.length - 1]), 'Asia/Seoul', t.end);
   return (
     (o ? `<br>가는 편 비행 약 ${hm(o.m)}${o.n ? ' · 다음 날 도착' : ''}` : '') +
     (r ? `<br>오는 편 비행 약 ${hm(r.m)}${r.n ? ' · 다음 날 도착' : ''}` : '')
   );
 })()}</p>
 <div class="g2"><label>총 결제 금액 (원, 선택)<input id="fPr" inputmode="numeric" value="${b.price || ''}" placeholder="예: 690000"></label></div>
 <div class="mf" style="margin-top:12px">${b.od ? '<button type="button" class="btn dg" data-act="fbdel">기록 지우기</button><span class="sp"></span>' : ''}<button class="btn ac">${b.od ? '기록 고치기' : '기록하기'}</button></div></form></div></div>`;
}
const hsegs = (t, i) => {
  const s = t.stops[i],
    sw = hpOf(t).multi
      ? [...new Set((t.hsw?.[i] || []).filter(d => d > s.from && d < s.to))].sort()
      : [];
  const b = [s.from, ...sw, s.to],
    out = [];
  for (let j = 0; j < b.length - 1; j++)
    out.push({ from: b[j], to: b[j + 1], j, key: j === 0 ? String(i) : `${i}_${ymd(b[j])}` });
  return out;
};
function hotelSec(t) {
  const h = hpOf(t);
  const seg = (s, i, g, many) => {
    const n = diff(g.from, g.to),
      b = t.hbook?.[g.key] || {},
      k = g.key,
      gs = { ...s, from: g.from, to: g.to };
    return `<div class="${many ? 'hseg' : ''}">${many ? `<div class="hsh"><b>숙소 ${g.j + 1}</b><span>${mdw(g.from)} 체크인 → ${mdw(g.to)} 체크아웃 · ${n}박</span>${b.name ? '<span class="chip t">예약 기록됨</span>' : ''}</div>` : ''}
  <div class="twocol"><div class="gol">${hlinks(t, gs)
    .map(([nm, u, d, ok], j) =>
      j === 0
        ? `<a class="go2" href="${esc(u)}" target="_blank" rel="noopener"><b>${nm}</b><small>${md(g.from)} 체크인 · ${n}박 · 객실 ${h.rooms}개 · ${h.adult + h.child}명</small>${ic('arr', 18)}</a>`
        : `<button type="button" class="go2 soon" data-soon="${nm}"><b>${nm} <span class="chip">준비 중</span></b><small>제휴 프로그램 연동 후 열릴 예정이에요</small>${ic('arr', 18)}</button>`
    )
    .join(
      ''
    )}<button type="button" class="btn sm" data-copy="${esc(`${EN[s.c] || s.c} · ${g.from} ~ ${g.to} (${n}박) · 객실 ${h.rooms}개 · 성인 ${h.adult}명${h.child ? ' · 어린이 ' + h.child + '명' : ''}`)}" data-cmsg="검색 정보를 복사했어요. 사이트 검색창에 붙여 넣으세요" style="justify-self:start">${ic('note', 14)}검색 정보 복사</button></div>
  <form class="efrm" style="margin:0" data-hbf="${k}"><h3 style="font-size:16px;margin-bottom:8px">예약한 숙소${many ? ' ' + (g.j + 1) : ''}</h3><div class="g2" style="margin:0"><label>숙소 이름<input name="name" value="${esc(b.name || '')}" placeholder="예: 신주쿠 그레이서리 호텔" required></label><label>주소 또는 예약 링크 (선택)<input name="addr" value="${esc(b.addr || b.link || '')}" placeholder="주소는 지도·길찾기에, 링크는 예약 페이지로 쓰여요"></label></div>
  <div class="g2">${tbtn('hci' + k, b.ci || '15:00', '체크인')}${tbtn('hco' + k, b.co || '11:00', '체크아웃')}<label>총 금액 (원, 선택)<input name="price" inputmode="numeric" value="${b.price || ''}" placeholder="예: 320000"></label></div>
  <div class="mf" style="margin-top:12px">${b.name ? `<button type="button" class="btn dg" data-hbdel="${k}">지우기</button><span class="sp"></span>` : ''}<button class="btn ac">${b.name ? '고치기' : '기록하기'}</button></div></form></div></div>`;
  };
  return `<div class="dh"><h2>숙소</h2></div><p class="mut">인원과 객실 수를 고르면 도시마다 체크인·체크아웃 날짜가 채워진 Booking.com 숙소 검색으로 이동해요. 예약한 숙소를 적어 두면 일정표에 체크인·체크아웃이 들어가요.</p>
 <div class="efrm" style="margin-top:14px"><div class="tph">객실과 인원</div><div class="stps">${stp('h', 'rooms', h.rooms, 1, 9, '객실')}${stp('h', 'adult', h.adult, 1, 20, '성인')}${stp('h', 'child', h.child, 0, 8, '어린이', '만 17세 이하')}</div>${ageSel('h', h)}
 <label class="tog" style="margin-top:10px"><input type="checkbox" data-hchk="multi" ${h.multi ? 'checked' : ''}>한 도시 안에서도 날마다 숙소가 달라요</label>${h.multi ? '<p class="sub" style="margin:2px 0 0 28px">도시마다 ‘숙소를 옮기는 날’을 정하면, 날짜를 나눠서 따로 검색하고 기록할 수 있어요.</p>' : ''}</div>
 ${t.stops
   .map((s, i) => {
     const n = diff(s.from, s.to),
       G = hsegs(t, i),
       booked = G.filter(g => t.hbook?.[g.key]?.name).length,
       sw = G.slice(1).map(g => g.from);
     return `<div class="sec"><div class="dh"><h3 style="flex:1;margin:0">${esc(s.c)} <span class="mut" style="font-weight:500;font-size:15px">${mdw(s.from)} – ${mdw(s.to)} · ${n}박</span></h3>${booked ? `<span class="chip t">예약 기록 ${G.length > 1 ? booked + '/' + G.length : '됨'}</span>` : ''}</div>
  ${
    n < 1
      ? '<p class="empty">당일 이동이라 숙소가 필요 없어요.</p>'
      : `${h.multi ? `<div class="hsw"><span class="tph" style="margin:0">숙소를 옮기는 날</span>${n < 2 ? '<span class="sub">1박이라 나눌 수 없어요</span>' : `${sw.map(d => `<span class="chip a">${mdw(d)}<button type="button" data-hswdel="${i}|${d}" aria-label="${mdw(d)} 삭제">${ic('x', 12)}</button></span>`).join('')}${sw.length < n - 1 ? `<button type="button" class="btn sm" data-cal="hsw:${i}">${ic('plus', 14)}옮기는 날 추가</button>` : ''}`}</div>` : ''}
  ${G.map(g => seg(s, i, g, G.length > 1)).join('')}`
  }</div>`;
   })
   .join('')}
 <p class="note">지금은 Booking.com으로 연결돼요. 아고다·트립닷컴 버튼은 제휴 프로그램에 가입한 뒤 공식 링크로 연결할 예정이에요.</p>`;
}
