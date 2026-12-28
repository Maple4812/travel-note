/* 여행 노트 — 시작과 이벤트 연결
 * 클릭·입력·키보드 이벤트 연결, 테마, 처음 화면 그리기
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
addEventListener('popstate', e => {
  const st = e.state;
  if (!st || !st.tn) return;
  /* 창(모달)이나 날짜 선택이 열려 있으면 뒤로가기는 그것만 닫고 화면은 그대로 */
  if (QS.on || S.cp || $('#ov').classList.contains('on') || CH.open) {
    if (CH.open && !QS.on && !S.cp && !$('#ov').classList.contains('on')) chatToggle(false);
    qsClose();
    if (S.cp) closePop();
    if ($('#ov').classList.contains('on')) closeM();
    try {
      history.pushState(JSON.parse(NAV.k), '');
    } catch (e) {}
    return;
  }
  S.view = st.v;
  S.id = st.id || S.id;
  S.sec = st.sec || '';
  S.tts = null;
  S.focus = '';
  if (S.sec === 'sched') {
    const t = T(),
      n = t && nowInfo(t);
    if (t && n.d >= t.start && n.d <= t.end) {
      S.focus = n.d;
      S.vday = n.d;
    }
  }
  if (S.view === 'trip' && !D.trips.some(t => t.id === S.id)) {
    Object.assign(S, home());
    S.sec = '';
  }
  NAV.k = JSON.stringify(navSt());
  render();
});
ro.observe($('#view'));
// 클릭 처리: 누른 요소(b)와 data-속성(d), 지금 여행(t)을 구한 뒤,
// 각 파일에서 onClick으로 등록한 처리 함수를 번호 순서대로 불러요. NEXT가 아닌 값을 돌려주면 거기서 끝나요.
document.addEventListener('click', e => {
  if (S.cp && !e.target.closest('#pop')) {
    const tr = e.target.closest('[data-cal]'),
      k = S.cp.key;
    closePop();
    if (!tr || tr.dataset.cal === k) return;
  }
  const b = e.target.closest(
    '[data-trr],[data-trx],[data-cal],[data-cd],[data-cm],[data-cpa],[data-cpx],[data-whi],[data-tok],[data-thm],[data-wz],[data-cvmode],[data-cvpick],[data-tabsc],[data-wc],[data-wreset],[data-wgo],[data-wplan],[data-docv],[data-docdel],[data-docdel2],[data-evdur],[data-sv],[data-vday],[data-tmn],[data-tadd],[data-dj],[data-stp],[data-hswdel],[data-apset],[data-apfind],[data-apick],[data-fsel],[data-hbdel],[data-go],[data-act],[data-sec],[data-sort],[data-pf],[data-ph],[data-dx],[data-dp],[data-rate],[data-share],[data-copy],[data-unit],[data-calday],[data-slot],[data-ev],[data-hide],[data-pickfor],[data-pc],[data-pco],[data-ct],[data-accept],[data-bc],[data-xdone],[data-dpic],[data-rmstop],[data-spadd],[data-spc],[data-spcity],[data-spev],[data-fo],[data-foadd],[data-fodet],[data-popen],[data-rtpt],[data-lpick],[data-hlpick],[data-acpick],[data-jbig],[data-jform],[data-jord],[data-nfmode],[data-snmore],[data-jday],[data-jedit],[data-sbdone],[data-pcx],[data-pcg],[data-rtedit],[data-route],[data-fxc],[data-fxr],[data-pub],[data-jsort],[data-fav],[data-fold],[data-lay],[data-invm]'
  );
  if (!b) return;
  const d = b.dataset,
    t = T();
  for (const [, fn] of CLICKS) if (fn(e, b, d, t) !== NEXT) return;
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
    if (d.me === 'email' && S.user) return;
    D.me[d.me] = el.value;
    if (d.me === 'name' && S.user && window.TN_AUTH?.setName) {
      const v = el.value.trim();
      if (!v) {
        D.me.name = S.user.name || D.me.name;
        render();
        return toast('이름을 적어 주세요');
      }
      TN_AUTH.setName(v)
        .then(() => toast('이름을 저장했어요. 함께하는 사람들에게도 이 이름으로 보여요'))
        .catch(() => toast('이름을 저장하지 못했어요. 인터넷 연결을 확인해 주세요'));
      render();
      return;
    }
    render();
    return toast('저장했어요');
  }
  if (d.role) {
    const m = t.members.find(x => x.id === d.role);
    if (el.value === 'remove') {
      const n = t.exp.filter(x => x.payer === d.role || (x.split || []).includes(d.role)).length;
      if (
        n &&
        !confirm(
          `${mName(t, d.role)}님이 내거나 나눠 낸 경비가 ${n}건 있어요. 빼면 이 사람 몫은 정산에서 빠져요. 그래도 뺄까요?`
        )
      ) {
        render();
        return invite();
      }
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
    if (S.ef?.link) o.link = S.ef.link;
    if (S.efPick) o.link = pidLink(S.efPick.name, S.efPick.pid);
    else if (S.efPick === false && pidOf(o.link)) o.link = '';
    const c = ecVal(),
      cu = (c && c.cu) || 'KRW',
      id = S.ef?.id;
    if (c && (c.mode === 'each' || c.mode === 'paid') && !c.split.length)
      return toast('함께 낼 사람을 한 명 이상 고르세요');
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
    const md = solo ? 'mine' : (f.querySelector('[name=emode]:checked') || {}).value || 'split',
      payer = solo ? 'me' : $('#eP').value;
    let sp = [payer];
    if (md === 'split') {
      const o = [...f.querySelectorAll('[name=sp]:checked')]
        .map(x => x.value)
        .filter(id => id !== payer);
      if (!o.length) return toast('정산받을 사람을 한 명 이상 고르세요');
      sp = [payer, ...o];
    }
    t.exp.push({
      id: uid(),
      x: $('#eX').value.trim(),
      a,
      cur: $('#eCu').value,
      payer,
      split: sp,
      cat: $('#eK').value,
      d: $('#eDt').value,
      pm: (S.pm = $('#ePm').value)
    });
    toast('내역을 추가했어요');
    return render();
  }
  if (f.id === 'jF') {
    const x = $('#jT').value.trim(),
      lv = ($('#jL')?.value || '').trim(),
      jl = S.jLoc && S.jLoc.name === lv ? S.jLoc : null;
    if (!x && !S.jPic) return toast('내용이나 사진을 넣어 주세요');
    t.jr = t.jr || [];
    const nj = {
      d: $('#jD').value,
      tm: S.jNoT ? '' : $('#jTm').value,
      text: x,
      pic: S.jPic || '',
      loc: lv ? lv.slice(0, 120) : '',
      lk: jl && jl.pid ? pidLink(lv, jl.pid) : ''
    };
    const ej = S.jEdit && t.jr.find(j => j.id === S.jEdit);
    if (ej) {
      Object.assign(ej, nj);
      if (!nj.loc) delete ej.loc;
      if (!nj.lk) delete ej.lk;
    } else {
      if (!nj.loc) delete nj.loc;
      if (!nj.lk) delete nj.lk;
      t.jr.push({ id: uid(), at: Date.now(), ...nj });
    }
    const was = !!ej;
    Object.assign(S, {
      jPic: null,
      jTm: null,
      jText: '',
      jLoc: null,
      jEdit: null,
      jForm: was ? false : S.jForm,
      jNoT: false
    });
    S.ks = 1;
    toast(was ? '기록을 고쳤어요' : '기록했어요');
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
    evShowPre(t, 'f');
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
      pid: isU(fd.get('addr')) ? '' : String(fd.get('pid') || ''),
      ci: $('#hci' + i).value || '15:00',
      co: $('#hco' + i).value || '11:00',
      price: parseInt(String(fd.get('price')).replace(/[^0-9]/g, '')) || 0
    };
    t.hbook = t.hbook || {};
    t.hbook[i] = b;
    evShowPre(t, 'h:' + i + ':');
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
    if (nf.past && en >= TODAY) return toast('지난 여행은 오늘보다 앞선 날짜로 골라 주세요');
    const n = {
      id: 't' + Date.now(),
      title: $('#nT').value.trim(),
      start: s,
      end: en,
      status: nf.past ? 'done' : 'plan',
      ...(nf.past ? { rate: 0, pics: [], jr: [] } : {}),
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
    if (nf.past) n.pack = [];
    D.trips.unshift(n);
    S.view = 'trip';
    S.id = n.id;
    setSec(nf.past ? 'review' : '');
    S.nf = { t: '', dest: null, s: addD(TODAY, 30), e: addD(TODAY, 34) };
    toast(
      nf.past
        ? '지난 여행을 만들었어요. 사진과 이야기를 남겨 보세요'
        : '대시보드를 만들었어요. 오른쪽 위 ‘공유’로 친구를 초대하세요'
    );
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
  /* 휴대폰 상단 막대 색도 고른 모드에 맞춰요 (홈 화면 앱) */
  document.querySelectorAll('meta[name=theme-color]').forEach(x => {
    if (!x.dataset.media) x.dataset.media = x.getAttribute('media') || '';
    if (m === 'system') {
      x.content = x.dataset.media.includes('dark') ? '#0f141b' : '#ffffff';
      if (x.dataset.media) x.setAttribute('media', x.dataset.media);
    } else {
      x.content = m === 'dark' ? '#0f141b' : '#ffffff';
      x.removeAttribute('media');
    }
  });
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
  if (!sv || !WORLD || e.button > 0) return;
  const v = (WV || WB()).slice();
  WP = { x: e.clientX, y: e.clientY, v, mv: false, sc: v[2] / sv.clientWidth };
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

/* ---------- 클릭 처리 (시작과 이벤트 연결) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(12, function clickMain(e, b, d, t) {
  if (d.act === 'trash') return openTrash();
  if (d.trr) return trRestore(d.trr);
  if (d.trx) return trForget(d.trx, b);
  return NEXT;
});

onClick(16, function clickMain2(e, b, d, t) {
  if (d.act === 'gaps') {
    S.gapOn = !S.gapOn;
    try {
      localStorage.setItem('tripnote-gap', S.gapOn ? '1' : '');
    } catch (e) {}
    S.ks = 1;
    return render();
  }
  if (d.popen) {
    S.pOpen = S.pOpen || new Set();
    S.pOpen.has(d.popen) ? S.pOpen.delete(d.popen) : S.pOpen.add(d.popen);
    S.ks = 1;
    return render();
  }
  if (d.rtpt !== undefined) {
    rtFocus(+d.rtpt);
    return;
  }
  if (d.lpick !== undefined) {
    locPick(+d.lpick);
    return;
  }
  if (d.acpick !== undefined) {
    acPick(+d.acpick);
    return;
  }
  if (d.jbig) {
    jrBig(t, d.jbig);
    return;
  }
  if (d.jform !== undefined) {
    S.jForm = d.jform === '1';
    if (S.jForm && S.jDay) S.jD = S.jDay;
    S.ks = 1;
    render();
    if (S.jForm) setTimeout(() => $('#jT')?.focus(), 30);
    return;
  }
  if (d.jord) {
    D.set.jnew = d.jord === 'new';
    S.ks = 1;
    return render();
  }
  if (d.snmore !== undefined) {
    S.snMore = d.snmore === '1';
    S.ks = 1;
    return render();
  }
  if (d.pcx) {
    const q = (S.pk?.q || '').trim();
    if (!q) return;
    $('#pl').innerHTML = '<p class="empty" style="padding:10px">찾는 중…</p>';
    fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=ko&addressdetails=1&q=${enc(q)}`
    )
      .then(r => r.json())
      .then(L => {
        const G = (L || [])
          .filter(x => x.address && CO[(x.address.country_code || '').toUpperCase()])
          .map(x => ({
            co: x.address.country_code.toUpperCase(),
            n: (x.name || x.display_name.split(',')[0]).trim().slice(0, 40),
            lat: +x.lat,
            lon: +x.lon,
            sub: x.display_name
          }));
        S.pk.gres = G;
        $('#pl').innerHTML = G.length
          ? `<div class="pls">찾은 곳 · OpenStreetMap</div>` +
            G.map(
              (g, i) =>
                `<button class="pi" data-pcg="${i}"><b>${esc(g.n)}</b><span class="mut">${esc(CO[g.co].n)} · ${esc(g.sub.split(',').slice(1, 3).join(',').trim())}</span></button>`
            ).join('')
          : `<p class="empty" style="padding:10px">‘${esc(q)}’을(를) 찾지 못했어요. 나라를 먼저 고른 뒤 도시 이름을 직접 넣어 보세요.</p>`;
      })
      .catch(() => {
        $('#pl').innerHTML =
          '<p class="empty" style="padding:10px">지금은 찾을 수 없어요. 나라를 먼저 고른 뒤 도시 이름을 직접 넣어 보세요.</p>';
      });
    return;
  }
  if (d.pcg !== undefined) {
    const g = S.pk?.gres?.[+d.pcg];
    if (!g) return;
    const X = cityX(),
      k = g.co + '|' + g.n;
    if (!CO[g.co].cities.some(c => c.n === g.n)) {
      X[k] = { lat: g.lat, lon: g.lon };
      citySave();
      delete CC[k];
    }
    return choose(g.co, g.n);
  }
  if (d.sbdone !== undefined) {
    S.sbDone = d.sbdone === '1';
    try {
      localStorage.setItem('tripnote-sbdone', S.sbDone ? '1' : '');
    } catch (e) {}
    return side();
  }
  if (d.jday !== undefined) {
    S.jDay = d.jday;
    S.ks = 1;
    return render();
  }
  if (d.jedit) {
    const j = (t.jr || []).find(x => x.id === d.jedit);
    if (!j) return;
    Object.assign(S, {
      jEdit: j.id,
      jForm: true,
      jText: j.text || '',
      jD: j.d,
      jTm: j.tm || nowT(),
      jNoT: j.tm === '',
      jPic: j.pic || null,
      jLoc: j.loc ? { name: j.loc, ...(pidOf(j.lk) ? { pid: pidOf(j.lk) } : {}) } : null
    });
    S.ks = 1;
    render();
    setTimeout(() => {
      $('#jF')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('#jT')?.focus();
    }, 30);
    return;
  }
  if (d.act === 'jcancel') {
    Object.assign(S, {
      jEdit: null,
      jForm: false,
      jText: '',
      jPic: null,
      jLoc: null,
      jTm: null,
      jNoT: false
    });
    S.ks = 1;
    return render();
  }
  if (d.act === 'jpicx') {
    S.jPic = null;
    const p = $('#jPrev');
    if (p) p.innerHTML = '';
    return;
  }
  if (d.act === 'newpast') {
    S.view = 'new';
    S.nf = { t: '', dest: null, past: true, s: addD(TODAY, -30), e: addD(TODAY, -27) };
    return render();
  }
  if (d.nfmode) {
    const past = d.nfmode === 'past';
    if (!!S.nf.past !== past) {
      S.nf.t = $('#nT')?.value || S.nf.t;
      S.nf.past = past;
      if (past && S.nf.e >= TODAY) {
        S.nf.s = addD(TODAY, -30);
        S.nf.e = addD(TODAY, -27);
      }
      if (!past && S.nf.s < TODAY) {
        S.nf.s = addD(TODAY, 30);
        S.nf.e = addD(TODAY, 34);
      }
    }
    return render();
  }
  if (d.hlpick !== undefined) {
    hlPick(b.closest('form'), +d.hlpick);
    return;
  }
  if (d.act === 'locclear') {
    S.efPick = false;
    $('#eLp').innerHTML = '';
    $('#eL')?.focus();
    return;
  }
  if (d.rtedit) {
    const ev = t.ev.find(x => x.id === d.rtedit);
    if (ev) {
      evForm(ev, false);
      setTimeout(() => {
        $('#eL')?.focus();
        $('#eL')?.scrollIntoView({ block: 'center' });
      }, 120);
    }
    return;
  }
  return NEXT;
});

onClick(79, function clickMain3(e, b, d, t) {
  if (d.act === 'delacct')
    return modal(
      `<h3>계정을 삭제할까요?</h3><p class="mut">내 계정과 내가 만든 여행(일정·경비·기록·사진·채팅)이 모두 지워지고 되돌릴 수 없어요. 친구가 만든 여행에서는 빠지고, 그 여행에 내가 쓴 채팅·기록은 이름 없이 남아요.</p><label style="margin-top:12px">확인을 위해 ‘삭제’라고 입력해 주세요<input id="delAc" autocomplete="off" placeholder="삭제" oninput="document.getElementById('delAcGo').disabled=this.value.trim()!=='삭제'"></label><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" id="delAcGo" data-act="delacgo" style="background:var(--red);border-color:var(--red)" disabled>계정 삭제</button></div>`
    );
  if (d.act === 'delacgo') {
    if ($('#delAc')?.value.trim() !== '삭제') return;
    b.disabled = true;
    b.textContent = '지우는 중…';
    (async () => {
      try {
        await TN_SYNC.deleteAccount();
        D.trips = [];
        D.me = { ...ME };
        closeM();
        location.replace(location.pathname);
      } catch (e) {
        b.disabled = false;
        b.textContent = '계정 삭제';
        toast(e.message || '계정을 삭제하지 못했어요');
      }
    })();
    return;
  }
  return NEXT;
});

onClick(94, function clickMain4(e, b, d, t) {
  if (d.fodet !== undefined) {
    if (e.target.closest('a,button')) return;
    const p = S.foList && S.foList[+d.fodet];
    if (p) foodDetail(p, +d.fodet);
    return;
  }
  if (d.foadd !== undefined) {
    const p = S.foList && S.foList[+d.foadd];
    if (!p) return;
    const day =
      S.focus && S.focus >= t.start && S.focus <= t.end ? S.focus : span(t.start, t.end)[0];
    const m = freeAt(t, day, 60);
    return evForm(
      {
        d: day,
        s: ft(Math.max(m, 720)),
        e: ft(Math.max(m, 720) + 60),
        cat: 'food',
        title: p.name,
        loc: p.name,
        link: p.url || ''
      },
      true
    );
  }
  if (d.act === 'foodre') {
    for (const k in FOODC) if (FOODC[k].st === 'err') delete FOODC[k];
    S.ks = 1;
    return render();
  }
  return NEXT;
});
