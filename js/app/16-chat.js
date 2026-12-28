/* 여행 노트 — 채팅·노트
 * 오른쪽 아래 둥근 버튼: 혼자면 노트, 동행이 있으면 채팅. 지도 링크→일정, 준비물 추가, 일정·경비 공유
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
/* 채팅·노트 (오른쪽 아래 둥근 버튼): 혼자면 노트, 동행이 생기면 같은 창이 채팅이 돼요.
   메시지는 여행의 t.msgs에 담겨요 {id, sid?, u:'me'|사용자 id, text, at, card?}. 서버 저장은 sync.js가 해요. */
const CH = { open: false, sheet: '', sel: '', read: lsGet('tripnote-chat-read', {}), last: '' };
const chatMe = () => (S.user && S.user.id) || 'me';
const chatMine = m => m.u === 'me' || m.u === chatMe();
const chatShared = t => okM(t).length > 1;
const chatCanEdit = t => t.role !== 'viewer';
function chatWho(t, u) {
  if (u === 'me' || u === chatMe()) return { n: '나', av: (S.user && S.user.avatar) || '' };
  const p = (t.people || {})[u];
  if (p) return { n: p.n || '동행', av: p.av || '' };
  const m = (t.members || []).find(x => x.uid === u);
  return { n: (m && m.name) || '동행', av: '' };
}
function chatAv(w, sz) {
  const c = ['#2f7fd6', '#e0962b', '#1aa36b', '#d23f84', '#6a5cff', '#0b8584'][
    [...(w.n || '?')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 6
  ];
  return w.av
    ? `<img class="cav" src="${esc(w.av)}" alt="" referrerpolicy="no-referrer" style="width:${sz}px;height:${sz}px">`
    : `<span class="cav" style="width:${sz}px;height:${sz}px;background:${c}">${esc([...(w.n || '?')][0])}</span>`;
}
const chatName = (t, m) => {
  const w = m.uid ? chatWho(t, m.uid) : { n: '', av: '' };
  return { n: w.n && w.n !== '동행' ? w.n : m.name || m.email || '동행', av: w.av };
};
const chatUnread = t =>
  (t.msgs || []).filter(m => !chatMine(m) && (m.at || 0) > (CH.read[t.id] || 0)).length;
/* 지도 링크 알아보기: 구글 지도·네이버 지도·카카오맵. 이름을 알 수 있으면 같이 돌려줘요 */
function mapInfo(u) {
  let x;
  try {
    x = new URL(u);
  } catch (e) {
    return null;
  }
  const h = x.hostname.replace(/^www\./, ''),
    dec = s => {
      try {
        return decodeURIComponent(s.replace(/\+/g, ' ')).trim();
      } catch (e) {
        return s;
      }
    };
  if (
    (/(^|\.)google\.[a-z.]+$/.test(h) && x.pathname.startsWith('/maps')) ||
    h === 'maps.google.com'
  ) {
    const pl = x.pathname.match(/\/maps\/place\/([^/@]+)/);
    const q = x.searchParams.get('q') || x.searchParams.get('query');
    return { src: '구글 지도', name: pl ? dec(pl[1]) : q && !/^[-\d.,\s]+$/.test(q) ? dec(q) : '' };
  }
  if (h === 'maps.app.goo.gl' || (h === 'goo.gl' && x.pathname.startsWith('/maps')))
    return { src: '구글 지도', name: '' };
  if (/(^|\.)map\.naver\.com$/.test(h) || h === 'naver.me')
    return { src: '네이버 지도', name: dec(x.pathname.match(/\/search\/([^/]+)/)?.[1] || '') };
  if (/(^|\.)map\.kakao\.com$/.test(h) || h === 'kko.to' || h === 'kakaomap.com')
    return { src: '카카오맵', name: dec(x.searchParams.get('q') || '') };
  return null;
}
const URL_RE = /https?:\/\/[^\s<>"']+[^\s<>"'.,!?)\]]/g;
const chatLinks = s => String(s || '').match(URL_RE) || [];
const chatText = s =>
  esc(s)
    .replace(
      /https?:\/\/[^\s<>"']+[^\s<>"'.,!?)\]]/g,
      u =>
        `<a href="${u}" target="_blank" rel="noopener">${u.length > 48 ? u.slice(0, 46) + '…' : u}</a>`
    )
    .replace(/\n/g, '<br>');
function chatDay(at) {
  const d = new Date(at),
    t = new Date();
  const k = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  return k === TODAY
    ? '오늘'
    : `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
}
const chatTime = at => {
  const d = new Date(at);
  return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${p2(d.getMinutes())}`;
};
function chatCard(t, c) {
  const ev = c.t === 'ev',
    it = ev
      ? t.ev.find(e => (c.sid && e.sid === c.sid) || e.id === c.id)
      : t.exp.find(e => (c.sid && e.sid === c.sid) || e.id === c.id);
  return `<button type="button" class="ccard" data-chgo="${c.t === 'ev' ? 'ev' : 'exp'}:${esc(c.sid || '')}:${esc(c.id || '')}:${esc(c.d || '')}">${ic(ev ? 'clk' : 'won', 18)}<span><small>${ev ? '일정' : '경비'}${it ? '' : ' · 지금은 없어요'}</small><b>${esc(c.title || '')}</b>${c.sub ? `<i>${esc(c.sub)}</i>` : ''}</span>${ic('arr', 14)}</button>`;
}
function chatList(t) {
  const L = (t.msgs || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0)),
    sh = chatShared(t),
    ed = chatCanEdit(t);
  let h = '',
    day = '',
    prev = null;
  if (!L.length)
    return `<div class="chempty">${ic(sh ? 'share' : 'note', 28)}<p>${sh ? '동행과 이야기를 시작해 보세요.<br>지도 링크를 보내면 바로 일정표에 넣을 수 있어요.' : '여행 아이디어나 가고 싶은 곳 링크를 적어 두세요.<br>동행이 생기면 이 창이 그대로 채팅이 돼요.'}</p></div>`;
  L.forEach((m, i) => {
    const dd = chatDay(m.at || Date.now());
    if (dd !== day) {
      day = dd;
      h += `<div class="chday"><span>${dd}</span></div>`;
      prev = null;
    }
    const mine = chatMine(m),
      who = chatWho(t, m.u),
      first = !prev || prev.u !== m.u || m.at - prev.at > 5 * 6e4,
      next = L[i + 1],
      last = !next || next.u !== m.u || next.at - m.at > 5 * 6e4 || chatDay(next.at) !== dd;
    const maps = chatLinks(m.text)
      .map(u => ({ u, i: mapInfo(u) }))
      .filter(x => x.i);
    h += `<div class="cm ${mine ? 'mine' : ''} ${first ? 'first' : ''} ${CH.sel === m.id ? 'sel' : ''}" data-chm="${m.id}">${!mine && sh ? `<div class="cmav">${first ? chatAv(who, 30) : ''}</div>` : ''}<div class="cmb">${!mine && sh && first ? `<div class="cmn">${esc(who.n)}</div>` : ''}
  <div class="cmr">${m.card ? chatCard(t, m.card) : `<div class="bub">${chatText(m.text)}</div>`}<div class="cma">${m.text ? `<button type="button" data-chcp="${m.id}" title="복사" aria-label="복사">${ic('doc', 14)}</button>` : ''}${mine ? `<button type="button" data-chdel="${m.id}" title="삭제" aria-label="삭제">${ic('trash', 14)}</button>` : ''}</div></div>
  ${maps.length && ed ? `<div class="cmx">${maps.map(x => `<button type="button" class="chip" data-chev="${m.id}|${esc(x.u)}">${ic('cal', 13)}일정표에 추가${x.i.name ? ` · ${esc(x.i.name.length > 18 ? x.i.name.slice(0, 17) + '…' : x.i.name)}` : ''}</button>`).join('')}</div>` : ''}
  ${last ? `<div class="cmt">${chatTime(m.at)}${S.user && t.sid && !m.sid ? ' · 보내는 중' : ''}</div>` : ''}</div></div>`;
    prev = m;
  });
  return h;
}
function chatSheet(t) {
  if (!CH.sheet) return '';
  const ev = CH.sheet === 'ev';
  const items = ev
    ? t.ev.slice().sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s))
    : t.exp.slice().sort((a, b) => (a.d || '').localeCompare(b.d || ''));
  return `<div class="chsheet"><div class="chsh"><div class="seg"><button type="button" class="${ev ? 'on' : ''}" data-chsheet="ev">일정</button><button type="button" class="${ev ? '' : 'on'}" data-chsheet="exp">경비</button></div><span class="sp"></span><button type="button" class="ib" data-chsheet="" aria-label="닫기">${ic('x', 16)}</button></div>
 <div class="chsl">${items.length ? items.map(x => (ev ? `<button type="button" data-chcard="ev:${x.id}">${ic('clk', 15)}<span><b>${esc(x.title)}</b><small>${mdw(x.d)} ${x.s}–${shw(x.e)}${x.loc ? ' · ' + esc(x.loc) : ''}</small></span></button>` : `<button type="button" data-chcard="exp:${x.id}">${ic('won', 15)}<span><b>${esc(x.x)}</b><small>${money(x.a, x.cur)}${x.d ? ' · ' + mdw(x.d) : ''}</small></span></button>`)).join('') : `<p class="empty" style="margin:14px">${ev ? '아직 일정이 없어요' : '아직 경비가 없어요'}</p>`}</div></div>`;
}
/* 채팅 목록 부드러운 스크롤: 휠을 여러 번 굴리면 목표 위치가 쌓이고, 매 프레임 남은 거리의 일부씩 따라가요 */
const CHS = { el: null, to: 0, raf: 0 };
function chClamp(s, v) {
  return Math.max(0, Math.min(s.scrollHeight - s.clientHeight, v));
}
function chSmooth(s, d) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    s.scrollTop += d;
    return;
  }
  if (CHS.el !== s || !CHS.raf) {
    cancelAnimationFrame(CHS.raf);
    CHS.raf = 0;
    CHS.el = s;
    CHS.to = s.scrollTop;
  }
  CHS.to = chClamp(s, CHS.to + d);
  if (CHS.raf) return;
  const step = () => {
    const c = s.scrollTop,
      diff = CHS.to - c;
    if (Math.abs(diff) < 1 || !s.isConnected) {
      if (s.isConnected) s.scrollTop = CHS.to;
      CHS.raf = 0;
      return;
    }
    let m = diff * 0.22;
    if (Math.abs(m) < 1) m = Math.sign(diff);
    s.scrollTop = c + m;
    if (s.scrollTop === c) {
      s.scrollTop = CHS.to;
      CHS.raf = 0;
      return;
    }
    CHS.raf = requestAnimationFrame(step);
  };
  CHS.raf = requestAnimationFrame(step);
}
function chatEl() {
  let el = $('#chat');
  if (el) return el;
  const fab = document.createElement('button');
  fab.id = 'chatFab';
  fab.type = 'button';
  document.body.append(fab);
  el = document.createElement('section');
  el.id = 'chat';
  el.setAttribute('aria-label', '채팅');
  /* 휠은 언제나 채팅 안에서만: 마우스가 창 위에 있으면 (머리줄·입력칸 위라도) 안쪽 목록을 움직이고, 뒤 화면은 움직이지 않아요 */
  el.addEventListener(
    'wheel',
    e => {
      if (e.ctrlKey) return;
      const dy =
        e.deltaMode === 1
          ? e.deltaY * 16
          : e.deltaMode === 2
            ? e.deltaY * el.clientHeight
            : e.deltaY;
      let s = e.target.closest('.chl,.chsl,textarea');
      if (s && s.tagName === 'TEXTAREA' && s.scrollHeight <= s.clientHeight + 1) s = null;
      s = s || el.querySelector('.chsl') || el.querySelector('.chl');
      e.preventDefault();
      if (s) chSmooth(s, dy);
    },
    { passive: false }
  );
  /* 일부 마우스 프로그램(부드러운 스크롤)은 휠 신호 없이 '페이지의 주 스크롤 칸'을 직접 스크롤시켜요.
    그래서 마우스가 채팅 창 위에 있는 동안만 일정표 칸을 잠그고, 그 자리에 보이지 않는 칸을 둬요.
    그 칸이 움직인 만큼 채팅을 움직여요. 칸은 스크롤이 멈춘 뒤(또는 끝에 가까워지면)에만 가운데로 되돌려서, 프로그램의 부드러운 움직임이 끊기지 않아요 */
  const CHV = { on: false, mid: 0, prev: 0, sp: null, last: 0, t: 0, rc: 0 };
  const chvOff = () => {
    clearTimeout(CHV.t);
    if (!CHV.on) return;
    CHV.on = false;
    const H = document.documentElement,
      B = document.body,
      v = $('#view');
    H.scrollTop = 0;
    CHV.sp?.remove();
    H.style.overflowY = '';
    H.style.scrollbarWidth = '';
    B.style.position = '';
    B.style.inset = '';
    if (v) v.style.overflowY = '';
  };
  const chvOn = () => {
    clearTimeout(CHV.t);
    if (CHV.on || !el.classList.contains('on') || matchMedia('(max-width:820px)').matches) return;
    const H = document.documentElement,
      B = document.body,
      v = $('#view');
    if (!CHV.sp) {
      CHV.sp = document.createElement('div');
      CHV.sp.setAttribute('aria-hidden', 'true');
      CHV.sp.style.cssText = 'height:400vh;width:1px;pointer-events:none;visibility:hidden';
    }
    CHV.on = true;
    B.style.position = 'fixed';
    B.style.inset = '0';
    H.style.overflowY = 'auto';
    H.style.scrollbarWidth = 'none';
    H.append(CHV.sp);
    if (v) v.style.overflowY = 'hidden';
    CHV.mid = Math.round((H.scrollHeight - innerHeight) / 2);
    H.scrollTop = CHV.mid;
    CHV.prev = H.scrollTop;
  };
  el.addEventListener('pointerenter', chvOn);
  /* 채팅에서 스크롤하던 중에 마우스가 창 밖으로 나가도, 스크롤이 멈출 때까지는 계속 채팅만 움직여요 */
  const chvLeave = () => {
    clearTimeout(CHV.t);
    if (!CHV.on) return;
    if (Date.now() - CHV.last < 450) {
      CHV.t = setTimeout(chvLeave, 120);
      return;
    }
    chvOff();
  };
  el.addEventListener('pointerleave', chvLeave);
  window.TN_CHVOFF = chvOff;
  document.addEventListener(
    'scroll',
    e => {
      if (!CHV.on || e.target !== document) return;
      if (!el.classList.contains('on')) {
        chvOff();
        return;
      }
      const H = document.documentElement,
        cur = H.scrollTop,
        d = cur - CHV.prev;
      CHV.prev = cur;
      if (Math.abs(d) < 0.5) return;
      CHV.last = Date.now();
      const s = el.querySelector('.chsl') || el.querySelector('.chl');
      if (s) {
        if (CHS.raf && CHS.el === s) CHS.to = chClamp(s, CHS.to + d);
        else s.scrollTop += d;
      }
      const room = H.scrollHeight - innerHeight;
      clearTimeout(CHV.rc);
      if (cur < innerHeight * 0.5 || cur > room - innerHeight * 0.5) {
        H.scrollTop = CHV.mid;
        CHV.prev = H.scrollTop;
      } else
        CHV.rc = setTimeout(() => {
          if (CHV.on) {
            H.scrollTop = CHV.mid;
            CHV.prev = H.scrollTop;
          }
        }, 500);
    },
    true
  );
  el.innerHTML = `<header class="chh"></header><div class="chl" id="chL" aria-live="polite"></div><div id="chS"></div><form class="chf" id="chF"><button type="button" class="ib" data-chsheet="ev" title="일정·경비 공유" aria-label="일정·경비 공유">${ic('plus', 18)}</button><textarea id="chIn" rows="1" placeholder="메시지 입력…" aria-label="메시지"></textarea><button class="chsend" aria-label="보내기">${ic('arr', 18)}</button></form>`;
  document.body.append(el);
  fab.addEventListener('click', () => chatToggle(true));
  el.addEventListener('click', chatClick);
  const inp = el.querySelector('#chIn');
  inp.addEventListener('input', () => {
    inp.style.height = 'auto';
    inp.style.height = Math.min(inp.scrollHeight, 120) + 'px';
  });
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      chatSend();
    }
    if (e.key === 'Escape' && !chatCovered()) {
      e.preventDefault();
      chatToggle(false);
    }
  });
  el.querySelector('#chF').addEventListener('submit', e => {
    e.preventDefault();
    chatSend();
  });
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape' && e.target.id !== 'chIn' && !chatCovered()) {
      e.preventDefault();
      chatToggle(false);
    }
  });
  return el;
}
const chatCovered = () => $('#ov').classList.contains('on') || QS.on || !!S.cp;
function chatToggle(on) {
  CH.open = on;
  CH.sheet = '';
  CH.sel = '';
  if (!on) window.TN_CHVOFF?.();
  chatSync();
  const el = $('#chat');
  if (on) {
    chatScroll(true);
    setTimeout(() => $('#chIn')?.focus(), 180);
  } else $('#chatFab')?.focus();
}
function chatScroll(force) {
  const l = $('#chL');
  if (!l) return;
  if (force || l.scrollHeight - l.scrollTop - l.clientHeight < 120) {
    if (CHS.el === l) {
      cancelAnimationFrame(CHS.raf);
      CHS.raf = 0;
    }
    l.scrollTop = l.scrollHeight;
  }
}
/* render()가 끝날 때마다 불려요: 버튼 모양, 안 읽은 수, 열린 창 내용 */
function chatSync() {
  const t = S.view === 'trip' && !S.boot ? T() : null;
  const el = chatEl(),
    fab = $('#chatFab');
  if (!t) {
    fab.classList.remove('on');
    el.classList.remove('on');
    CH.open = false;
    return;
  }
  if (CH.tid !== t.id) {
    CH.tid = t.id;
    CH.last = '';
    CH.sheet = '';
    CH.sel = '';
  }
  const sh = chatShared(t),
    un = chatUnread(t);
  fab.classList.add('on');
  fab.classList.toggle('hid', CH.open);
  fab.setAttribute(
    'aria-label',
    sh ? `채팅 열기${un ? ` · 안 읽은 메시지 ${un}개` : ''}` : '노트 열기'
  );
  fab.innerHTML = `${sh ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/></svg>' : ic('note', 24)}${sh && un ? `<b>${un > 99 ? '99+' : un}</b>` : ''}`;
  el.classList.toggle('on', CH.open);
  el.classList.toggle('note', !sh);
  if (!CH.open) return;
  const others = okM(t).filter(m => m.id !== 'me'),
    key =
      t.id +
      '|' +
      (t.msgs || []).map(m => m.id + (m.sid ? '+' : '')).join(',') +
      '|' +
      CH.sel +
      '|' +
      sh +
      '|' +
      JSON.stringify(t.people || {});
  el.querySelector('.chh').innerHTML = `${
    sh
      ? `<div class="chavs">${others
          .slice(0, 3)
          .map(m => chatAv(chatName(t, m), 28))
          .join('')}</div>`
      : `<span class="chic">${ic('note', 18)}</span>`
  }<div class="cht"><b>${
    sh
      ? esc(
          others
            .slice(0, 2)
            .map(m => chatName(t, m).n)
            .join(', ') + (others.length > 2 ? ` 외 ${others.length - 2}명` : '')
        )
      : '노트'
  }</b><small>${sh ? esc(t.title) + ' · 채팅' : '나만 보는 메모예요 · 동행이 생기면 채팅이 돼요'}</small></div><button type="button" class="ib" data-chclose aria-label="닫기">${ic('x', 18)}</button>`;
  if (key !== CH.last) {
    CH.last = key;
    $('#chL').innerHTML = chatList(t);
    chatScroll(false);
  }
  $('#chS').innerHTML = chatSheet(t);
  $('#chIn').placeholder = sh ? '메시지 입력…' : '메모 입력…';
  const mx = Math.max(0, ...(t.msgs || []).map(m => m.at || 0));
  if (mx > (CH.read[t.id] || 0)) {
    CH.read[t.id] = mx;
    lsSet('tripnote-chat-read', CH.read);
    fab.querySelector('b')?.remove();
  }
}
function chatPush(t, m) {
  t.msgs = t.msgs || [];
  t.msgs.push({ id: uid(), u: chatMe(), at: Date.now(), ...m });
  save();
  CH.last = '';
  chatSync();
  chatScroll(true);
}
function chatSend() {
  const t = T(),
    inp = $('#chIn'),
    v = inp.value.replace(/\s+$/, '');
  if (!t || !v.trim()) return;
  if (v.length > 4000) return toast('메시지는 4,000자까지 보낼 수 있어요');
  inp.value = '';
  inp.style.height = 'auto';
  chatPush(t, { text: v });
}
function chatClick(e) {
  const b = e.target.closest('button,[data-chm]');
  if (!b) return;
  const d = b.dataset,
    t = T();
  if (!t) return;
  if (d.chclose !== undefined) return chatToggle(false);
  if (d.chsheet !== undefined) {
    CH.sheet = d.chsheet;
    return chatSync();
  }
  if (d.chcard) {
    const [k, id] = d.chcard.split(':'),
      x = k === 'ev' ? t.ev.find(e => e.id === id) : t.exp.find(e => e.id === id);
    if (!x) return;
    CH.sheet = '';
    return chatPush(t, {
      text: '',
      card:
        k === 'ev'
          ? {
              t: 'ev',
              id: x.id,
              sid: x.sid || '',
              d: x.d,
              title: x.title,
              sub: `${mdw(x.d)} ${x.s}–${shw(x.e)}${x.loc ? ' · ' + x.loc : ''}`
            }
          : {
              t: 'exp',
              id: x.id,
              sid: x.sid || '',
              d: x.d || '',
              title: x.x,
              sub: `${money(x.a, x.cur)}${x.d ? ' · ' + mdw(x.d) : ''}`
            }
    });
  }
  if (d.chgo) {
    const [k, sid, id, day] = d.chgo.split(':');
    const x =
      k === 'ev'
        ? t.ev.find(e => (sid && e.sid === sid) || e.id === id)
        : t.exp.find(e => (sid && e.sid === sid) || e.id === id);
    if (S.mob) chatToggle(false);
    if (k === 'ev') {
      setSec('sched');
      if (day) {
        S.focus = day;
        S.vday = day;
      }
      render();
      if (x) evView(x);
    } else {
      setSec('budget');
      render();
    }
    return;
  }
  if (d.chev) {
    const [mid, u] = d.chev.split(/\|(.*)/s),
      m = (t.msgs || []).find(x => x.id === mid),
      i = mapInfo(u) || {};
    const rest = (m?.text || '').replace(URL_RE, '').trim();
    const name = i.name || (rest.length && rest.length <= 40 && !rest.includes('\n') ? rest : '');
    const day =
      S.focus && S.focus >= t.start && S.focus <= t.end
        ? S.focus
        : TODAY >= t.start && TODAY <= t.end
          ? TODAY
          : t.start;
    const mn = freeAt(t, day, 60);
    return evForm(
      {
        d: day,
        s: ft(mn),
        e: ft(mn + 60),
        cat: 'see',
        title: name,
        loc: i.name || '',
        link: u,
        fromChat: 1
      },
      true
    );
  }

  if (d.chcp) {
    const m = (t.msgs || []).find(x => x.id === d.chcp);
    return m && copy(m.text, '복사했어요');
  }
  if (d.chdel) {
    const m = (t.msgs || []).find(x => x.id === d.chdel);
    if (!m) return;
    return (
      modal(
        `<h3>이 메시지를 정말 삭제하시겠습니까?</h3><p class="mut">${chatShared(t) ? '동행의 화면에서도 사라져요. ' : ''}삭제하면 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" id="chDelOk" style="background:var(--red);border-color:var(--red)">삭제</button></div>`
      ),
      $('#chDelOk').addEventListener(
        'click',
        () => {
          t.msgs = t.msgs.filter(x => x.id !== m.id);
          save();
          closeM();
          CH.last = '';
          chatSync();
          toast('메시지를 삭제했어요');
        },
        { once: true }
      )
    );
  }
  if (d.chm !== undefined && !e.target.closest('a,button')) {
    CH.sel = CH.sel === d.chm ? '' : d.chm;
    CH.last = '';
    return chatSync();
  }
}
