/* 여행 노트 — 데이터와 상태
 * 저장된 여행(D), 화면 상태(S), 일정 분류, 멤버, 섹션 목록
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
const DCATS = [
  { k: 'fly', n: '항공', c: '#6a5cff' },
  { k: 'move', n: '이동', c: '#2f7fd6' },
  { k: 'stay', n: '숙소', c: '#0b8584' },
  { k: 'food', n: '식사', c: '#e0962b' },
  { k: 'see', n: '관광', c: '#f2522e' },
  { k: 'shop', n: '쇼핑', c: '#d23f84' },
  { k: 'rest', n: '휴식', c: '#1aa36b' },
  { k: 'etc', n: '기타', c: '#7b7f88' }
];
const ECATS = [
  ['교통', '#2f7fd6'],
  ['숙소', '#0b8584'],
  ['식비', '#e0962b'],
  ['관광', '#f2522e'],
  ['쇼핑', '#d23f84'],
  ['기타', '#7b7f88']
];
const EV2EX = { fly: '교통', move: '교통', stay: '숙소', food: '식비', see: '관광', shop: '쇼핑' };
const ME = { name: '김여행', email: 'traveler@example.com' };
const own = () => ({ id: 'me', email: ME.email, role: 'owner', st: 'ok' });
const E = (d, s, e, title, cat, loc = '', memo = '') => ({
  id: uid(),
  d,
  s,
  e,
  title,
  cat,
  loc,
  memo
});
const seed = () => ({
  me: { ...ME },
  set: { unit: 'C', lang: 'ko', theme: 'system', n1: true, n2: true, n3: false },
  trips: [
    {
      id: 'jp26',
      title: '연말 일본 도쿄·간사이',
      start: '2026-12-24',
      end: '2026-12-29',
      status: 'plan',
      stops: [
        { co: 'JP', c: '도쿄', from: '2026-12-24', to: '2026-12-26' },
        { co: 'JP', c: '교토', from: '2026-12-26', to: '2026-12-27' },
        { co: 'JP', c: '오사카', from: '2026-12-27', to: '2026-12-29' }
      ],
      members: [
        own(),
        { id: 'm1', name: '민지', email: 'minji@example.com', role: 'editor', st: 'ok' },
        { id: 'm2', name: '준호', email: 'junho@example.com', role: 'editor', st: 'ok' },
        { id: 'm3', name: '서연', email: 'seoyeon@example.com', role: 'viewer', st: 'pending' }
      ],
      access: 'restricted',
      lrole: 'viewer',
      fbook: {},
      hbook: {},
      cats: [],
      ev: [
        E(
          '2026-12-24',
          '09:00',
          '10:00',
          '인천공항 T2 집합',
          'move',
          '인천국제공항 제2터미널',
          '3층 체크인 카운터 앞'
        ),
        E('2026-12-24', '11:00', '13:30', '인천 → 나리타', 'fly', '', '좌석 미리 지정하기'),
        E('2026-12-24', '14:00', '15:30', '스카이라이너 · 신주쿠 이동', 'move', '나리타 공항역'),
        E('2026-12-24', '16:00', '17:00', '숙소 체크인', 'stay', '신주쿠'),
        E(
          '2026-12-24',
          '19:00',
          '21:00',
          '오모이데요코초 저녁',
          'food',
          '오모이데요코초',
          '야키토리 골목'
        ),
        E('2026-12-25', '09:00', '11:00', '센소지', 'see', '센소지 아사쿠사'),
        E('2026-12-25', '12:00', '13:00', '우에노 점심', 'food', '우에노'),
        E('2026-12-25', '13:30', '15:30', '아메요코 시장', 'shop', '아메요코'),
        E(
          '2026-12-25',
          '16:30',
          '18:30',
          '도쿄 스카이트리',
          'see',
          '도쿄 스카이트리',
          '해 질 무렵 입장권 예약함'
        ),
        E('2026-12-26', '09:00', '10:00', '체크아웃', 'stay', '신주쿠'),
        E('2026-12-26', '10:30', '13:00', '신칸센 노조미 → 교토', 'move', '도쿄역'),
        E('2026-12-26', '15:00', '17:00', '기요미즈데라', 'see', '기요미즈데라'),
        E('2026-12-26', '18:00', '19:00', '료칸 체크인', 'stay', '기온'),
        E('2026-12-27', '07:30', '09:30', '후시미 이나리', 'see', '후시미 이나리 신사'),
        E('2026-12-27', '13:00', '14:00', '교토 → 오사카', 'move', '교토역'),
        E('2026-12-27', '18:00', '20:00', '도톤보리 먹방', 'food', '도톤보리')
      ],
      exp: [
        {
          id: uid(),
          x: '항공권 3인',
          a: 690000,
          cur: 'KRW',
          payer: 'me',
          split: ['me', 'm1', 'm2'],
          cat: '교통',
          d: '2026-11-20'
        },
        {
          id: uid(),
          x: '신칸센 도쿄→교토 3인',
          a: 42000,
          cur: 'JPY',
          payer: 'm1',
          split: ['me', 'm1', 'm2'],
          cat: '교통',
          d: '2026-12-26'
        },
        {
          id: uid(),
          x: '교토 료칸 1박',
          a: 240000,
          cur: 'KRW',
          payer: 'm2',
          split: ['me', 'm1', 'm2'],
          cat: '숙소',
          d: '2026-12-01'
        },
        {
          id: uid(),
          x: '오모이데요코초 저녁',
          a: 9600,
          cur: 'JPY',
          payer: 'me',
          split: ['me', 'm1'],
          cat: '식비',
          d: '2026-12-24'
        }
      ],
      pack: [
        { x: '여권', d: true },
        { x: '트래블 카드', d: true },
        { x: '돼지코 어댑터', d: false },
        { x: '보조배터리', d: false },
        { x: '두꺼운 패딩', d: false }
      ]
    },
    {
      id: 'bk25',
      title: '여름 방콕 혼자 여행',
      start: '2025-08-12',
      end: '2025-08-16',
      status: 'done',
      stops: [{ co: 'TH', c: '방콕', from: '2025-08-12', to: '2025-08-16' }],
      members: [own()],
      access: 'restricted',
      lrole: 'viewer',
      fbook: {
        air: '대한항공',
        no: 'KE651',
        od: '09:05',
        oa: '13:00',
        rd: '14:20',
        ra: '21:50',
        price: 520000
      },
      hbook: {
        0: { name: '실롬 하우스 레지던스', addr: 'Silom, Bangkok', ci: '15:00', co: '11:00' }
      },
      cats: [],
      ev: [
        E('2025-08-13', '09:00', '11:30', '왕궁과 왓 프라깨우', 'see', '왕궁'),
        E('2025-08-13', '17:30', '19:00', '왓 아룬 일몰', 'see', '왓 아룬')
      ],
      exp: [
        {
          id: uid(),
          x: '항공권',
          a: 520000,
          cur: 'KRW',
          payer: 'me',
          split: ['me'],
          cat: '교통',
          d: '2025-07-01'
        },
        {
          id: uid(),
          x: '호텔 4박',
          a: 9800,
          cur: 'THB',
          payer: 'me',
          split: ['me'],
          cat: '숙소',
          d: '2025-08-12'
        },
        {
          id: uid(),
          x: '짜뚜짝 시장 쇼핑',
          a: 2400,
          cur: 'THB',
          payer: 'me',
          split: ['me'],
          cat: '쇼핑',
          d: '2025-08-14'
        },
        {
          id: uid(),
          x: '루프톱 바',
          a: 1100,
          cur: 'THB',
          payer: 'me',
          split: ['me'],
          cat: '식비',
          d: '2025-08-15'
        }
      ],
      pack: [],
      rate: 4,
      memo: '스콜이 매일 왔지만 짜뚜짝 시장과 루프톱 바는 최고였다.',
      pics: [],
      jr: [
        {
          id: uid(),
          d: '2025-08-12',
          at: new Date(2025, 7, 12, 21, 40).getTime(),
          text: '수완나품 도착. 공항철도 타고 숙소까지 40분. 공기부터 다르다.',
          pic: ''
        },
        {
          id: uid(),
          d: '2025-08-13',
          at: new Date(2025, 7, 13, 11, 50).getTime(),
          text: '왕궁은 생각보다 훨씬 화려했다. 긴 바지 챙기길 잘했다.',
          pic: ''
        },
        {
          id: uid(),
          d: '2025-08-13',
          at: new Date(2025, 7, 13, 19, 10).getTime(),
          text: '왓 아룬 일몰 보다가 스콜 만남. 그래도 사진은 건졌다.',
          pic: ''
        },
        {
          id: uid(),
          d: '2025-08-14',
          at: new Date(2025, 7, 14, 13, 5).getTime(),
          text: '짜뚜짝 시장 코코넛 아이스크림 최고.',
          pic: ''
        }
      ]
    },
    {
      id: 'eu24',
      title: '가을 파리·바르셀로나',
      start: '2024-10-03',
      end: '2024-10-10',
      status: 'done',
      stops: [
        { co: 'FR', c: '파리', from: '2024-10-03', to: '2024-10-07' },
        { co: 'ES', c: '바르셀로나', from: '2024-10-07', to: '2024-10-10' }
      ],
      members: [
        own(),
        { id: 'm2', name: '준호', email: 'junho@example.com', role: 'editor', st: 'ok' },
        { id: 'm4', name: '하늘', email: 'haneul@example.com', role: 'editor', st: 'ok' }
      ],
      access: 'restricted',
      lrole: 'viewer',
      fbook: { air: '에어프랑스', no: 'AF267', od: '10:25', oa: '17:55', rd: '12:10', ra: '23:59' },
      hbook: {
        0: { name: '마레 아파트먼트', addr: 'Le Marais, Paris', ci: '16:00', co: '10:00' },
        1: { name: '에이샴플레 테라스 호텔', addr: 'Eixample, Barcelona', ci: '15:00', co: '11:00' }
      },
      cats: [],
      ev: [],
      exp: [
        {
          id: uid(),
          x: '항공권 3인',
          a: 3900000,
          cur: 'KRW',
          payer: 'm2',
          split: ['me', 'm2', 'm4'],
          cat: '교통',
          d: '2024-08-10'
        },
        {
          id: uid(),
          x: '파리 아파트 4박',
          a: 980,
          cur: 'EUR',
          payer: 'me',
          split: ['me', 'm2', 'm4'],
          cat: '숙소',
          d: '2024-10-03',
          done: true
        },
        {
          id: uid(),
          x: '루브르 입장권',
          a: 66,
          cur: 'EUR',
          payer: 'm4',
          split: ['me', 'm2', 'm4'],
          cat: '관광',
          d: '2024-10-05'
        }
      ],
      pack: [],
      rate: 5,
      memo: '사그라다 파밀리아는 오후 입장을 강력 추천.',
      pics: []
    }
  ]
});
let D;
try {
  D = JSON.parse(localStorage.getItem('tripnote-v4'));
} catch (e) {}
const LOGIN = !!(window.TN_CONFIG && TN_CONFIG.supabaseUrl && TN_CONFIG.supabaseKey);
// 로그인 필수 모드 (GitHub 버전)
if (!D || !Array.isArray(D.trips)) D = { ...seed(), trips: [] };
// 처음에는 빈 상태로 시작해요
const home = () => {
  const up = D.trips
    .filter(t => t.status === 'plan')
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  return up
    ? { view: 'trip', id: up.id }
    : D.trips.length
      ? { view: 'past', id: '' }
      : { view: 'new', id: '' };
};
const save = () => {
  try {
    localStorage.setItem('tripnote-v4', JSON.stringify(D));
  } catch (e) {}
  if (typeof window.TN_onSave === 'function') window.TN_onSave(D);
};
const S = {
  ...home(),
  boot: LOGIN,
  sec: '',
  sort: 'price',
  mob: matchMedia('(max-width:820px)').matches,
  hide: new Set(),
  pick: null,
  tts: null,
  focus: '',
  bc: 'KRW',
  nf: { t: '', dest: null, s: addD(TODAY, 30), e: addD(TODAY, 34) }
};
const T = () => D.trips.find(t => t.id === S.id);
let moved = 0;
D.trips.forEach(t => {
  if (t.status === 'plan' && t.end < TODAY && !t.keep) {
    t.status = 'done';
    t.rate = t.rate || 0;
    t.pics = t.pics || [];
    moved++;
  }
});
const okM = t => t.members.filter(m => m.st === 'ok');
const mName = (t, id) => {
  const m = t.members.find(x => x.id === id);
  return !m
    ? '(나간 사람)'
    : m.id === 'me'
      ? D.me.name
      : m.name || (m.email || '').split('@')[0] || '(이름 없음)';
};
const mIdx = (t, id) =>
  Math.max(
    0,
    t.members.findIndex(x => x.id === id)
  );
const avatar = (t, m) =>
  `<span class="av ${m.st === 'pending' ? 'pd' : ''}" style="background:${COL[mIdx(t, m.id) % COL.length]}" title="${esc(mName(t, m.id))}${m.st === 'pending' ? ' (초대 대기)' : ''}">${esc(mName(t, m.id).slice(0, 1))}</span>`;
const cats = t => DCATS.concat(t.cats || []);
const catOf = (t, k) => cats(t).find(c => c.k === k) || DCATS[7];
const stopOn = (t, d) => {
  let c = t.stops[0];
  for (const s of t.stops) if (s.from <= d && d <= s.to) c = s;
  return c;
};
const curs = t => [
  ...new Set(
    t.stops
      .map(s => ci(s).cur)
      .filter(c => c !== 'KRW')
      .map(fxc)
  )
];
const nights = t => diff(t.start, t.end);
const totK = t => t.exp.reduce((a, e) => a + toK(e.a, e.cur), 0);
const sname = s => `${ci(s).n}`;
const SECS = [
  ['dates', '여행 날짜', 'cal'],
  ['places', '여행지', 'pin'],
  ['flight', '항공권', 'pl'],
  ['weather', '날씨', 'wx'],
  ['fx', '환율', 'fx'],
  ['hotel', '숙소', 'bed'],
  ['sched', '일정표', 'clk'],
  ['budget', '경비', 'won'],
  ['pack', '준비물', 'chk'],
  ['docs', '여행 문서', 'doc']
];
const SECM = Object.fromEntries(
  [
    ...SECS,
    ['review', '여행 기록', 'pen'],
    ['spots', '추천 장소', 'star'],
    ['food', '식당', 'fork']
  ].map(s => [s[0], s])
);
const secList = t =>
  (t.status === 'done'
    ? ['review', 'dates', 'places', 'flight', 'hotel', 'sched', 'budget', 'docs']
    : [
        'dates',
        'places',
        'flight',
        'weather',
        'fx',
        'hotel',
        'spots',
        'food',
        'sched',
        'review',
        'budget',
        'pack',
        'docs'
      ]
  ).map(k => SECM[k]);
/* 항목 화면 왼쪽의 세로 메뉴 (상단 가로 메뉴와 같은 순서·묶음). 넓은 화면에서만 보이고, 좁으면 가로 메뉴를 써요 */
const subNav = t => {
  const have = new Map(secList(t).map(s => [s[0], s])),
    k = S.sec || '',
    done = t.status === 'done',
    more = !done || S.snMore || (k && k !== 'review');
  const grp = done ? [['review'], ...TGRP.map(g => g.filter(x => x !== 'review'))] : TGRP;
  const btns = g =>
    g
      .filter(x => have.has(x))
      .map(x => {
        const s = have.get(x);
        return `<button class="tsi ${x === k ? 'on' : ''}" data-sec="${x}" ${x === k ? 'aria-current="page"' : ''}>${ic(s[2], 15)}<span>${s[1]}</span></button>`;
      })
      .join('');
  /* 다녀온 여행: 여행 기록을 맨 위에 두고, 나머지 항목은 '추가 정보 보기'를 눌러야 보여요 */
  const toggle = done
    ? `<button class="tsm" data-snmore="${more ? 0 : 1}" aria-expanded="${more}"><span>${more ? '추가 정보 접기' : '추가 정보 보기'}</span><b aria-hidden="true">${more ? '▴' : '▾'}</b></button>`
    : '';
  const parts = done
    ? [btns(grp[0]), toggle, ...(more ? grp.slice(1).map(btns) : [])]
    : grp.map(btns);
  return `<nav class="snav" aria-label="${esc(t.title)} 항목"><button class="snt" data-sec="" title="대시보드로">${ic('back', 14)}<span>${esc(t.title)}</span></button>${parts.filter(Boolean).join('<i class="tsis"></i>')}</nav>`;
};
const setSec = s => {
  S.sec = s;
  S.tts = null;
  S.focus = '';
  if (s === 'sched') {
    const t = T(),
      n = nowInfo(t);
    if (t && n.d >= t.start && n.d <= t.end) {
      S.focus = n.d;
      S.vday = n.d;
    }
  }
};
