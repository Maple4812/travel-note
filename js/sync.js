/* 여행 노트 — 서버 저장 (1단계: 여행 기본 정보와 도시)
 *
 * 저장하는 것: 여행 기본 정보 · 도시 (1단계), 일정 · 일정 분류 (2단계), 멤버 · 경비 · N빵 (3단계),
 *             준비물 · 여행 기록 · 사진 · 대표 사진 (4단계)
 *
 * 무엇을 하나요?
 *  - 로그인하면 내 계정의 여행 목록을 Supabase에서 불러와 이 기기의 데이터와 합쳐요.
 *  - 여행을 만들거나 고치면 1초쯤 뒤에 바뀐 여행만 서버에 저장해요.
 *  - 이 기기에만 있던 여행은 처음 로그인할 때 "계정에 올릴까요?" 하고 물어봐요.
 *  - 저장 상태(저장 중 / 저장됨 / 실패)를 위쪽 막대에 작게 보여 줘요.
 *
 * 이 기기에만 두는 것: 여행 문서(여권 사본 등). 민감한 파일이라 일부러 서버에 올리지 않아요.
 * 사진은 Supabase Storage의 'trip-photos' 버킷에 "여행 서버 id/사진이름.jpg"로 올리고,
 * 표에는 사진이름만 적어요. 사진이름은 사진 내용으로 만들어서 같은 사진은 한 번만 올라가요.
 * 멤버: 이름만 있는 동행(경비 나누기용)과, 초대를 수락하고 로그인해서 함께 쓰는 친구가 있어요.
 *   - 받은 초대는 로그인할 때 창으로 보여 주고(수락/거절), 공유 링크(?join=…)로도 들어올 수 있어요.
 *   - 뷰어로 공유받은 여행은 서버에 저장하지 않고, 불러올 때 서버 내용으로 되돌려요.
 * 실시간: Supabase Realtime으로 여행 관련 표의 변경 알림을 받으면 바로 다시 불러와요.
 *   (입력 중이거나 끄는 중이면 잠깐 미뤄요. 화면이 다시 그려지며 입력이 끊기지 않게)
 * 항공권·숙소 기록으로 자동으로 생기는 일정은 저장하지 않고, 각 기기에서 다시 만들어요.
 *
 * 앱(js/app)과 주고받는 것
 *  - window.TN_APP.data()      : 앱의 전체 데이터(D)
 *  - window.TN_APP.commit(fn)  : 데이터를 고치고 화면 다시 그리기
 *  - window.TN_onSave(D)       : 앱이 저장할 때마다 불러 줘요 → 여기서 서버 저장 예약
 *  - window.TN_AUTH            : auth.js가 만든 로그인 정보와 Supabase 연결
 *
 * 이 기기의 여행 id(예: t1734…)는 그대로 두고, 서버 id(uuid)는 trip.sid에 따로 적어요.
 * 그래서 이 기기에 저장된 여행 문서(IndexedDB) 같은 것과의 연결이 깨지지 않아요.
 */
