/* 여행 노트 — 화면 틀
 * 사이드바, 위쪽 막대, 로그인 화면, 섹션 탭, render(), 뒤로가기
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
function side() {
  $('#nav').innerHTML = [
    ['new', '새 여행 계획하기', 'plus'],
    ['past', '여행 돌아보기', 'hist'],
    ['settings', '설정', 'gear']
  ]
    .map(
      ([k, l, i], n) =>
        `<button class="nb ${n === 0 ? 'pri' : ''} ${S.view === k ? 'on' : ''}" data-go="${k}">${ic(i)}${l}</button>`
    )
    .join('');
  const pl = D.trips
    .filter(t => t.status === 'plan')
    .sort((a, b) => a.start.localeCompare(b.start));
  $('#tlist').innerHTML = pl.length
    ? pl
        .map(
          t =>
            `<button class="nb ${S.view === 'trip' && S.id === t.id ? 'on' : ''}" data-go="trip:${esc(t.id)}"><i class="dot" style="background:${ci(t.stops[0]).cl}"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.title)}</span><small>${md(t.start)}</small></button>`
        )
        .join('')
    : '<p class="empty" style="padding:0 10px">아직 계획 중인 여행이 없어요.</p>';
  /* 다녀온 여행: 기본으로 접혀 있고, 눌러서 펼쳐요 (펼친 상태는 이 기기에 기억) */
  const dn = D.trips
    .filter(t => t.status === 'done')
    .sort((a, b) => b.start.localeCompare(a.start));
  if (dn.length) {
    const op =
      S.sbDone ??
      (() => {
        try {
          return localStorage.getItem('tripnote-sbdone') === '1';
        } catch (e) {
          return false;
        }
      })();
    S.sbDone = op;
    $('#tlist').innerHTML +=
      `<button type="button" class="sld" data-sbdone="${op ? 0 : 1}" aria-expanded="${op}"><span>다녀온 여행 <small>${dn.length}</small></span><b aria-hidden="true">${op ? '▴' : '▾'}</b></button>${op ? dn.map(t => `<button class="nb past ${S.view === 'trip' && S.id === t.id ? 'on' : ''}" data-go="trip:${esc(t.id)}"><i class="dot" style="background:${t.stops && t.stops[0] ? ci(t.stops[0]).cl : 'var(--mut)'}"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.title)}</span><small>${t.start.slice(2, 4)}.${md(t.start)}</small></button>`).join('') : ''}`;
  }
  const A = window.TN_AUTH;
  if (A && !S.user) {
    $('#me').innerHTML =
      `<button class="btn ac lgb" data-act="login">${ic('user', 16)}${A.ready ? '로그인' : '확인 중…'}</button>`;
    return;
  }
  $('#me').innerHTML =
    `<span class="av" style="background:${COL[0]}">${S.user?.avatar ? `<img src="${esc(S.user.avatar)}" alt="" referrerpolicy="no-referrer">` : ''}${esc(D.me.name.slice(0, 1))}</span><span style="flex:1;line-height:1.3">${esc(D.me.name)}<br><small class="mut">${esc(D.me.email)}</small></span><button class="ib" data-go="settings" aria-label="설정">${ic('gear')}</button>`;
}
function topBar() {
  const t = T();
  let c = '',
    a = '';
  if (S.view === 'trip' && t) {
    const sl = secList(t).find(s => s[0] === S.sec);
    c = `${t.status === 'done' ? '여행 돌아보기' : '계획 중'} / <b>${esc(t.title)}</b>${sl ? ' / ' + sl[1] : ''}`;
    a =
      t.status === 'done'
        ? `<button class="btn sm ac" data-act="invite">${ic('user', 16)}공유</button>`
        : `<button class="btn sm ac" data-act="invite">${ic('user', 16)}공유</button>`;
  } else
    c = `<b>${S.view === 'new' && S.nf.past ? '지난 여행 기록하기' : { new: '새 여행 계획하기', past: '여행 돌아보기', settings: '설정' }[S.view]}</b>`;
  $('#crumb').innerHTML = c;
  $('#tact').innerHTML = a;
}
// ---------- 로그인 필수 모드: 첫 화면 (GitHub 버전에서만) ----------
function gate() {
  let g = document.getElementById('gate');
  const A = window.TN_AUTH;
  const need = LOGIN && (!S.user || S.boot);
  if (!need) {
    if (g) g.remove();
    return;
  }
  if (!g) {
    g = document.createElement('div');
    g.id = 'gate';
    document.body.appendChild(g);
  }
  const P = (A && A.providers) || (window.TN_CONFIG && TN_CONFIG.providers) || ['google'];
  let body;
  if (S.user) body = `<div class="gspin"></div><p class="mut">여행을 불러오는 중이에요…</p>`;
  else if (!A || !A.ready)
    body = S.authFail
      ? `<p>로그인 서비스를 불러오지 못했어요.</p><button class="btn" onclick="location.reload()">새로고침</button>`
      : `<div class="gspin"></div><p class="mut">확인 중…</p>`;
  else
    body = `<p class="mut" style="margin:0 0 4px">친구와 함께 짜는 여행 계획.<br>로그인하면 어느 기기에서든 내 여행을 이어서 볼 수 있어요.</p><ul class="gfeat"><li>${ic('cal', 16)}<span><b>일정표와 지도 동선</b>하루 일정을 시간표로 짜고 지도에서 동선을 확인해요</span></li><li>${ic('won', 16)}<span><b>경비 N빵 정산</b>누가 얼마 냈는지 적으면 보낼 돈을 계산해 줘요</span></li><li>${ic('share', 16)}<span><b>친구와 함께 고치기</b>초대하면 같이 고치고 채팅으로 이야기해요</span></li><li>${ic('pin', 16)}<span><b>항공권·숙소·식당 찾기</b>날짜와 인원이 채워진 검색으로 바로 이동해요</span></li></ul>
  ${P.includes('kakao') ? `<button class="btn kko" data-act="auth-kakao"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7l-1 3.7c-.1.4.3.7.6.5l4.3-2.9c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>카카오로 계속하기</button>` : ''}
  ${P.includes('google') ? `<button class="btn ggl" data-act="auth-google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Google로 계속하기</button>` : ''}
  <p class="note" style="margin-top:16px">로그인하면 이용 중 만든 여행 정보가 내 계정에 저장돼요. 여권 같은 여행 문서는 이 기기에만 남아요.<br>계속하면 <a href="terms.html" target="_blank" rel="noopener">이용약관</a>과 <a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a>에 동의하는 것으로 봐요.</p>`;
  g.innerHTML = `<div class="gcard"><div class="glogo">${ic('pl', 26)}</div><h1>여행 노트</h1>${body}</div>`;
}
if (LOGIN)
  setTimeout(() => {
    if (!window.TN_AUTH) {
      S.authFail = 1;
      gate();
    }
  }, 8000);
window.TN_APP = {
  data: () => D,
  commit(fn, o) {
    const b = o && o.ifChanged ? JSON.stringify(D.trips) : null;
    fn(D, S);
    if (b !== null && JSON.stringify(D.trips) === b) return false;
    if (S.view === 'trip' && !D.trips.some(t => t.id === S.id)) Object.assign(S, home());
    if (o && o.noSave) {
      S.ks = 1;
      render();
      return true;
    }
    save();
    S.ks = 1;
    render();
    return true;
  },
  busy: () => isBusy(),
  loaded() {
    if (!S.boot) return;
    S.boot = false;
    Object.assign(S, home());
    S.sec = '';
    render();
    gate();
  },
  modal: h => modal(h),
  close: () => closeM(),
  toast: (m, a, f) => toast(m, a, f),
  esc,
  ic,
  chat: () => {
    CH.last = '';
    chatSync();
  }
};
window.TN_onAuth = u => {
  const prev = S.user;
  S.user = u || null;
  if (u) {
    D.me = { ...D.me, name: u.name || D.me.name, email: u.email || D.me.email };
    if (!prev && window.TN_AUTH?.myName)
      Promise.resolve()
        .then(() => TN_AUTH.myName())
        .then(n => {
          if (n && n !== D.me.name) {
            D.me.name = n;
            save();
            S.ks = 1;
            render();
          }
        })
        .catch(() => {});
    try {
      localStorage.setItem('tripnote-v4', JSON.stringify(D));
    } catch (e) {}
    if ($('#ov').classList.contains('on') && $('#md .lgm')) closeM();
    if (LOGIN && !prev) {
      S.boot = true;
      setTimeout(() => TN_APP.loaded(), 10000);
    }
  }
  S.ks = 1;
  render();
  gate();
};
const TSH = {
  dates: '날짜',
  places: '여행지',
  weather: '날씨',
  fx: '환율',
  flight: '항공권',
  hotel: '숙소',
  spots: '추천 장소',
  food: '식당',
  sched: '일정표',
  review: '기록',
  budget: '경비',
  pack: '준비물',
  docs: '문서'
};
const TGRP = [
  ['dates', 'places', 'weather', 'fx'],
  ['flight', 'hotel'],
  ['spots', 'food'],
  ['sched', 'review'],
  ['budget', 'pack', 'docs']
];
function tabBar(t, k) {
  const have = new Map(secList(t).map(s => [s[0], s]));
  return (
    t.status === 'done' ? [['review'], ...TGRP.map(g => g.filter(x => x !== 'review'))] : TGRP
  )
    .map(g =>
      g
        .filter(x => have.has(x))
        .map(x => {
          const s = have.get(x);
          return `<button class="${x === k ? 'on' : ''}" data-sec="${x}" title="${s[1]}">${ic(s[2], 15)}${TSH[x] || s[1]}</button>`;
        })
        .join('')
    )
    .filter(Boolean)
    .join('<i class="tsep"></i>');
}
function setupTabs() {
  const tb = $('#tabs'),
    w = $('#tabw');
  if (!tb || !w) return;
  const on = tb.querySelector('.on');
  if (on) tb.scrollLeft = on.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2;
  const upd = () => {
    w.classList.toggle('cl', tb.scrollLeft > 2);
    w.classList.toggle('cr', tb.scrollLeft < tb.scrollWidth - tb.clientWidth - 2);
  };
  upd();
  tb.addEventListener('scroll', upd, { passive: true });
  tb.addEventListener(
    'wheel',
    e => {
      if (tb.scrollWidth <= tb.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        tb.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    },
    { passive: false }
  );
}
function render() {
  fixStops();
  if (S.cp) closePop();
  side();
  topBar();
  if (LOGIN) setTimeout(gate, 0);
  const v = $('#view');
  S.pick = null;
  const ky = S.ks ? v.scrollTop : null;
  v.classList.toggle('still', !!S.ks);
  S.ks = 0;
  v.innerHTML =
    S.view === 'trip'
      ? tripView()
      : S.view === 'past'
        ? pastView()
        : S.view === 'new'
          ? newView()
          : setView();
  const w = $('#ttw');
  if (w) {
    if (S.tts) {
      w.scrollTop = S.tts[0];
      w.scrollLeft = S.tts[1];
    } else {
      const f = S.focus;
      const first = t0 =>
        T()
          .ev.filter(e => e.d === t0)
          .sort((a, b) => tm(a.s) - tm(b.s))[0];
      const NI = nowInfo(),
        fe = f && first(f);
      w.scrollTop =
        f && f === NI.d
          ? Math.max(0, (NI.m / 30) * RH - RH * 4)
          : fe
            ? Math.max(0, (tm(fe.s) / 30) * RH - RH * 2)
            : 7 * 2 * RH;
      const col = f && w.querySelector(`[data-col="${f}"]`);
      w.scrollLeft = col ? Math.max(0, col.offsetLeft - w.querySelector('.axis').offsetWidth) : 0;
      if (f) v.scrollTop = w.offsetTop - 80;
    }
    w.addEventListener('scroll', () => {
      S.tts = [w.scrollTop, w.scrollLeft];
    });
  } else v.scrollTop = ky ?? 0;
  drawRoute();
  save();
  navPush();
  chatSync();
  if (S.view === 'past') drawWorld();
  if (S.view === 'trip' && S.sec === 'docs') {
    const t = T();
    if (t) drawDocs(t);
  }
  setupTabs();
}
/* 뒤로가기·앞으로가기: 화면(대시보드·섹션·여행·돌아보기·설정)이 바뀔 때마다 브라우저 기록에 남겨요 */
const NAV = { k: null };
const navSt = () => ({ tn: 1, v: S.view, id: S.id || '', sec: S.sec || '' });
function navPush() {
  if (S.boot) return;
  const st = navSt(),
    k = JSON.stringify(st);
  if (k === NAV.k) return;
  try {
    if (
      NAV.k === null ||
      (history.state && history.state.tn && JSON.stringify(history.state) === k)
    )
      history.replaceState(st, '');
    else history.pushState(st, '');
  } catch (e) {}
  NAV.k = k;
}
const ro = new ResizeObserver(() => drawRoute());

/* ---------- 클릭 처리 (화면 틀) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(11, function clickLayout(e, b, d, t) {
  if (d.act === 'close') {
    if ((e.target === b && DOWNT === b && UPT === b) || b.tagName === 'BUTTON') closeM();
    return;
  }
  return NEXT;
});

onClick(15, function clickLayout2(e, b, d, t) {
  if (d.go) {
    const [v, id] = d.go.split(':');
    S.view = v;
    if (v === 'new' && S.nf.past) {
      S.nf = { ...S.nf, past: false, s: addD(TODAY, 30), e: addD(TODAY, 34) };
    }
    if (id) {
      S.id = id;
      setSec(D.trips.find(x => x.id === id)?.status === 'done' ? 'review' : '');
    }
    if (S.mob) $('#app').classList.remove('mopen');
    return render();
  }
  return NEXT;
});

onClick(37, function clickLayout3(e, b, d, t) {
  if (d.act === 'side') {
    S.mob ? $('#app').classList.toggle('mopen') : $('#app').classList.toggle('closed');
    setTimeout(drawRoute, 340);
    return;
  }
  return NEXT;
});

onClick(58, function clickLayout4(e, b, d, t) {
  if (d.tabsc) {
    const tb = $('#tabs');
    tb?.scrollBy({ left: +d.tabsc * Math.max(160, tb.clientWidth * 0.6), behavior: 'smooth' });
    return;
  }
  return NEXT;
});

onClick(61, function clickLayout5(e, b, d, t) {
  if (d.sec !== undefined) {
    if (S.tabDrag && b.closest('#tabs')) return;
    const sw = S.view === 'trip' && !!S.sec && !!d.sec;
    if (S.view !== 'trip') S.view = 'trip';
    setSec(d.sec);
    $('#view').scrollTop = 0;
    if (sw) S.ks = 1;
    return render();
  }
  return NEXT;
});
