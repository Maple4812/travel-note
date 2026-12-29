/* 여행 노트 — 일정표
 * 시간표 그리기, 일정 추가·수정, 끌어서 옮기기
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
const toastS = (m, o) =>
  ['spots', 'food'].includes(S.sec)
    ? toast(m, '일정표 보기', () => {
        S.sec = 'sched';
        S.vday = o.d;
        S.focus = o.d;
        render();
      })
    : toast(m);
const newSid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 3) | 8).toString(16);
      });
function expFill(t, x, c, o) {
  Object.assign(x, { x: o.title, cur: c.cu, cat: EV2EX[o.cat] || x.cat || '기타', d: o.d });
  delete x.mode;
  if (c.mode === 'each')
    Object.assign(x, {
      a: c.a * c.split.length,
      payer: c.split.includes('me') ? 'me' : c.split[0],
      split: c.split,
      mode: 'each'
    });
  else if (c.mode === 'mine') Object.assign(x, { a: c.a, payer: c.payer, split: [c.payer] });
  else if (c.mode === 'paid') Object.assign(x, { a: c.a, payer: c.payer, split: c.split });
  else Object.assign(x, { a: c.a, payer: 'me', split: okM(t).map(m => m.id) });
  return x;
}
function saveEv(t, o, c, cu, id) {
  if (id) {
    const ev = t.ev.find(x => x.id === id),
      old = evExp(t, ev);
    (evHide(t, ev), Object.assign(ev, o, { auto: 0 }));
    if (c && c.a > 0) {
      if (!ev.sid) ev.sid = newSid();
      if (old) {
        expFill(t, old, c, ev);
        old.src = evKey(ev);
        toast('일정과 경비를 함께 고쳤어요');
      } else {
        t.exp.push(expFill(t, { id: uid(), src: evKey(ev) }, c, ev));
        toast('일정을 고치고 경비에 추가했어요');
      }
    } else if (old && c && c.off) {
      t.exp = t.exp.filter(x => x !== old);
      toast('일정을 고치고 연결된 경비를 지웠어요');
    } else {
      if (old) {
        old.x = ev.title;
        old.d = ev.d;
      }
      toast('일정을 고쳤어요');
    }
  } else {
    const ev = { id: uid(), sid: newSid(), ...o };
    t.ev.push(ev);
    if (c && c.a > 0) {
      const x = expFill(t, { id: uid(), src: evKey(ev) }, c, ev);
      t.exp.push(x);
      toastS('일정과 경비를 함께 추가했어요', o);
    } else toastS('일정을 추가했어요', o);
  }
  const go = S.ef?.fromChat && !id;
  S.pend = null;
  S.focus = o.d;
  closeM();
  if (go) {
    setSec('sched');
    S.focus = S.vday = o.d;
    if (S.mob && CH.open) chatToggle(false);
  }
  render();
}
function ovAsk(t, o, ov, id) {
  modal(
    `<h3>겹치는 일정이 있어요</h3><p class="mut">${mdw(o.d)} ${o.s}–${shw(o.e)} ‘${esc(o.title)}’이(가) 아래 일정과 시간이 겹쳐요. 그래도 ${id ? '저장' : '추가'}할까요?</p><div style="display:grid;gap:6px;margin-top:12px">${ov
      .map(x => {
        const c = catOf(t, x.cat);
        return `<div class="ovi" style="--c:${c.c}"><b>${esc(x.title)}</b><span>${x.s}–${shw(x.e)} · ${esc(c.n)}</span></div>`;
      })
      .join(
        ''
      )}</div><p class="note">겹친 일정은 일정표에서 나란히 나눠 표시돼요.</p><div class="mf"><button class="btn" data-act="ovback">시간 바꾸기</button><button class="btn ac" data-act="ovok">그래도 ${id ? '저장' : '추가'}</button></div>`
  );
}
/* 시간표 */
const RH = 22;
function layout(es) {
  es = es.slice().sort((a, b) => tm(a.s) - tm(b.s) || tm(b.e) - tm(a.e));
  const out = [];
  let cl = [],
    end = -1;
  const flush = () => {
    const n = Math.max(1, ...cl.map(e => e.l + 1));
    cl.forEach(e => (e.n = n));
    out.push(...cl);
    cl = [];
  };
  for (const e0 of es) {
    const e = { ...e0 };
    if (cl.length && tm(e.s) >= end) flush();
    const used = [];
    cl.forEach(x => {
      if (tm(x.e) > tm(e.s)) used[x.l] = 1;
    });
    let l = 0;
    while (used[l]) l++;
    e.l = l;
    cl.push(e);
    end = Math.max(end, tm(e.e));
  }
  if (cl.length) flush();
  return out;
}
const isU = x => /^https?:\/\//i.test(String(x || '').trim());
const nowInfo = t => {
  if (S.sim) return { d: S.sim.d, m: S.sim.m, sim: 1, tz: t ? tzOf(stopOn(t, S.sim.d)) : '' };
  const n = new Date();
  if (!t) return { d: TODAY, m: n.getHours() * 60 + n.getMinutes() };
  const cl = TODAY < t.start ? t.start : TODAY > t.end ? t.end : TODAY;
  let z = tzOf(stopOn(t, cl)),
    p = zP(z);
  if (p.d >= t.start && p.d <= t.end) {
    const z2 = tzOf(stopOn(t, p.d));
    if (z2 !== z) {
      z = z2;
      p = zP(z);
    }
  }
  return { d: p.d, m: p.m, tz: z };
};
const until = m =>
  m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}`;
const gdir = (a, b, c) =>
  `https://www.google.com/maps/dir/?api=1&origin=${enc(a + ' ' + c)}&destination=${enc(b + ' ' + c)}&travelmode=transit`;
try {
  S.gapOn = localStorage.getItem('tripnote-gap') === '1';
} catch (e) {}
/* 일정 사이 이동 시간·길찾기 (일정표의 '이동 시간 보기'를 켰을 때만) */
/* 빨간 표시는 확실히 빠듯할 때만: 걸어갈 거리(1.5km 안)는 표시하지 않고, 대중교통이 필요한데 사이 시간(+ 이동 일정 자체의 시간 + 5분)보다 오래 걸릴 때만.
   이동 예상: 두 장소 좌표를 알면 직선거리로 어림해요. 1.5km까지는 걸어서(4.5km/h, 길 돌아가는 몫 25%), 그보다 멀면 대중교통(기다리는 10분 + 10km까지 약 25km/h, 더 멀면 전철로 약 45km/h) */