(function () {
  const META_KEY = 'tripnote-sync-v1'; // 마지막으로 서버와 맞춘 상태
  const DELAY = 150; // 일정 추가·드래그처럼 한 번에 끝나는 동작은 거의 바로 저장 (ms)
  const TYPING_DELAY = 900; // 글자를 치는 중이면 모아서 저장 (ms)
  const RT_DELAY = 100; // 실시간 알림이 몰려올 때 묶는 시간 (ms)
  const SAMPLE = new Set(['jp26', 'bk25', 'eu24']); // 처음 열면 들어 있는 예시 여행 (기본으로 올리지 않아요)

  let uid = null; // 로그인한 사용자 id
  let timer = null;
  let running = false; // 저장/불러오기 진행 중
  let again = false; // 진행 중에 또 바뀌면 끝난 뒤 한 번 더
  let asked = false; // 이번 로그인에서 '올릴까요?'를 이미 물었는지
  let pendingAsk = new Set(); // 지금 '올릴까요?' 창에 떠 있는 여행 (고르기 전에는 올리지 않아요)
  let lastErr = null;
  let stopped = false; // 로그아웃 중: 저장·실시간을 멈춰요
  let pulled = false; // 이번 로그인에서 서버 불러오기에 성공했는지
  // 탭 여러 개: 서버와 주고받는 건 '대표 탭' 하나만 해요. 다른 탭은 대표 탭이 저장한 데이터를 받아 보여 주기만 해요.
  // (탭마다 서버와 따로 맞추면 같은 기록(META)을 나눠 쓰다가 서로의 변경을 '내가 고친 것'으로 착각해 끝없이 다시 저장했어요)
  let leader = !(navigator.locks && navigator.locks.request);
  let paused = false; // 같은 저장이 계속 반복되면 멈춰요 (안전장치)
  let hold = 0; // 휴지통에서 되돌리는 동안 저장을 잠깐 멈춰요
  let loopHits = [];

  const sb = () => window.TN_AUTH && window.TN_AUTH.client;
  const app = () => window.TN_APP;

  // ---------- 마지막으로 맞춘 상태 기록 (사용자별) ----------
  function loadMeta() {
    try {
      return JSON.parse(localStorage.getItem(META_KEY)) || {};
    } catch (e) {
      return {};
    }
  }
  function saveMeta(m) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(m));
    } catch (e) {}
  }
  function known() {
    const m = loadMeta();
    m[uid] = m[uid] || {}; // 여행:  { 여행 sid: hash }
    m[uid + ':ev'] = m[uid + ':ev'] || {}; // 일정:  { 일정 sid: [여행 sid, hash] }
    m[uid + ':cat'] = m[uid + ':cat'] || {}; // 분류:  { 여행 sid: hash }
    m[uid + ':mem'] = m[uid + ':mem'] || {}; // 멤버:  { 멤버 sid: [여행 sid, hash] }
    m[uid + ':exp'] = m[uid + ':exp'] || {}; // 경비:  { 경비 sid: [여행 sid, hash] }
    m[uid + ':jr'] = m[uid + ':jr'] || {}; // 기록:  { 기록 sid: [여행 sid, hash] }
    m[uid + ':pk'] = m[uid + ':pk'] || {}; // 준비물: { 여행 sid: hash }
    m[uid + ':pic'] = m[uid + ':pic'] || {}; // 사진 목록: { 여행 sid: hash }
    m[uid + ':ph'] = m[uid + ':ph'] || {}; // 서버에 있는 사진 파일: { 여행 sid: [사진이름…] }
    m[uid + ':msg'] = m[uid + ':msg'] || {}; // 채팅·노트: { 메시지 sid: [여행 sid] }
    return m;
  }
  // ---------- 사진 ----------
  const BUCKET = 'trip-photos';
  const isPic = v => typeof v === 'string' && v.startsWith('data:image/');
  function chash(str) {
    // 빠른 64비트 해시 (사진 내용 → 이름)
    let h1 = 0xdeadbeef,
      h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const picMime = v => (v.match(/^data:([^;,]+)/) || [])[1] || 'image/jpeg';
  const picName = v =>
    isPic(v) ? `${chash(v)}-${v.length.toString(36)}.${EXT[picMime(v)] || 'jpg'}` : null;
  // 이 여행에서 쓰는 사진 전부 { 사진이름: dataURL }
  function tripPics(t) {
    const o = {};
    [...(t.pics || []), ...(t.jr || []).map(j => j.pic), t.coverPic].forEach(v => {
      const n = picName(v);
      if (n) o[n] = v;
    });
    return o;
  }
  let PICS = {}; // 불러오는 동안 쓰는 { 사진이름: dataURL }

  const newId = () =>
    crypto.randomUUID
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
          const r = (Math.random() * 16) | 0;
          return (c === 'x' ? r : (r & 3) | 8).toString(16);
        });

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
      cover_path: t.coverMode === 'custom' ? picName(t.coverPic) : null,
      flight_prefs: t.fp || {},
      flight_booking: t.fbook || {},
      hotel_prefs: t.hp || {},
      hotel_booking: t.hbook || {},
      hotel_switch: t.hsw || {}
    };
  }
  // 여행지(도시) 목록. 자리 표시용 빈 도시(_ph: 서버에 도시가 없을 때 앱이 임시로 넣은 것)는 올리지 않아요
  function stopRows(t, sid) {
    return (t.stops || []).filter(s => !s._ph && s.c).map((s, i) => ({
      trip_id: sid,
      position: i,
      country_code: s.co,
      city: s.c,
      date_from: s.from,
      date_to: s.to
    }));
  }
  const hashOf = t => JSON.stringify([tripRow(t), stopRows(t, '')]);

  // 일정: 직접 만든 것만 (auto 일정은 항공권·숙소 기록에서 다시 생겨요)
  const manual = t => (t.ev || []).filter(e => !e.auto);
  const hm = v => String(v || '00:00').slice(0, 5);
  function eventRow(e) {
    const s = hm(e.s);
    let en = hm(e.e);
    if (en <= s) en = s < '23:59' ? '23:59' : s; // 끝이 시작보다 앞서면 자정까지로
    return {
      day: e.d,
      start_time: s,
      end_time: en,
      title: String(e.title || '제목 없는 일정').slice(0, 200),
      category: e.cat || 'etc',
      location: e.loc || '',
      arrival_location: e.loc2 || null,
      memo: e.memo || '',
      link: e.link || null,
      spot_key: e.sp || null,
      is_auto: false
    };
  }
  const evHash = e => JSON.stringify(eventRow(e));
  function applyEvent(e, r) {
    Object.assign(e, {
      sid: r.id,
      d: r.day,
      s: hm(r.start_time),
      e: hm(r.end_time),
      title: r.title,
      cat: /^[\w-]{1,40}$/.test(r.category || '') ? r.category : 'etc',
      loc: r.location || '',
      memo: r.memo || ''
    });
    if (r.arrival_location) e.loc2 = r.arrival_location;
    else delete e.loc2;
    if (r.link) e.link = r.link;
    else delete e.link;
    if (r.spot_key) e.sp = r.spot_key;
    else delete e.sp;
    return e;
  }
  const localId = () => Math.random().toString(36).slice(2, 9);
  const catRows = (t, sid) =>
    (t.cats || []).map(c => ({ trip_id: sid, key: c.k, name: c.n, color: c.c || '#16808f' }));
  const catHash = t => JSON.stringify(catRows(t, ''));

  // 준비물: 목록 통째로
  const packRows = (t, sid) =>
    (t.pack || []).map((p, i) => ({
      trip_id: sid,
      position: i,
      label: String(p.x || '').slice(0, 200),
      checked: !!p.d
    }));
  const packHash = t => JSON.stringify(packRows(t, ''));
  // 사진 목록: 순서대로 사진이름만
  const picList = t => (t.pics || []).map(picName).filter(Boolean);
  const picHash = t => JSON.stringify(picList(t));
  // 여행 기록(일기)
  function jrRow(j) {
    return {
      day: j.d,
      at_time: j.tm ? String(j.tm).slice(0, 5) : null,
      body: String(j.text || ''),
      photo_path: picName(j.pic),
      location: j.loc ? String(j.loc).slice(0, 120) : null,
      place_link: j.lk && /^https:\/\/www\.google\.com\/maps\//.test(j.lk) ? String(j.lk).slice(0, 500) : null,
      created_at: new Date(j.at || Date.now()).toISOString()
    };
  }
  const jrHash = j => JSON.stringify(jrRow(j));
  function applyJr(j, r) {
    Object.assign(j, {
      sid: r.id,
      d: r.day,
      tm: r.at_time ? String(r.at_time).slice(0, 5) : '',
      text: r.body || '',
      at: Date.parse(r.created_at) || Date.now()
    });
    if (r.location) j.loc = String(r.location).slice(0, 120);
    else delete j.loc;
    if (r.place_link && /^https:\/\/www\.google\.com\/maps\//.test(r.place_link)) j.lk = r.place_link;
    else delete j.lk;
    if (r.photo_path && PICS[r.photo_path]) j.pic = PICS[r.photo_path];
    else if (!r.photo_path) j.pic = '';
    return j;
  }

  // 멤버: 나('me')는 여행을 만들 때 서버가 자동으로 만든 owner 행과 짝지어요. 나머지는 동행 이름이에요.
  const others = t => (t.members || []).filter(x => x.id !== 'me');
  function memberRow(x) {
    return {
      display_name: String(x.name || '').slice(0, 60),
      email: x.email ? String(x.email).trim().toLowerCase() : null,
      role: x.role === 'viewer' ? 'viewer' : 'editor',
      status: x.st === 'pending' ? 'pending' : 'accepted'
    };
  }
  const memHash = x => JSON.stringify(memberRow(x));
  function applyMember(x, r) {
    return Object.assign(x, {
      sid: r.id,
      name: r.display_name || '',
      email: r.email || '',
      role: r.role === 'owner' ? 'owner' : r.role === 'viewer' ? 'viewer' : 'editor',
      st: r.status === 'pending' ? 'pending' : 'ok',
      linked: !!r.user_id,
      uid: r.user_id || ''
    });
  }

  // 경비: 낸 사람·나눌 사람은 이 기기에서는 멤버 id, 서버에서는 멤버 sid로 바꿔 적어요
  function expenseCore(x) {
    return {
      title: String(x.x || '이름 없는 경비').slice(0, 200),
      amount: Math.max(0, Math.round((+x.a || 0) * 100) / 100),
      currency: String(x.cur || 'KRW')
        .slice(0, 3)
        .toUpperCase(),
      category: x.cat || '기타',
      paid_on: x.d || null, // 비어 있으면 사전 결제
      // 앱은 '카드'/'현금'으로, 서버는 card/cash로 적어요
      method: x.pm === '현금' || x.pm === 'cash' ? 'cash' : x.pm === '카드' || x.pm === 'card' ? 'card' : null,
      settled: !!x.done,
      source: x.src || null,
      split_mode: x.mode === 'each' ? 'each' : null // 'each' = 각자 냄 (정산 없음)
    };
  }
  const expHash = x =>
    JSON.stringify([expenseCore(x), x.payer || null, (x.split || []).slice().sort()]);
  const memSid = (t, id) => {
    const mm = (t.members || []).find(y => y.id === id);
    return (mm && mm.sid) || null;
  };
  // 'id가 이 목록에 없는 것' 필터 값 (PostgREST: (a,b,c))
  const notIn = ids => '(' + ids.map(x => '"' + String(x).replace(/["\\]/g, '\\$&') + '"').join(',') + ')';
  // 서버 글자에서 HTML로 해석될 수 있는 글자를 빼고 길이를 맞춰요
  const clean = (v, n) =>
    String(v || '')
      .replace(/[<>"'&]/g, '')
      .trim()
      .slice(0, n);
  const memLocal = (t, sid) => {
    const mm = (t.members || []).find(y => y.sid === sid);
    return mm ? mm.id : null;
  };
  function applyExpense(t, x, r) {
    Object.assign(x, {
      sid: r.id,
      x: r.title,
      a: +r.amount,
      cur: /^[A-Z]{3}$/.test(r.currency || '') ? r.currency : 'KRW',
      cat: clean(r.category, 30) || '기타',
      d: r.paid_on || '',
      payer: memLocal(t, r.payer_id) || 'me',
      split: (r.expense_splits || []).map(sp => memLocal(t, sp.member_id)).filter(Boolean)
    });
    if (r.method === 'cash') x.pm = '현금';
    else if (r.method === 'card') x.pm = '카드';
    else delete x.pm;
    if (r.settled) x.done = true;
    else delete x.done;
    if (r.source) x.src = r.source;
    else delete x.src;
    if (r.split_mode === 'each') x.mode = 'each';
    else delete x.mode;
    return x;
  }

  // 서버 행 → 앱 여행 (이 기기에만 있는 일정·경비 등은 그대로 둬요)
  function applyRow(t, r) {
    Object.assign(t, {
      sid: r.id,
      acct: uid,
      ltok: r.link_token || '',
      ptok: r.public_token || '',
      title: r.title,
      start: r.start_date,
      end: r.end_date,
      status: r.status,
      keep: r.keep_planning,
      access: r.general_access,
      lrole: r.link_role,
      bud: r.budget_per_person,
      rate: r.rating || 0,
      memo: r.memo,
      coverMode: COVER_BACK[r.cover_mode] || 'auto',
      coverPic:
        r.cover_path && PICS[r.cover_path]
          ? PICS[r.cover_path]
          : r.cover_path
            ? t.coverPic
            : undefined,
      fp: isEmpty(r.flight_prefs) ? undefined : r.flight_prefs,
      fbook: r.flight_booking || {},
      hp: isEmpty(r.hotel_prefs) ? undefined : r.hotel_prefs,
      hbook: r.hotel_booking || {},
      hsw: r.hotel_switch || {},
      // 서버에 도시가 비어 있으면(저장 도중이거나 예전 오류) 이 기기에 있던 도시를 그대로 둬요
      stops: (r.trip_stops || []).length
        ? r.trip_stops
            .slice()
            .sort((a, b) => a.position - b.position)
            .map(s => ({ co: s.country_code, c: s.city, from: s.date_from, to: s.date_to }))
        : t.stops && t.stops.length
          ? t.stops
          : []
    });
    if (!t.coverPic) delete t.coverPic;
    if (!t.fp) delete t.fp;
    if (!t.hp) delete t.hp;
    return t;
  }
  const isEmpty = o => !o || (typeof o === 'object' && !Object.keys(o).length);

  function blankTrip(r, me) {
    return applyRow(
      {
        id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        members: [
          { id: 'me', name: me.name || '나', email: me.email || '', role: 'owner', st: 'ok' }
        ],
        cats: [],
        ev: [],
        exp: [],
        pack: [],
        jr: [],
        pics: [],
        access: 'restricted',
        lrole: 'viewer'
      },
      r
    );
  }

  // ---------- 상태 표시 ----------
  function status(kind, text) {
    const el = document.getElementById('syncst');
    if (!el) return;
    if (!kind) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.className = 'syncst ' + kind;
    el.innerHTML = '<i></i>' + text;
    el.title = kind === 'err' ? (lastErr || '') + ' · 눌러서 다시 시도' : '';
    el.onclick =
      kind === 'err'
        ? () => {
            app().toast('저장 실패: ' + (lastErr || '알 수 없는 오류') + ' · 다시 시도할게요');
            paused = false;
            loopHits = [];
            full();
          }
        : null;
  }

  // ---------- 서버에서 불러와 합치기 ----------
  // onlyIds: 실시간 알림으로 바뀐 여행만 다시 받을 때 그 여행들의 서버 id. 없으면 전부.
  async function pull(onlyIds) {
    let q = sb()
      .from('trips')
      .select(
        '*, trip_stops(*), events(*), event_categories(*), trip_members(*), expenses(*, expense_splits(*)), packing_items(*), journal_entries(*), trip_photos(*), trip_messages(*)'
      );
    if (onlyIds) q = q.in('id', onlyIds);
    const { data, error } = await q.order('start_date');
    if (error) throw error;
    const m = known(),
      k = m[uid],
      ke = m[uid + ':ev'],
      kc = m[uid + ':cat'],
      kmm = m[uid + ':mem'],
      kx = m[uid + ':exp'];
    await fetchPics(data, m);
    const people = await fetchPeople(data);
    const serverIds = new Set(data.map(r => r.id));
    const scope = onlyIds ? new Set(onlyIds) : null; // 일부만 받았으면, 사라졌는지는 그 여행들만 판단해요
    if (stopped) return;
    app().commit(
      D => {
        // 같은 기기에서 다른 계정으로 로그인했던 흔적은 화면에서 치워요 (그 계정의 서버 데이터는 그대로예요)
        D.trips = D.trips.filter(t => !t.acct || t.acct === uid);
        const me = D.me || {};
        // 뷰어로 공유받은 여행: 이 기기에서 고친 건 무시하고 서버 내용으로 (저장 권한이 없어요)
        for (const r of data) {
          const my = (r.trip_members || []).find(x => x.user_id === uid);
          if (my && my.role === 'viewer') {
            const ph = m[uid + ':ph'][r.id];
            forgetTrip(m, r.id, true);
            if (ph) m[uid + ':ph'][r.id] = ph;
          }
        }
        for (const r of data) {
          let t = D.trips.find(x => x.sid === r.id);
          if (!t) {
            t = blankTrip(r, me);
            D.trips.push(t);
            k[r.id] = hashOf(t);
            continue;
          }
          // 이 기기에서 고친 게 없으면(마지막으로 맞춘 상태 그대로면) 서버 내용을 받아요.
          // 고친 게 있으면 이 기기 쪽을 그대로 두고, 곧 서버에 올려요.
          const untouched = k[r.id] === undefined || k[r.id] === hashOf(t);
          if (untouched) {
            applyRow(t, r);
            k[r.id] = hashOf(t);
          }
          t.acct = uid;
        }
        // 일정 · 분류 합치기
        for (const r of data) {
          const t = D.trips.find(x => x.sid === r.id);
          if (t) {
            t.own = r.owner_id === uid;
            mergeEvents(t, r, ke, kc);
            mergeMembers(t, r, kmm);
            mergeExpenses(t, r, kx);
            mergeExtras(t, r, m);
            mergeMsgs(t, r, m);
            if (people) t.people = peopleOf(r, people);
            if (t.role === 'viewer') {
              // 서버에 없는 것(이 기기에서 만든 것)은 지워요
              t.ev = (t.ev || []).filter(e => e.auto || e.sid);
              t.exp = (t.exp || []).filter(x => x.sid);
              t.jr = (t.jr || []).filter(j => j.sid);
              t.members = (t.members || []).filter(x => x.id === 'me' || x.sid);
            }
          }
        }
        // 다른 기기에서 지운 여행: 이 기기에서 고친 게 없으면 지우고, 고친 게 있으면 새 여행으로 다시 올려요
        D.trips = D.trips.filter(t => {
          if (t.acct !== uid || !t.sid || serverIds.has(t.sid)) return true;
          if (scope && !scope.has(t.sid)) return true;
          const untouched = k[t.sid] === hashOf(t);
          forgetTrip(m, t.sid);
          if (untouched) return false;
          delete t.sid;
          clearChildSids(t); // 일정·멤버·경비도 새로 올려요
          return true;
        });
      },
      { ifChanged: true }
    );
    saveMeta(m);
    PICS = {};
  }

  // 서버에 있는데 이 기기에 없는 사진을 내려받아요
  async function fetchPics(data, m) {
    const D = app().data(),
      ph = m[uid + ':ph'];
    PICS = {};
    D.trips.forEach(t => Object.assign(PICS, tripPics(t)));
    const jobs = [];
    for (const r of data) {
      const names = new Set(
        [
          ...(r.trip_photos || []).map(x => x.path),
          ...(r.journal_entries || []).map(x => x.photo_path),
          r.cover_path
        ].filter(Boolean)
      );
      ph[r.id] = [...new Set([...(ph[r.id] || []), ...names])]; // 서버에 있는 걸로 기록
      for (const n of names) if (!PICS[n]) jobs.push([r.id, n]);
    }
    for (const [sid, n] of jobs) {
      try {
        const { data: blob, error } = await sb().storage.from(BUCKET).download(`${sid}/${n}`);
        if (error || !blob) continue; // 아직 안 올라왔으면 다음에 다시 받아요
        PICS[n] = await new Promise((ok, no) => {
          const fr = new FileReader();
          fr.onload = () => ok(fr.result);
          fr.onerror = no;
          fr.readAsDataURL(blob);
        });
      } catch (e) {
        /* 다음 불러오기 때 다시 시도 */
      }
    }
  }

  function mergeExtras(t, r, m) {
    const kp = m[uid + ':pk'],
      kpi = m[uid + ':pic'],
      kj = m[uid + ':jr'];
    // 준비물
    const sp = (r.packing_items || [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(x => ({ x: x.label, d: !!x.checked }));
    if (kp[r.id] === undefined || kp[r.id] === packHash(t)) {
      t.pack = sp;
      kp[r.id] = packHash(t);
    }
    // 사진 목록 (내려받지 못한 사진은 빼고, 다음에 다시)
    const sl = (r.trip_photos || [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(x => x.path);
    if (kpi[r.id] === undefined || kpi[r.id] === picHash(t)) {
      if (sl.every(n => PICS[n])) {
        t.pics = sl.map(n => PICS[n]);
        kpi[r.id] = picHash(t);
      }
    }
    // 여행 기록
    t.jr = t.jr || [];
    const srv = r.journal_entries || [],
      ids = new Set(srv.map(x => x.id));
    for (const x of srv) {
      if (x.photo_path && !PICS[x.photo_path]) continue; // 사진을 아직 못 받았으면 다음에
      const j = t.jr.find(y => y.sid === x.id);
      if (!j) {
        const n = applyJr({ id: localId() }, x);
        t.jr.push(n);
        kj[x.id] = [r.id, jrHash(n)];
        continue;
      }
      const prev = kj[x.id];
      if (!prev || prev[1] === jrHash(j)) {
        applyJr(j, x);
        kj[x.id] = [r.id, jrHash(j)];
      }
    }
    t.jr = t.jr.filter(j => {
      if (!j.sid || ids.has(j.sid)) return true;
      const prev = kj[j.sid];
      delete kj[j.sid];
      if (prev && prev[1] === jrHash(j)) return false;
      delete j.sid;
      return true;
    });
    t.jr.sort((a, b) => (a.at || 0) - (b.at || 0));
  }

  function mergeEvents(t, r, ke, kc) {
    t.ev = t.ev || [];
    const srv = r.events || [],
      ids = new Set(srv.map(x => x.id));
    for (const x of srv) {
      const e = t.ev.find(y => y.sid === x.id);
      if (!e) {
        t.ev.push(applyEvent({ id: localId() }, x));
        ke[x.id] = [r.id, evHash(t.ev[t.ev.length - 1])];
        continue;
      }
      const prev = ke[x.id];
      if (!prev || prev[1] === evHash(e)) {
        applyEvent(e, x);
        ke[x.id] = [r.id, evHash(e)];
      } // 이 기기에서 안 고쳤으면 서버 것으로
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
    // 다른 사람이 서버에 직접 쓴 값이 화면 코드(HTML)로 섞이지 않게, 분류 열쇠·색은 정해진 모양만 받아요
    const sc = (r.event_categories || [])
      .filter(c => /^[\w-]{1,40}$/.test(c.key || ''))
      .map(c => ({ k: c.key, n: String(c.name || '').slice(0, 30), c: /^#[0-9a-fA-F]{3,8}$/.test(c.color || '') ? c.color : '#16808f' }));
    if (kc[r.id] === undefined || kc[r.id] === catHash(t)) {
      t.cats = sc;
      kc[r.id] = catHash(t);
    }
  }

  function mergeMembers(t, r, kmm) {
    t.members = t.members || [];
    const srv = r.trip_members || [];
    const mine = srv.find(x => x.user_id === uid);
    let me = t.members.find(x => x.id === 'me');
    if (!me) {
      me = { id: 'me', email: '', role: 'owner', st: 'ok' };
      t.members.unshift(me);
    }
    if (mine) {
      me.sid = mine.id;
      me.role = mine.role;
      t.role = mine.role;
    }
    const rest = srv.filter(x => x.user_id !== uid),
      ids = new Set(rest.map(x => x.id));
    for (const x of rest) {
      const loc = t.members.find(y => y.sid === x.id);
      if (!loc) {
        const n = applyMember({ id: 'm' + localId() }, x);
        t.members.push(n);
        kmm[x.id] = [r.id, memHash(n)];
        continue;
      }
      const prev = kmm[x.id];
      if (!prev || prev[1] === memHash(loc)) {
        applyMember(loc, x);
        kmm[x.id] = [r.id, memHash(loc)];
      }
    }
    t.members = t.members.filter(x => {
      if (x.id === 'me' || !x.sid || ids.has(x.sid)) return true;
      const prev = kmm[x.sid];
      delete kmm[x.sid];
      if (prev && prev[1] === memHash(x)) return false;
      delete x.sid;
      return true;
    });
  }

  function mergeExpenses(t, r, kx) {
    t.exp = t.exp || [];
    const srv = r.expenses || [],
      ids = new Set(srv.map(x => x.id));
    for (const x of srv) {
      let loc = t.exp.find(y => y.sid === x.id);
      // 항공권·숙소 자동 경비: 이 기기에서 같은 출처로 먼저 만들어졌으면 그것과 짝지어요
      if (!loc && x.source) {
        loc = t.exp.find(y => !y.sid && y.src === x.source);
        if (loc) {
          applyExpense(t, loc, x);
          kx[x.id] = [r.id, expHash(loc)];
          continue;
        }
      }
      if (!loc) {
        const n = applyExpense(t, { id: localId() }, x);
        t.exp.push(n);
        kx[x.id] = [r.id, expHash(n)];
        continue;
      }
      const prev = kx[x.id];
      if (!prev || prev[1] === expHash(loc)) {
        // 나눌 사람이 0명인 경비는 정상 상태가 아니에요 (앱에서는 0명으로 저장할 수 없어요).
        // 저장이 중간에 끊겨 서버 목록만 빈 것이니, 이 기기의 목록을 지키고 다시 올려요.
        const lost = !(x.expense_splits || []).length && (loc.split || []).length;
        const mySplit = lost ? loc.split.slice() : null;
        applyExpense(t, loc, x);
        if (lost) {
          loc.split = mySplit;
          kx[x.id] = [r.id, ''];
        } else kx[x.id] = [r.id, expHash(loc)];
      }
    }
    t.exp = t.exp.filter(x => {
      if (!x.sid || ids.has(x.sid)) return true;
      const prev = kx[x.sid];
      delete kx[x.sid];
      if (prev && prev[1] === expHash(x)) return false;
      delete x.sid;
      return true;
    });
  }

  function forgetTrip(m, sid, keepMsgs) {
    delete m[uid][sid];
    delete m[uid + ':cat'][sid];
    delete m[uid + ':pk'][sid];
    delete m[uid + ':pic'][sid];
    delete m[uid + ':ph'][sid];
    for (const key of [':ev', ':mem', ':exp', ':jr', ...(keepMsgs ? [] : [':msg'])]) {
      const kk = m[uid + key];
      for (const id of Object.keys(kk)) if (kk[id][0] === sid) delete kk[id];
    }
  }

  async function pushMembers(t, m) {
    const kmm = m[uid + ':mem'];
    const me = (t.members || []).find(x => x.id === 'me');
    if (me && !me.sid) {
      // 서버가 만든 내 owner 행의 id를 알아와요
      const r = await sb()
        .from('trip_members')
        .select('id')
        .eq('trip_id', t.sid)
        .eq('user_id', uid);
      if (r.error) throw r.error;
      if (r.data && r.data[0]) me.sid = r.data[0].id;
    }
    if (!t.own) return; // 멤버를 바꾸는 건 여행을 만든 사람만 할 수 있어요
    const list = others(t);
    const up = [];
    for (const x of list) {
      if (!x.sid) x.sid = newId();
      const prev = kmm[x.sid];
      if (!prev || prev[1] !== memHash(x)) up.push({ id: x.sid, trip_id: t.sid, ...memberRow(x) });
    }
    if (up.length) {
      const r = await sb().from('trip_members').upsert(up);
      if (r.error) throw r.error;
      for (const x of list) kmm[x.sid] = [t.sid, memHash(x)];
      saveMeta(m);
    }
    const alive = new Set(list.map(x => x.sid));
    const gone = Object.keys(kmm).filter(id => kmm[id][0] === t.sid && !alive.has(id));
    if (gone.length) {
      const r = await sb().from('trip_members').delete().in('id', gone);
      if (r.error) throw r.error;
      gone.forEach(id => delete kmm[id]);
      saveMeta(m);
    }
  }

  async function pushExpenses(t, m) {
    const kx = m[uid + ':exp'];
    const list = t.exp || [];
    const changed = [];
    for (const x of list) {
      if (!x.sid) x.sid = newId();
      const prev = kx[x.sid];
      if (!prev || prev[1] !== expHash(x)) changed.push(x);
    }
    // 항공권·숙소 자동 경비를 처음 올릴 때: 다른 기기가 같은 출처로 먼저 올렸으면 그 행을 이어받아요
    const fresh = changed.filter(x => x.src && !kx[x.sid]);
    if (fresh.length) {
      const r = await sb()
        .from('expenses')
        .select('id, source')
        .eq('trip_id', t.sid)
        .in(
          'source',
          fresh.map(x => x.src)
        );
      if (r.error) throw r.error;
      for (const row of r.data || []) {
        const x = fresh.find(y => y.src === row.source);
        if (x) x.sid = row.id;
      }
    }
    if (changed.length) {
      const rows = changed.map(x => ({
        id: x.sid,
        trip_id: t.sid,
        payer_id: memSid(t, x.payer),
        ...expenseCore(x)
      }));
      for (let i = 0; i < rows.length; i += 200) {
        const r = await sb()
          .from('expenses')
          .upsert(rows.slice(i, i + 200));
        if (r.error) throw r.error;
      }
      // N빵 대상: 새로 들어온 사람을 먼저 넣고(이미 있으면 그대로), 빠진 사람만 지워요.
      // 예전처럼 '전부 지우고 다시 넣기'를 하면 그 사이에 끊기거나 다른 기기가 읽을 때 목록이 비어 버려요.
      const sp = [],
        keep = {};
      changed.forEach(x => {
        keep[x.sid] = [];
        (x.split || []).forEach(id => {
          const ms = memSid(t, id);
          if (ms) {
            sp.push({ expense_id: x.sid, member_id: ms });
            keep[x.sid].push(ms);
          }
        });
      });
      for (let i = 0; i < sp.length; i += 500) {
        const r = await sb()
          .from('expense_splits')
          .upsert(sp.slice(i, i + 500), { onConflict: 'expense_id,member_id', ignoreDuplicates: true });
        if (r.error) throw r.error;
      }
      for (const x of changed) {
        let q = sb().from('expense_splits').delete().eq('expense_id', x.sid);
        if (keep[x.sid].length) q = q.not('member_id', 'in', notIn(keep[x.sid]));
        const r = await q;
        if (r.error) throw r.error;
      }
      changed.forEach(x => (kx[x.sid] = [t.sid, expHash(x)]));
      saveMeta(m);
    }
    const alive = new Set(list.map(x => x.sid));
    const gone = Object.keys(kx).filter(id => kx[id][0] === t.sid && !alive.has(id));
    if (gone.length) {
      const r = await sb().from('expenses').delete().in('id', gone);
      if (r.error) throw r.error;
      gone.forEach(id => delete kx[id]);
      saveMeta(m);
    }
  }

  // 사진 파일 올리기: 서버에 없는 것만
  async function uploadPics(t, m) {
    const ph = m[uid + ':ph'],
      have = new Set(ph[t.sid] || []);
    const all = tripPics(t);
    for (const [n, v] of Object.entries(all)) {
      if (have.has(n)) continue;
      const blob = await (await fetch(v)).blob();
      const r = await sb()
        .storage.from(BUCKET)
        .upload(`${t.sid}/${n}`, blob, { contentType: picMime(v), upsert: false });
      if (
        r.error &&
        !/exist|duplicate|409/i.test(
          String(r.error.message || r.error.statusCode || r.error.error || '')
        )
      )
        throw r.error;
      have.add(n);
      ph[t.sid] = [...have];
      saveMeta(m);
    }
  }
  // 이 기기에서 더 이상 안 쓰는 사진 파일 지우기 (이 기기가 알고 있는 파일만)
  // 지운 기록은 휴지통에서 되돌릴 수 있으니, 안 쓰게 된 지 31일이 지난 파일만 지워요.
  const PIC_WAIT = 31 * 864e5;
  async function cleanPics(t, m) {
    const ph = m[uid + ':ph'],
      gw = (m[uid + ':gw'] = m[uid + ':gw'] || {}), // { '여행sid/파일': 안 쓰게 된 시각 }
      used = new Set(Object.keys(tripPics(t))),
      now = Date.now();
    let dirty = false;
    const ready = [];
    (ph[t.sid] || []).forEach(n => {
      const key = t.sid + '/' + n;
      if (used.has(n)) {
        if (gw[key]) delete gw[key], (dirty = true);
      } else if (!gw[key]) (gw[key] = now), (dirty = true);
      else if (now - gw[key] > PIC_WAIT) ready.push(n);
    });
    if (ready.length) {
      const r = await sb()
        .storage.from(BUCKET)
        .remove(ready.map(n => `${t.sid}/${n}`));
      if (r.error) throw r.error;
      ph[t.sid] = (ph[t.sid] || []).filter(n => !ready.includes(n));
      ready.forEach(n => delete gw[t.sid + '/' + n]);
      dirty = true;
    }
    if (dirty) saveMeta(m);
  }

  // 여행의 목록 하나를 통째로 바꾸기: 새 줄을 먼저 넣고, 새로 넣은 줄이 아닌 것만 지워요.
  // 그 사이에 읽으면 잠깐 겹쳐 보일 수는 있어도, 비어 보이지는 않아요.
  async function replaceRows(table, sid, rows) {
    let ids = [];
    for (let i = 0; i < rows.length; i += 500) {
      const ins = await sb()
        .from(table)
        .insert(rows.slice(i, i + 500))
        .select('id');
      if (ins.error) throw ins.error;
      ids = ids.concat((ins.data || []).map(x => x.id));
    }
    let q = sb().from(table).delete().eq('trip_id', sid);
    if (ids.length) q = q.not('id', 'in', notIn(ids));
    const del = await q;
    if (del.error) throw del.error;
  }

  async function pushExtras(t, m) {
    const kp = m[uid + ':pk'],
      kpi = m[uid + ':pic'],
      kj = m[uid + ':jr'];
    await uploadPics(t, m);
    // 준비물: 바뀌었으면 새 목록을 먼저 넣고, 그다음 예전 줄을 지워요 (중간에 목록이 비지 않게)
    if (kp[t.sid] !== packHash(t)) {
      await replaceRows('packing_items', t.sid, packRows(t, t.sid));
      kp[t.sid] = packHash(t);
      saveMeta(m);
    }
    // 사진 목록: 준비물과 같은 방식
    if (kpi[t.sid] !== picHash(t)) {
      await replaceRows(
        'trip_photos',
        t.sid,
        picList(t).map((n, i) => ({
          trip_id: t.sid,
          path: n,
          position: i,
          uploaded_by: uid
        }))
      );
      kpi[t.sid] = picHash(t);
      saveMeta(m);
    }
    // 여행 기록: 바뀐 것만 (새 기록에만 쓴 사람을 적어요)
    const list = t.jr || [],
      fresh = [],
      changed = [];
    for (const j of list) {
      if (!j.sid) j.sid = newId();
      const prev = kj[j.sid];
      if (!prev) fresh.push({ id: j.sid, trip_id: t.sid, author_id: uid, ...jrRow(j) });
      else if (prev[1] !== jrHash(j)) changed.push({ id: j.sid, trip_id: t.sid, ...jrRow(j) });
    }
    for (const rows of [fresh, changed]) {
      if (!rows.length) continue;
      const r = await sb().from('journal_entries').upsert(rows);
      if (r.error) throw r.error;
    }
    if (fresh.length || changed.length) {
      list.forEach(j => (kj[j.sid] = [t.sid, jrHash(j)]));
      saveMeta(m);
    }
    const alive = new Set(list.map(j => j.sid));
    const gone = Object.keys(kj).filter(id => kj[id][0] === t.sid && !alive.has(id));
    if (gone.length) {
      const r = await sb().from('journal_entries').delete().in('id', gone);
      if (r.error) throw r.error;
      gone.forEach(id => delete kj[id]);
      saveMeta(m);
    }
    await cleanPics(t, m);
  }

  // 여행 하나에 딸린 것들을 차례로 저장 (멤버가 먼저 있어야 경비를 연결할 수 있어요)
  async function pushChildren(t, m) {
    await pushEvents(t, m);
    await pushMembers(t, m);
    await pushExpenses(t, m);
    await pushExtras(t, m);
  }

  function clearChildSids(t) {
    manual(t).forEach(e => delete e.sid);
    (t.members || []).forEach(x => delete x.sid);
    (t.exp || []).forEach(x => delete x.sid);
    (t.jr || []).forEach(x => delete x.sid);
    (t.msgs || []).forEach(x => delete x.sid);
  }

  async function pushEvents(t, m) {
    const ke = m[uid + ':ev'],
      kc = m[uid + ':cat'];
    const list = manual(t);
    // 새 일정·고친 일정을 한 번에 (서버 id는 기기에서 미리 만들어 붙여요)
    const up = [];
    for (const e of list) {
      if (!e.sid) e.sid = newId();
      const h = evHash(e),
        prev = ke[e.sid];
      if (!prev || prev[1] !== h) up.push({ id: e.sid, trip_id: t.sid, ...eventRow(e) });
    }
    if (up.length) {
      for (let i = 0; i < up.length; i += 200) {
        const r = await sb()
          .from('events')
          .upsert(up.slice(i, i + 200));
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
    // 일정 분류: 분류 이름(key)별로 덮어쓰고, 없어진 분류만 지워요
    const ch = catHash(t);
    if (kc[t.sid] !== ch) {
      const rows = catRows(t, t.sid);
      if (rows.length) {
        const up = await sb().from('event_categories').upsert(rows, { onConflict: 'trip_id,key' });
        if (up.error) throw up.error;
      }
      let q = sb().from('event_categories').delete().eq('trip_id', t.sid);
      if (rows.length) q = q.not('key', 'in', notIn(rows.map(r => r.key)));
      const del = await q;
      if (del.error) throw del.error;
      kc[t.sid] = ch;
      saveMeta(m);
    }
  }

  // ---------- 바뀐 것만 서버에 저장 ----------
  async function push() {
    const D = app().data(),
      m = known(),
      k = m[uid];
    const mine = D.trips.filter(t => t.acct === uid);
    // 0) 여행을 복사해서 서버 id까지 같이 복사된 경우: 두 번째부터는 새 여행·새 일정으로 올려요
    const seenT = new Set(),
      seenE = new Set();
    for (const t of mine) {
      if (t.sid && seenT.has(t.sid)) {
        delete t.sid;
        clearChildSids(t);
      }
      if (t.sid) seenT.add(t.sid);
      for (const e of [
        ...manual(t),
        ...others(t),
        ...(t.exp || []),
        ...(t.jr || []),
        ...(t.msgs || [])
      ]) {
        if (e.sid && seenE.has(e.sid)) delete e.sid;
        if (e.sid) seenE.add(e.sid);
      }
    }
    // 1) 새 여행 · 고친 여행
    for (const t of mine) {
      if (t.role === 'viewer') continue; // 보기 전용: 저장하지 않아요
      const h = hashOf(t);
      if (t.sid && k[t.sid] === h) {
        await pushChildren(t, m);
        continue;
      }
      if (!t.sid) {
        clearChildSids(t);
        t.own = true;
        const { data, error } = await sb()
          .from('trips')
          .insert({ ...tripRow(t), owner_id: uid })
          .select('id')
          .single();
        if (error) throw error;
        t.sid = data.id;
        const sr = stopRows(t, t.sid);
        if (sr.length) {
          const st = await sb().from('trip_stops').insert(sr);
          if (st.error) throw st.error;
        }
      } else {
        const up = await sb().from('trips').update(tripRow(t)).eq('id', t.sid).select('id');
        if (up.error) throw up.error;
        if (!up.data || !up.data.length) {
          // 서버에서 이미 지워졌거나 권한이 없어요 → 새 여행으로 다시 올려요
          forgetTrip(m, t.sid);
          delete t.sid;
          clearChildSids(t);
          const { data, error } = await sb()
            .from('trips')
            .insert({ ...tripRow(t), owner_id: uid })
            .select('id')
            .single();
          if (error) throw error;
          t.sid = data.id;
          const sr = stopRows(t, t.sid);
          if (sr.length) {
            const st = await sb().from('trip_stops').insert(sr);
            if (st.error) throw st.error;
          }
          t.own = true;
          k[t.sid] = h;
          saveMeta(m);
          await pushChildren(t, m);
          continue;
        }
        const prev = k[t.sid] ? JSON.parse(k[t.sid])[1] : null,
          rows = stopRows(t, t.sid);
        // 지우고 다시 넣으면 그 사이에 다른 기기(실시간 알림)가 '도시 없음'을 읽고 그대로 저장하는 일이 생겨요.
        // 그래서 자리(position)별로 덮어쓰고, 줄어든 뒷자리만 지워요. 도시가 하나도 없으면 아예 건드리지 않아요.
        if (rows.length && (!prev || JSON.stringify(prev) !== JSON.stringify(stopRows(t, '')))) {
          const up = await sb().from('trip_stops').upsert(rows, { onConflict: 'trip_id,position' });
          if (up.error) throw up.error;
          const del = await sb().from('trip_stops').delete().eq('trip_id', t.sid).gte('position', rows.length);
          if (del.error) throw del.error;
        }
      }
      k[t.sid] = h;
      saveMeta(m);
      await pushChildren(t, m);
    }
    // 2) 이 기기에서 지운 여행 (로그아웃 중이거나 계정이 바뀌었으면 절대 지우지 않아요)
    if (stopped || !uid) return;
    const alive = new Set(mine.map(t => t.sid).filter(Boolean));
    for (const sid of Object.keys(k)) {
      if (stopped || !uid) return;
      if (alive.has(sid)) continue;
      // 사진 파일은 지우지 않아요: 여행은 휴지통에 30일 보관되고, 그 뒤에 정리할 때 지워요 (purgeTrash)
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
    try {
      localStorage.setItem('tripnote-v4', JSON.stringify(D));
    } catch (e) {}
  }

  // ---------- 실행 순서 관리 ----------
  function schedule(ms) {
    if (!uid || stopped) return;
    clearTimeout(timer);
    const typing =
      document.activeElement &&
      document.activeElement.matches &&
      document.activeElement.matches(
        'input:not([type=checkbox]):not([type=radio]),textarea:not(#chIn),[contenteditable="true"]'
      );
    timer = setTimeout(run, ms == null ? (typing ? TYPING_DELAY : DELAY) : ms);
  }
  let current = null; // 지금 돌고 있는 저장/불러오기
  function run(withPull, onlyIds) {
    if (stopped || paused || hold || !leader || !uid || !sb() || !app()) return Promise.resolve(false);
    if (running) {
      again = true;
      return Promise.resolve(false);
    }
    current = runInner(withPull, onlyIds);
    return current;
  }
  async function runInner(withPull, onlyIds) {
    running = true;
    again = false;
    status('busy', '저장 중…');
    try {
      if (withPull) {
        await pull(onlyIds);
        if (!onlyIds) pulled = true;
      }
      if (!pulled) throw new Error(lastErr || '아직 서버에서 여행을 불러오지 못했어요');
      const before = localStorage.getItem(META_KEY);
      await push();
      // 실시간 알림으로 불러온 뒤에 또 저장했다면 기록해 둬요. 1분에 20번이 넘으면 핑퐁으로 보고 멈춰요.
      if (withPull && onlyIds && localStorage.getItem(META_KEY) !== before) {
        const now = Date.now();
        loopHits = loopHits.filter(x => now - x < 60000);
        loopHits.push(now);
        if (loopHits.length > 20) {
          paused = true;
          stopRealtime();
          throw new Error('같은 저장이 계속 반복돼서 잠시 멈췄어요. 새로고침하면 다시 시작해요');
        }
      }
      await pushMsgs();
      lastErr = null;
      status('ok', '저장됨');
      return true;
    } catch (e) {
      lastErr = (e && (e.message || e.error_description)) || String(e);
      console.warn('[여행 노트] 서버 저장 실패:', e);
      status(
        'err',
        navigator.onLine === false ? '오프라인 · 이 기기에 저장됨' : '저장 실패 · 다시 시도'
      );
      return false;
    } finally {
      running = false;
      if (pendingAdopt) adoptOther();
      if (again) schedule();
    }
  }

  // 서버에서 불러오기 → (처음이면) 올릴지 묻기 → 저장
  async function full() {
    // 이미 저장 중이면 끝날 때까지 기다렸다가 불러와요 (불러오기를 건너뛰지 않도록)
    while (running && current) {
      try {
        await current;
      } catch (e) {}
    }
    const ok = await run(true);
    if (app().loaded) app().loaded(); // 첫 화면을 먼저 보여 주고
    if (ok) {
      await askUpload();
      schedule(0);
    } // 그다음 '올릴까요?'를 물어요
    return ok;
  }

  // ---------- 이 기기에만 있는 여행 올리기 ----------
  function askUpload(force) {
    const D = app().data();
    const cand = D.trips.filter(t => !t.acct && (force || !t.localOnly));
    if (asked && !force) return Promise.resolve();
    asked = true; // 물어볼 게 없어도 '물어봄'으로 쳐야, 이후 새로 만든 여행이 자동으로 올라가요
    if (!cand.length) {
      if (force) app().toast('이 기기의 여행이 모두 계정에 저장돼 있어요');
      return Promise.resolve();
    }
    pendingAsk = new Set(cand.map(t => t.id));
    const A = app(),
      esc = A.esc;
    return new Promise(resolve => {
      A.modal(`<h3>이 기기의 여행을 계정에 올릴까요?</h3>
        <p class="mut" style="font-size:14.5px">올린 여행은 다른 기기에서 로그인해도 보여요. 여행 계획·일정표·경비·준비물·기록과 사진이 올라가요. 여권 같은 여행 문서는 이 기기에만 남아요.</p>
        <div class="uplist">${cand
          .map(t => {
            const ex = SAMPLE.has(t.id);
            return `<label><input type="checkbox" name="upl" value="${esc(t.id)}" ${ex ? '' : 'checked'}><span>${esc(t.title)}${ex ? ' <span class="chip">예시</span>' : ''}</span><small>${esc(t.start)} – ${esc(t.end)}</small></label>`;
          })
          .join('')}</div>
        <p class="note">예시 여행은 기본으로 체크를 꺼 두었어요. 체크를 끈 여행은 이 기기에만 남고, 나중에 <b>설정 → 데이터 → 계정에 올리기</b>에서 언제든 올릴 수 있어요.</p>
        <div class="mf"><button class="btn" id="uplNo">이 기기에만 두기</button><button class="btn ac" id="uplYes">선택한 여행 올리기</button></div>`);
      const done = pick => {
        app().commit(D2 => {
          D2.trips.forEach(t => {
            if (t.acct || !cand.includes(t)) return;
            if (pick.has(t.id)) {
              t.acct = uid;
              delete t.localOnly;
            } else t.localOnly = true;
          });
        });
        pendingAsk = new Set();
        A.close();
        if (pick.size) A.toast(`여행 ${pick.size}개를 계정에 올리고 있어요`);
        resolve();
      };
      document.getElementById('uplYes').onclick = () =>
        done(new Set([...document.querySelectorAll('input[name=upl]:checked')].map(x => x.value)));
      document.getElementById('uplNo').onclick = () => done(new Set());
      // 고르지 않고 창을 닫으면: 아무것도 올리지 않고 넘어가요 (다음 로그인 때 다시 물어요)
      const watch = setInterval(() => {
        if (!document.getElementById('uplYes')) {
          clearInterval(watch);
          resolve();
        }
      }, 400);
    });
  }

  // ---------- 받은 초대 ----------
  const shownInv = new Set();
  const modalOpen = () =>
    document.getElementById('ov') && document.getElementById('ov').classList.contains('on');
  async function checkInvites(force) {
    if (!uid) return;
    const r = await sb().rpc('my_invites');
    if (r.error) {
      if (force) app().toast('초대를 불러오지 못했어요: ' + r.error.message);
      return;
    }
    const list = r.data || [];
    window.TN_SYNC.invites = list;
    const fresh = list.filter(x => !shownInv.has(x.member_id));
    if (!force && (!fresh.length || modalOpen())) return;
    if (!list.length) {
      app().toast('받은 초대가 없어요');
      return;
    }
    list.forEach(x => shownInv.add(x.member_id));
    showInviteModal(list);
  }
  function showInviteModal(list) {
    const A = app(),
      esc = A.esc,
      RN = { editor: '편집자', viewer: '뷰어' };
    A.modal(`<h3>여행 초대가 ${list.length}개 있어요</h3>
      <p class="mut" style="font-size:14.5px">수락하면 그 여행이 내 여행 목록에 들어오고, 함께 보고 고칠 수 있어요.</p>
      <div class="invl">${list
        .map(
          x => `<div class="inv"><div><b>${esc(x.title)}</b><small>${esc(x.inviter)}님의 초대 · ${esc(String(x.start_date))} – ${esc(String(x.end_date))} · ${RN[x.role] || ''}</small></div>
        <button class="btn sm" data-inv-no="${esc(x.member_id)}">거절</button><button class="btn sm ac" data-inv-yes="${esc(x.member_id)}">수락</button></div>`
        )
        .join('')}</div>
      <div class="mf"><span class="sp"></span><button class="btn" data-act="close">나중에</button></div>`);
    document
      .querySelectorAll('[data-inv-yes]')
      .forEach(b => (b.onclick = () => answer(b.dataset.invYes, true, b)));
    document
      .querySelectorAll('[data-inv-no]')
      .forEach(b => (b.onclick = () => answer(b.dataset.invNo, false, b)));
  }
  async function answer(id, yes, btn) {
    btn.disabled = true;
    const r = await sb().rpc(yes ? 'accept_invite' : 'decline_invite', { p_member: id });
    if (r.error) {
      app().toast((yes ? '수락하지 못했어요: ' : '거절하지 못했어요: ') + r.error.message);
      btn.disabled = false;
      return;
    }
    const row = btn.closest('.inv');
    if (row) row.remove();
    window.TN_SYNC.invites = (window.TN_SYNC.invites || []).filter(x => x.member_id !== id);
    if (!document.querySelector('.invl .inv')) app().close();
    if (yes) {
      app().toast('여행에 참여했어요');
      await full();
      openTrip(r.data);
    } else app().toast('초대를 거절했어요');
  }
  function openTrip(sid) {
    if (!sid) return;
    app().commit((D, S) => {
      const t = D.trips.find(x => x.sid === sid);
      if (t) {
        S.view = 'trip';
        S.id = t.id;
        S.sec = '';
      }
    });
  }

  // ---------- 공유 링크로 들어오기 (?join=토큰) ----------
  const JOIN_KEY = 'tripnote-join';
  (function readJoin() {
    try {
      const u = new URL(location.href),
        tok = u.searchParams.get('join');
      if (!tok) return;
      localStorage.setItem(JOIN_KEY, tok); // 로그인하러 다녀와도 기억하도록
      u.searchParams.delete('join');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  })();
  const joinToken = () => {
    try {
      return localStorage.getItem(JOIN_KEY);
    } catch (e) {
      return null;
    }
  };
  async function doJoin() {
    const tok = joinToken();
    if (!tok || !uid) return;
    try {
      localStorage.removeItem(JOIN_KEY);
    } catch (e) {}
    const r = await sb().rpc('join_by_link', { p_token: tok });
    if (r.error) {
      app().toast('공유 링크로 들어가지 못했어요: ' + r.error.message);
      return;
    }
    await full();
    openTrip(r.data);
    app().toast('공유받은 여행에 들어왔어요');
  }
  function askLoginForJoin() {
    if (!joinToken() || modalOpen()) return;
    app()
      .modal(`<h3>여행에 초대받았어요</h3><p class="mut" style="font-size:14.5px">로그인하면 공유받은 여행에 바로 들어갈 수 있어요.</p>
      <div class="mf"><button class="btn" data-act="close">나중에</button><span class="sp"></span><button class="btn ac" data-act="login">로그인하고 들어가기</button></div>`);
  }

  // ---------- 채팅·노트 ----------
  // 메시지는 고치지 않고 쓰기·지우기만 해요. 이 기기에서 쓴 것(sid 없음)은 올리고,
  // 서버에서 사라진 것은 지우고, 이 기기에서 지운 것은 서버에서도 지워요.
  const msgOf = (x, r) =>
    Object.assign(x, {
      sid: r.id,
      u: r.author_id || '',
      text: r.body || '',
      at: Date.parse(r.created_at) || Date.now(),
      card: r.card && typeof r.card === 'object' ? { ...r.card, t: r.card.t === 'ev' ? 'ev' : 'exp' } : undefined
    });
  function mergeMsgs(t, r, m) {
    const km = m[uid + ':msg'];
    const srv = r.trip_messages || [],
      ids = new Set(srv.map(x => x.id));
    t.msgs = t.msgs || [];
    for (const x of srv) {
      if (t.msgs.some(y => y.sid === x.id)) continue;
      if (km[x.id]) continue; // 이 기기에서 지웠는데 아직 서버에 못 알렸어요
      t.msgs.push(msgOf({ id: localId() }, x));
      km[x.id] = [r.id];
    }
    t.msgs = t.msgs.filter(x => {
      if (!x.sid || ids.has(x.sid)) return true;
      delete km[x.sid];
      return false;
    });
    for (const x of t.msgs) if (x.sid) km[x.sid] = [r.id];
    t.msgs.sort((a, b) => (a.at || 0) - (b.at || 0));
  }
  const SENDING = new Set(); // 지금 올리는 중인 메시지 id (내 메시지의 실시간 알림이 먼저 와도 두 번 넣지 않게)
  async function pushMsgs() {
    const D = app().data(),
      m = known(),
      km = m[uid + ':msg'];
    let changed = false;
    for (const t of D.trips) {
      if (t.acct !== uid || !t.sid || stopped) continue;
      const list = t.msgs || [];
      // 1) 새 메시지 (일정·경비 카드는 서버 id를 함께 적어요)
      const fresh = list.filter(x => !x.sid);
      if (fresh.length) {
        const rows = fresh.map(x => {
          let card = x.card || null;
          if (card) {
            const it =
              card.t === 'ev'
                ? (t.ev || []).find(e => e.id === card.id)
                : (t.exp || []).find(e => e.id === card.id);
            card = { ...card, sid: (it && it.sid) || card.sid || '' };
          }
          return {
            id: newId(),
            trip_id: t.sid,
            author_id: uid,
            body: String(x.text || '').slice(0, 4000),
            card,
            created_at: new Date(Math.min(x.at || Date.now(), Date.now())).toISOString()
          };
        });
        rows.forEach(x => SENDING.add(x.id));
        const r = await sb().from('trip_messages').insert(rows);
        rows.forEach(x => SENDING.delete(x.id));
        if (r.error) throw r.error;
        fresh.forEach((x, i) => {
          x.sid = rows[i].id;
          if (x.u === 'me' || !x.u) x.u = uid;
          if (rows[i].card) x.card = rows[i].card;
          km[x.sid] = [t.sid];
        });
        changed = true;
      }
      // 2) 이 기기에서 지운 메시지
      const alive = new Set(list.map(x => x.sid).filter(Boolean));
      const gone = Object.keys(km).filter(id => km[id][0] === t.sid && !alive.has(id));
      if (gone.length) {
        const r = await sb().from('trip_messages').delete().in('id', gone);
        if (r.error) throw r.error;
        gone.forEach(id => delete km[id]);
        changed = true;
      }
    }
    if (changed) {
      saveMeta(m);
      try {
        localStorage.setItem('tripnote-v4', JSON.stringify(D));
      } catch (e) {}
      if (app().chat) app().chat();
    }
  }
  // 채팅 실시간 알림: 새 메시지는 알림 내용으로 바로 넣고, 지운 메시지는 바로 빼요
  function onRemoteMsg(p) {
    const ev = p.eventType || p.type;
    const D = app().data();
    if (ev === 'INSERT' && p.new && p.new.id) {
      const r = p.new,
        t = D.trips.find(x => x.sid === r.trip_id);
      if (!t) return onRemote({ table: 'trips', new: { id: r.trip_id } });
      if (SENDING.has(r.id) || (t.msgs || []).some(x => x.sid === r.id)) return;
      const m = known();
      if (m[uid + ':msg'][r.id]) return;
      app().commit(() => {
        t.msgs = t.msgs || [];
        t.msgs.push(msgOf({ id: localId() }, r));
        t.msgs.sort((a, b) => (a.at || 0) - (b.at || 0));
      });
      m[uid + ':msg'][r.id] = [t.sid];
      saveMeta(m);
      return;
    }
    if (ev === 'DELETE' && p.old && p.old.id) {
      const id = p.old.id,
        t = D.trips.find(x => (x.msgs || []).some(y => y.sid === id));
      const m = known();
      delete m[uid + ':msg'][id];
      saveMeta(m);
      if (t) app().commit(() => (t.msgs = t.msgs.filter(y => y.sid !== id)));
    }
  }
  // 채팅에 보일 동행의 이름·프로필 사진
  async function fetchPeople(data) {
    const ids = [
      ...new Set(
        data
          .flatMap(r => [r.owner_id, ...(r.trip_members || []).map(x => x.user_id)])
          .filter(Boolean)
      )
    ];
    if (!ids.length) return {};
    try {
      const r = await sb().from('profiles').select('id, name, avatar_url').in('id', ids);
      if (r.error) return null;
      return Object.fromEntries(
        (r.data || []).map(p => [
          p.id,
          { n: p.name || '', av: /^https:\/\//.test(p.avatar_url || '') ? p.avatar_url : '' }
        ])
      );
    } catch (e) {
      return null;
    }
  }
  function peopleOf(r, all) {
    const out = {};
    [r.owner_id, ...(r.trip_members || []).map(x => x.user_id)].forEach(id => {
      if (id && all[id]) out[id] = all[id];
    });
    return out;
  }

  // ---------- 실시간 반영 ----------
  const RT_TABLES = [
    'trips',
    'trip_stops',
    'trip_members',
    'events',
    'event_categories',
    'expenses',
    'expense_splits',
    'packing_items',
    'journal_entries',
    'trip_photos',
    'trip_messages'
  ];
  let chan = null,
    rtTimer = null;
  function startRealtime() {
    if (chan || !sb() || !sb().channel) return;
    chan = sb().channel('tripnote-' + uid);
    RT_TABLES.forEach(tb =>
      chan.on('postgres_changes', { event: '*', schema: 'public', table: tb }, onRemote)
    );
    chan.subscribe();
  }
  function stopRealtime() {
    clearTimeout(rtTimer);
    if (chan) {
      try {
        sb().removeChannel(chan);
      } catch (e) {}
      chan = null;
    }
  }
  // 알림에서 어느 여행이 바뀌었는지 알아내요. 모르면(삭제 알림 등) null → 전부 다시 받아요.
  let rtIds = new Set(),
    rtAll = false;
  function tripOfChange(p) {
    const row = (p && (p.new && Object.keys(p.new).length ? p.new : p.old)) || {};
    if (p && p.table === 'trips') return row.id || null;
    if (row.trip_id) return row.trip_id;
    if (p && p.table === 'expense_splits' && row.expense_id) {
      const t = app()
        .data()
        .trips.find(t => (t.exp || []).some(x => x.sid === row.expense_id));
      return t ? t.sid : null;
    }
    return null;
  }
  function onRemote(p) {
    // 채팅은 알림에 담긴 내용을 바로 화면에 넣어요 (여행 전체를 다시 받지 않아요)
    if (p && p.table === 'trip_messages') return onRemoteMsg(p);
    if (p !== undefined) {
      const id = tripOfChange(p);
      if (id) rtIds.add(id);
      else rtAll = true;
    }
    clearTimeout(rtTimer);
    rtTimer = setTimeout(() => {
      if (!uid || stopped) return;
      if (running || (app().busy && app().busy())) return onRemote(); // 저장 중·입력 중이면 조금 뒤에
      const ids = rtAll || !rtIds.size ? null : [...rtIds];
      rtIds = new Set();
      rtAll = false;
      run(true, ids);
    }, RT_DELAY);
  }

  // 여행 사진 폴더 통째로 지우기 (지운 여행을 휴지통에서 완전히 지울 때)
  async function removeFolder(sid) {
    try {
      const ls = await sb().storage.from(BUCKET).list(sid, { limit: 1000 });
      if (!ls.error && ls.data && ls.data.length)
        await sb()
          .storage.from(BUCKET)
          .remove(ls.data.map(f => `${sid}/${f.name}`));
    } catch (e) {}
  }
  // 30일 지난 휴지통 정리 (하루에 한 번, 대표 탭만): 지운 여행의 사진 파일을 지우고 휴지통에서 빼요
  async function purgeTrash() {
    const key = 'tripnote-trash-purge:' + uid;
    try {
      if (Date.now() - (+localStorage.getItem(key) || 0) < 864e5) return;
      localStorage.setItem(key, String(Date.now()));
    } catch (e) {}
    const r = await sb().rpc('trash_expired');
    if (r.error || !Array.isArray(r.data)) return;
    for (const x of r.data) {
      if (x.kind === 'trip') await removeFolder(x.trip_id);
      else if (x.photo_path) {
        try {
          await sb().storage.from(BUCKET).remove([`${x.trip_id}/${x.photo_path}`]);
        } catch (e) {}
      }
      await sb().rpc('delete_trash', { p_id: x.id });
    }
  }

  window.TN_SYNC = {
    invites: [],
    // 로그아웃 전에 불러요: 저장·실시간을 멈추고, 돌고 있던 저장이 끝날 때까지 기다려요
    async stop() {
      stopped = true;
      clearTimeout(timer);
      stopRealtime();
      while (running && current) {
        try {
          await current;
        } catch (e) {}
      }
    },
    askAgain() {
      if (!uid) return;
      askUpload(true).then(() => schedule(0));
    },
    showInvites() {
      checkInvites(true);
    },
    joinUrl(t) {
      return t && t.ltok
        ? `${location.origin}${location.pathname}?join=${encodeURIComponent(t.ltok)}`
        : '';
    },
    // 로그인 없이 보는 공개 보기 페이지 주소
    viewUrl(t) {
      return t && t.ptok
        ? `${location.origin}${location.pathname.replace(/[^/]*$/, '')}view.html?p=${encodeURIComponent(t.ptok)}`
        : '';
    },
    // 계정 삭제: 내가 만든 여행의 사진 파일을 먼저 지우고, 서버 함수가 계정·내 여행·초대 기록을 지워요.
    // 남의 여행에 남은 내 멤버 기록은 이메일·계정 연결을 지우고 이름만 남겨요(그 여행의 경비 기록 때문이에요).
    async deleteAccount() {
      if (!uid) throw new Error('로그인이 필요해요');
      await this.stop();
      const me = uid;
      const own = await sb().from('trips').select('id').eq('owner_id', me);
      if (own.error) throw new Error('여행 목록을 불러오지 못했어요');
      const gone = await sb().from('trash').select('trip_id').eq('kind', 'trip');
      for (const r of [...(own.data || []), ...((gone.data || []).map(x => ({ id: x.trip_id })))]) {
        try {
          const ls = await sb().storage.from(BUCKET).list(r.id, { limit: 1000 });
          if (!ls.error && ls.data && ls.data.length)
            await sb()
              .storage.from(BUCKET)
              .remove(ls.data.map(f => `${r.id}/${f.name}`));
        } catch (e) {}
      }
      const del = await sb().rpc('delete_my_account');
      if (del.error) {
        stopped = false;
        schedule(0);
        throw new Error(del.error.message || '계정을 삭제하지 못했어요');
      }
      try {
        Object.keys(localStorage)
          .filter(k => k.startsWith('tripnote') || k.startsWith('sb-'))
          .forEach(k => localStorage.removeItem(k));
      } catch (e) {}
      try {
        await sb().auth.signOut({ scope: 'local' });
      } catch (e) {}
    },
    // ---------- 휴지통 ----------
    // 지우기 알림의 '되돌리기': 서버에서 이미 지웠으면 서버 휴지통에서 되돌리고 다시 불러와요.
    // 아직 서버에 지우기를 보내기 전이면 이 기기 데이터에만 다시 넣으면 돼요(putBack).
    async undo(kind, t, obj, putBack) {
      if (!uid) throw new Error('로그인이 필요해요');
      hold++;
      try {
        while (running && current) {
          try {
            await current;
          } catch (e) {}
        }
        const sid = kind === 'trip' ? t.sid : obj.sid;
        const r = await sb().rpc('restore_deleted', { p_kind: kind, p_item: sid });
        if (r.error) throw new Error(r.error.message || '되돌리지 못했어요');
        if (r.data) {
          hold--;
          await full();
          return 'server';
        }
        const m = known(),
          meta = { trip: m[uid], event: m[uid + ':ev'], expense: m[uid + ':exp'], journal: m[uid + ':jr'] }[kind];
        if (!meta || !meta[sid])
          throw new Error(kind === 'trip' ? '내가 만든 여행이 아니라서 되돌릴 수 없어요. 다시 초대받아야 해요' : '휴지통에서 찾지 못했어요');
        putBack();
        return 'local';
      } finally {
        if (hold) hold--;
        schedule();
      }
    },
    async trashList() {
      if (!uid) return [];
      const r = await sb()
        .from('trash')
        .select('id,kind,item_id,trip_id,trip_title,title,deleted_by,deleted_at')
        .order('deleted_at', { ascending: false });
      if (r.error) throw new Error(r.error.message || '휴지통을 불러오지 못했어요');
      return r.data || [];
    },
    async trashRestore(id) {
      const r = await sb().rpc('restore_trash', { p_id: id });
      if (r.error) throw new Error(r.error.message || '되돌리지 못했어요');
      await full();
      return r.data;
    },
    async trashDelete(id) {
      const r = await sb().from('trash').select('id,kind,trip_id').eq('id', id);
      const row = r.data && r.data[0];
      if (row && row.kind === 'trip') await removeFolder(row.trip_id);
      const d = await sb().rpc('delete_trash', { p_id: id });
      if (d.error) throw new Error(d.error.message || '지우지 못했어요');
    },
    // 공개 링크 켜기/끄기 (여행을 만든 사람만). 성공하면 새 토큰(끄면 '')을 돌려줘요
    async setPublic(t, on) {
      if (!uid || !t || !t.sid) throw new Error('먼저 계정에 올린 여행만 공개할 수 있어요');
      const r = await sb().rpc('set_public_link', { p_trip: t.sid, p_on: !!on });
      if (r.error) throw new Error(r.error.message || '공개 설정을 바꾸지 못했어요');
      t.ptok = r.data || '';
      return t.ptok;
    }
  };

  // ---------- 앱과 연결 ----------
  window.TN_onSave = function (D) {
    if (!uid) return;
    // 로그인한 상태에서 새로 만든 여행은 자동으로 내 계정 여행이 돼요
    D.trips.forEach(t => {
      if (!t.acct && !t.localOnly && asked && !pendingAsk.has(t.id)) t.acct = uid;
    });
    schedule();
  };

  function onUser(user) {
    const next = user ? user.id : null;
    if (next === uid) return;
    uid = next;
    asked = false;
    pulled = false;
    if (!uid) {
      stopRealtime();
      status(null);
      askLoginForJoin();
      return;
    }
    stopped = false;
    if (!leader) {
      // 다른 탭이 서버와 주고받는 중: 이 탭은 그 탭이 저장한 데이터를 보여 줘요
      adoptOther();
      if (app().loaded) app().loaded();
      status('ok', '저장됨');
      Promise.resolve().then(doJoin).then(() => checkInvites(false));
      return;
    }
    status('busy', '불러오는 중…');
    full()
      .finally(() => {
        if (app().loaded) app().loaded();
        startRealtime();
      })
      .then(doJoin)
      .then(() => checkInvites(false))
      .then(() => purgeTrash().catch(() => {}));
  }

  // ---------- 탭 여러 개 ----------
  // 다른 탭이 데이터를 저장하면(localStorage) 이 탭의 데이터도 그것으로 바꿔요.
  // 대표 탭은 저장·불러오기 중이면 끝난 뒤에 바꾸고, 바꾼 뒤 서버에 올려요(다른 탭에서 고친 것).
  let pendingAdopt = false;
  function adoptOther() {
    pendingAdopt = false;
    if (!app()) return;
    if (running) {
      pendingAdopt = true;
      return;
    }
    if (app().busy && app().busy()) {
      // 입력 중이면 조금 뒤에 (화면을 다시 그리면 입력이 끊겨요)
      pendingAdopt = true;
      setTimeout(() => pendingAdopt && adoptOther(), 700);
      return;
    }
    let n = null;
    try {
      n = JSON.parse(localStorage.getItem('tripnote-v4'));
    } catch (e) {}
    if (!n || !Array.isArray(n.trips)) return;
    // noSave: 받은 내용을 다시 저장하지 않아요 (다른 탭에 같은 내용이 되돌아가는 메아리를 막아요)
    const changed = app().commit(
      D => {
        Object.keys(D).forEach(k => delete D[k]);
        Object.assign(D, n);
      },
      { ifChanged: true, noSave: true }
    );
    if (changed && leader && uid) schedule();
  }
  window.addEventListener('storage', e => {
    if (e.key !== 'tripnote-v4' || !e.newValue || !app()) return;
    if (e.newValue === JSON.stringify(app().data())) return;
    adoptOther();
  });
  if (!leader) {
    navigator.locks.request('tripnote-sync', () => {
      // 대표 탭이 됐어요 (처음 연 탭이거나, 대표였던 탭이 닫혔어요)
      leader = true;
      adoptOther();
      if (uid && !stopped) {
        full().finally(() => startRealtime());
      }
      return new Promise(() => {}); // 이 탭이 닫힐 때까지 쥐고 있어요
    });
  }

  // auth.js보다 먼저 또는 나중에 불려도 동작하도록
  function hook() {
    const A = window.TN_AUTH;
    if (!A || !app()) return false;
    const orig = window.TN_onAuth;
    window.TN_onAuth = function (u) {
      if (orig) orig(u);
      if (!u && uid === null) askLoginForJoin();
      onUser(u);
    };
    if (A.ready) {
      if (A.user) onUser(A.user);
      else askLoginForJoin();
    }
    return true;
  }
  if (!hook()) {
    document.addEventListener('DOMContentLoaded', hook, { once: true });
  }

  window.addEventListener('online', () => {
    if (uid) full();
  });
  // 실시간 알림을 놓쳤을 때를 대비해 2분마다 한 번 더 불러와요 (화면을 보고 있을 때만)
  setInterval(() => {
    if (
      uid &&
      !stopped &&
      !running &&
      document.visibilityState === 'visible' &&
      !(app().busy && app().busy())
    )
      full().then(() => checkInvites(false));
  }, 120000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && uid && !running) full();
  });
})();
