/* 여행 노트 — 준비물·여행 문서
 * 준비물 추천, 여행 문서(이 기기에만 저장)
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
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
    rain = ws.filter(w => w.k === 'rain' || (w.k === 'avg' && w.pop >= 45));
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
  if (rain.length) {
    const fr = rain.filter(w => w.k === 'rain');
    add(
      '접이식 우산',
      fr.length
        ? `${fr.map(w => md(w.d)).join(', ')} 비 예보`
        : `평년 비 올 확률 ${Math.max(...rain.map(w => w.pop))}%`
    );
  }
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

/* ---------- 클릭 처리 (준비물·여행 문서) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(40, function clickPackDocs(e, b, d, t) {
  if (d.act === 'packsug') return packModal(t);
  if (d.act === 'packadd') {
    const sel = [...document.querySelectorAll('[name=ps]:checked')].map(x => S.ps[+x.value]);
    sel.forEach(x => t.pack.push({ x: x.x, d: false }));
    closeM();
    toast(`준비물 ${sel.length}개를 추가했어요`);
    S.ks = 1;
    return render();
  }
  return NEXT;
});

onClick(101, function clickPackDocs2(e, b, d, t) {
  if (d.docv) return viewDoc(d.docv);
  return NEXT;
});

onClick(107, function clickPackDocs3(e, b, d, t) {
  if (d.docdel) {
    return modal(
      `<h3>이 문서를 지울까요?</h3><p class="mut">이 기기에서 완전히 지워지고 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-docdel2="${d.docdel}">지우기</button></div>`
    );
  }
  if (d.docdel2) {
    IDB.del(d.docdel2).then(() => {
      closeM();
      toast('문서를 지웠어요');
      drawDocs(t);
    });
    return;
  }
  return NEXT;
});

onClick(123, function clickPackDocs4(e, b, d, t) {
  if (d.dp) {
    t.pack.splice(+d.dp, 1);
    return render();
  }
  return NEXT;
});