function moveEst(t, a, b) {
  const ga = geoOf(t, a),
    gb = geoOf(t, b);
  if (!ga || !gb) return null;
  const d = km(ga.ll, gb.ll);
  return d <= 1.5
    ? { d, m: Math.max(1, Math.round(((d * 1.25) / 4.5) * 60)), w: '도보' }
    : { d, m: Math.round(10 + (d > 10 ? (d * 1.15) / 45 : (d * 1.25) / 25) * 60), w: '대중교통' };
}
function gaps(t, es, city) {
  const L = es.slice().sort((a, b) => tm(a.s) - tm(b.s));
  let out = '';
  for (let i = 0; i < L.length - 1; i++) {
    const a = L[i],
      b = L[i + 1],
      g = tm(b.s) - tm(a.e);
    if (g < 0 || g > 240) continue;
    const al = (a.loc2 || a.loc || '').trim(),
      bl = (b.loc || '').trim();
    if (!(al && bl && !isU(al) && !isU(bl) && al !== bl)) continue;
    if (b.cat === 'stay' && b.auto && g < 20) continue;
    const est = moveEst(t, a, b);
    if (est && est.d < 0.25) continue; // 사실상 같은 곳(250m 안): 표시 안 함
    const room =
        g + (b.cat === 'move' ? tm(b.e) - tm(b.s) : 0) + (a.cat === 'move' ? tm(a.e) - tm(a.s) : 0),
      tight = est && est.w !== '도보' ? room + 5 < est.m : false,
      top0 = (tm(a.e) / 30) * RH,
      hh = (g / 30) * RH,
      href = esc(gdir(al, bl, city)),
      need = est ? `${est.w} 약 ${until(est.m)}` : '';
    const tip = `${esc(a.title)} → ${esc(b.title)} · 사이 ${until(g) || '0분'}${est ? ` · 직선 ${est.d < 1 ? Math.round(est.d * 1000) + 'm' : est.d.toFixed(1) + 'km'}, ${need}` : ''}${tight ? ` · 이동 시간이 ${g ? until(g) + '뿐' : '없어요'}` : ''} · 눌러서 길찾기`;
    if (g < 20) {
      if (tight)
        out += `<a class="gapw" style="top:${top0 - 8}px" href="${href}" target="_blank" rel="noopener" title="${tip}">!</a>`;
      continue;
    }
    out += `<a class="gap ${tight ? 'tight' : ''}" style="top:${top0}px;height:${hh}px" href="${href}" target="_blank" rel="noopener" title="${tip}"><span>${ic('pin', 12)}${est ? `${est.w} ${until(est.m)}` : '길찾기'}${tight ? ` · ${until(g)}뿐` : ''}</span></a>`;
  }
  return out;
}
/* 이동 시간 보기를 켜면, 보이는 날의 장소 위치를 찾아 둬요 (한 번 찾은 곳은 기억해서 다시 묻지 않아요) */
function gapGeo(t, days) {
  if (!S.gapOn || !t) return;
  days.forEach(d => {
    const p = geoFill(t, d);
    if (p)
      p.then(n => {
        if (n && S.gapOn && S.sec === 'sched') {
          S.ks = 1;
          render();
        }
      });
  });
}
function sched(t, days) {
  const vis = t.ev.filter(e => !S.hide.has(e.cat));
  const NI = nowInfo(t),
    nm = NI.m;
  const sv = S.sv || (innerWidth <= 600 ? 'day' : 'week');
  if (!days.includes(S.vday))
    S.vday = days.includes(S.focus) ? S.focus : days.includes(NI.d) ? NI.d : days[0];
  const shown = sv === 'day' ? [S.vday] : days;
  if (S.gapOn) setTimeout(() => gapGeo(t, shown), 0);
  const legend = cats(t)
    .map(c => {
      const n = t.ev.filter(e => e.cat === c.k).length;
      return `<button class="lg ${S.hide.has(c.k) ? 'off' : ''}" data-hide="${c.k}" title="눌러서 보이기/숨기기"><i style="background:${c.c}"></i>${esc(c.n)} <small>${n}</small></button>`;
    })
    .join('');
  const head = shown
    .map(d => {
      const i = days.indexOf(d),
        s = stopOn(t, d),
        w = t.status === 'done' ? null : wx(s, d);
      const R = routeInfo(t, d),
        tzs = tzShort(s, d);
      return `<div class="th ${S.focus === d ? 'focus' : ''}"><b>${i + 1}일차 · ${mdw(d)}</b>${esc(s.c)}${w ? ` · ${WXN[w.k]} ${deg(w.hi)}` : ''}${tzs ? ` · <span title="${tzLab(s, d)}">${tzs}</span>` : ''}${d === NI.d ? ' · <span style="color:var(--ac);font-weight:700">오늘</span>' : ''}${R.pts.length > 1 ? `<button class="rtb" data-route="${d}" title="이날 동선을 지도로 보기">${ic('pin', 12)}동선</button>` : ''}</div>`;
    })
    .join('');
  const axis = [...Array(24)]
    .map((_, h) => (h ? `<span style="top:${h * 2 * RH}px">${p2(h)}:00</span>` : ''))
    .join('');
  const slots = d =>
    [...Array(48)]
      .map((_, i) => `<div class="slot ${i % 2 ? '' : 'hr'}" data-slot="${d}|${i}"></div>`)
      .join('');
  const cols = shown
    .map(d => {
      const de = vis.filter(e => e.d === d);
      return `<div class="col ${S.focus === d ? 'focus' : ''}" data-col="${d}">${slots(d)}${layout(
        de
      )
        .map(e => {
          const c = catOf(t, e.cat);
          const topBar = (tm(e.s) / 30) * RH,
            hh = Math.max(((tm(e.e) - tm(e.s)) / 30) * RH, RH) - 2;
          return `<button class="ev ${d === NI.d && tm(e.s) <= nm && nm < tm(e.e) ? 'cur' : ''}" data-ev="${e.id}" style="top:${topBar}px;height:${hh}px;left:calc(${(e.l / e.n) * 100}% + 2px);width:calc(${100 / e.n}% - 4px);--c:${c.c}"><i class="rz t" title="끌어서 시작 시간 바꾸기"></i><i class="rz b" title="끌어서 끝 시간 바꾸기"></i><b>${esc(e.title)}</b>${hh > 30 ? `<small>${e.s}–${shw(e.e)}${e.loc ? ' · ' + esc(e.loc) : ''}</small>` : ''}</button>`;
        })
        .join(
          ''
        )}${S.gapOn ? gaps(t, de, stopOn(t, d).c) : ''}${d === NI.d ? `<div class="now" style="top:${(nm / 30) * RH}px"></div>` : ''}</div>`;
    })
    .join('');
  const vi = days.indexOf(S.vday);
  const dnav =
    sv === 'day'
      ? `<div class="dnav"><button class="ib" data-vday="${days[vi - 1] || ''}" ${vi < 1 ? 'disabled' : ''} aria-label="이전 날">${ic('back', 18)}</button><div class="dchips">${days.map((d, i) => `<button class="${d === S.vday ? 'on' : ''}" data-vday="${d}"><b>${i + 1}일차</b><small>${md(d)} ${WK[pd(d).getDay()]}${d === NI.d ? ' · 오늘' : ''}</small></button>`).join('')}</div><button class="ib" data-vday="${days[vi + 1] || ''}" ${vi >= days.length - 1 ? 'disabled' : ''} aria-label="다음 날">${ic('arr', 18)}</button></div>`
      : '';
  return `<div class="dh"><h2>일정표</h2><div class="seg"><button class="${sv === 'day' ? 'on' : ''}" data-sv="day">하루</button><button class="${sv === 'week' ? 'on' : ''}" data-sv="week">전체</button></div><button class="btn sm" data-route="${sv === 'day' ? S.vday : S.focus && days.includes(S.focus) ? S.focus : days[0]}">${ic('pin', 16)}동선 보기</button><button class="btn sm ${S.gapOn ? 'ac' : ''}" data-act="gaps" aria-pressed="${!!S.gapOn}" title="장소가 다른 일정 사이에 이동 시간과 길찾기를 보여 줘요">${ic('clk', 16)}이동 시간 ${S.gapOn ? '끄기' : '보기'}</button><button class="btn sm ac" data-act="newev">${ic('plus', 16)}일정 추가</button></div>
 <div class="legend">${legend}</div>${dnav}
 <div class="hint" id="hint">빈 칸을 눌러 시작 시간, 다른 빈 칸을 눌러 끝 시간을 고르면 일정이 만들어져요. 일정은 끌어서 옮기고, PC에서는 위아래 끝을 끌어 길이를 바꿀 수 있어요(휴대폰은 길게 눌러 옮기기). ‘이동 시간 보기’를 켜면 장소가 다른 일정 사이에 이동 시간과 길찾기가 나와요. 모든 시간은 그 도시의 현지 시간이에요.</div>
 <div class="ttw ${sv === 'day' ? 'one' : ''}" id="ttw"><div class="ttg" style="--n:${shown.length}"><div class="tc0"></div>${head}<div class="axis">${axis}</div>${cols}</div></div>`;
}
/* 일정의 비용: 기본은 꺼져 있고, 켜면 경비에 함께 넣어요.
   각자 냄(1인 요금 × 사람 수, 정산 없음) · 한 사람 비용(그 사람만, 정산 없음) · 한 명이 대신 냄(나중에 정산) */
