/* 여행 노트 — 시작과 이벤트 연결
 * 클릭·키보드 이벤트, 테마, 처음 화면 그리기
 *
 * 화면 코드는 js/app/ 안의 파일 13개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
document.addEventListener('click', e => {
  if (S.cp && !e.target.closest('#pop')) {
    const tr = e.target.closest('[data-cal]'),
      k = S.cp.key;
    closePop();
    if (!tr || tr.dataset.cal === k) return;
  }
  const b = e.target.closest(
    '[data-cal],[data-cd],[data-cm],[data-cpa],[data-cpx],[data-whi],[data-tok],[data-thm],[data-wz],[data-cvmode],[data-cvpick],[data-tabsc],[data-wc],[data-wreset],[data-wgo],[data-wplan],[data-docv],[data-docdel],[data-docdel2],[data-evdur],[data-sv],[data-vday],[data-tmn],[data-tadd],[data-dj],[data-stp],[data-hswdel],[data-apset],[data-apfind],[data-apick],[data-fsel],[data-hbdel],[data-soon],[data-go],[data-act],[data-sec],[data-sort],[data-pf],[data-ph],[data-dx],[data-dp],[data-rate],[data-share],[data-copy],[data-unit],[data-calday],[data-slot],[data-ev],[data-hide],[data-pickfor],[data-pc],[data-pco],[data-ct],[data-accept],[data-bc],[data-xdone],[data-dpic],[data-rmstop],[data-spadd],[data-spc],[data-spcity],[data-spev],[data-fo],[data-route],[data-fxc],[data-fxr],[data-pub],[data-jsort],[data-fav],[data-fold],[data-lay],[data-invm]'
  );
  if (!b) return;
  const d = b.dataset,
    t = T();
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
  if (d.act === 'close') {
    if (e.target === b || b.tagName === 'BUTTON') closeM();
    return;
  }
  if (d.go) {
    const [v, id] = d.go.split(':');
    S.view = v;
    if (id) {
      S.id = id;
      setSec('');
    }
    if (S.mob) $('#app').classList.remove('mopen');
    return render();
  }
  if (d.act === 'side') {
    S.mob ? $('#app').classList.toggle('mopen') : $('#app').classList.toggle('closed');
    setTimeout(drawRoute, 340);
    return;
  }
  if (d.act === 'invite') return invite();
  if (d.act === 'cover') return coverModal(t);
  if (d.act === 'packsug') return packModal(t);
  if (d.act === 'packadd') {
    const sel = [...document.querySelectorAll('[name=ps]:checked')].map(x => S.ps[+x.value]);
    sel.forEach(x => t.pack.push({ x: x.x, d: false }));
    closeM();
    toast(`준비물 ${sel.length}개를 추가했어요`);
    S.ks = 1;
    return render();
  }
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
  if (d.act === 'qs') return qsOpen();
  if (d.act === 'deltrip') {
    const others = t.members.filter(m => m.role !== 'owner').length,
      pics = allPics(t).length,
      jr = (t.jr || []).length;
    return modal(`<h3>‘${esc(t.title)}’을(를) 삭제할까요?</h3><p class="mut">${t.status === 'done' ? '다녀온 여행 기록' : '여행 계획'}과 안에 담긴 내용이 모두 지워져요.</p>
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
    return toast(`‘${snap.title}’을(를) 삭제했어요`, '되돌리기', () => {
      D.trips.splice(Math.min(idx, D.trips.length), 0, snap);
      S.view = 'trip';
      S.id = snap.id;
      setSec('');
      render();
      toast('삭제를 취소했어요');
    });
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
    const id = S.ef?.id;
    t.ev = t.ev.filter(x => x.id !== id);
    closeM();
    toast('일정을 지웠어요');
    return render();
  }
  if (d.act === 'addcat') {
    const n = $('#ncN').value.trim();
    if (!n) return toast('분류 이름을 적어 주세요');
    const k = 'c' + uid();
    t.cats = t.cats || [];
    t.cats.push({ k, n, c: $('#ncC').value });
    const cur = {
      ...S.ef,
      title: $('#eT').value,
      d: $('#eD').value,
      s: $('#eS').value,
      e: $('#eE').value,
      loc: $('#eL').value,
      memo: $('#eM').value,
      cat: k
    };
    return evForm(cur, !S.ef.id);
  }
  if (d.tabsc) {
    const tb = $('#tabs');
    tb?.scrollBy({ left: +d.tabsc * Math.max(160, tb.clientWidth * 0.6), behavior: 'smooth' });
    return;
  }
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
  if (d.sec !== undefined) {
    if (S.tabDrag && b.closest('#tabs')) return;
    if (S.view !== 'trip') S.view = 'trip';
    setSec(d.sec);
    return render();
  }
  if (d.calday) {
    setSec('sched');
    S.focus = d.calday;
    S.vday = d.calday;
    return render();
  }
  if (d.sort) {
    S.sort = d.sort;
    return render();
  }
  if (d.bc) {
    S.bc = d.bc;
    return render();
  }
  if (d.apset) {
    const [k, c] = d.apset.split(':'),
      o = fpOf(t);
    o[k] = c;
    t.fp = o;
    if (t.fbook?.od || t.fbook?.rd) autoEv(t);
    S.ks = 1;
    return render();
  }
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
  if (d.stp) {
    const [k, f, dl] = d.stp.split(':'),
      o = k === 'f' ? fpOf(t) : hpOf(t);
    o[f] = Math.max(0, o[f] + +dl);
    if (k === 'f' && o.infant > o.adult) o.infant = o.adult;
    while (o.ages.length < o.child) o.ages.push(7);
    if (k === 'f') t.fp = o;
    else t.hp = o;
    S.ks = 1;
    return render();
  }
  if (d.fsel) {
    const [f, v] = d.fsel.split(':'),
      o = fpOf(t);
    o[f] = v;
    t.fp = o;
    S.ks = 1;
    return render();
  }
  if (d.act === 'fbdel') {
    t.fbook = {};
    syncExp(t, 'flight', '', 0);
    autoEv(t);
    toast('항공편 기록을 지웠어요');
    S.ks = 1;
    return render();
  }
  if (d.hswdel) {
    const [i, dd] = d.hswdel.split('|');
    t.hsw = t.hsw || {};
    t.hsw[i] = (t.hsw[i] || []).filter(x => x !== dd);
    autoEv(t);
    S.ks = 1;
    return render();
  }
  if (d.hbdel !== undefined) {
    t.hbook = t.hbook || {};
    delete t.hbook[d.hbdel];
    syncExp(t, 'hotel' + d.hbdel, '', 0);
    autoEv(t);
    toast('숙소 기록을 지웠어요');
    S.ks = 1;
    return render();
  }
  if (d.act === 'ovback') {
    const q = S.pend;
    if (!q) return closeM();
    return evForm(q.id ? { ...q.o, id: q.id } : { ...q.o, cost: q.c || '', cur: q.cu }, !q.id);
  }
  if (d.act === 'ovok') {
    const q = S.pend;
    if (!q) return closeM();
    return saveEv(t, q.o, q.c, q.cu, q.id);
  }
  if (d.act === 'login') {
    const A = window.TN_AUTH;
    if (!A) return;
    return modal(`<div class="lgm"><div class="logo lg"><i>${ic('pl', 22)}</i></div><h3>여행 노트 시작하기</h3><p class="mut">로그인하면 여행을 여러 기기에서 이어서 보고, 친구와 함께 고칠 수 있어요.</p>
  ${(A.providers || ['kakao', 'google']).includes('kakao') ? `<button class="btn kko" data-act="auth-kakao"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7l-1 3.7c-.1.4.3.7.6.5l4.3-2.9c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>카카오로 계속하기</button>` : ''}
  ${(A.providers || ['kakao', 'google']).includes('google') ? `<button class="btn ggl" data-act="auth-google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Google로 계속하기</button>` : ''}
  <p class="note">로그인하면 여행 계획·일정표·경비·준비물·기록과 사진이 계정에 저장돼요. 여권 같은 여행 문서는 이 기기에만 남아요.</p><div class="mf"><button class="btn" data-act="close">나중에</button></div></div>`);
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
  if (d.route) return routeModal(t, d.route);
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
  if (d.jsort) {
    if (d.jsort === 'new' || d.jsort === 'old') D.set.jold = d.jsort === 'old';
    else D.set.jsort = d.jsort;
    S.ks = 1;
    return render();
  }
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
  if (d.act === 'foodev') {
    const day =
      S.focus && S.focus >= t.start && S.focus <= t.end ? S.focus : span(t.start, t.end)[0];
    const m = freeAt(t, day, 60);
    return evForm(
      { d: day, s: ft(Math.max(m, 720)), e: ft(Math.max(m, 720) + 60), cat: 'food' },
      true
    );
  }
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
  if (d.docv) return viewDoc(d.docv);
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
  if (d.evdur) {
    const ev = t.ev.find(x => x.id === S.ef?.id);
    if (!ev) return;
    const ne = Math.max(tm(ev.s) + 15, Math.min(1440, tm(ev.e) + +d.evdur));
    ev.e = ft(ne);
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
  if (d.accept) {
    const m = t.members.find(x => x.id === d.accept);
    m.st = 'ok';
    if (!m.name) m.name = m.email.split('@')[0];
    render();
    toast(`${m.name}님이 초대를 수락했어요`);
    return invite();
  }
  if (d.xdone) {
    const x = t.exp.find(q => q.id === d.xdone);
    x.done = !x.done;
    save();
    S.ks = 1;
    return render();
  }
  if (d.rmstop) {
    t.stops.splice(+d.rmstop, 1);
    t.stops[0].from = t.start;
    t.stops.at(-1).to = t.end;
    t.hbook = {};
    t.hsw = {};
    if (t.fp) {
      t.fp.to = mainAps(t.stops[0])[0];
      t.fp.back = mainAps(t.stops.at(-1))[0];
    }
    autoEv(t);
    return render();
  }
  if (d.dx) {
    if (!d.ok) {
      const x = t.exp.find(y => y.id === d.dx);
      return modal(
        `<h3>이 경비 내역을 정말 삭제하시겠습니까?</h3>${x ? `<p class="mut">${esc(x.x)} · ${money(x.a, x.cur)}</p>` : ''}<p class="mut">삭제하면 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-dx="${d.dx}" data-ok="1">삭제</button></div>`
      );
    }
    t.exp = t.exp.filter(x => x.id !== d.dx);
    closeM();
    toast('경비 내역을 삭제했어요');
    S.ks = 1;
    return render();
  }
  if (d.dp) {
    t.pack.splice(+d.dp, 1);
    return render();
  }
  if (d.dj) {
    if (!d.ok)
      return modal(
        `<h3>이 기록을 정말 삭제하시겠습니까?</h3><p class="mut">삭제하면 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-dj="${d.dj}" data-ok="1">삭제</button></div>`
      );
    t.jr = (t.jr || []).filter(x => x.id !== d.dj);
    closeM();
    toast('기록을 삭제했어요');
    S.ks = 1;
    return render();
  }
  if (d.dpic) {
    if (!d.ok)
      return modal(
        `<h3>이 사진을 정말 삭제하시겠습니까?</h3><p class="mut">삭제하면 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-dpic="${d.dpic}" data-ok="1">삭제</button></div>`
      );
    t.pics.splice(+d.dpic, 1);
    closeM();
    toast('사진을 삭제했어요');
    S.ks = 1;
    return render();
  }
  if (d.rate) {
    t.rate = +d.rate;
    S.ks = 1;
    return render();
  }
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
  if (d.soon) return toast(`${d.soon}는 제휴 프로그램 연동 후 열릴 예정이에요`);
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
  if (d.share) {
    const txt = summary(t);
    const m = $('#mailt');
    if (d.share === 'link') return copy(link(t), '링크를 복사했어요');
    if (d.share === 'kakao') return copy(txt, '내용을 복사했어요. 카카오톡 대화방에 붙여 넣으세요');
    if (d.share === 'insta') {
      copy(txt, '내용을 복사했어요. 인스타그램 DM에 붙여 넣으세요');
      if (m)
        m.innerHTML =
          '인스타그램 DM 열기: <a href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener">instagram.com/direct</a>';
      return;
    }
    if (d.share === 'mail') {
      if (m)
        m.innerHTML = `<a href="mailto:?subject=${encodeURIComponent(t.title)}&body=${encodeURIComponent(txt)}">메일 앱에서 열기</a> · 열리지 않으면 복사된 내용을 붙여 넣으세요.`;
      copy(txt, '메일 내용을 복사했어요');
      return;
    }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (DG) return DG.mode === 'rz' ? endRz(false) : endDrag(false);
    if (S.cp) return closePop();
    if (S.pick) return clearPick();
    closeM();
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card[data-sec]')) {
    e.preventDefault();
    setSec(e.target.dataset.sec);
    render();
  }
});
document.addEventListener('mouseover', e => {
  if (S.cp?.mode === 'range' && S.cp.step === 'b') {
    const c = e.target.closest('#pop [data-cd]');
    if (c && c.dataset.cd !== S.cp.hv) {
      S.cp.hv = c.dataset.cd;
      drawCal();
    }
    return;
  }
  if (!S.pick) return;
  const s = e.target.closest('[data-slot]');
  if (!s) return;
  const [day, i] = s.dataset.slot.split('|');
  if (day === S.pick.d) markRange(day, S.pick.i, +i);
});
function shrink(f, cb) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'),
      k = Math.min(1, 480 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    cb(c.toDataURL('image/jpeg', 0.72));
  };
  img.src = URL.createObjectURL(f);
}
document.addEventListener('change', e => {
  const el = e.target,
    d = el.dataset,
    t = T();
  if (el.id === 'tStart' || el.id === 'tEnd') {
    let a = $('#tStart').value,
      b = $('#tEnd').value;
    if (!a || !b) return;
    if (b < a) b = a;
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
    return render();
  }
  if (d.fap) {
    const o = fpOf(t);
    o[d.fap] = el.value;
    t.fp = o;
    S.ks = 1;
    return render();
  }
  if (d.bud !== undefined) {
    t.bud = parseInt(el.value.replace(/[^0-9]/g, '')) || 0;
    S.ks = 1;
    return render();
  }
  if (d.hchk) {
    const o = hpOf(t);
    o[d.hchk] = el.checked;
    t.hp = o;
    autoEv(t);
    S.ks = 1;
    return render();
  }
  if (d.fchk) {
    const o = fpOf(t);
    o[d.fchk] = el.checked;
    t.fp = o;
    if (t.fbook?.od || t.fbook?.rd) autoEv(t);
    S.ks = 1;
    return render();
  }
  if (d.age) {
    const [k, i] = d.age.split(':'),
      o = k === 'f' ? fpOf(t) : hpOf(t);
    o.ages[+i] = +el.value;
    if (k === 'f') t.fp = o;
    else t.hp = o;
    return save();
  }
  if (d.stop) {
    const [i, f] = d.stop.split(':');
    t.stops[i][f] = el.value;
    if (t.stops[i].to < t.stops[i].from) t.stops[i].to = t.stops[i].from;
    return render();
  }
  if (d.pk !== undefined) {
    t.pack[d.pk].d = el.checked;
    return render();
  }
  if (d.set) {
    D.set[d.set] = el.type === 'checkbox' ? el.checked : el.value;
    save();
    return toast('저장했어요');
  }
  if (d.me) {
    D.me[d.me] = el.value;
    render();
    return toast('저장했어요');
  }
  if (d.role) {
    const m = t.members.find(x => x.id === d.role);
    if (el.value === 'remove') {
      t.members = t.members.filter(x => x.id !== d.role);
      toast('액세스를 삭제했어요');
    } else {
      m.role = el.value;
      toast(`${RN[el.value]} 권한으로 바꿨어요`);
    }
    save();
    render();
    return invite();
  }
  if (el.id === 'acc') {
    t.access = el.value;
    save();
    render();
    return invite();
  }
  if (el.id === 'lrole') {
    t.lrole = el.value;
    save();
    return toast('링크 권한을 바꿨어요');
  }
  if (el.id === 'cvIn' && el.files[0]) {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1000 / Math.max(img.width, img.height)),
        c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      t.coverPic = c.toDataURL('image/jpeg', 0.82);
      t.coverMode = 'custom';
      S.ks = 1;
      render();
      toast('대표 사진을 올렸어요');
      coverModal(t);
    };
    img.src = URL.createObjectURL(el.files[0]);
    return;
  }
  if (el.id === 'docIn' && el.files.length) {
    addDocs(t, [...el.files]);
    return;
  }
  if (el.id === 'docCat') {
    S.docCat = el.value;
    return;
  }
  if (el.id === 'phIn') {
    [...el.files].slice(0, 8).forEach(f =>
      shrink(f, u => {
        t.pics = t.pics || [];
        t.pics.push(u);
        render();
      })
    );
  }
  if (el.id === 'jPic' && el.files[0])
    shrink(el.files[0], u => {
      S.jPic = u;
      $('#jPrev').innerHTML = `<img src="${u}" alt="첨부 사진">`;
    });
});
document.addEventListener('input', e => {
  const el = e.target,
    t = T();
  if (el.id === 'memo') {
    t.memo = el.value;
    save();
  }
  if (el.dataset.bud !== undefined) {
    const v = el.value.replace(/[^0-9]/g, '');
    el.value = v ? (+v).toLocaleString('ko-KR') : '';
  }
  if (el.id === 'jNoT') {
    S.jNoT = el.checked;
    document.querySelector('.jtm').classList.toggle('off', el.checked);
    return;
  }
  if (el.id === 'delName') {
    $('#delGo').disabled = el.value.trim() !== t.title.trim();
  }
  if (el.id === 'apq') drawAp(el.value);
  if (el.id === 'pq') {
    S.pk.q = el.value;
    drawPick();
  }
  if (el.dataset.nf) S.nf[el.dataset.nf] = el.value;
  if (el.dataset.fx) {
    const [c, s] = el.dataset.fx.split(':'),
      v = parseFloat(el.value.replace(/,/g, '')) || 0;
    const o = document.querySelector(`[data-fx="${c}:${s === 'k' ? 'l' : 'k'}"]`);
    o.value = s === 'k' ? (v / FXR[c]).toFixed(ZD.has(c) ? 0 : 2) : Math.round(v * FXR[c]);
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target,
    t = T();
  if (f.id === 'evF') {
    let s = $('#eS').value,
      en = $('#eE').value;
    if (en === '00:00') en = '23:59';
    if (tm(en) <= tm(s)) en = ft(Math.min(tm(s) + 30, 1439));
    const o = {
      title: $('#eT').value.trim(),
      d: $('#eD').value,
      s,
      e: en,
      cat: (f.querySelector('[name=cat]:checked') || {}).value || 'etc',
      loc: $('#eL').value.trim(),
      memo: $('#eM').value.trim()
    };
    if (S.ef?.sp) o.sp = S.ef.sp;
    const c = parseFloat(($('#eC')?.value || '').replace(/,/g, '')) || 0,
      cu = $('#eCur')?.value || 'KRW',
      id = S.ef?.id;
    const ov = t.ev.filter(
      x => x.id !== id && x.d === o.d && tm(x.s) < tm(o.e) && tm(x.e) > tm(o.s)
    );
    if (ov.length) {
      S.pend = { o, c, cu, id };
      return ovAsk(t, o, ov, id);
    }
    return saveEv(t, o, c, cu, id);
  }
  if (f.id === 'expF') {
    const a = parseFloat($('#eA').value.replace(/,/g, ''));
    if (!(a > 0)) return toast('금액을 숫자로 입력하세요');
    const solo = okM(t).length < 2;
    const sp = solo ? ['me'] : [...f.querySelectorAll('[name=sp]:checked')].map(x => x.value);
    if (!sp.length) return toast('나눌 사람을 한 명 이상 고르세요');
    t.exp.push({
      id: uid(),
      x: $('#eX').value.trim(),
      a,
      cur: $('#eCu').value,
      payer: solo ? 'me' : $('#eP').value,
      split: sp,
      cat: $('#eK').value,
      d: $('#eDt').value,
      pm: (S.pm = $('#ePm').value)
    });
    toast('내역을 추가했어요');
    return render();
  }
  if (f.id === 'jF') {
    const x = $('#jT').value.trim();
    if (!x && !S.jPic) return toast('내용이나 사진을 넣어 주세요');
    t.jr = t.jr || [];
    t.jr.push({
      id: uid(),
      d: $('#jD').value,
      at: Date.now(),
      tm: S.jNoT ? '' : $('#jTm').value,
      text: x,
      pic: S.jPic || ''
    });
    S.jPic = null;
    S.jTm = null;
    S.ks = 1;
    toast('기록했어요');
    return render();
  }
  if (f.id === 'fbF') {
    const g = id => $('#' + id).value;
    const b = {
      air: g('fAir').trim(),
      no: g('fNo').trim().toUpperCase(),
      od: g('fOD'),
      oa: g('fOA'),
      rd: g('fRD'),
      ra: g('fRA'),
      price: parseInt(g('fPr').replace(/[^0-9]/g, '')) || 0
    };
    if (!b.od && !b.rd) return toast('가는 편이나 오는 편 출발 시간을 골라 주세요');
    t.fbook = b;
    syncExp(t, 'flight', `항공권 ${b.air}`.trim(), b.price, '교통');
    autoEv(t);
    toast('항공편을 기록하고 일정표에 넣었어요');
    S.ks = 1;
    return render();
  }
  if (f.dataset.hbf !== undefined) {
    const i = f.dataset.hbf,
      fd = new FormData(f);
    const b = {
      name: fd.get('name').trim(),
      addr: isU(fd.get('addr')) ? '' : fd.get('addr').trim(),
      link: isU(fd.get('addr')) ? fd.get('addr').trim() : '',
      ci: $('#hci' + i).value || '15:00',
      co: $('#hco' + i).value || '11:00',
      price: parseInt(String(fd.get('price')).replace(/[^0-9]/g, '')) || 0
    };
    t.hbook = t.hbook || {};
    t.hbook[i] = b;
    syncExp(t, 'hotel' + i, `숙소 · ${b.name}`, b.price, '숙소');
    autoEv(t);
    toast('숙소를 기록하고 체크인·체크아웃을 일정표에 넣었어요');
    S.ks = 1;
    return render();
  }
  if (f.id === 'packF') {
    t.pack.push({ x: $('#pX').value.trim(), d: false });
    return render();
  }
  if (f.id === 'pcF') {
    const n = $('#pcN').value.trim();
    if (n) choose(S.pk.co, n);
    return;
  }
  if (f.id === 'invF') {
    const em = $('#iE').value.trim().toLowerCase();
    if (t.members.some(m => m.email === em)) return toast('이미 초대한 사람이에요');
    t.members.push({ id: 'm' + uid(), name: '', email: em, role: $('#iR').value, st: 'pending' });
    save();
    render();
    toast(
      window.TN_AUTH && S.user
        ? `${em} 초대를 만들었어요. 그 이메일로 로그인하면 초대가 보여요`
        : `${em}에 초대를 보냈어요 (시제품: 실제 메일은 가지 않아요)`
    );
    return invite();
  }
  if (f.id === 'invmF') {
    const m = t.members.find(x => x.id === f.dataset.mid),
      em = $('#imE').value.trim().toLowerCase();
    if (!m) return closeM();
    if (t.members.some(x => x !== m && x.email === em)) return toast('이미 초대한 이메일이에요');
    m.email = em;
    save();
    render();
    toast(`${m.name || em}님 초대를 만들었어요. 그 이메일로 로그인하면 초대가 보여요`);
    return invite();
  }
  if (f.id === 'newF') {
    const nf = S.nf;
    if (!nf.dest) return toast('첫 여행지를 골라 주세요');
    const s = nf.s,
      en = nf.e;
    const n = {
      id: 't' + Date.now(),
      title: $('#nT').value.trim(),
      start: s,
      end: en,
      status: 'plan',
      stops: [{ ...nf.dest, from: s, to: en }],
      members: [own()],
      access: 'restricted',
      lrole: 'viewer',
      fbook: {},
      hbook: {},
      cats: [],
      ev: [],
      exp: [],
      pack: [
        { x: '여권', d: false },
        { x: '충전기', d: false }
      ]
    };
    D.trips.unshift(n);
    S.view = 'trip';
    S.id = n.id;
    setSec('');
    S.nf = { t: '', dest: null, s: addD(TODAY, 30), e: addD(TODAY, 34) };
    toast('대시보드를 만들었어요. 오른쪽 위 ‘공유’로 친구를 초대하세요');
    return render();
  }
});
addEventListener('resize', () => {
  if (S.cp) placePop();
});
matchMedia('(max-width:820px)').addEventListener('change', m => {
  S.mob = m.matches;
  $('#app').classList.remove('mopen', 'closed');
});
const RT = document.documentElement;
function applyTheme() {
  const m = D.set?.theme || 'system';
  if (m === 'system') RT.removeAttribute('data-mode');
  else RT.setAttribute('data-mode', m);
}
applyTheme();
document.addEventListener('dblclick', e => {
  const sv = e.target.closest('#wsvg');
  if (!sv || !WORLD) return;
  e.preventDefault();
  clearTimeout(WCT);
  const p = wSvgPt(e);
  wZoomAt(p.x, p.y, 2.2);
});
document.addEventListener('pointerdown', e => {
  const sv = e.target.closest('#wsvg');
  if (!sv || !sv.classList.contains('zoomed') || e.button > 0) return;
  WP = {
    x: e.clientX,
    y: e.clientY,
    v: (WV || WB()).slice(),
    mv: false,
    sc: WV[2] / sv.clientWidth
  };
});
document.addEventListener('pointermove', e => {
  if (!WP) return;
  const dx = e.clientX - WP.x,
    dy = e.clientY - WP.y;
  if (!WP.mv && Math.hypot(dx, dy) > 6) {
    WP.mv = true;
    S.wpan = true;
    $('#wsvg')?.classList.add('panning');
  }
  if (WP.mv) {
    e.preventDefault();
    wSet(wClamp([WP.v[0] - dx * WP.sc, WP.v[1] - dy * WP.sc, WP.v[2], WP.v[3]]));
  }
});
document.addEventListener('pointerup', () => {
  if (!WP) return;
  $('#wsvg')?.classList.remove('panning');
  if (WP.mv)
    setTimeout(() => {
      S.wpan = false;
    }, 60);
  WP = null;
});
let TD = null;
document.addEventListener('pointerdown', e => {
  const tb = e.target.closest('#tabs');
  if (!tb || e.pointerType !== 'mouse' || e.button) return;
  TD = { tb, x: e.clientX, sl: tb.scrollLeft, mv: false };
});
document.addEventListener('pointermove', e => {
  if (!TD) return;
  const dx = e.clientX - TD.x;
  if (!TD.mv && Math.abs(dx) > 5) {
    TD.mv = true;
    TD.tb.classList.add('drag');
  }
  if (TD.mv) {
    TD.tb.scrollLeft = TD.sl - dx;
    e.preventDefault();
  }
});
document.addEventListener('pointerup', () => {
  if (!TD) return;
  if (TD.mv) {
    S.tabDrag = true;
    setTimeout(() => {
      S.tabDrag = false;
    }, 60);
  }
  TD.tb.classList.remove('drag');
  TD = null;
});
setInterval(() => {
  const t = T();
  if (
    S.sim ||
    S.view !== 'trip' ||
    !t ||
    t.status !== 'plan' ||
    TODAY < t.start ||
    TODAY > t.end ||
    $('#ov').classList.contains('on') ||
    S.cp ||
    DG ||
    document.activeElement !== document.body
  )
    return;
  S.ks = 1;
  render();
}, 60000);
document.addEventListener('pointermove', e => {
  if (!DG) return;
  if (DG.mode === 'rz') {
    e.preventDefault();
    return moveRz(e.clientY);
  }
  const dx = e.clientX - DG.x0,
    dy = e.clientY - DG.y0;
  if (!DG.on) {
    if (Math.hypot(dx, dy) > 6) {
      if (DG.touch) {
        clearTimeout(DG.timer);
        DG.el.classList.remove('lift-wait');
        DG = null;
        return;
      }
      startDrag();
    } else return;
  }
  e.preventDefault();
  moveDrag(e.clientX, e.clientY);
});
document.addEventListener('pointerup', () => {
  if (DG?.mode === 'rz') return endRz(true);
  endDrag(true);
});
document.addEventListener('pointercancel', () => {
  if (DG?.mode === 'rz') return endRz(false);
  endDrag(false);
});
document.addEventListener(
  'touchmove',
  e => {
    if (DG && DG.on) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener('contextmenu', e => {
  if (e.target.closest('.ev')) e.preventDefault();
});
if (!D.v4) {
  D.trips.forEach(t => {
    if (t.fbook?.od || t.hbook) autoEv(t);
  });
  D.v4 = 1;
}
render();
loadFX();
if (moved) toast(`날짜가 지난 여행 ${moved}개를 여행 돌아보기로 옮겼어요`);
