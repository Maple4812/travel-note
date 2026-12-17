/* 여행 노트 — 서버 저장 (1단계: 여행 기본 정보와 도시)
 *
 * 저장하는 것: 여행 기본 정보 · 도시 (1단계), 일정 · 일정 분류 (2단계)
 *
 * 무엇을 하나요?
 *  - 로그인하면 내 계정의 여행 목록을 Supabase에서 불러와 이 기기의 데이터와 합쳐요.
 *  - 여행을 만들거나 고치면 1초쯤 뒤에 바뀐 여행만 서버에 저장해요.
 *  - 이 기기에만 있던 여행은 처음 로그인할 때 "계정에 올릴까요?" 하고 물어봐요.
 *  - 저장 상태(저장 중 / 저장됨 / 실패)를 위쪽 막대에 작게 보여 줘요.
 *
 * 아직 이 기기에만 저장되는 것: 경비, 준비물, 기록, 사진, 멤버 (다음 단계에서 옮겨요)
 * 항공권·숙소 기록으로 자동으로 생기는 일정은 저장하지 않고, 각 기기에서 다시 만들어요.
 *
 * 앱(app.js)과 주고받는 것
 *  - window.TN_APP.data()      : 앱의 전체 데이터(D)
 *  - window.TN_APP.commit(fn)  : 데이터를 고치고 화면 다시 그리기
 *  - window.TN_onSave(D)       : 앱이 저장할 때마다 불러 줘요 → 여기서 서버 저장 예약
 *  - window.TN_AUTH            : auth.js가 만든 로그인 정보와 Supabase 연결
 *
 * 이 기기의 여행 id(예: t1734…)는 그대로 두고, 서버 id(uuid)는 trip.sid에 따로 적어요.
 * 그래서 이 기기에 저장된 여행 문서(IndexedDB) 같은 것과의 연결이 깨지지 않아요.
 */