/* 일정 ↔ 경비 연결: 경비의 src = 'ev:'+일정 고유번호(sid). 예전 일정은 같은 제목·날짜의 경비로 찾아요 */
const evKey = e => (e && e.sid ? 'ev:' + e.sid : '');
function evExp(t, e) {
  if (!e || !e.id) return null;
  const ev = t.ev.find(x => x.id === e.id) || e,
    k = evKey(ev);
  return (
    (k && t.exp.find(x => x.src === k)) ||
    t.exp.find(x => !x.src && x.x === ev.title && x.d === ev.d) ||
    null
  );
}
function expSpec(x) {
  if (!x) return null;
  const mode =
    x.mode === 'each' ? 'each' : x.split.length === 1 && x.split[0] === x.payer ? 'mine' : 'paid';
  return {
    a: mode === 'each' ? x.a / (x.split.length || 1) : x.a,
    cu: x.cur,
    mode,
    split: x.split.slice(),
    payer: x.payer
  };
}
function ecSec(t, o, x) {
  const M = okM(t),
    multi = M.length > 1,
    sp = o.ec || expSpec(x) || (o.cost ? { a: o.cost, cu: o.cur } : null),
    cur0 = sp?.cu || o.cur || curs(t)[0] || 'KRW',
    md = sp?.mode && sp.mode !== 'solo' ? sp.mode : 'each',
    on = !!sp;
  const ppl = M.map(
    m =>
      `<label class="ecp"><input type="checkbox" name="ecp" value="${esc(m.id)}" ${!sp?.split || sp.split.includes(m.id) ? 'checked' : ''} onchange="ecUpd()">${esc(mName(t, m.id))}</label>`
  ).join('');
  const sel = `<select id="ecPay" onchange="ecUpd()">${M.map(m => `<option value="${esc(m.id)}" ${m.id === (sp?.payer || 'me') ? 'selected' : ''}>${esc(mName(t, m.id))}</option>`).join('')}</select>`;
  return `<label class="econ"><input type="checkbox" id="eCo" onchange="ecUpd()" ${on ? 'checked' : ''}>${x ? '경비도 함께 고치기' : '비용도 경비에 넣기'}</label>${x ? `<p class="note" style="margin:-6px 0 0">이 일정의 경비 ‘${esc(x.x)}’ ${money(x.a, x.cur)}와 연결돼 있어요. 체크를 풀고 저장하면 그 경비가 지워져요.</p>` : ''}
 <div class="ecw" id="eCw" ${on ? '' : 'hidden'}>
  ${
    multi
      ? `<div class="seg ecm" role="radiogroup" aria-label="누가 내나요">${[
          ['each', '각자 냄'],
          ['mine', '한 사람 비용'],
          ['paid', '한 명이 대신 냄']
        ]
          .map(
            ([v, l], i) =>
              `<label><input type="radio" name="ecm" value="${v}" onchange="ecUpd()" ${v === md ? 'checked' : ''}><span>${l}</span></label>`
          )
          .join('')}</div>`
      : ''
  }
  <div class="form2" style="margin:0;grid-template-columns:minmax(0,1fr) 110px"><label><span id="ecAl">${multi ? '1인 요금' : '금액'}</span><input id="eC" inputmode="decimal" placeholder="0" value="${sp?.a ? +(+sp.a).toFixed(2) : ''}" oninput="ecUpd()"></label><label>통화<select id="eCur" onchange="ecUpd()">${['KRW', ...curs(t)].map(c => `<option ${c === cur0 ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
  ${multi ? `<div class="lb" id="ecPw" hidden><span id="ecPl">누구의 비용인가요?</span>${sel}</div><div class="lb" id="ecSw"><span id="ecSl">누가 타나요? (각자 냄)</span><div class="ecps">${ppl}</div></div>` : ''}
  <p class="note" id="ecN" style="margin:0"></p></div>`;
}
/* 경비 직접 추가: 개인(결제한 사람 혼자 쓴 돈) / N빵(결제한 사람이 고른 사람들에게서 나눠 받음) */
function expMode() {
  const f = $('#expF');
  if (!f || !f.querySelector('[name=emode]')) return;
  const md = (f.querySelector('[name=emode]:checked') || {}).value || 'split';
  S.emode = md;
  const p = $('#eP')?.value,
    w = $('#eSpW');
  $('#eMdN').textContent =
    md === 'mine'
      ? '결제한 사람 혼자 쓴 돈이에요. 정산하지 않아요.'
      : '결제한 사람이 아래 사람들에게서 나눠 받아요.';
  w.hidden = md !== 'split';
  f.querySelectorAll('[data-spm]').forEach(l => {
    const cb = l.querySelector('input'),
      me = l.dataset.spm === p;
    if (me) {
      if (!l.hidden) {
        l.hidden = true;
        l.dataset.auto = '1';
        cb.checked = false;
      }
    } else if (l.hidden) {
      l.hidden = false;
      if (l.dataset.auto) {
        cb.checked = true;
        delete l.dataset.auto;
      }
    }
  });
  const n = [...f.querySelectorAll('[name=sp]:checked')].filter(x => x.value !== p).length;
  $('#eSpN').textContent = n
    ? `결제한 사람까지 ${n + 1}명이 똑같이 나눠요`
    : '정산받을 사람을 한 명 이상 골라 주세요';
}
function ecVal() {
  const f = $('#evF');
  if (!f || !$('#eCo')) return null;
  if (!$('#eCo').checked) return { off: 1 };
  const a = parseFloat(($('#eC').value || '').replace(/,/g, '')) || 0;
  if (!(a > 0)) return null;
  const mode = (f.querySelector('[name=ecm]:checked') || {}).value || 'solo',
    split = [...f.querySelectorAll('[name=ecp]:checked')].map(x => x.value),
    payer = $('#ecPay')?.value || 'me';
  return { a, cu: $('#eCur').value, mode, split, payer };
}
function ecUpd() {
  const on = $('#eCo')?.checked,
    w = $('#eCw');
  if (!w) return;
  w.hidden = !on;
  if (!on) return;
  const t = T(),
    f = $('#evF'),
    mode = (f.querySelector('[name=ecm]:checked') || {}).value,
    a = parseFloat(($('#eC').value || '').replace(/,/g, '')) || 0,
    cu = $('#eCur').value;
  const n = f.querySelectorAll('[name=ecp]:checked').length,
    pw = $('#ecPw'),
    sw = $('#ecSw'),
    al = $('#ecAl'),
    N = $('#ecN');
  if (!mode) {
    N.textContent = '경비 내역에 함께 추가돼요.';
    return;
  }
  pw.hidden = mode === 'each';
  sw.hidden = mode === 'mine';
  al.textContent = mode === 'each' ? '1인 요금' : mode === 'mine' ? '금액' : '총 금액';
  $('#ecPl').textContent = mode === 'mine' ? '누구의 비용인가요?' : '누가 냈나요?';
  $('#ecSl').textContent =
    mode === 'each' ? '누가 내나요? (각자 냄)' : '누구 몫인가요? (나눌 사람)';
  const p = $('#ecPay')?.selectedOptions[0]?.textContent || '';
  N.textContent = !a
    ? ''
    : mode === 'each'
      ? `${n}명이 각자 ${money(a, cu)}씩 · 경비 합계 ${money(a * n, cu)} · 정산할 돈 없음`
      : mode === 'mine'
        ? `${p}만의 비용 ${money(a, cu)} · 정산할 돈 없음`
        : n
          ? `${p}이(가) ${money(a, cu)}을 냄 · ${n}명이 1인 ${money(a / n, cu)}씩 · 나중에 정산`
          : '나눌 사람을 골라 주세요';
}
/* 위치 고르기: 적는 동안 Google 장소 추천을 띄우고, 고른 곳의 장소 번호를 일정 링크(구글 지도 주소)로 저장해요.
   좌표는 이 브라우저에만 30일 기억하고(Google 약관), 지난 건 장소 번호로 다시 받아요 */
const LOC = { tok: null, t: 0, list: [], sel: -1, q: '' };
const pidLink = (n, pid) =>
  `https://www.google.com/maps/search/?api=1&query=${enc(n)}&query_place_id=${pid}`;
const pidOf = u => {
  const m = (u || '').match(/[?&]query_place_id=([\w-]+)/);
  return m ? m[1] : '';
};
function locChip(o) {
  const pid = S.efPick ? S.efPick.pid : S.efPick === false ? '' : pidOf(o && o.link);
  if (!pid) return '';
  const nm = S.efPick ? S.efPick.addr || S.efPick.name : '';
  return `<span class="lchip">${ic('pin', 13)}<span>구글 지도 위치로 정해졌어요${nm ? ` · ${esc(nm)}` : ''}</span><button type="button" data-act="locclear" aria-label="위치 선택 해제">${ic('x', 12)}</button></span>`;
}
function locHide() {
  const b = $('#eLs');
  if (b) b.hidden = true;
  $('#eL')?.setAttribute('aria-expanded', 'false');
  LOC.sel = -1;
}
function locInput() {
  if (S.efPick && $('#eL').value.trim() !== S.efPick.name) {
    S.efPick = false;
    $('#eLp').innerHTML = '';
  }
  clearTimeout(LOC.t);
  const q = $('#eL').value.trim();
  if (q.length < 2 || !(window.TN_CONFIG && TN_CONFIG.mapsKey)) return locHide();
  LOC.t = setTimeout(() => locFetch(q), 320);
}
async function locFetch(q) {
  try {
    await gmpLoad();
    const P = await google.maps.importLibrary('places');
    LOC.tok ??= new P.AutocompleteSessionToken();
    const t = T(),
      d = $('#eD')?.value || t.start,
      c0 = ci(stopOn(t, d));
    const { suggestions } = await P.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: q,
      sessionToken: LOC.tok,
      language: 'ko',
      locationBias: { center: { lat: c0.lat, lng: c0.lon }, radius: 30000 }
    });
    if ($('#eL')?.value.trim() !== q) return;
    LOC.list = suggestions
      .map(s => s.placePrediction)
      .filter(Boolean)
      .slice(0, 6);
    LOC.sel = -1;
    locShow();
  } catch (e) {
    locHide();
  }
}
function locShow() {
  const b = $('#eLs');
  if (!b) return;
  if (!LOC.list.length) return locHide();
  b.innerHTML =
    LOC.list
      .map(
        (p, i) =>
          `<button type="button" role="option" class="lso ${i === LOC.sel ? 'on' : ''}" data-lpick="${i}" aria-selected="${i === LOC.sel}">${ic('pin', 14)}<span><b>${esc(p.mainText?.text || p.text?.text || '')}</b><small>${esc(p.secondaryText?.text || '')}</small></span></button>`
      )
      .join('') + `<div class="lsft">Google 지도 제공</div>`;
  b.hidden = false;
  $('#eL').setAttribute('aria-expanded', 'true');
}
function locKey(e) {
  const b = $('#eLs');
  if (!b || b.hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const n = LOC.list.length;
    LOC.sel = (LOC.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    locShow();
  } else if (e.key === 'Enter' && LOC.sel >= 0) {
    e.preventDefault();
    locPick(LOC.sel);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    locHide();
  }
}
async function locPick(i) {
  const p = LOC.list[i];
  if (!p) return;
  locHide();
  try {
    const pl = p.toPlace();
    await pl.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
    const name = pl.displayName || p.mainText?.text || '',
      ll = [pl.location.lat(), pl.location.lng()];
    $('#eL').value = name;
    S.efPick = { pid: pl.id, name, addr: pl.formattedAddress || '', ll };
    const db = geoDB();
    db['pid:' + pl.id] = { ll, at: Date.now(), s: 'g' };
    geoSave();
    LOC.tok = null;
    $('#eLp').innerHTML = locChip(S.ef);
  } catch (e) {
    toast('장소 정보를 불러오지 못했어요');
  }
}
/* 숙소 주소 칸: 숙소 이름이나 주소를 적으면 구글 지도 후보를 띄워 고르게 해요. 고르면 그 장소(place id)로 위치가 정해지고,
   링크(http…)를 붙여 넣으면 후보 없이 예약 링크로 써요 */
const HLOC = { list: [], sel: -1, t: 0, tok: null };
const hlChip = nm =>
  `<span class="lchip">${ic('pin', 13)}<span>구글 지도 위치로 정해졌어요${nm ? ` · ${esc(nm)}` : ''}</span></span>`;
function hlHide(f) {
  const b = f?.querySelector('.lsug');
  if (b) b.hidden = true;
  HLOC.sel = -1;
}
function hlInput(inp) {
  const f = inp.form;
  f.querySelector('[name=pid]').value = '';
  f.querySelector('.hlp').innerHTML = '';
  clearTimeout(HLOC.t);
  const q = inp.value.trim();
  if (q.length < 2 || isU(q) || !(window.TN_CONFIG && TN_CONFIG.mapsKey)) return hlHide(f);
  HLOC.t = setTimeout(() => hlFetch(f, q), 320);
}
async function hlFetch(f, q) {
  try {
    await gmpLoad();
    const P = await google.maps.importLibrary('places');
    HLOC.tok ??= new P.AutocompleteSessionToken();
    const t = T(),
      si = +String(f.dataset.hbf).split('_')[0],
      c0 = ci(t.stops[si] || t.stops[0]);
    const { suggestions } = await P.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: q,
      sessionToken: HLOC.tok,
      language: 'ko',
      locationBias: { center: { lat: c0.lat, lng: c0.lon }, radius: 30000 }
    });
    if (f.querySelector('[name=addr]')?.value.trim() !== q) return;
    HLOC.list = suggestions
      .map(s => s.placePrediction)
      .filter(Boolean)
      .slice(0, 6);
    HLOC.sel = -1;
    hlShow(f);
  } catch (e) {
    hlHide(f);
  }
}
function hlShow(f) {
  const b = f.querySelector('.lsug');
  if (!b) return;
  if (!HLOC.list.length) return hlHide(f);
  b.innerHTML =
    HLOC.list
      .map(
        (p, i) =>
          `<button type="button" role="option" class="lso ${i === HLOC.sel ? 'on' : ''}" data-hlpick="${i}" aria-selected="${i === HLOC.sel}">${ic('pin', 14)}<span><b>${esc(p.mainText?.text || p.text?.text || '')}</b><small>${esc(p.secondaryText?.text || '')}</small></span></button>`
      )
      .join('') + '<div class="lsft">Google 지도 제공</div>';
  b.hidden = false;
}
function hlKey(e, inp) {
  const f = inp.form,
    b = f.querySelector('.lsug');
  if (!b || b.hidden) return;
  const n = HLOC.list.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    HLOC.sel = (HLOC.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    hlShow(f);
  } else if (e.key === 'Enter' && HLOC.sel >= 0) {
    e.preventDefault();
    hlPick(f, HLOC.sel);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    hlHide(f);
  }
}
async function hlPick(f, i) {
  const p = HLOC.list[i];
  if (!f || !p) return;
  hlHide(f);
  try {
    const pl = p.toPlace();
    await pl.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
    const name = pl.displayName || p.mainText?.text || '',
      ll = [pl.location.lat(), pl.location.lng()];
    f.querySelector('[name=addr]').value = pl.formattedAddress || name;
    f.querySelector('[name=pid]').value = pl.id;
    const nm = f.querySelector('[name=name]');
    if (nm && !nm.value.trim()) nm.value = name;
    const db = geoDB();
    db['pid:' + pl.id] = { ll, at: Date.now(), s: 'g' };
    geoSave();
    HLOC.tok = null;
    f.querySelector('.hlp').innerHTML = hlChip(name);
  } catch (e) {
    toast('장소 정보를 불러오지 못했어요');
  }
}
function evForm(o, isNew) {
  const t = T(),
    days = span(t.start, t.end);
  S.ef = o;
  S.efPick = undefined;
  LOC.tok = null;
  modal(`<h3>${isNew ? '새 일정' : '일정 수정'}</h3><form id="evF" style="display:grid;gap:12px;margin-top:12px">
 <label>제목<input id="eT" value="${esc(o.title || '')}" placeholder="예: 츠키지 시장 아침" required></label>
 <div class="form2" style="margin:0;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr)"><div class="lb"><span>날짜</span><input type="hidden" id="eD" value="${o.d}">${dbtn('ev', mdw(o.d))}</div><div class="lb"><span>시작</span><input type="hidden" id="eS" value="${o.s}">${dbtn('tS', o.s, '', 'clk')}</div><div class="lb"><span>끝</span><input type="hidden" id="eE" value="${o.e}">${dbtn('tE', shw(o.e), '', 'clk')}</div></div>
 <div><span style="font-size:13.5px;color:var(--mut);font-weight:600">분류 (같은 분류는 같은 색으로 묶여요)</span><div class="cats" style="margin-top:6px">${cats(
   t
 )
   .map(
     c =>
       `<label style="--c:${c.c}"><input type="radio" name="cat" value="${c.k}" ${c.k === (o.cat || 'see') ? 'checked' : ''}><i></i>${esc(c.n)}</label>`
   )
   .join('')}</div>
 <div class="newcat"><input id="ncN" placeholder="새 분류 이름" aria-label="새 분류 이름" style="flex:1"><input type="color" id="ncC" value="#16808f" aria-label="색"><button type="button" class="btn sm" data-act="addcat">분류 추가</button></div></div>
 <div class="lfw"><label>위치<input id="eL" value="${esc(o.loc || '')}" placeholder="예: 신주쿠역 동쪽 출구" autocomplete="off" oninput="locInput()" onkeydown="locKey(event)" onblur="setTimeout(locHide,180)" role="combobox" aria-autocomplete="list" aria-controls="eLs" aria-expanded="false"></label><div class="lsug" id="eLs" role="listbox" hidden></div><div id="eLp">${locChip(o)}</div></div>
 <label>메모<textarea id="eM" style="min-height:70px" placeholder="예약 번호, 준비할 것 등">${esc(o.memo || '')}</textarea></label>
 ${ecSec(t, o, isNew ? null : evExp(t, o))}
 <div class="mf">${isNew ? '' : `<button type="button" class="btn dg" data-act="delev">삭제</button><span class="sp"></span>`}<button type="button" class="btn" data-act="close">취소</button><button class="btn ac">${isNew ? '추가' : '저장'}</button></div></form>`);
  setTimeout(() => {
    $('#eT')?.focus();
    ecUpd();
  }, 60);
}
/* 일정의 '지도에서 보기': 채팅 등에서 받은 지도 링크가 있으면 그 장소를 바로, 없으면 장소 이름(추천 장소는 현지 이름)+도시로 찾아요 */
function evMap(e, s) {
  const lk = [e.link, isU(e.loc) ? e.loc : ''].find(u => u && mapInfo(u));
  if (lk) {
    const i = mapInfo(lk);
    return { url: lk, name: (e.loc && !isU(e.loc) ? e.loc : i.name) || '지도 링크' };
  }
  if (!e.loc || isU(e.loc)) return null;
  const sp = e.sp && SPK[e.sp];
  const q = sp && sp.lo ? sp.lo : e.loc;
  return {
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(/공항|airport/i.test(q) ? q : q + ' ' + (EN[s.c] || s.c))}`,
    name: e.loc
  };
}
function evView(e) {
  const t = T(),
    c = catOf(t, e.cat),
    s = stopOn(t, e.d);
  modal(`<div class="evd" style="--c:${c.c}"><span class="chip" style="background:color-mix(in srgb,${c.c} 18%,transparent);color:var(--ink)"><i class="dot" style="background:${c.c}"></i>${esc(c.n)}</span><h3 style="margin-top:8px">${esc(e.title)}</h3>
 <div class="r">${ic('clk')}<span>${mdw(e.d)} · ${e.s} – ${shw(e.e)} <span class="mut">(${Math.round((tm(e.e) - tm(e.s)) / 6) / 10}시간)</span></span></div><div class="durq"><span class="mut" style="font-size:14px">길이</span><button class="btn sm" data-evdur="-30" ${tm(e.e) - tm(e.s) <= 30 ? 'disabled' : ''}>−30분</button><button class="btn sm" data-evdur="30" ${tm(e.e) >= 1439 ? 'disabled' : ''}>+30분</button><button class="btn sm" data-evdur="60" ${tm(e.e) >= 1439 ? 'disabled' : ''}>+1시간</button></div>
 ${(() => {
   const mp = evMap(e, s);
   return mp
     ? `<div class="r">${ic('pin')}<span>${esc(mp.name)}<br><a href="${esc(mp.url)}" target="_blank" rel="noopener">지도에서 보기</a></span></div>`
     : '';
 })()}
 ${e.memo ? `<div class="r">${ic('note')}<span style="white-space:pre-wrap">${esc(e.memo)}</span></div>` : ''}${(() => {
   const nx = t.ev
     .filter(x => x.d === e.d && x.id !== e.id && tm(x.s) >= tm(e.e))
     .sort((a, b) => tm(a.s) - tm(b.s))[0];
   if (!nx) return '';
   const g = tm(nx.s) - tm(e.e);
   return `<div class="r">${ic('arr')}<span>다음: <b>${esc(nx.title)}</b> <span class="mut">${nx.s} · ${g ? until(g) + ' 뒤' : '바로 이어서'}</span>${e.loc && nx.loc && !isU(e.loc) && !isU(nx.loc) && e.loc !== nx.loc ? `<br><a href="${esc(gdir(e.loc, nx.loc, s.c))}" target="_blank" rel="noopener">대중교통 길찾기</a>${g < 30 ? ' <span style="color:var(--red);font-weight:600">· 이동 시간이 빠듯해요</span>' : ''}` : ''}</span></div>`;
 })()}${e.auto ? '<p class="note">항공권·숙소 선택으로 자동 추가된 일정이에요.</p>' : ''}</div>
 <div class="mf"><button class="btn dg" data-act="delev">삭제</button><span class="sp"></span><button class="btn" data-act="close">닫기</button><button class="btn ac" data-act="editev">수정</button></div>`);
  S.ef = e;
}
function freeAt(t, d, dur) {
  for (let m = 600; m + dur <= 1320; m += 30) {
    if (!t.ev.some(e => e.d === d && tm(e.s) < m + dur && tm(e.e) > m)) return m;
  }
  return 600;
}
/* 사람별 쓴 돈: 내 몫(쓴 돈)·낸 돈·정산 남은 돈, 누르면 분류별·항목별 내역 */
const pAmt = (m, e) => (e.split.includes(m.id) ? toK(e.a, e.cur) / e.split.length : 0);
function personCard(t, m, xs, fm) {
  const mine = t.exp.filter(e => e.split.includes(m.id)),
    share = mine.reduce((a, e) => a + pAmt(m, e), 0);
  const paid = t.exp.reduce(
    (a, e) => a + (e.mode === 'each' ? pAmt(m, e) : e.payer === m.id ? toK(e.a, e.cur) : 0),
    0
  );
  const recv = xs.filter(x => x.to === m.id).reduce((a, x) => a + x.k, 0),
    send = xs.filter(x => x.from === m.id).reduce((a, x) => a + x.k, 0);
  const cats = ECATS.map(([n, c]) => ({
    n,
    c,
    k: mine.filter(e => e.cat === n).reduce((a, e) => a + pAmt(m, e), 0)
  }))
    .filter(x => x.k > 0)
    .sort((a, b) => b.k - a.k);
  const open = (S.pOpen || new Set()).has(m.id);
  const tag = e =>
    e.mode === 'each'
      ? '각자 냄'
      : e.split.length === 1 && e.payer === m.id
        ? '혼자 씀'
        : e.payer === m.id
          ? `내가 냄 · ${e.split.length}명`
          : `${esc(mName(t, e.payer))} 냄 · ${e.split.length}명`;
  return `<div class="pcd ${open ? 'open' : ''}"><button type="button" class="pch" data-popen="${esc(m.id)}" aria-expanded="${open}">${avatar(t, m)}<span class="pcn"><b>${esc(mName(t, m.id))}</b><small>낸 돈 ${fm(paid)}${recv > 0.5 ? ` · <em class="pr">받을 돈 ${fm(recv)}</em>` : send > 0.5 ? ` · <em class="ps">보낼 돈 ${fm(send)}</em>` : ' · 정산 끝'}</small></span><span class="pct"><small>쓴 돈</small><b class="num">${fm(share)}</b></span><svg class="pchev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>
 ${cats.length ? `<div class="pbar" aria-hidden="true">${cats.map(x => `<i style="flex:${x.k};background:${x.c}" title="${x.n}"></i>`).join('')}</div>` : ''}
 ${
   open
     ? `<div class="pdt">${cats.length ? `<div class="pcats">${cats.map(x => `<span><i style="background:${x.c}"></i>${x.n} <b>${fm(x.k)}</b> <small>${Math.round((x.k / share) * 100)}%</small></span>`).join('')}</div>` : ''}
  ${
    mine.length
      ? `<div class="pls2">${mine
          .slice()
          .sort((a, b) => (a.d || '').localeCompare(b.d || ''))
          .map(e => {
            const k = pAmt(m, e),
              o = e.a / e.split.length;
            return `<div class="pli"><span class="pld">${!e.d || e.d < t.start ? '사전' : md(e.d)}</span><span class="plt"><b>${esc(e.x)}</b><small><i class="pdot" style="background:${(ECATS.find(c => c[0] === e.cat) || [, '#999'])[1]}"></i>${esc(e.cat)} · ${tag(e)}${e.done ? ' · 정산 완료' : ''}</small></span><span class="pla num">${money(o, e.cur)}${e.cur !== S.bc ? `<small>≈ ${fm(k)}</small>` : ''}</span></div>`;
          })
          .join('')}</div>`
      : '<p class="empty">아직 이 사람 몫의 내역이 없어요.</p>'
  }</div>`
     : ''
 }</div>`;
}
function fdur(t, d0, a0, z1, z2, d) {
  if (!d0 || !a0) return null;
  const o1 = tzOff(z1, d),
    o2 = tzOff(z2, d);
  let m = tm(a0) - o2 - (tm(d0) - o1);
  while (m <= 0) m += 1440;
  if (m > 1440) return null;
  return { m, n: Math.floor((tm(d0) - o1 + m + o2) / 1440) };
}
/* 자동 일정(항공편·체크인·체크아웃)을 사용자가 지우거나 고치면 그 자리 표시(ak)를 기억해 두고, 다시 만들 때 건너뛰어요.
   기억은 숙소 기록(hbook._hide)에 함께 저장돼서 다른 기기에서도 유지돼요. 그 예약을 다시 저장하면 기억을 지워요 */
function evHide(t, e) {
  if (!e || !e.auto || !e.ak) return;
  t.hbook = t.hbook || {};
  const a = t.hbook._hide || (t.hbook._hide = []);
  if (!a.includes(e.ak)) a.push(e.ak);
}
function evShow(t, e) {
  const a = t?.hbook?._hide;
  if (a && e?.ak) {
    const i = a.indexOf(e.ak);
    if (i >= 0) a.splice(i, 1);
  }
}
function evShowPre(t, p) {
  const a = t.hbook?._hide;
  if (a) t.hbook._hide = a.filter(k => !k.startsWith(p));
}
function autoEv(t) {
  t.ev = t.ev.filter(e => !e.auto);
  const hid = new Set(t.hbook?._hide || []),
    push = (k, o) => {
      if (!hid.has(k)) t.ev.push({ ...o, ak: k });
    };
  let sk = '';
  const b = t.fbook || {},
    f = fpOf(t),
    nm = `${b.air || ''} ${b.no || ''}`.trim();
  const seg = (d, s0, e0, ti, loc, du, memo) => {
    const e1 = e0 && tm(e0) > tm(s0) ? e0 : ft(Math.min(tm(s0) + (du || 120), 1439));
    push(sk, {
      ...E(d, s0, e1, ti, 'fly', loc, memo),
      auto: 1,
      ...(memo ? { loc2: memo.split(' → ')[1].split(' (')[0] } : {})
    });
  };
  const bk = (f.diff && f.back) || f.to;
  sk = 'fo';
  if (b.od)
    seg(
      t.start,
      b.od,
      b.oa,
      `${nm ? nm + ' · ' : ''}${f.from} → ${f.to}`,
      apName(f.from),
      null,
      `${apName(f.from)} (${f.from}) 출발 → ${apName(f.to)} (${f.to}) 도착${b.oa ? ' ' + b.oa : ''}`
    );
  sk = 'fr';
  if (b.rd)
    seg(
      t.end,
      b.rd,
      b.ra,
      `${nm ? nm + ' · ' : ''}${(f.diff && f.back) || f.to} → ${f.from}`,
      apName(bk),
      fdur(t, b.rd, b.ra, tzOf(t.stops[t.stops.length - 1]), 'Asia/Seoul', t.end)?.m,
      `${apName(bk)} (${bk}) 출발 → ${apName(f.from)} (${f.from}) 도착${b.ra ? ' ' + b.ra : ''}`
    );
  t.stops.forEach((s, i) =>
    hsegs(t, i).forEach(g => {
      const h = t.hbook?.[g.key];
      if (!h?.name) return;
      const c1 = h.ci || '15:00',
        c2 = h.co || '11:00';
      const loc = (!isU(h.addr) && h.addr) || h.name,
        link = h.pid ? pidLink(h.name, h.pid) : h.link || (isU(h.addr) ? h.addr : '');
      push('h:' + g.key + ':ci', {
        ...E(g.from, c1, ft(Math.min(tm(c1) + 60, 1440)), `체크인 · ${h.name}`, 'stay', loc),
        link,
        auto: 1
      });
      if (g.to > g.from)
        push('h:' + g.key + ':co', {
          ...E(g.to, c2, ft(Math.min(tm(c2) + 60, 1440)), `체크아웃 · ${h.name}`, 'stay', loc),
          link,
          auto: 1
        });
    })
  );
}
function clearPick() {
  document.querySelectorAll('.slot.pk').forEach(x => x.classList.remove('pk'));
  S.pick = null;
  const h = $('#hint');
  if (h) {
    h.classList.remove('on');
    h.textContent =
      '빈 칸을 눌러 시작 시간, 다른 빈 칸을 눌러 끝 시간을 고르면 일정이 만들어져요. 일정은 끌어서 옮기고, PC에서는 위아래 끝을 끌어 길이를 바꿀 수 있어요(휴대폰은 길게 눌러 옮기기). 색 분류를 누르면 그 분류만 숨기거나 보여요.';
  }
}
function markRange(d, a, b) {
  document.querySelectorAll('.slot.pk').forEach(x => x.classList.remove('pk'));
  for (let i = Math.min(a, b); i <= Math.max(a, b); i++)
    document.querySelector(`[data-slot="${d}|${i}"]`)?.classList.add('pk');
}
/* 일정 끌어서 옮기기 */
let DG = null;
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.ev[data-ev]');
  if (!el || e.button > 0 || DG) return;
  const t = T(),
    ev = t?.ev.find(x => x.id === el.dataset.ev);
  if (!ev) return;
  const r = el.getBoundingClientRect();
  const rz = e.target.closest('.rz');
  if (rz && e.pointerType === 'mouse') {
    e.preventDefault();
    DG = {
      mode: 'rz',
      edge: rz.classList.contains('t') ? 't' : 'b',
      el,
      ev,
      col: el.closest('.col'),
      s: tm(ev.s),
      e: tm(ev.e),
      on: true,
      y0: e.clientY
    };
    DG.ns = DG.s;
    DG.ne = DG.e;
    el.classList.add('resizing');
    document.body.classList.add('rz-ev');
    return;
  }
  DG = {
    el,
    ev,
    x0: e.clientX,
    y0: e.clientY,
    offY: e.clientY - r.top,
    dur: tm(ev.e) - tm(ev.s),
    on: false,
    touch: e.pointerType !== 'mouse'
  };
  if (DG.touch) {
    el.classList.add('lift-wait');
    DG.timer = setTimeout(() => {
      if (DG && !DG.on) {
        startDrag();
        moveDrag(DG.x0, DG.y0);
      }
    }, 380);
  }
});
function startDrag() {
  DG.on = true;
  clearPick();
  DG.el.classList.add('dragging');
  const g = DG.el.cloneNode(true);
  g.classList.remove('dragging');
  g.classList.add('ghost');
  g.removeAttribute('data-ev');
  DG.g = g;
  document.body.classList.add('dragging-ev');
  try {
    navigator.vibrate?.(12);
  } catch (x) {}
}
function moveDrag(x, y) {
  const cols = [...document.querySelectorAll('.col[data-col]')];
  if (!cols.length) return;
  let col = cols.find(c => {
    const r = c.getBoundingClientRect();
    return x >= r.left && x < r.right;
  });
  if (!col) col = x < cols[0].getBoundingClientRect().left ? cols[0] : cols.at(-1);
  const r = col.getBoundingClientRect();
  let m = Math.round((((y - DG.offY - r.top) / RH) * 30) / 15) * 15;
  m = Math.max(0, Math.min(1440 - DG.dur, m));
  DG.d = col.dataset.col;
  DG.m = m;
  const g = DG.g;
  if (g.parentNode !== col) col.appendChild(g);
  g.style.top = (m / 30) * RH + 'px';
  g.style.left = '2px';
  g.style.width = 'calc(100% - 4px)';
  g.innerHTML = `<b>${esc(DG.ev.title)}</b><small>${mdw(DG.d)} · ${ft(m)}–${shw(ft(m + DG.dur))}</small>`;
  const w = $('#ttw');
  if (w) {
    const wr = w.getBoundingClientRect();
    if (y < wr.top + 44) w.scrollTop -= 14;
    else if (y > wr.bottom - 44) w.scrollTop += 14;
    if (x < wr.left + 70) w.scrollLeft -= 14;
    else if (x > wr.right - 40) w.scrollLeft += 14;
  }
}
function endDrag(apply) {
  if (!DG) return;
  const d = DG;
  DG = null;
  clearTimeout(d.timer);
  d.el.classList.remove('lift-wait', 'dragging');
  document.body.classList.remove('dragging-ev');
  d.g?.remove();
  if (!d.on || !apply) return;
  S.dragJust = true;
  setTimeout(() => {
    S.dragJust = false;
  }, 350);
  const t = T(),
    ev = d.ev,
    ns = ft(d.m),
    ne = ft(Math.min(d.m + d.dur, 1440));
  if (d.d === ev.d && ns === ev.s) return;
  const o = {
    title: ev.title,
    d: d.d,
    s: ns,
    e: ne,
    cat: ev.cat,
    loc: ev.loc || '',
    memo: ev.memo || ''
  };
  const ov = t.ev.filter(
    x => x.id !== ev.id && x.d === o.d && tm(x.s) < tm(o.e) && tm(x.e) > tm(o.s)
  );
  if (ov.length) {
    S.pend = { o, c: 0, cu: 'KRW', id: ev.id };
    return ovAsk(t, o, ov, ev.id);
  }
  const old = { d: ev.d, s: ev.s, e: ev.e, auto: ev.auto };
  evHide(t, ev);
  Object.assign(ev, { d: o.d, s: o.s, e: o.e, auto: 0 });
  S.focus = o.d;
  S.ks = 1;
  render();
  toast(`${mdw(o.d)} ${o.s}로 옮겼어요`, '되돌리기', () => {
    Object.assign(ev, old);
    if (old.auto) evShow(T(), ev);
    S.ks = 1;
    render();
  });
}
function moveRz(y) {
  const r = DG.col.getBoundingClientRect();
  const m = Math.round((((y - r.top) / RH) * 30) / 15) * 15;
  if (DG.edge === 'b') {
    DG.ne = Math.max(DG.s + 15, Math.min(1440, m));
    DG.ns = DG.s;
  } else {
    DG.ns = Math.min(DG.e - 15, Math.max(0, m));
    DG.ne = DG.e;
  }
  const el = DG.el;
  el.style.top = (DG.ns / 30) * RH + 'px';
  el.style.height = Math.max(((DG.ne - DG.ns) / 30) * RH, RH) - 2 + 'px';
  let sm = el.querySelector('small');
  if (!sm) {
    sm = document.createElement('small');
    el.append(sm);
  }
  sm.textContent = `${ft(DG.ns)}–${shw(ft(DG.ne))} · ${durTxt(DG.ne - DG.ns)}`;
  const w = $('#ttw');
  if (w) {
    const wr = w.getBoundingClientRect();
    if (y < wr.top + 44) w.scrollTop -= 14;
    else if (y > wr.bottom - 44) w.scrollTop += 14;
  }
}
function endRz(apply) {
  const d = DG;
  DG = null;
  d.el.classList.remove('resizing');
  document.body.classList.remove('rz-ev');
  S.dragJust = true;
  setTimeout(() => {
    S.dragJust = false;
  }, 350);
  if (!apply || (d.ns === d.s && d.ne === d.e)) {
    S.ks = 1;
    return render();
  }
  const t = T(),
    ev = d.ev,
    o = {
      title: ev.title,
      d: ev.d,
      s: ft(d.ns),
      e: ft(d.ne),
      cat: ev.cat,
      loc: ev.loc || '',
      memo: ev.memo || ''
    };
  const ov = t.ev.filter(
    x => x.id !== ev.id && x.d === o.d && tm(x.s) < tm(o.e) && tm(x.e) > tm(o.s)
  );
  if (ov.length) {
    S.pend = { o, c: 0, cu: 'KRW', id: ev.id };
    S.ks = 1;
    render();
    return ovAsk(t, o, ov, ev.id);
  }
  const old = { s: ev.s, e: ev.e, auto: ev.auto };
  evHide(t, ev);
  Object.assign(ev, { s: o.s, e: o.e, auto: 0 });
  S.ks = 1;
  render();
  toast(`${o.s}–${shw(o.e)}로 바꿨어요`, '되돌리기', () => {
    Object.assign(ev, old);
    if (old.auto) evShow(T(), ev);
    S.ks = 1;
    render();
  });
}

/* ---------- 클릭 처리 (일정표) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(54, function clickSchedule(e, b, d, t) {
  if (d.act === 'newev') {
    const day = S.focus || span(t.start, t.end)[0];
    const m = freeAt(t, day, 60);
    return evForm({ d: day, s: ft(m), e: ft(m + 60), cat: 'see' }, true);
  }
  if (d.act === 'editev') {
    const ev = S.ef;
    return evForm(ev, false);
  }
  if (d.act === 'delev') {
    const id = S.ef?.id,
      ev = t.ev.find(x => x.id === id),
      lx = ev && evKey(ev) ? t.exp.find(x => x.src === evKey(ev)) : null;
    evHide(t, ev);
    t.ev = t.ev.filter(x => x.id !== id);
    if (lx) t.exp = t.exp.filter(x => x !== lx);
    closeM();
    const msg = lx ? '일정과 연결된 경비를 함께 지웠어요' : '일정을 지웠어요';
    if (ev && !ev.auto) {
      const lid = trashPut('event', t, ev, lx);
      toast(msg, '되돌리기', () =>
        undoDel(
          'event',
          t,
          ev,
          () => {
            if (!t.ev.includes(ev)) t.ev.push(ev);
            if (lx && !t.exp.includes(lx)) t.exp.push(lx);
            save();
          },
          lid
        )
      );
    } else toast(msg);
    return render();
  }
  if (d.act === 'addcat') {
    const n = $('#ncN').value.trim();
    if (!n) return toast('분류 이름을 적어 주세요');
    const k = 'c' + uid();
    t.cats = t.cats || [];
    t.cats.push({ k, n, c: $('#ncC').value });
    const ecv = ecVal(),
      cur = {
        ...S.ef,
        title: $('#eT').value,
        d: $('#eD').value,
        s: $('#eS').value,
        e: $('#eE').value,
        loc: $('#eL').value,
        memo: $('#eM').value,
        cat: k,
        ec: ecv && !ecv.off ? ecv : null
      };
    return evForm(cur, !S.ef.id);
  }
  return NEXT;
});

onClick(73, function clickSchedule2(e, b, d, t) {
  if (d.act === 'ovback') {
    const q = S.pend;
    if (!q) return closeM();
    return evForm(
      { ...q.o, ...(q.id ? { id: q.id } : {}), ec: q.c && !q.c.off ? q.c : null },
      !q.id
    );
  }
  if (d.act === 'ovok') {
    const q = S.pend;
    if (!q) return closeM();
    return saveEv(t, q.o, q.c, q.cu, q.id);
  }
  return NEXT;
});

onClick(98, function clickSchedule3(e, b, d, t) {
  if (d.hide) {
    S.hide.has(d.hide) ? S.hide.delete(d.hide) : S.hide.add(d.hide);
    return render();
  }
  if (d.sv) {
    S.sv = d.sv;
    S.tts = null;
    return render();
  }
  if (d.vday !== undefined) {
    if (!d.vday) return;
    S.vday = d.vday;
    S.focus = d.vday;
    S.ks = 1;
    S.tts = null;
    return render();
  }
  return NEXT;
});

onClick(111, function clickSchedule4(e, b, d, t) {
  if (d.evdur) {
    const ev = t.ev.find(x => x.id === S.ef?.id);
    if (!ev) return;
    const ne = Math.max(tm(ev.s) + 15, Math.min(1440, tm(ev.e) + +d.evdur));
    ev.e = ft(ne);
    evHide(t, ev);
    ev.auto = 0;
    const ov = t.ev.some(
      x => x.id !== ev.id && x.d === ev.d && tm(x.s) < tm(ev.e) && tm(x.e) > tm(ev.s)
    );
    S.ks = 1;
    render();
    evView(ev);
    return toast(
      ov
        ? `끝 시간을 ${shw(ev.e)}로 바꿨어요 · 다른 일정과 겹쳐요`
        : `끝 시간을 ${shw(ev.e)}로 바꿨어요`
    );
  }
  if (d.ev) {
    if (S.dragJust) return;
    const ev = t.ev.find(x => x.id === d.ev);
    if (ev) {
      clearPick();
      evView(ev);
    }
    return;
  }
  if (d.slot) {
    const [day, i0] = d.slot.split('|'),
      i = +i0;
    if (!S.pick || S.pick.d !== day) {
      clearPick();
      S.pick = { d: day, i };
      b.classList.add('pk');
      const h = $('#hint');
      h.classList.add('on');
      h.innerHTML = `${mdw(day)} ${ft(i * 30)} 시작 · 끝나는 칸을 누르세요 (같은 칸을 다시 누르면 30분) <button class="btn sm" data-act="cancelpick">취소</button>`;
      return;
    }
    const a = Math.min(S.pick.i, i),
      z = Math.max(S.pick.i, i);
    clearPick();
    return evForm({ d: day, s: ft(a * 30), e: ft((z + 1) * 30), cat: 'see' }, true);
  }
  return NEXT;
});