(function () {
  const META_KEY = 'tripnote-sync-v1';          // 마지막으로 서버와 맞춘 상태
  const DELAY = 900;                             // 고친 뒤 이만큼 기다렸다가 저장 (ms)
  const SAMPLE = new Set(['jp26', 'bk25', 'eu24']); // 처음 열면 들어 있는 예시 여행 (기본으로 올리지 않아요)

  let uid = null;          // 로그인한 사용자 id
  let timer = null;
  let running = false;     // 저장/불러오기 진행 중
  let again = false;       // 진행 중에 또 바뀌면 끝난 뒤 한 번 더
  let asked = false;       // 이번 로그인에서 '올릴까요?'를 이미 물었는지
  let lastErr = null;
  let pulled = false;      // 이번 로그인에서 서버 불러오기에 성공했는지

  const sb = () => window.TN_AUTH && window.TN_AUTH.client;
  const app = () => window.TN_APP;

  // ---------- 마지막으로 맞춘 상태 기록 (사용자별) ----------
  function loadMeta() { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; } }
  function saveMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} }
  function known() {
    const m = loadMeta();
    m[uid] = m[uid] || {};              // 여행:  { 여행 sid: hash }
    m[uid + ':ev'] = m[uid + ':ev'] || {};   // 일정:  { 일정 sid: [여행 sid, hash] }
    m[uid + ':cat'] = m[uid + ':cat'] || {}; // 분류:  { 여행 sid: hash }
    return m;
  }
  const newId = () => (crypto.randomUUID ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

  // ---------- 앱 데이터 ↔ 데이터베이스 행 ----------
  const COVER = { auto: 'auto', custom: 'pick', none: 'default' };
  const COVER_BACK = { auto: 'auto', pick: 'custom', default: 'none' };

  function tripRow(t) {
    return {
      title: (t.title || '이름 없는 여행').slice(0, 100),
      start_date: t.start,
      end_date: t.end,
      status: t.status === 'done' ? 'done' : 'plan',
      keep_planning: !!t.keep,
      general_access: t.access === 'link' ? 'link' : 'restricted',
      link_role: t.lrole === 'editor' ? 'editor' : 'viewer',
      budget_per_person: Math.max(0, Math.round(+t.bud || 0)),
      rating: t.rate ? Math.max(0, Math.min(5, +t.rate)) : null,
      memo: t.memo || '',
      cover_mode: COVER[t.coverMode] || 'auto',
      flight_prefs: t.fp || {},
      flight_booking: t.fbook || {},
      hotel_prefs: t.hp || {},
      hotel_booking: t.hbook || {},
      hotel_switch: t.hsw || {}
    };
  }
  function stopRows(t, sid) {
    return (t.stops || []).map((s, i) => ({
      trip_id: sid, position: i, country_code: s.co, city: s.c, date_from: s.from, date_to: s.to
    }));
  }
  const hashOf = t => JSON.stringify([tripRow(t), stopRows(t, '')]);

  // 일정: 직접 만든 것만 (auto 일정은 항공권·숙소 기록에서 다시 생겨요)
  const manual = t => (t.ev || []).filter(e => !e.auto);
  const hm = v => String(v || '00:00').slice(0, 5);
  function eventRow(e) {
    const s = hm(e.s);
    let en = hm(e.e);
    if (en <= s) en = s < '23:59' ? '23:59' : s;   // 끝이 시작보다 앞서면 자정까지로
    return {
      day: e.d, start_time: s, end_time: en,
      title: String(e.title || '제목 없는 일정').slice(0, 200),
      category: e.cat || 'etc', location: e.loc || '', arrival_location: e.loc2 || null,
      memo: e.memo || '', link: e.link || null, spot_key: e.sp || null, is_auto: false
    };
  }
  const evHash = e => JSON.stringify(eventRow(e));
  function applyEvent(e, r) {
    Object.assign(e, {
      sid: r.id, d: r.day, s: hm(r.start_time), e: hm(r.end_time), title: r.title, cat: r.category,
      loc: r.location || '', memo: r.memo || ''
    });
    if (r.arrival_location) e.loc2 = r.arrival_location; else delete e.loc2;
    if (r.link) e.link = r.link; else delete e.link;
    if (r.spot_key) e.sp = r.spot_key; else delete e.sp;
    return e;
  }
  const localId = () => Math.random().toString(36).slice(2, 9);
  const catRows = (t, sid) => (t.cats || []).map(c => ({ trip_id: sid, key: c.k, name: c.n, color: c.c || '#16808f' }));
  const catHash = t => JSON.stringify(catRows(t, ''));

  // 서버 행 → 앱 여행 (이 기기에만 있는 일정·경비 등은 그대로 둬요)
  function applyRow(t, r) {
    Object.assign(t, {
      sid: r.id, acct: uid,
      title: r.title, start: r.start_date, end: r.end_date, status: r.status,
      keep: r.keep_planning, access: r.general_access, lrole: r.link_role,
      bud: r.budget_per_person, rate: r.rating || 0, memo: r.memo,
      coverMode: COVER_BACK[r.cover_mode] || 'auto',
      fp: isEmpty(r.flight_prefs) ? undefined : r.flight_prefs,
      fbook: r.flight_booking || {}, hp: isEmpty(r.hotel_prefs) ? undefined : r.hotel_prefs,
      hbook: r.hotel_booking || {}, hsw: r.hotel_switch || {},
      stops: (r.trip_stops || []).slice().sort((a, b) => a.position - b.position)
        .map(s => ({ co: s.country_code, c: s.city, from: s.date_from, to: s.date_to }))
    });
    if (!t.fp) delete t.fp;
    if (!t.hp) delete t.hp;
    return t;
  }
  const isEmpty = o => !o || (typeof o === 'object' && !Object.keys(o).length);

  function blankTrip(r, me) {
    return applyRow({
      id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      members: [{ id: 'me', name: me.name || '나', email: me.email || '', role: 'owner', st: 'ok' }],
      cats: [], ev: [], exp: [], pack: [], jr: [], pics: [], access: 'restricted', lrole: 'viewer'
    }, r);
  }

  // ---------- 상태 표시 ----------
  function status(kind, text) {
    const el = document.getElementById('syncst');
    if (!el) return;
    if (!kind) { el.hidden = true; return; }
    el.hidden = false;
    el.className = 'syncst ' + kind;
    el.innerHTML = '<i></i>' + text;
    el.title = kind === 'err' ? (lastErr || '') + ' · 눌러서 다시 시도' : '';
    el.onclick = kind === 'err' ? () => { app().toast('저장 실패: ' + (lastErr || '알 수 없는 오류') + ' · 다시 시도할게요'); full(); } : null;
  }

  // ---------- 서버에서 불러와 합치기 ----------
  async function pull() {
    const { data, error } = await sb().from('trips').select('*, trip_stops(*), events(*), event_categories(*)').order('start_date');
    if (error) throw error;
    const m = known(), k = m[uid], ke = m[uid + ':ev'], kc = m[uid + ':cat'];
    const serverIds = new Set(data.map(r => r.id));
    app().commit(D => {
      const me = D.me || {};
      for (const r of data) {
        let t = D.trips.find(x => x.sid === r.id);
        if (!t) { t = blankTrip(r, me); D.trips.push(t); k[r.id] = hashOf(t); continue; }
        // 이 기기에서 고친 게 없으면(마지막으로 맞춘 상태 그대로면) 서버 내용을 받아요.
        // 고친 게 있으면 이 기기 쪽을 그대로 두고, 곧 서버에 올려요.
        const untouched = k[r.id] === undefined || k[r.id] === hashOf(t);
        if (untouched) { applyRow(t, r); k[r.id] = hashOf(t); }
        t.acct = uid;
      }
      // 일정 · 분류 합치기
      for (const r of data) {
        const t = D.trips.find(x => x.sid === r.id);
        if (t) mergeEvents(t, r, ke, kc);
      }
      // 다른 기기에서 지운 여행: 이 기기에서 고친 게 없으면 지우고, 고친 게 있으면 새 여행으로 다시 올려요
      D.trips = D.trips.filter(t => {
        if (t.acct !== uid || !t.sid || serverIds.has(t.sid)) return true;
        const untouched = k[t.sid] === hashOf(t);
        forgetTrip(m, t.sid);
        if (untouched) return false;
        delete t.sid;
        manual(t).forEach(e => delete e.sid);   // 일정도 새로 올려요
        return true;
      });
    });
    saveMeta(m);
  }

  function mergeEvents(t, r, ke, kc) {
    t.ev = t.ev || [];
    const srv = r.events || [], ids = new Set(srv.map(x => x.id));
    for (const x of srv) {
      const e = t.ev.find(y => y.sid === x.id);
      if (!e) { t.ev.push(applyEvent({ id: localId() }, x)); ke[x.id] = [r.id, evHash(t.ev[t.ev.length - 1])]; continue; }
      const prev = ke[x.id];
      if (!prev || prev[1] === evHash(e)) { applyEvent(e, x); ke[x.id] = [r.id, evHash(e)]; }   // 이 기기에서 안 고쳤으면 서버 것으로
    }
    // 다른 기기에서 지운 일정: 이 기기에서 안 고쳤으면 지우고, 고쳤으면 새로 올려요
    t.ev = t.ev.filter(e => {
      if (e.auto || !e.sid || ids.has(e.sid)) return true;
      const prev = ke[e.sid];
      delete ke[e.sid];
      if (prev && prev[1] === evHash(e)) return false;
      delete e.sid;
      return true;
    });
    // 일정 분류
    const sc = (r.event_categories || []).map(c => ({ k: c.key, n: c.name, c: c.color }));
    if (kc[r.id] === undefined || kc[r.id] === catHash(t)) { t.cats = sc; kc[r.id] = catHash(t); }
  }

  function forgetTrip(m, sid) {
    delete m[uid][sid];
    delete m[uid + ':cat'][sid];
    const ke = m[uid + ':ev'];
    for (const id of Object.keys(ke)) if (ke[id][0] === sid) delete ke[id];
  }

  async function pushEvents(t, m) {
    const ke = m[uid + ':ev'], kc = m[uid + ':cat'];
    const list = manual(t);
    // 새 일정·고친 일정을 한 번에 (서버 id는 기기에서 미리 만들어 붙여요)
    const up = [];
    for (const e of list) {
      if (!e.sid) e.sid = newId();
      const h = evHash(e), prev = ke[e.sid];
      if (!prev || prev[1] !== h) up.push({ id: e.sid, trip_id: t.sid, ...eventRow(e) });
    }
    if (up.length) {
      for (let i = 0; i < up.length; i += 200) {
        const r = await sb().from('events').upsert(up.slice(i, i + 200));
        if (r.error) throw r.error;
      }
      for (const e of list) ke[e.sid] = [t.sid, evHash(e)];
      saveMeta(m);
    }
    // 이 기기에서 지운 일정
    const alive = new Set(list.map(e => e.sid));
    const gone = Object.keys(ke).filter(id => ke[id][0] === t.sid && !alive.has(id));
    if (gone.length) {
      const r = await sb().from('events').delete().in('id', gone);
      if (r.error) throw r.error;
      gone.forEach(id => delete ke[id]);
      saveMeta(m);
    }
    // 일정 분류: 바뀌었으면 통째로 바꿔요 (몇 개 안 돼요)
    const ch = catHash(t);
    if (kc[t.sid] !== ch) {
      const del = await sb().from('event_categories').delete().eq('trip_id', t.sid);
      if (del.error) throw del.error;
      const rows = catRows(t, t.sid);
      if (rows.length) { const ins = await sb().from('event_categories').insert(rows); if (ins.error) throw ins.error; }
      kc[t.sid] = ch;
      saveMeta(m);
    }
  }

  // ---------- 바뀐 것만 서버에 저장 ----------
  async function push() {
    const D = app().data(), m = known(), k = m[uid];
    const mine = D.trips.filter(t => t.acct === uid);
    // 0) 여행을 복사해서 서버 id까지 같이 복사된 경우: 두 번째부터는 새 여행·새 일정으로 올려요
    const seenT = new Set(), seenE = new Set();
    for (const t of mine) {
      if (t.sid && seenT.has(t.sid)) { delete t.sid; manual(t).forEach(e => delete e.sid); }
      if (t.sid) seenT.add(t.sid);
      for (const e of manual(t)) { if (e.sid && seenE.has(e.sid)) delete e.sid; if (e.sid) seenE.add(e.sid); }
    }
    // 1) 새 여행 · 고친 여행
    for (const t of mine) {
      const h = hashOf(t);
      if (t.sid && k[t.sid] === h) { await pushEvents(t, m); continue; }
      if (!t.sid) {
        manual(t).forEach(e => delete e.sid);
        const { data, error } = await sb().from('trips').insert({ ...tripRow(t), owner_id: uid }).select('id').single();
        if (error) throw error;
        t.sid = data.id;
        const st = await sb().from('trip_stops').insert(stopRows(t, t.sid));
        if (st.error) throw st.error;
      } else {
        const up = await sb().from('trips').update(tripRow(t)).eq('id', t.sid).select('id');
        if (up.error) throw up.error;
        if (!up.data || !up.data.length) {
          // 서버에서 이미 지워졌거나 권한이 없어요 → 새 여행으로 다시 올려요
          forgetTrip(m, t.sid); delete t.sid;
          manual(t).forEach(e => delete e.sid);
          const { data, error } = await sb().from('trips').insert({ ...tripRow(t), owner_id: uid }).select('id').single();
          if (error) throw error;
          t.sid = data.id;
          const st = await sb().from('trip_stops').insert(stopRows(t, t.sid));
          if (st.error) throw st.error;
          k[t.sid] = h; saveMeta(m);
          await pushEvents(t, m);
          continue;
        }
        const prev = k[t.sid] ? JSON.parse(k[t.sid])[1] : null;
        if (!prev || JSON.stringify(prev) !== JSON.stringify(stopRows(t, ''))) {
          const del = await sb().from('trip_stops').delete().eq('trip_id', t.sid);
          if (del.error) throw del.error;
          const ins = await sb().from('trip_stops').insert(stopRows(t, t.sid));
          if (ins.error) throw ins.error;
        }
      }
      k[t.sid] = h;
      saveMeta(m);
      await pushEvents(t, m);
    }
    // 2) 이 기기에서 지운 여행
    const alive = new Set(mine.map(t => t.sid).filter(Boolean));
    for (const sid of Object.keys(k)) {
      if (alive.has(sid)) continue;
      const del = await sb().from('trips').delete().eq('id', sid).select('id');
      if (del.error) throw del.error;
      if (!del.data || !del.data.length) {
        // 내가 만든 여행이 아니면 지울 수 없으니, 대신 그 여행에서 나가요
        const out = await sb().from('trip_members').delete().eq('trip_id', sid).eq('user_id', uid);
        if (out.error) throw out.error;
      }
      forgetTrip(m, sid);
      saveMeta(m);
    }
    // 새로 받은 서버 id(sid)를 이 기기 데이터에도 남겨요
    try { localStorage.setItem('tripnote-v4', JSON.stringify(D)); } catch (e) {}
  }

  // ---------- 실행 순서 관리 ----------
  function schedule(ms) {
    if (!uid) return;
    clearTimeout(timer);
    timer = setTimeout(run, ms == null ? DELAY : ms);
  }
  async function run(withPull) {
    if (!uid || !sb() || !app()) return false;
    if (running) { again = true; return false; }
    running = true; again = false;
    status('busy', '저장 중…');
    try {
      if (withPull) { await pull(); pulled = true; }
      if (!pulled) throw new Error(lastErr || '아직 서버에서 여행을 불러오지 못했어요');
      await push();
      lastErr = null;
      status('ok', '저장됨');
      return true;
    } catch (e) {
      lastErr = (e && (e.message || e.error_description)) || String(e);
      console.warn('[여행 노트] 서버 저장 실패:', e);
      status('err', navigator.onLine === false ? '오프라인 · 이 기기에 저장됨' : '저장 실패 · 다시 시도');
      return false;
    } finally {
      running = false;
      if (again) schedule();
    }
  }

  // 서버에서 불러오기 → (처음이면) 올릴지 묻기 → 저장
  function full() {
    return run(true).then(ok => ok ? askUpload().then(() => schedule(0)) : null);
  }

  // ---------- 이 기기에만 있는 여행 올리기 ----------
  function askUpload(force) {
    const D = app().data();
    const cand = D.trips.filter(t => !t.acct && (force || !t.localOnly));
    if (asked && !force) return Promise.resolve();
    asked = true;   // 물어볼 게 없어도 '물어봄'으로 쳐야, 이후 새로 만든 여행이 자동으로 올라가요
    if (!cand.length) { if (force) app().toast('이 기기의 여행이 모두 계정에 저장돼 있어요'); return Promise.resolve(); }
    const A = app(), esc = A.esc;
    return new Promise(resolve => {
      A.modal(`<h3>이 기기의 여행을 계정에 올릴까요?</h3>
        <p class="mut" style="font-size:14.5px">올린 여행은 다른 기기에서 로그인해도 보여요. 지금은 여행 날짜·도시와 일정표가 올라가고, 경비·준비물·기록은 이 기기에 그대로 남아요.</p>
        <div class="uplist">${cand.map(t => { const ex = SAMPLE.has(t.id); return `<label><input type="checkbox" name="upl" value="${esc(t.id)}" ${ex ? '' : 'checked'}><span>${esc(t.title)}${ex ? ' <span class="chip">예시</span>' : ''}</span><small>${esc(t.start)} – ${esc(t.end)}</small></label>`; }).join('')}</div>
        <p class="note">예시 여행은 기본으로 체크를 꺼 두었어요. 체크를 끈 여행은 이 기기에만 남고, 나중에 <b>설정 → 데이터 → 계정에 올리기</b>에서 언제든 올릴 수 있어요.</p>
        <div class="mf"><button class="btn" id="uplNo">이 기기에만 두기</button><button class="btn ac" id="uplYes">선택한 여행 올리기</button></div>`);
      const done = pick => {
        app().commit(D2 => {
          D2.trips.forEach(t => {
            if (t.acct || !cand.includes(t)) return;
            if (pick.has(t.id)) { t.acct = uid; delete t.localOnly; } else t.localOnly = true;
          });
        });
        A.close();
        if (pick.size) A.toast(`여행 ${pick.size}개를 계정에 올리고 있어요`);
        resolve();
      };
      document.getElementById('uplYes').onclick = () => done(new Set([...document.querySelectorAll('input[name=upl]:checked')].map(x => x.value)));
      document.getElementById('uplNo').onclick = () => done(new Set());
    });
  }

  // 설정 화면의 '계정에 올리기' 버튼에서 불러요
  window.TN_SYNC = {
    askAgain() { if (!uid) return; askUpload(true).then(() => schedule(0)); }
  };

  // ---------- 앱과 연결 ----------
  window.TN_onSave = function (D) {
    if (!uid) return;
    // 로그인한 상태에서 새로 만든 여행은 자동으로 내 계정 여행이 돼요
    D.trips.forEach(t => { if (!t.acct && !t.localOnly && asked) t.acct = uid; });
    schedule();
  };

  function onUser(user) {
    const next = user ? user.id : null;
    if (next === uid) return;
    uid = next;
    asked = false;
    pulled = false;
    if (!uid) { status(null); return; }
    status('busy', '불러오는 중…');
    full();
  }

  // auth.js보다 먼저 또는 나중에 불려도 동작하도록
  function hook() {
    const A = window.TN_AUTH;
    if (!A || !app()) return false;
    const orig = window.TN_onAuth;
    window.TN_onAuth = function (u) { if (orig) orig(u); onUser(u); };
    if (A.ready) onUser(A.user);
    return true;
  }
  if (!hook()) { document.addEventListener('DOMContentLoaded', hook, { once: true }); }

  window.addEventListener('online', () => { if (uid) full(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && uid && !running) full();
  });
})();
