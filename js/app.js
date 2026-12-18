/* 여행 노트 — 화면과 동작
 * 모든 코드는 { } 블록 안에 있어서 전역 변수를 더럽히지 않아요. 데이터는 data.js에서 와요.
 */
{
  const $ = s => document.querySelector(s);
  const esc = v =>
    String(v ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const p2 = n => String(n).padStart(2, '0');
  const pd = s => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const fd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const addD = (s, n) => {
    const d = pd(s);
    d.setDate(d.getDate() + n);
    return fd(d);
  };
  const span = (a, b) => {
    const r = [];
    let c = a;
    while (c <= b && r.length < 45) {
      r.push(c);
      c = addD(c, 1);
    }
    return r;
  };
  const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const WK = '일월화수목금토';
  const md = s => {
    const d = pd(s);
    return `${d.getMonth() + 1}.${d.getDate()}`;
  };
  const mdw = s => `${md(s)} (${WK[pd(s).getDay()]})`;
  const TODAY = fd(new Date());
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const rng = seed => {
    let s = 0;
    for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) % 2147483647;
    s = s || 7;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  const tm = s => {
    const [h, m] = s.split(':').map(Number);
    return h * 60 + m;
  };
  const ft = m => (m >= 1440 ? '23:59' : `${p2(Math.floor(m / 60))}:${p2(m % 60)}`);
  const shw = s => (s === '23:59' ? '24:00' : s);
  const COL = [
    '#1b74e4',
    '#0a95a5',
    '#6a5cff',
    '#e0962b',
    '#d23f84',
    '#2f9e5a',
    '#e5484d',
    '#9b4dca'
  ];
  const uid = () => Math.random().toString(36).slice(2, 9);

  /* 국가·도시: 코드|이름|통화|대륙|도시,위도,경도;... */
  const CO = {};
  RAW.trim()
    .split('\n')
    .forEach(l => {
      const [id, n, cur, ct, cs] = l.split('|');
      CO[id] = {
        id,
        n,
        cur,
        ct,
        cities: cs.split(';').map(x => {
          const [a, b, c] = x.split(',');
          return { n: a, lat: +b, lon: +c };
        })
      };
    });
  const CTS = ['전체', '아시아', '중동', '유럽', '북아메리카', '중남미', '오세아니아', '아프리카'];

  const PRICY = new Set(
    'CH NO IS DK SE FI GB IE FR NL BE LU DE AT IT ES US CA AU NZ JP SG HK MC AE QA IL MV SC BS BB PF NC GU MP'.split(
      ' '
    )
  );
  const CHEAP = new Set(
    'VN TH PH ID KH LA MM NP LK IN BD PK UZ KG TJ EG MA GE AM BO PE CO MX GT MN'.split(' ')
  );
  const PAL = [
    '#f2522e',
    '#0b8584',
    '#6a5cff',
    '#e0962b',
    '#d23f84',
    '#2f7fd6',
    '#1aa36b',
    '#9b4dca',
    '#c0392b',
    '#16808f'
  ];
  const dist = (a, b, c, d) => {
    const r = Math.PI / 180,
      x =
        Math.sin(((c - a) * r) / 2) ** 2 +
        Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(x));
  };
  const CC = {};
  function ci(s) {
    const k = s.co + '|' + s.c;
    if (CC[k]) return CC[k];
    const co = CO[s.co] || CO.JP;
    const b = co.cities.find(x => x.n === s.c) || co.cities[0];
    const lat = b.lat,
      al = Math.abs(lat);
    const km = dist(37.46, 126.44, lat, b.lon),
      hrs = Math.max(1, km / 780 + 0.5);
    const g = {
      n: s.c,
      co: co.n,
      cid: co.id,
      cur: co.cur,
      ap: '',
      lat,
      lon: b.lon,
      hrs,
      fl: Math.round((80000 + km * 120) / 1000) * 1000,
      ht: PRICY.has(co.id) ? 190000 : CHEAP.has(co.id) ? 70000 : 120000,
      hi: [...Array(12)].map((_, m) =>
        Math.round(
          31 -
            0.33 * al +
            (al < 23 ? 3 : 0) +
            Math.min(17, al * 0.3) * Math.cos((2 * Math.PI * (m - (lat >= 0 ? 6.5 : 0.5))) / 12)
        )
      ),
      wet: Array(12).fill(al < 23 ? 0.4 : 0.28),
      cl: PAL[[...k].reduce((a, c) => a + c.charCodeAt(0), 0) % PAL.length],
      areas: ['시내 중심', '구시가지', '중앙역', '강변'],
      air:
        km < 2500
          ? ['대한항공', '아시아나항공', '제주항공', '진에어', '티웨이항공']
          : km < 6000
            ? ['대한항공', '아시아나항공', '캐세이퍼시픽', '싱가포르항공', '타이항공']
            : [
                '대한항공',
                '아시아나항공',
                '에미레이트항공',
                '카타르항공',
                '터키항공',
                '루프트한자'
              ],
      spots: [
        ['구시가지 산책', '거리', `${s.c}의 옛 골목과 광장을 천천히 걸어 보세요.`],
        ['현지 시장', '시장', '아침 시장에서 제철 과일과 길거리 음식.'],
        ['대표 박물관', '박물관', '도시의 역사를 한 번에 훑을 수 있어요.'],
        ['전망 포인트', '전망', '해 질 무렵 도시 전경.'],
        ['맛집 거리', '먹거리', '현지인이 많이 찾는 식당가.']
      ],
      generic: true
    };
    return (CC[k] = RICH[k] ? { ...g, ...RICH[k], generic: false } : g);
  }

  const CURN = {
    KRW: '원',
    USD: '미국 달러',
    EUR: '유로',
    JPY: '일본 엔',
    GBP: '영국 파운드',
    CNY: '중국 위안',
    HKD: '홍콩 달러',
    TWD: '대만 달러',
    THB: '태국 바트',
    VND: '베트남 동',
    SGD: '싱가포르 달러',
    MYR: '말레이시아 링깃',
    IDR: '인도네시아 루피아',
    PHP: '필리핀 페소',
    AUD: '호주 달러',
    NZD: '뉴질랜드 달러',
    CAD: '캐나다 달러',
    CHF: '스위스 프랑',
    TRY: '튀르키예 리라',
    AED: 'UAE 디르함',
    INR: '인도 루피',
    CZK: '체코 코루나',
    HUF: '헝가리 포린트'
  };
  const SYM = {
    KRW: '₩',
    USD: '$',
    EUR: '€',
    JPY: '¥',
    GBP: '£',
    THB: '฿',
    VND: '₫',
    CNY: '元',
    TWD: 'NT$',
    HKD: 'HK$',
    SGD: 'S$',
    AUD: 'A$',
    CAD: 'C$',
    PHP: '₱'
  };
  const fxc = c => (FXR[c] ? c : 'USD');
  /* 실제 환율 (Frankfurter, 대체: fawazahmed0 currency-api) — 하루 단위 데이터 */
  const lsGet = (k, f) => {
      try {
        return JSON.parse(localStorage.getItem(k)) || f;
      } catch (e) {
        return f;
      }
    },
    lsSet = (k, v) => {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    };
  const FXK = 'tripnote-fx-v1';
  let FXL = null;
  function fxApply(o) {
    if (!o || !o.rates) return;
    for (const [c, v] of Object.entries(o.rates)) if (v > 0 && isFinite(v)) FXR[c] = v;
    FXL = { date: o.date, src: o.src };
  }
  async function loadFX() {
    if (!LIVE) return;
    const c = lsGet(FXK, null);
    if (c) {
      fxApply(c);
      if (Date.now() - c.t < 6 * 36e5) return;
    }
    const tries = [
      async () => {
        const r = await fetch('https://api.frankfurter.dev/v2/rates?base=KRW');
        if (!r.ok) throw 0;
        const a = await r.json(),
          rates = {};
        let date = '';
        for (const x of a)
          if (x.rate > 0) {
            rates[x.quote] = 1 / x.rate;
            if (x.date > date) date = x.date;
          }
        return { rates, date, src: 'Frankfurter' };
      },
      ...[
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/krw.min.json',
        'https://latest.currency-api.pages.dev/v1/currencies/krw.min.json'
      ].map(u => async () => {
        const r = await fetch(u);
        if (!r.ok) throw 0;
        const j = await r.json(),
          rates = {};
        for (const [k, v] of Object.entries(j.krw || {}))
          if (v > 0 && /^[a-z]{3}$/.test(k)) rates[k.toUpperCase()] = 1 / v;
        return { rates, date: j.date, src: 'currency-api' };
      })
    ];
    for (const f of tries) {
      try {
        const o = await f();
        if (Object.keys(o.rates).length < 5) continue;
        o.t = Date.now();
        lsSet(FXK, o);
        fxApply(o);
        liveRender();
        return;
      } catch (e) {}
    }
  }
  const FXSK = 'tripnote-fxs-v1',
    FXS = lsGet(FXSK, {}),
    FXSI = new Set(),
    FXSF = {};
  const FXDAYS = { '1w': 7, '1m': 31, '3m': 92, '1y': 366 };
  function fxLive(c, r) {
    const k = c + '|' + r,
      hit = FXS[k];
    if (hit && Date.now() - hit.t < 12 * 36e5) return hit;
    if (!FXSI.has(k) && !(FXSF[k] > Date.now())) {
      FXSI.add(k);
      (async () => {
        try {
          const u = fxu(c);
          const q = await fetch(
            `https://api.frankfurter.dev/v2/rates?base=KRW&quotes=${c}&from=${addD(TODAY, -FXDAYS[r])}${r === '1y' ? '&group=week' : ''}`
          );
          if (!q.ok) throw 0;
          const m = new Map();
          for (const x of await q.json())
            if (x.rate > 0 && x.quote === c) m.set(x.date, u / x.rate);
          const P = [...m]
            .sort((a, b) => (a[0] < b[0] ? -1 : 1))
            .map(([d, v]) => ({ v, t: pd(d).getTime() }));
          if (P.length < 2) throw 0;
          FXS[k] = { P, t: Date.now() };
          lsSet(FXSK, FXS);
        } catch (e) {
          FXSF[k] = Date.now() + 10 * 6e4;
        }
        FXSI.delete(k);
        liveRender();
      })();
    }
    return hit || null;
  }
  const fxu = c => (c === 'JPY' ? 100 : FXR[c] < 0.1 ? 1000 : FXR[c] < 1 ? 100 : 1);
  const ZD = new Set([
    'KRW',
    'JPY',
    'VND',
    'IDR',
    'KHR',
    'LAK',
    'MMK',
    'UZS',
    'MNT',
    'CLP',
    'PYG',
    'COP',
    'KZT',
    'HUF',
    'ISK',
    'TZS',
    'UGX',
    'RWF',
    'MGA',
    'XOF',
    'XAF',
    'KES',
    'LKR',
    'PKR',
    'NGN',
    'ARS'
  ]);
  const money = (v, c) => {
    const n = (ZD.has(c) ? Math.round(v) : Math.round(v * 100) / 100).toLocaleString('ko-KR', {
      maximumFractionDigits: ZD.has(c) ? 0 : 2
    });
    return c === 'KRW' ? n + '원' : SYM[c] ? SYM[c] + n : n + ' ' + c;
  };
  const toK = (a, c) => (c === 'KRW' ? a : a * (FXR[c] || FXR.USD));
  const fromK = (k, c) => (c === 'KRW' ? k : k / (FXR[c] || FXR.USD));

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
  const EV2EX = {
    fly: '교통',
    move: '교통',
    stay: '숙소',
    food: '식비',
    see: '관광',
    shop: '쇼핑'
  };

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
        fbook: {
          air: '에어프랑스',
          no: 'AF267',
          od: '10:25',
          oa: '17:55',
          rd: '12:10',
          ra: '23:59'
        },
        hbook: {
          0: { name: '마레 아파트먼트', addr: 'Le Marais, Paris', ci: '16:00', co: '10:00' },
          1: {
            name: '에이샴플레 테라스 호텔',
            addr: 'Eixample, Barcelona',
            ci: '15:00',
            co: '11:00'
          }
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
  const LOGIN = !!(window.TN_CONFIG && TN_CONFIG.supabaseUrl && TN_CONFIG.supabaseKey); // 로그인 필수 모드 (GitHub 버전)
  if (!D || !Array.isArray(D.trips)) D = { ...seed(), trips: [] }; // 처음에는 빈 상태로 시작해요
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
  /* 실제 날씨 (Open-Meteo, GitHub 버전에서만) — 16일 이내는 예보, 지난 날짜는 기록, 그 밖은 평년 기후로 추정 */
  const LIVE = LOGIN || !!(window.TN_CONFIG && TN_CONFIG.live);
  const WXK = 'tripnote-wx-v1',
    WXC = lsGet(WXK, {}),
    WXQ = new Map(),
    WXF = {},
    WXI = new Set();
  let WXT = 0;
  const wxCode = c =>
    c == null
      ? 'cloud'
      : c <= 1
        ? 'sun'
        : c <= 48
          ? 'cloud'
          : (c >= 71 && c <= 77) || c === 85 || c === 86
            ? 'snow'
            : 'rain';
  const wxKind = d => {
    const n = diff(TODAY, d);
    return n > 15 ? '' : n >= -30 ? 'f' : 'a';
  };
  function wxLive(st, d) {
    if (!LIVE) return null;
    const c = ci(st);
    if (c.lat == null) return null;
    const kind = wxKind(d);
    if (!kind) return null;
    const loc = c.lat.toFixed(2) + ',' + c.lon.toFixed(2),
      hit = WXC[loc + '|' + d];
    if (hit && (hit.s === 'a' || Date.now() - hit.t < 3 * 36e5)) return hit;
    const g = loc + '|' + kind;
    if (!WXI.has(g) && !(WXF[g] > Date.now())) {
      if (!WXQ.has(g)) WXQ.set(g, new Set());
      WXQ.get(g).add(d);
      clearTimeout(WXT);
      WXT = setTimeout(wxFlush, 30);
    }
    return hit || null;
  }
  async function wxFlush() {
    const jobs = [...WXQ];
    WXQ.clear();
    let got = false;
    await Promise.all(
      jobs.map(async ([g, ds]) => {
        const [loc, kind] = g.split('|'),
          [la, lo] = loc.split(','),
          dl = [...ds].sort();
        WXI.add(g);
        const base =
          kind === 'f'
            ? 'https://api.open-meteo.com/v1/forecast'
            : 'https://archive-api.open-meteo.com/v1/archive';
        const v =
          kind === 'f'
            ? 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
            : 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum';
        try {
          const r = await fetch(
            `${base}?latitude=${la}&longitude=${lo}&daily=${v}&timezone=auto&start_date=${dl[0]}&end_date=${dl.at(-1)}`
          );
          if (!r.ok) throw 0;
          const j = await r.json(),
            D_ = j.daily || {};
          (D_.time || []).forEach((day, i) => {
            const hi = D_.temperature_2m_max?.[i],
              lo2 = D_.temperature_2m_min?.[i];
            if (hi == null || lo2 == null) return;
            const k = wxCode(D_.weather_code?.[i]),
              pp = D_.precipitation_probability_max?.[i],
              ps = D_.precipitation_sum?.[i];
            WXC[loc + '|' + day] = {
              hi: Math.round(hi),
              lo: Math.round(lo2),
              k,
              pop:
                pp != null
                  ? Math.round(pp)
                  : ps != null
                    ? ps >= 1
                      ? 100
                      : 0
                    : k === 'rain' || k === 'snow'
                      ? 60
                      : 10,
              s: kind,
              t: Date.now()
            };
            got = true;
          });
        } catch (e) {
          WXF[g] = Date.now() + 10 * 6e4;
        }
        WXI.delete(g);
      })
    );
    if (got) {
      const ks = Object.keys(WXC);
      if (ks.length > 600)
        ks.sort((a, b) => WXC[a].t - WXC[b].t)
          .slice(0, ks.length - 600)
          .forEach(k => delete WXC[k]);
      lsSet(WXK, WXC);
      liveRender();
    }
  }
  /* 백그라운드 데이터가 도착했을 때: 입력 중이면 잠시 미뤘다가 다시 그림 */
  const isBusy = () =>
    !!DG ||
    !!S.cp ||
    !!(
      document.activeElement &&
      document.activeElement.matches &&
      document.activeElement.matches('input,textarea,select,[contenteditable="true"]')
    ) ||
    !!document.querySelector('#ov.on #md form');
  function liveRender() {
    clearTimeout(liveRender.t);
    liveRender.t = setTimeout(
      () => {
        if (S.boot) return;
        if (isBusy()) return liveRender();
        S.ks = 1;
        render();
      },
      isBusy() ? 1500 : 60
    );
  }
  function wx(st, d) {
    const L = wxLive(st, d);
    if (L) return { hi: L.hi, lo: L.lo, k: L.k, pop: L.pop, src: L.s };
    const c = ci(st),
      m = pd(d).getMonth(),
      r = rng(st.c + d);
    const hi = Math.round(c.hi[m] + (r() - 0.5) * 4);
    const lo = hi - Math.round(5 + r() * 4);
    const x = r(),
      p = c.wet[m];
    const k = x < p * 0.6 ? 'rain' : x < p + 0.15 ? 'cloud' : 'sun';
    return {
      hi,
      lo,
      k,
      pop: Math.round(k === 'rain' ? 55 + r() * 35 : k === 'cloud' ? 20 + r() * 25 : r() * 12),
      src: 'e'
    };
  }
  const deg = v => (D.set.unit === 'F' ? Math.round((v * 9) / 5 + 32) + '°' : v + '°');
  const ico = k =>
    k === 'snow'
      ? '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.2A3.6 3.6 0 0 1 17.5 15z" fill="#a9b1bd"/><g fill="#7fb6e6"><circle cx="8" cy="19" r="1.3"/><circle cx="12" cy="21" r="1.3"/><circle cx="16" cy="19" r="1.3"/></g></svg>'
      : k === 'sun'
        ? '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#f5a623"/><g stroke="#f5a623" stroke-width="2" stroke-linecap="round"><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g></svg>'
        : `<svg width="24" height="24" viewBox="0 0 24 24"><path d="M7 17a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.2A3.6 3.6 0 0 1 17.5 17z" fill="#a9b1bd"/>${k === 'rain' ? '<g stroke="#3b8fd9" stroke-width="2" stroke-linecap="round"><path d="M9 19l-1 3M13 19l-1 3M17 19l-1 3"/></g>' : ''}</svg>`;
  const WXN = { sun: '맑음', cloud: '구름', rain: '비', snow: '눈' };
  const WXS = { f: '예보', a: '기록', e: '평년' };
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
  const I = {
    cal: '<path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    pl: '<path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5v5.5l-2 1.5V22l3.5-1 3.5 1v-1.5l-2-1.5V13z"/>',
    wx: '<circle cx="8" cy="9" r="3"/><path d="M8 3v1M3 9h1M4.5 5.5l.7.7M9 19a4 4 0 0 1 0-8 5 5 0 0 1 9.6 1.2A3.4 3.4 0 0 1 18 19z"/>',
    fx: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    bed: '<path d="M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    clk: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    won: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>',
    chk: '<path d="M4 12l5 5L20 6"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    arr: '<path d="M9 5l7 7-7 7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    share:
      '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    globe:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    srch: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    note: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
    img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 8"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    fork: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 0-3 3-3 6s1 4 3 4v8"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  const ic = (k, s = 18) =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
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
    const A = window.TN_AUTH;
    if (A && !S.user) {
      $('#me').innerHTML =
        `<button class="btn ac lgb" data-act="login">${ic('user', 16)}${A.ready ? '로그인' : '확인 중…'}</button>`;
      return;
    }
    $('#me').innerHTML =
      `<span class="av" style="background:${COL[0]}">${S.user?.avatar ? `<img src="${esc(S.user.avatar)}" alt="" referrerpolicy="no-referrer">` : ''}${esc(D.me.name.slice(0, 1))}</span><span style="flex:1;line-height:1.3">${esc(D.me.name)}<br><small class="mut">${esc(D.me.email)}</small></span><button class="ib" data-go="settings" aria-label="설정">${ic('gear')}</button>`;
  }
  function top() {
    const t = T();
    let c = '',
      a = '';
    if (S.view === 'trip' && t) {
      const sl = secList(t).find(s => s[0] === S.sec);
      c = `${t.status === 'done' ? '여행 돌아보기' : '계획 중'} / <b>${esc(t.title)}</b>${sl ? ' / ' + sl[1] : ''}`;
      a =
        t.status === 'done'
          ? `<button class="btn sm" data-act="shareM">${ic('share', 16)}내 여행 공유</button>`
          : `<button class="btn sm ac" data-act="invite">${ic('user', 16)}공유</button>`;
    } else
      c = `<b>${{ new: '새 여행 계획하기', past: '여행 돌아보기', settings: '설정' }[S.view]}</b>`;
    $('#crumb').innerHTML = c;
    $('#tact').innerHTML = a;
  }

  let LD = null;
  document.addEventListener('pointerdown', e => {
    if (!S.lay || e.button > 0) return;
    const c = e.target.closest('#cgrid .card');
    if (!c) return;
    e.preventDefault();
    const r = c.getBoundingClientRect();
    LD = { el: c, gx: e.clientX - r.left, gy: e.clientY - r.top, sc: $('#view'), y: e.clientY };
    c.setPointerCapture(e.pointerId);
    c.classList.add('drag');
    document.body.classList.add('ldrag');
  });
  const ldPos = (x, y) => {
    const c = LD.el;
    c.style.transform = 'none';
    const r = c.getBoundingClientRect();
    c.style.transform = `translate(${x - LD.gx - r.left}px,${y - LD.gy - r.top}px) scale(1.03)`;
  };
  document.addEventListener('pointermove', e => {
    if (!LD) return;
    const c = LD.el;
    LD.y = e.clientY;
    ldPos(e.clientX, e.clientY);
    const inR = (el, x, y) => {
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    if (LD.lock && !(LD.lock.isConnected && inR(LD.lock, e.clientX, e.clientY))) LD.lock = null;
    const others = [...c.parentNode.children].filter(x => x !== c);
    const tg = others.find(x => {
      if (x === LD.lock || x.style.transition) return false;
      const r = x.getBoundingClientRect(),
        mx = r.width * 0.18,
        my = r.height * 0.18;
      return (
        e.clientX > r.left + mx &&
        e.clientX < r.right - mx &&
        e.clientY > r.top + my &&
        e.clientY < r.bottom - my
      );
    });
    if (tg && performance.now() - (LD.t || 0) > 140) {
      const before = new Map(others.map(x => [x, x.getBoundingClientRect()]));
      const cs = [...c.parentNode.children],
        a = cs.indexOf(c),
        b = cs.indexOf(tg);
      if (b > a) tg.after(c);
      else tg.before(c);
      LD.t = performance.now();
      LD.lock = tg;
      others.forEach(x => {
        const o = before.get(x),
          n = x.getBoundingClientRect(),
          dx = o.left - n.left,
          dy = o.top - n.top;
        if (!dx && !dy) return;
        x.style.transition = 'none';
        x.style.transform = `translate(${dx}px,${dy}px)`;
        x.getBoundingClientRect();
        x.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)';
        x.style.transform = '';
        x.addEventListener(
          'transitionend',
          () => {
            x.style.transition = '';
          },
          { once: true }
        );
        setTimeout(() => {
          x.style.transition = '';
        }, 300);
      });
      ldPos(e.clientX, e.clientY);
    }
    if (!LD.as) {
      const tick = () => {
        if (!LD) return;
        const v = LD.sc;
        if (LD.y < 90) v.scrollTop -= 10;
        else if (LD.y > innerHeight - 70) v.scrollTop += 10;
        LD.as = requestAnimationFrame(tick);
      };
      LD.as = requestAnimationFrame(tick);
    }
  });
  const ldEnd = () => {
    if (!LD) return;
    const c = LD.el;
    cancelAnimationFrame(LD.as);
    c.classList.remove('drag');
    c.style.transform = '';
    document.body.classList.remove('ldrag');
    const keys = [...document.querySelectorAll('#cgrid .card')].map(x => x.dataset.ck);
    LD = null;
    saveCardOrd(keys);
    S.ks = 1;
    render();
  };
  document.addEventListener('pointerup', ldEnd);
  document.addEventListener('pointercancel', ldEnd);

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
      body = `<p class="mut" style="margin:0 0 18px">친구와 함께 짜는 여행 계획 노트.<br>로그인하면 어느 기기에서든 내 여행을 이어서 볼 수 있어요.</p>
  ${P.includes('kakao') ? `<button class="btn kko" data-act="auth-kakao"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7l-1 3.7c-.1.4.3.7.6.5l4.3-2.9c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>카카오로 계속하기</button>` : ''}
  ${P.includes('google') ? `<button class="btn ggl" data-act="auth-google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Google로 계속하기</button>` : ''}
  <p class="note" style="margin-top:16px">로그인하면 이용 중 만든 여행 정보가 내 계정에 저장돼요. 여권 같은 여행 문서는 이 기기에만 남아요.</p>`;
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
    ic
  };
  window.TN_onAuth = u => {
    const prev = S.user;
    S.user = u || null;
    if (u) {
      D.me = { ...D.me, name: u.name || D.me.name, email: u.email || D.me.email };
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
  let RP = [];
  function drawRoute() {
    const s = $('#rsv');
    if (!s) return;
    const pts = RP;
    const W = s.clientWidth,
      H = s.clientHeight;
    if (!W) return;
    const m = W < 520 ? 26 : 56,
      y = H - 56;
    const xs = pts.map((p, i) => m + (i * (W - 2 * m)) / (pts.length - 1));
    let g = '';
    for (let i = 0; i < pts.length - 1; i++) {
      const x1 = xs[i],
        x2 = xs[i + 1],
        h = Math.min(70, (x2 - x1) * 0.35);
      g += `<path d="M${x1},${y} Q${(x1 + x2) / 2},${y - h * 2} ${x2},${y}" fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-dasharray="7 5" style="animation:dash 1.4s linear infinite"/>`;
      if (i === 0)
        g += `<g transform="translate(${(x1 + x2) / 2},${y - h}) scale(1.3)"><path d="M-11,0 L9,-1 L13,0 L9,1 Z M-2,-1 L-7,-8 L-4,-8 L3,-1 Z M-2,1 L-7,8 L-4,8 L3,1 Z M-10,0 L-13,-4 L-11,-4 L-7,0 Z" fill="var(--ink)"/></g>`;
    }
    const small = W < 520 || pts.length > 6;
    pts.forEach((p, i) => {
      const x = xs[i],
        end = i === 0 || i === pts.length - 1;
      const anc = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
      g += `<circle cx="${x}" cy="${y}" r="${end ? 6 : 9}" fill="${end ? 'var(--bg)' : p.c}" stroke="${end ? 'var(--ink)' : 'var(--bg)'}" stroke-width="${end ? 2.5 : 3}"/>`;
      g += `<text x="${x}" y="${y + 28}" text-anchor="${anc}" font-weight="800" font-size="${small ? 13 : 16}" fill="var(--ink)">${esc(p.n)}</text>`;
      if (!small)
        g += `<text x="${x}" y="${y + 46}" text-anchor="${anc}" font-size="13" fill="var(--mut)">${esc(md(p.d))} · ${esc(p.s)}</text>`;
    });
    s.innerHTML = g;
  }

  const PLAN_K = [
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
  ];
  function cardOrder(t) {
    const L = secList(t),
      o = D.set?.cardOrd;
    if (!o) return L;
    const pos = k => {
      const i = o.indexOf(k);
      return i < 0 ? 100 + PLAN_K.indexOf(k) : i;
    };
    return L.slice().sort((a, b) => pos(a[0]) - pos(b[0]));
  }
  function saveCardOrd(keys) {
    const full = (D.set.cardOrd || PLAN_K).filter(k => PLAN_K.includes(k));
    PLAN_K.forEach(k => {
      if (!full.includes(k)) full.push(k);
    });
    const set = new Set(keys);
    const slots = full.map((k, i) => (set.has(k) ? i : -1)).filter(i => i >= 0);
    slots.forEach((s, j) => (full[s] = keys[j]));
    D.set.cardOrd = full;
    save();
  }
  function cards(t, keys, off) {
    const done = t.status === 'done',
      days = span(t.start, t.end),
      dd = diff(TODAY, t.start),
      cu = curs(t);
    const sum = {
      dates: `<div class="big num">${md(t.start)} – ${md(t.end)}</div><div class="sub">${nights(t)}박 ${nights(t) + 1}일 · ${done ? '다녀온 여행' : dd > 0 ? 'D-' + dd : dd === 0 ? '오늘 출발' : '여행 중'}</div>`,
      places: `<div class="rows">${t.stops.map(s => `<div><span><i class="dot" style="background:${ci(s).cl};margin-right:7px"></i>${esc(s.c)} <span class="mut">${esc(ci(s).co)}</span></span><span class="mut nw">${md(s.from)}–${md(s.to)}</span></div>`).join('')}</div>`,
      flight: (() => {
        const b = t.fbook || {},
          p = fpOf(t);
        return b.od
          ? `<div class="fl"><span class="tm">${b.od}</span><span class="mut">→</span><span class="tm">${b.oa ? shw(b.oa) : '?'}</span></div><div class="sub">${esc(b.air || '')} ${esc(b.no || '')} · 예약 완료${b.rd ? ` · 오는 편 ${b.rd}` : ''}</div>`
          : `<div class="big">${p.from} → ${esc(p.to || '?')}</div><div class="sub">${p.adult + p.child + p.infant}명 · 눌러서 인원 고르고 검색하기</div>`;
      })(),
      weather: `<div class="wx">${days
        .slice(0, 5)
        .map(d => {
          const w = wx(stopOn(t, d), d);
          return `<div><small class="mut">${md(d)}</small>${ico(w.k)}<b>${deg(w.hi)}</b><small class="mut">${deg(w.lo)}</small></div>`;
        })
        .join('')}</div>`,
      fx: cu.length
        ? `<div class="rows">${cu.map(c => `<div><span>${fxu(c).toLocaleString()} ${c}</span><b class="nw num">${won(FXR[c] * fxu(c))}</b></div>`).join('')}</div><div class="sub">${FXL ? `${FXL.date} 기준 환율` : '예시 환율'}</div>`
        : '<p class="empty">국내 여행이라 환전이 필요 없어요.</p>',
      hotel: `<div class="rows">${t.stops
        .map((s, i) => {
          const nm = hsegs(t, i)
            .map(g => t.hbook?.[g.key]?.name)
            .filter(Boolean);
          return `<div><span>${esc(s.c)}</span><span class="${nm.length ? '' : 'mut'}" style="text-align:right">${nm.length ? esc(nm.join(' → ')) : diff(s.from, s.to) < 1 ? '당일 이동' : '예약 전'}</span></div>`;
        })
        .join('')}</div>`,
      sched: (() => {
        const d =
          days.find(x => x >= TODAY && t.ev.some(e => e.d === x)) ||
          days.find(x => t.ev.some(e => e.d === x)) ||
          t.start;
        const it = t.ev.filter(e => e.d === d).sort((a, b) => tm(a.s) - tm(b.s));
        return `<div class="sub">${mdw(d)} · ${esc(stopOn(t, d).c)} · 전체 ${t.ev.length}개 일정</div>${
          it.length
            ? `<div class="mini">${it
                .slice(0, 5)
                .map(
                  e =>
                    `<div><i class="dot" style="background:${catOf(t, e.cat).c}"></i><span>${e.s}</span><span>${esc(e.title)}</span></div>`
                )
                .join('')}</div>`
            : '<p class="empty">아직 일정이 없어요. 눌러서 추가하세요.</p>'
        }`;
      })(),
      budget: `<div class="big num">${won(totK(t))}</div><div class="sub">${okM(t).length > 1 ? `1인당 ${won(totK(t) / okM(t).length)} · ${t.exp.length}건 · 정산 ${xfers(t).length}건 남음` : `${t.exp.length}건 · 혼자 쓴 내역`}</div>`,
      spots: (() => {
        const L = t.stops.filter(s => SPOT[s.c]);
        const n = t.ev.filter(e => e.sp).length;
        return L.length
          ? `<div class="big num">${L.reduce((a, s) => a + SPOT[s.c].length, 0)}<span style="font-size:16px;font-weight:600">곳</span></div><div class="sub">${L.map(s => esc(s.c)).join('·')} 대표 관광지${n ? ` · ${n}곳 일정에 넣음` : ''}</div>`
          : '<p class="empty">이 도시는 아직 정리된 관광지가 없어요. 구글 지도로 찾아볼 수 있어요.</p>';
      })(),
      food: `<div class="sub">${esc(t.stops.map(s => s.c).join('·'))} 식당은 서버 연결 후 평점·영업시간과 함께 보여 드릴 예정이에요. 지금은 구글 지도로 연결돼요.</div>`,
      docs: `<div class="big num">${t.docN || 0}<span style="font-size:16px;font-weight:600">개</span></div><div class="sub">여권 사본·e티켓·바우처를 이 기기에만 보관해요</div>`,
      pack: (() => {
        const n = t.pack.filter(p => p.d).length;
        return `<div class="big num">${n}/${t.pack.length}</div><div class="bar"><i style="width:${t.pack.length ? (n / t.pack.length) * 100 : 0}%"></i></div><div class="sub">${
          t.pack
            .filter(p => !p.d)
            .slice(0, 3)
            .map(p => esc(p.x))
            .join(', ') || '모두 챙겼어요'
        }</div>`;
      })(),
      review: (() => {
        const j = (t.jr || []).slice().sort((a, b) => b.at - a.at)[0];
        return `<div class="rv">${'★'.repeat(t.rate || 0)}<span>${'★'.repeat(5 - (t.rate || 0))}</span></div><div class="sub">${j ? `<b style="color:var(--ink)">${mdw(j.d)}</b> ${esc(j.text.slice(0, 70))}` : esc(t.memo || (done ? '아직 기록이 없어요. 눌러서 별점과 메모를 남겨 보세요.' : '여행하면서 바로바로 일기와 사진을 남겨 보세요.'))}</div><div class="sub">기록 ${(t.jr || []).length}개 · 사진 ${allPics(t).length}장</div>`;
      })()
    };
    const F = new Set(D.set.cardFav || []);
    return cardOrder(t)
      .filter(x => !keys || keys.includes(x[0]))
      .map(
        ([k, l, i], n) =>
          `<div class="card ${k === 'sched' || k === 'review' ? 'w2' : ''} ${S.lay ? 'edit' : ''}" style="--i:${n + (off || 0)}" data-sec="${k}" data-ck="${k}" role="button" tabindex="0">${S.lay ? `<span class="grip" aria-hidden="true">⋮⋮</span>` : ''}<div class="ch"><span class="ic">${ic(i)}</span>${l}${S.lay ? '' : `<span class="cb"><button type="button" class="cbt ${F.has(k) ? 'on' : ''}" data-fav="${k}" title="${F.has(k) ? '즐겨찾기 해제' : '즐겨찾기'}" aria-label="${l} ${F.has(k) ? '즐겨찾기 해제' : '즐겨찾기'}" aria-pressed="${F.has(k)}">${ic('star', 15)}</button><button type="button" class="cbt" data-fold="${k}" title="접기" aria-label="${l} 접기"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 14l6-6 6 6"/></svg></button></span>`}<span class="go">${ic('arr', 16)}</span></div>${sum[k]}</div>`
      )
      .join('');
  }

  const PLUG_A = new Set(
      'JP US CA MX TW PH GU MP CU DO JM HT PA CR CO EC PE VE GT HN SV NI BS BZ'.split(' ')
    ),
    PLUG_G = new Set(
      'GB IE HK MO SG MY AE QA SA BH KW OM MT CY KE TZ UG NG GH MV BN LK'.split(' ')
    ),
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
      else if (PLUG_G.has(c))
        plugs.set('G타입 어댑터', (plugs.get('G타입 어댑터') || []).concat(n));
      else if (PLUG_I.has(c))
        plugs.set('I타입 어댑터', (plugs.get('I타입 어댑터') || []).concat(n));
      else if (PLUG_J.has(c))
        plugs.set('J타입 어댑터', (plugs.get('J타입 어댑터') || []).concat(n));
      else if (PLUG_MIX.has(c))
        plugs.set('멀티 어댑터', (plugs.get('멀티 어댑터') || []).concat(n));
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

  /* 다녀온 여행 지도 */
  let WORLD = null,
    WLOAD = null;
  function loadWorld() {
    if (WORLD) return Promise.resolve(WORLD);
    if (WLOAD) return WLOAD;
    WLOAD = new Promise((res, rej) => {
      window.jsVectorMap = {
        addMap: (n, d) => {
          WORLD = d;
          res(d);
        }
      };
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/jsvectormap@1.5.3/dist/maps/world.js';
      sc.onerror = () => {
        WLOAD = null;
        rej();
      };
      document.head.append(sc);
    });
    return WLOAD;
  }
  function wpt(lat, lng) {
    const W = WORLD,
      R = 6381372,
      rd = Math.PI / 180,
      c = W.projection.centralMeridian,
      x = R * (lng - c) * rd,
      y = (-R * Math.log(Math.tan((45 + 0.4 * lat) * rd))) / 0.8,
      ins = W.insets[0],
      b = ins.bbox;
    if (x < b[0].x || x > b[1].x) return null;
    return {
      x: ((x - b[0].x) / (b[1].x - b[0].x)) * ins.width + ins.left,
      y: ((y - b[0].y) / (b[1].y - b[0].y)) * ins.height + ins.top
    };
  }
  function wData() {
    const done = D.trips.filter(t => t.status === 'done'),
      plan = D.trips.filter(t => t.status === 'plan');
    const vis = new Set(done.flatMap(t => t.stops.map(s => s.co))),
      pl = new Set(plan.flatMap(t => t.stops.map(s => s.co)).filter(c => !vis.has(c)));
    const cities = new Map();
    done.forEach(t =>
      t.stops.forEach(s => {
        const k = s.co + '|' + s.c,
          p = cityPos(s);
        const o = cities.get(k) || { n: s.c, co: s.co, lat: p.lat, lon: p.lon, trips: [] };
        if (!o.trips.includes(t)) o.trips.push(t);
        cities.set(k, o);
      })
    );
    return { done, plan, vis, pl, cities };
  }
  const WKO = {
    GL: '그린란드',
    _2: '소말릴란드',
    _1: '코소보',
    _0: '북키프로스',
    PR: '푸에르토리코',
    PS: '팔레스타인',
    EH: '서사하라',
    FK: '포클랜드 제도',
    KP: '북한',
    TF: '프랑스령 남방 및 남극 지역'
  };
  const wName = k => CO[k]?.n || WKO[k] || WORLD?.paths[k]?.name || k;
  let WV = null;
  const WB = () => [0, WORLD.height * 0.06, WORLD.width, WORLD.height * 0.82];
  function wSet(v) {
    WV = v;
    const sv = $('#wsvg');
    if (!sv) return;
    sv.setAttribute('viewBox', v.join(' '));
    const k = v[2] / WORLD.width;
    sv.querySelectorAll('.wd circle').forEach(c =>
      c.setAttribute('r', (c.classList.contains('in') ? 2.2 : 5.5) * k)
    );
    const full = $('.wfull');
    if (full) full.hidden = k > 0.97;
    sv.classList.toggle('zoomed', k < 0.97);
    const zb = document.querySelectorAll('.wzb button');
    if (zb.length) {
      zb[0].disabled = k < 0.03;
      zb[1].disabled = k > 0.97;
    }
  }
  function wClamp(v) {
    const b = WB(),
      w = Math.min(b[2], Math.max(18, v[2])),
      h = (w * b[3]) / b[2];
    let x = v[0] + (v[2] - w) / 2,
      y = v[1] + (v[3] - h) / 2;
    x = Math.max(b[0] - w * 0.2, Math.min(b[0] + b[2] - w * 0.8, x));
    y = Math.max(b[1] - h * 0.2, Math.min(b[1] + b[3] - h * 0.8, y));
    return [x, y, w, h];
  }
  function wZoomAt(cx, cy, f) {
    const v = WV || WB(),
      w = v[2] / f,
      h = v[3] / f;
    wAnim(wClamp([cx - (cx - v[0]) / f, cy - (cy - v[1]) / f, w, h]));
  }
  function wSvgPt(e) {
    const sv = $('#wsvg'),
      pt = sv.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(sv.getScreenCTM().inverse());
  }
  let WCT = null,
    WP = null;
  function wAnim(to) {
    const from = WV || WB(),
      t0 = performance.now(),
      dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 480;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur),
        e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      wSet(from.map((f, i) => f + (to[i] - f) * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function wZoom(k) {
    const sv = $('#wsvg'),
      el = sv?.querySelector(`path[data-wc="${k}"]`);
    if (!el) return;
    const W = wData(),
      pts = [...W.cities.values()]
        .filter(c => c.co === k)
        .map(c => wpt(c.lat, c.lon))
        .filter(Boolean),
      base = WB(),
      asp = base[2] / base[3];
    let cx, cy, w, h;
    if (pts.length) {
      const xs = pts.map(p => p.x),
        ys = pts.map(p => p.y);
      cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const bb = el.getBBox();
      w = Math.max((Math.max(...xs) - Math.min(...xs)) * 1.8, Math.min(bb.width * 1.3, 160), 70);
      h = Math.max((Math.max(...ys) - Math.min(...ys)) * 1.8, 40);
    } else {
      const bb = el.getBBox();
      cx = bb.x + bb.width / 2;
      cy = bb.y + bb.height / 2;
      w = Math.max(bb.width * 1.4, 70);
      h = bb.height * 1.4;
    }
    if (h * asp > w) w = h * asp;
    w = Math.min(w, base[2]);
    h = w / asp;
    wAnim([cx - w / 2, cy - h / 2, w, h]);
    wPanel(k);
    sv.querySelectorAll('path.sel').forEach(p => p.classList.remove('sel'));
    el.classList.add('sel');
  }
  function wReset() {
    wAnim(WB());
    const pn = $('#wpan');
    if (pn) {
      pn.classList.remove('on');
      pn.innerHTML = '';
    }
    $('#wsvg')
      ?.querySelectorAll('path.sel')
      .forEach(p => p.classList.remove('sel'));
  }
  function tcard(t) {
    return `<button class="wtc" data-go="trip:${esc(t.id)}"><span class="wcv">${cover(t)}</span><span class="wtb"><b>${esc(t.title)}</b><small>${t.start.slice(0, 4)}. ${md(t.start)} – ${md(t.end)} · ${t.stops.map(s => esc(s.c)).join(', ')}</small>${t.status === 'done' ? `<small class="st">${'★'.repeat(t.rate || 0)}<span>${'★'.repeat(5 - (t.rate || 0))}</span></small>` : '<small class="chip t" style="justify-self:start">계획 중</small>'}</span>${ic('arr', 16)}</button>`;
  }
  function wPanel(k) {
    const pn = $('#wpan');
    if (!pn) return;
    if (k === 'KP') {
      pn.innerHTML = `<div class="wph"><b>북한</b><span class="chip" style="background:color-mix(in srgb,var(--red) 15%,transparent);color:var(--red)">출입 금지</span><span class="sp"></span><button class="ib" data-wreset aria-label="닫기">${ic('x', 16)}</button></div><p class="nope">여기는 가면 안 돼요!</p><p class="sub" style="margin:4px 0 2px">통일부 승인 없이는 갈 수 없는 곳이에요. 다른 나라를 골라 보세요.</p>`;
      pn.classList.remove('on');
      void pn.offsetWidth;
      pn.classList.add('on', 'shake');
      setTimeout(() => pn.classList.remove('shake'), 600);
      $('#wsvg path[data-wc="KP"]')?.classList.add('nopef');
      setTimeout(() => $('#wsvg path[data-wc="KP"]')?.classList.remove('nopef'), 900);
      return;
    }
    const W = wData(),
      nm = wName(k),
      dt = W.done.filter(t => t.stops.some(s => s.co === k)),
      pt = W.plan.filter(t => t.stops.some(s => s.co === k)),
      cs = [...W.cities.values()].filter(c => c.co === k);
    pn.innerHTML = `<div class="wph"><b>${esc(nm)}</b>${dt.length ? `<span class="chip a">다녀옴 ${dt.length}번</span>` : pt.length ? '<span class="chip t">계획 중</span>' : ''}<span class="sp"></span><button class="ib" data-wreset aria-label="닫기">${ic('x', 16)}</button></div>
 ${cs.length ? `<div class="wcs">${cs.map(c => `<span class="chip">${esc(c.n)}${c.trips.length > 1 ? ' · ' + c.trips.length + '번' : ''}</span>`).join('')}</div>` : ''}
 ${dt.length || pt.length ? `<div class="wtl">${[...dt.sort((a, b) => b.start.localeCompare(a.start)), ...pt].map(tcard).join('')}</div>` : `<p class="sub" style="margin:6px 0 10px">아직 가 보지 않은 나라예요.</p>${CO[k] ? `<button class="btn sm ac" data-wplan="${k}">${ic('plus', 14)}${esc(nm)} 여행 계획하기</button>` : ''}`}`;
    pn.classList.add('on');
  }
  async function drawWorld() {
    const el = $('#wmap');
    if (!el) return;
    try {
      await loadWorld();
    } catch (e) {
      el.innerHTML = '<p class="sub" style="padding:20px">지도를 불러오지 못했어요.</p>';
      return;
    }
    if (!$('#wmap')) return;
    const W = wData();
    WV = WB();
    const paths = Object.entries(WORLD.paths)
      .map(
        ([k, v]) =>
          `<path d="${v.path}" data-wc="${k}" class="${W.vis.has(k) ? 'v' : W.pl.has(k) ? 'p' : ''}"><title>${esc(wName(k))}${W.vis.has(k) ? ' · 다녀옴' : W.pl.has(k) ? ' · 계획 중' : ''}</title></path>`
      )
      .join('');
    const dots = [...W.cities.values()]
      .map((c, i) => {
        const p = wpt(c.lat, c.lon);
        return p
          ? `<g class="wd" style="animation-delay:${300 + i * 80}ms"><circle cx="${p.x}" cy="${p.y}" r="5.5"/><circle cx="${p.x}" cy="${p.y}" r="2.2" class="in"/><title>${esc(c.n)} · ${esc(c.trips.map(t => t.title).join(', '))}</title></g>`
          : '';
      })
      .join('');
    el.innerHTML = `<div class="wbox"><svg id="wsvg" viewBox="${WV.join(' ')}" role="img" aria-label="다녀온 나라 지도"><rect class="wsea" x="-2000" y="-2000" width="5000" height="5000" data-wreset/>${paths}${dots}</svg><button class="btn sm wfull" data-wreset hidden>${ic('back', 14)}전체 보기</button><div class="wzb"><button data-wz="1" aria-label="확대" title="확대">+</button><button data-wz="-1" aria-label="축소" title="축소">−</button></div><div class="wpan" id="wpan"></div></div>
 <div class="wleg"><span><i class="v"></i>다녀온 나라 ${W.vis.size}곳</span>${W.pl.size ? `<span><i class="p"></i>계획 중 ${W.pl.size}곳</span>` : ''}<span><i class="d"></i>다녀온 도시 ${W.cities.size}곳</span><button class="winfo" data-act="wlist" aria-label="나라·도시 목록 보기" title="나라·도시 목록 보기">i</button><span class="sub wtip">나라 누르기 · 두 번 눌러 확대 · 끌어서 이동</span></div>`;
  }
  function wList() {
    const W = wData(),
      byCo = k => [...W.cities.values()].filter(c => c.co === k);
    const row = (k, trips, cities) =>
      `<button class="wlr" data-wgo="${k}"><span class="wln"><b>${esc(CO[k]?.n || k)}</b><small>${trips.length}번 · 최근 ${trips
        .map(t => t.start)
        .sort()
        .at(-1)
        .slice(0, 7)
        .replace(
          '-',
          '.'
        )}</small></span><span class="wcs">${cities.map(c => `<span class="chip">${esc(c.n)}</span>`).join('')}</span></button>`;
    const vis = [...W.vis]
      .map(k => [k, W.done.filter(t => t.stops.some(s => s.co === k))])
      .sort((a, b) => b[1].length - a[1].length || CO[a[0]].n.localeCompare(CO[b[0]].n, 'ko'));
    const pl = [...new Set(W.plan.flatMap(t => t.stops.map(s => s.co)))].map(k => [
      k,
      W.plan.filter(t => t.stops.some(s => s.co === k))
    ]);
    modal(`<h3>나의 여행 지도</h3><p class="mut" style="font-size:14px">나라를 누르면 지도에서 그 나라로 이동해요.</p>
 <div class="pls" style="padding-left:0">다녀온 나라 ${W.vis.size}곳 · 도시 ${W.cities.size}곳</div>${vis.map(([k, ts]) => row(k, ts, byCo(k))).join('') || '<p class="empty">아직 다녀온 여행이 없어요.</p>'}
 ${pl.length ? `<div class="pls" style="padding-left:0;margin-top:8px">계획 중</div>${pl.map(([k, ts]) => `<button class="wlr" data-wgo="${k}"><span class="wln"><b>${esc(CO[k]?.n || k)}</b><small>${ts.map(t => esc(t.title)).join(', ')}</small></span><span class="wcs">${[...new Set(ts.flatMap(t => t.stops.filter(s => s.co === k).map(s => s.c)))].map(c => `<span class="chip t">${esc(c)}</span>`).join('')}</span></button>`).join('')}` : ''}
 <div class="mf"><button class="btn" data-act="close">닫기</button></div>`);
  }

  function nowPanel(t) {
    const n = nowInfo(t);
    if (n.d < t.start || n.d > t.end) return '';
    const days = span(t.start, t.end),
      di = days.indexOf(n.d) + 1,
      es = t.ev.filter(e => e.d === n.d).sort((a, b) => tm(a.s) - tm(b.s));
    const cur = es.filter(e => tm(e.s) <= n.m && n.m < tm(e.e)),
      nx = es.find(e => tm(e.s) > n.m),
      tm1 = days[di]
        ? t.ev.filter(e => e.d === days[di]).sort((a, b) => tm(a.s) - tm(b.s))[0]
        : null,
      done = es.filter(e => tm(e.e) <= n.m).length;
    const last = cur[0] || [...es].reverse().find(e => tm(e.e) <= n.m),
      c = stopOn(t, n.d).c;
    const card = (e, lab) =>
      `<button class="npe" data-ev="${e.id}" style="--c:${catOf(t, e.cat).c}"><b>${esc(e.title)}</b><span>${lab}</span></button>`;
    return `<section class="nowp"><div class="nph"><span class="live"></span><b>여행 ${di}일차 · ${mdw(n.d)} ${ft(n.m)}</b><span class="mut">${esc(c)} 현지 시간${(() => {
      const x = tzDiff(stopOn(t, n.d), n.d);
      return x
        ? ` · 한국 ${ft((((n.m - x) % 1440) + 1440) % 1440)}${n.m - x < 0 ? ' (전날)' : n.m - x >= 1440 ? ' (다음 날)' : ''}`
        : '';
    })()}</span><span class="sp"></span>${n.sim ? `<span class="chip">미리 보기</span><button class="btn sm" data-act="simstep">+1시간</button><button class="btn sm" data-act="simoff">끄기</button>` : ''}<button class="btn sm ac" data-calday="${n.d}">${ic('clk', 14)}오늘 일정표</button></div>
 <div class="npg"><div><small>지금</small>${cur.length ? cur.map(e => card(e, `${e.s}–${shw(e.e)} · ${until(tm(e.e) - n.m)} 남음${e.loc ? ' · ' + esc(e.loc) : ''}`)).join('') : '<p class="npx">비어 있는 시간이에요</p>'}</div>
 <div><small>다음</small>${nx ? card(nx, `${until(tm(nx.s) - n.m)} 뒤 · ${nx.s}${nx.loc ? ' · ' + esc(nx.loc) : ''}`) + (last?.loc && nx.loc && !isU(last.loc) && !isU(nx.loc) && last.loc !== nx.loc ? `<a class="npd" href="${esc(gdir(last.loc, nx.loc, c))}" target="_blank" rel="noopener">${ic('pin', 13)}${esc(last.loc)} → ${esc(nx.loc)} 길찾기</a>` : '') : `<p class="npx">오늘 남은 일정이 없어요${tm1 ? `<br><span class="mut">내일 첫 일정 · ${tm1.s} ${esc(tm1.title)}</span>` : ''}</p>`}</div></div>
 <div class="npb"><span>오늘 일정 ${es.length}개 중 ${done}개 지남</span><div class="bar"><i style="width:${es.length ? (done / es.length) * 100 : 0}%"></i></div></div></section>`;
  }
  function tripView() {
    const t = T();
    if (!t) {
      S.view = 'past';
      return pastView();
    }
    const vw = t.role === 'viewer' && window.TN_AUTH && S.user ? viewerNote(t) : '';
    if (S.sec) return `<div class="wrap dt">${vw}${detail(t)}</div>`;
    RP = [
      { n: '서울', s: 'ICN', d: t.start },
      ...t.stops.map(s => ({ n: s.c, s: `${diff(s.from, s.to)}박`, d: s.from, c: ci(s).cl })),
      { n: '서울', s: 'ICN', d: t.end }
    ];
    const plan = t.status === 'plan';
    return `${vw ? `<div class="wrap" style="padding-bottom:0">${vw}</div>` : ''}<section class="hero"><div class="hrow"><div style="flex:1 1 320px"><h1>${esc(t.title)}</h1><div class="meta"><span class="nw">${mdw(t.start)} – ${mdw(t.end)}</span><span>${t.stops.map(s => esc(s.c)).join(' · ')}</span>${plan ? `<b>${diff(TODAY, t.start) > 0 ? 'D-' + diff(TODAY, t.start) : '여행 중'}</b>` : '<span>다녀온 여행</span>'}</div></div>
 <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div class="avs">${t.members.map(m => avatar(t, m)).join('')}</div>${plan ? `<button class="btn" data-act="invite">${ic('user', 16)}공유</button>` : `<button class="btn" data-act="unfinish">${ic('undo', 16)}계획 중으로 되돌리기</button><button class="btn" data-act="replan">이 여행으로 새 계획</button>`}<button class="btn" data-act="cover" title="대표 사진">${ic('img', 16)}<span class="hide-s">대표 사진</span></button><button class="btn dg" data-act="deltrip" aria-label="여행 삭제" title="여행 삭제">${ic('trash', 16)}<span class="hide-s">삭제</span></button></div></div>${glance(t)}</section>
 <div class="wrap">${plan ? nowPanel(t) : ''}${t.auto && !plan ? `<div class="banner"><span>여행 날짜가 지나서 여행 돌아보기로 옮겼어요. 별점과 메모를 남겨 보세요.</span><button class="btn sm" data-act="unfinish">계획 중으로 되돌리기</button></div>` : ''}<div class="layb ${S.lay ? 'on' : ''}">${S.lay ? `<span>${ic('star', 15)}카드를 끌어서 순서를 바꾸세요. 편집하는 동안은 카드 크기를 같게 보여 드려요. 모든 여행에 똑같이 적용돼요.</span><span class="sp"></span><button class="btn sm" data-lay="reset">기본 배치로</button><button class="btn sm ac" data-lay="off">완료</button>` : `<button class="btn sm ghost" data-lay="on">${ic('gear', 15)}배치 바꾸기</button><span class="sp"></span><button type="button" class="sq slq" data-act="qs" title="빠른 검색 (Ctrl+K)">${ic('srch', 15)}<span>찾기</span><kbd>${/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd></button>`}</div>${dashGrid(t)}${
   plan
     ? `<p class="note">항공권·숙소·날씨·환율은 시제품용 예시 데이터예요. 날짜가 지나면 자동으로 여행 돌아보기로 옮겨져요. <button class="btn sm" data-act="finish" style="margin-left:8px">지금 여행 완료로 표시</button>${(() => {
         const n = nowInfo(t);
         return n.d < t.start || n.d > t.end
           ? ` <button class="btn sm" data-act="simon" style="margin-left:4px">여행 중 화면 미리 보기</button>`
           : '';
       })()}</p>`
     : ''
 }</div>`;
  }

  /* 대시보드: 즐겨찾기 카드는 위로, 접어 둔 카드는 아래 한 줄로 (모든 여행에 똑같이 적용) */
  function dashGrid(t) {
    if (S.lay) return `<div class="grid editing" id="cgrid">${cards(t)}</div>`;
    const F = new Set(D.set.cardFav || []),
      Fo = new Set(D.set.cardFold || []),
      all = cardOrder(t).map(x => x[0]);
    const fav = all.filter(k => F.has(k) && !Fo.has(k)),
      rest = all.filter(k => !F.has(k) && !Fo.has(k)),
      fold = all.filter(k => Fo.has(k));
    return `${fav.length ? `<h3 class="gh">${ic('star', 15)}즐겨찾기</h3><div class="grid">${cards(t, fav)}</div>${rest.length ? '<h3 class="gh">전체</h3>' : ''}` : ''}
 ${rest.length ? `<div class="grid" id="cgrid">${cards(t, rest, fav.length)}</div>` : ''}
 ${
   fold.length
     ? `<div class="folds"><span class="mut">접어 둔 카드</span>${fold
         .map(k => {
           const [, l, i] = SECM[k];
           return `<span class="fchip"><button type="button" data-sec="${k}">${ic(i, 14)}${l}</button><button type="button" class="cbt" data-fold="${k}" title="펼치기" aria-label="${l} 펼치기">+</button></span>`;
         })
         .join('')}</div>`
     : ''
 }`;
  }
  const allPics = t => [...(t.pics || []), ...(t.jr || []).filter(j => j.pic).map(j => j.pic)];
  function glance(t) {
    const days = span(t.start, t.end),
      segs = [];
    days.forEach(d => {
      const s = stopOn(t, d),
        k = s.co + s.c;
      if (segs.length && segs.at(-1).k === k) segs.at(-1).n++;
      else segs.push({ k, s, n: 1 });
    });
    const band = segs
      .map(
        (g, i) =>
          `<div class="gb" style="grid-column:span ${g.n};--c:${ci(g.s).cl};--i:${i}" title="${esc(g.s.c)} · ${g.n}일"><b>${esc(g.s.c)}</b>${g.n > 1 ? `<small>${g.n}일</small>` : ''}</div>`
      )
      .join('');
    const cells = days
      .map((d, i) => {
        const w = wx(stopOn(t, d), d),
          wd = pd(d).getDay();
        return `<button class="gd ${d === TODAY ? 'tdy' : ''}" style="--i:${i}" data-calday="${d}" title="${mdw(d)} 일정표 열기"><small class="${wd === 0 ? 'su' : wd === 6 ? 'sa' : ''}">${md(d)} ${WK[wd]}</small>${ico(w.k)}<b>${deg(w.hi)}</b></button>`;
      })
      .join('');
    return `<div class="glw"><div class="gl" style="grid-template-columns:repeat(${days.length},minmax(58px,1fr))">${band}${cells}</div></div>`;
  }
  function xfers(t) {
    const bal = {};
    t.members.forEach(m => (bal[m.id] = 0));
    t.exp
      .filter(e => !e.done && e.split.length)
      .forEach(e => {
        const k = toK(e.a, e.cur),
          each = k / e.split.length;
        bal[e.payer] = (bal[e.payer] || 0) + k;
        e.split.forEach(id => (bal[id] = (bal[id] || 0) - each));
      });
    const cr = Object.entries(bal)
        .filter(x => x[1] > 0.5)
        .map(x => [...x])
        .sort((a, b) => b[1] - a[1]),
      db = Object.entries(bal)
        .filter(x => x[1] < -0.5)
        .map(x => [...x])
        .sort((a, b) => a[1] - b[1]);
    const out = [];
    while (cr.length && db.length) {
      const a = cr[0],
        b = db[0],
        x = Math.min(a[1], -b[1]);
      out.push({ from: b[0], to: a[0], k: x });
      a[1] -= x;
      b[1] += x;
      if (a[1] < 0.5) cr.shift();
      if (b[1] > -0.5) db.shift();
    }
    return out;
  }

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
    return TGRP.map(g =>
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

  const tzOf = s => (s ? TZC[s.co + '|' + s.c] || TZ[s.co] || 'Asia/Seoul' : 'Asia/Seoul');
  const zP = (z, dt = new Date()) => {
    const o = {};
    new Intl.DateTimeFormat('en-CA', {
      timeZone: z,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    })
      .formatToParts(dt)
      .forEach(x => (o[x.type] = x.value));
    return { d: `${o.year}-${o.month}-${o.day}`, m: (+o.hour % 24) * 60 + +o.minute };
  };
  const tzOff = (z, d) => {
    const dt = d ? new Date(d + 'T12:00:00Z') : new Date(),
      p = zP(z, dt),
      u = Date.UTC(+p.d.slice(0, 4), +p.d.slice(5, 7) - 1, +p.d.slice(8, 10), 0, p.m);
    return Math.round((u - Math.floor(dt.getTime() / 60000) * 60000) / 60000);
  };
  const hm = m => {
    m = Math.abs(m);
    return `${Math.floor(m / 60) ? Math.floor(m / 60) + '시간' : ''}${m % 60 ? (Math.floor(m / 60) ? ' ' : '') + (m % 60) + '분' : ''}`;
  };
  const tzDiff = (s, d) => tzOff(tzOf(s), d) - tzOff('Asia/Seoul', d);
  const tzLab = (s, d) => {
    const x = tzDiff(s, d);
    return x === 0 ? '한국과 같은 시간' : `한국보다 ${hm(x)} ${x < 0 ? '느려요' : '빨라요'}`;
  };
  const tzShort = (s, d) => {
    const x = tzDiff(s, d);
    return x === 0
      ? ''
      : `한국 ${x < 0 ? '−' : '+'}${hm(x).replace('시간', 'h').replace('분', 'm').replace(' ', '')}`;
  };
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
    return {
      rows,
      segs,
      legs,
      sug,
      pts,
      unk: rows.filter(r => !r.mv && !r.g && r.e.cat !== 'stay')
    };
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

  const FXR_RANGE = [
    ...(LIVE ? [] : [['1d', '1일', 48, 30]]),
    ['1w', '1주', 56, 180],
    ['1m', '1개월', 30, 1440],
    ['3m', '3개월', 90, 1440],
    ['1y', '1년', 52, 10080]
  ];
  function fxSeries(c, r) {
    const R = FXR_RANGE.find(x => x[0] === r),
      n = R[2],
      step = R[3],
      u = fxu(c),
      end = FXR[c] * u;
    let s = 0;
    for (const ch of c + r) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
    const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const vol = { '1d': 0.0011, '1w': 0.0022, '1m': 0.0045, '3m': 0.0055, '1y': 0.012 }[r];
    const pts = [end];
    for (let i = 1; i < n; i++)
      pts.unshift(pts[0] * (1 + (rnd() - 0.5) * 2 * vol + (rnd() - 0.5) * vol * 0.3));
    const now = Date.now();
    return pts.map((v, i) => ({ v, t: now - (n - 1 - i) * step * 60000 }));
  }
  const fxT = (t, r) => {
    const d = new Date(t);
    return r === '1d'
      ? `${p2(d.getHours())}:${p2(d.getMinutes())}`
      : r === '1w' && !LIVE
        ? `${d.getMonth() + 1}.${d.getDate()} ${p2(d.getHours())}시`
        : `${String(d.getFullYear()).slice(2)}.${d.getMonth() + 1}.${d.getDate()}`;
  };
  const fxNote = () =>
    FXL
      ? `${FXL.date} 기준 환율이에요 (하루 한 번 갱신). 은행·환전소에서 실제로 바꿀 때는 수수료 때문에 조금 달라요. 환율 데이터: <a href="https://frankfurter.dev/" target="_blank" rel="noopener">${FXL.src === 'Frankfurter' ? 'Frankfurter' : 'currency-api'}</a>`
      : LIVE
        ? '환율을 불러오지 못해 예시 환율로 보여드리고 있어요.'
        : '예시 환율이에요. 실제 서비스에서는 환율 API로 매일 갱신해요.';
  const fxFmt = v => (v >= 100 ? Math.round(v).toLocaleString() + '원' : v.toFixed(2) + '원');
  function fxChart(cu) {
    if (!cu.length) return '';
    if (!cu.includes(S.fxc)) S.fxc = cu[0];
    const c = S.fxc,
      r = FXR_RANGE.some(x => x[0] === S.fxr) ? S.fxr : '1m',
      u = fxu(c);
    const LV = LIVE && fxLive(c, r),
      wait = LIVE && !LV && FXSI.has(c + '|' + r);
    if (wait)
      return `<section class="fxch"><div class="fxh"><div><h3>최근 환율 흐름</h3></div></div><p class="mut" style="padding:40px 0;text-align:center">환율 흐름을 불러오는 중…</p></section>`;
    let P = LV ? LV.P : fxSeries(c, r);
    if (LV && FXL && FXR[c]) {
      const now = { v: FXR[c] * u, t: pd(FXL.date).getTime() };
      P = P.at(-1).t < now.t ? [...P, now] : P.at(-1).t === now.t ? [...P.slice(0, -1), now] : P;
    }
    S.fxP = { P, r };
    const vs = P.map(x => x.v),
      lo = Math.min(...vs),
      hi = Math.max(...vs),
      pad = (hi - lo) * 0.12 || 1,
      y0 = lo - pad,
      y1 = hi + pad,
      W = 600,
      H = 200,
      L = 8,
      Rr = 8;
    const X = i => L + (i * (W - L - Rr)) / (P.length - 1),
      Y = v => H - 8 - ((v - y0) / (y1 - y0)) * (H - 16);
    const line = P.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(x.v).toFixed(1)}`).join(
      ''
    );
    const ch = ((P.at(-1).v - P[0].v) / P[0].v) * 100,
      up = ch >= 0;
    const hiI = vs.indexOf(hi),
      loI = vs.indexOf(lo);
    return `<section class="fxch"><div class="fxh"><div><h3>최근 환율 흐름</h3><span class="chip" style="margin-left:0">${LV ? (r === '1y' ? '주별 · ' : '일별 · ') + 'Frankfurter' : '예시 데이터'}</span></div>${cu.length > 1 ? `<div class="seg">${cu.map(x => `<button class="${x === c ? 'on' : ''}" data-fxc="${x}">${x}</button>`).join('')}</div>` : ''}</div>
 <div class="fxnow"><b class="num">${fxFmt(P.at(-1).v)}</b><span class="mut">${u.toLocaleString()} ${c} 기준</span><span class="fxd ${up ? 'up' : 'dn'}">${up ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}% <small>${FXR_RANGE.find(x => x[0] === r)[1]} 전보다</small></span></div>
 <div class="seg fxrs">${FXR_RANGE.map(([k, l]) => `<button class="${k === r ? 'on' : ''}" data-fxr="${k}">${l}</button>`).join('')}</div>
 <div class="fxw"><svg id="fxsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="fxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".22"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs>
 ${[0.25, 0.5, 0.75].map(f => `<line x1="0" x2="${W}" y1="${H * f}" y2="${H * f}" stroke="var(--line)" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/>`).join('')}
 <path d="${line}L${X(P.length - 1)},${H}L${X(0)},${H}Z" fill="url(#fxg)"/><path d="${line}" fill="none" stroke="var(--ac)" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
 <line id="fxcur" x1="0" x2="0" y1="0" y2="${H}" stroke="var(--mut)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" style="display:none"/></svg>
 <i class="fxdot" id="fxdot" style="display:none"></i><div class="fxtip" id="fxtip" style="display:none"></div>
 <span class="fxy t">${fxFmt(y1 - pad)}</span><span class="fxy b">${fxFmt(y0 + pad)}</span></div>
 <div class="fxx"><span>${fxT(P[0].t, r)}</span><span>${fxT(P[Math.floor(P.length / 2)].t, r)}</span><span>${r === '1d' ? '지금' : fxT(P.at(-1).t, r)}</span></div>
 <div class="fxst"><div><small>기간 최고</small><b>${fxFmt(hi)}</b><span>${fxT(P[hiI].t, r)}</span></div><div><small>기간 최저</small><b>${fxFmt(lo)}</b><span>${fxT(P[loI].t, r)}</span></div><div><small>평균</small><b>${fxFmt(vs.reduce((a, b) => a + b, 0) / vs.length)}</b><span>${FXR_RANGE.find(x => x[0] === r)[1]}</span></div></div>
 ${LV ? '' : `<p class="note" style="margin:8px 0 0">${LIVE ? '환율 흐름을 불러오지 못해 예시 그래프로 보여드리고 있어요.' : '지금은 흐름을 보여 주기 위한 예시 그래프예요. 환율 API를 연결하면 같은 자리에 실제 추이가 나와요.'}</p>`}</section>`;
  }
  function fxHover(e) {
    const sv = $('#fxsvg'),
      F = S.fxP;
    if (!sv || !F) return;
    const r = sv.getBoundingClientRect(),
      P = F.P;
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const i = Math.round(x * (P.length - 1));
    const vs = P.map(p => p.v),
      lo = Math.min(...vs),
      hi = Math.max(...vs),
      pad = (hi - lo) * 0.12 || 1,
      y0 = lo - pad,
      y1 = hi + pad;
    const px = (8 + (i * (600 - 16)) / (P.length - 1)) / 600,
      py = (200 - 8 - ((P[i].v - y0) / (y1 - y0)) * 184) / 200;
    const cur = $('#fxcur'),
      dot = $('#fxdot'),
      tip = $('#fxtip');
    cur.style.display = '';
    cur.setAttribute('x1', px * 600);
    cur.setAttribute('x2', px * 600);
    dot.style.display = '';
    dot.style.left = px * 100 + '%';
    dot.style.top = py * 100 + '%';
    tip.style.display = '';
    tip.innerHTML = `<b>${fxFmt(P[i].v)}</b><span>${fxT(P[i].t, F.r)}</span>`;
    tip.style.left = Math.min(Math.max(px * r.width, 60), r.width - 60) + 'px';
  }
  function fxOut() {
    ['#fxcur', '#fxdot', '#fxtip'].forEach(s => {
      const e = $(s);
      if (e) e.style.display = 'none';
    });
  }
  document.addEventListener('pointermove', e => {
    if (e.target.closest?.('.fxw')) fxHover(e);
    else if (S.fxP && $('#fxtip')?.style.display === '') fxOut();
  });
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
      if (Math.min(...ws.map(w => w.lo)) < 6)
        tips.push('아침저녁이 추워요. 두꺼운 외투를 챙기세요.');
      if (ws.some(w => w.k === 'rain'))
        tips.push('비 예보가 있는 날이 있어요. 접이식 우산을 챙기세요.');
      if (ws.some(w => w.k === 'snow'))
        tips.push('눈 예보가 있어요. 미끄럽지 않은 신발을 챙기세요.');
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
  function syncExp(t, key, title, price, cat) {
    const ids = okM(t).map(m => m.id);
    let e = t.exp.find(x => x.src === key);
    if (price > 0) {
      if (e) Object.assign(e, { a: price, x: title });
      else
        t.exp.push({
          id: uid(),
          src: key,
          x: title,
          a: price,
          cur: 'KRW',
          payer: 'me',
          split: ids,
          cat,
          d: ''
        });
    } else if (e) t.exp = t.exp.filter(x => x !== e);
  }

  const toastS = (m, o) =>
    ['spots', 'food'].includes(S.sec)
      ? toast(m, '일정표 보기', () => {
          S.sec = 'sched';
          S.vday = o.d;
          S.focus = o.d;
          render();
        })
      : toast(m);
  function saveEv(t, o, c, cu, id) {
    if (id) {
      Object.assign(
        t.ev.find(x => x.id === id),
        o,
        { auto: 0 }
      );
      toast('일정을 고쳤어요');
    } else {
      t.ev.push({ id: uid(), ...o });
      if (c > 0) {
        t.exp.push({
          id: uid(),
          x: o.title,
          a: c,
          cur: cu,
          payer: 'me',
          split: okM(t).map(m => m.id),
          cat: EV2EX[o.cat] || '기타',
          d: o.d
        });
        toastS('일정과 경비를 함께 추가했어요', o);
      } else toastS('일정을 추가했어요', o);
    }
    S.pend = null;
    S.focus = o.d;
    closeM();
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
      const diffLoc = al && bl && !isU(al) && !isU(bl) && al !== bl;
      if (!diffLoc) continue;
      const soft = b.cat === 'stay' && b.auto;
      if (soft && g < 20) continue;
      const top = (tm(a.e) / 30) * RH,
        h = (g / 30) * RH;
      if (g < 20)
        out += `<a class="gapw" style="top:${top - 8}px" href="${esc(gdir(al, bl, city))}" target="_blank" rel="noopener" title="‘${esc(a.title)}’에서 ‘${esc(b.title)}’까지 이동 시간이 ${g ? g + '분뿐이에요' : '없어요'} · 눌러서 길찾기">!</a>`;
      else
        out += `<a class="gap ${g < 30 ? 'tight' : ''}" style="top:${top}px;height:${h}px" href="${esc(gdir(al, bl, city))}" target="_blank" rel="noopener" title="${esc(al)} → ${esc(bl)} 길찾기"><span>${ic('pin', 12)}길찾기 · ${g < 30 ? until(g) + '뿐' : '여유 ' + until(g)}</span></a>`;
    }
    return out;
  }
  function sched(t, days) {
    const vis = t.ev.filter(e => !S.hide.has(e.cat));
    const NI = nowInfo(t),
      nm = NI.m;
    const sv = S.sv || (innerWidth <= 600 ? 'day' : 'week');
    if (!days.includes(S.vday))
      S.vday = days.includes(S.focus) ? S.focus : days.includes(NI.d) ? NI.d : days[0];
    const shown = sv === 'day' ? [S.vday] : days;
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
          w = wx(s, d);
        const R = routeInfo(t, d),
          tzs = tzShort(s, d);
        return `<div class="th ${S.focus === d ? 'focus' : ''}"><b>${i + 1}일차 · ${mdw(d)}</b>${esc(s.c)} · ${WXN[w.k]} ${deg(w.hi)}${tzs ? ` · <span title="${tzLab(s, d)}">${tzs}</span>` : ''}${d === NI.d ? ' · <span style="color:var(--ac);font-weight:700">오늘</span>' : ''}${R.pts.length > 1 ? `<button class="rtb" data-route="${d}" title="이날 동선을 지도로 보기">${ic('pin', 12)}동선</button>` : ''}</div>`;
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
            const top = (tm(e.s) / 30) * RH,
              hh = Math.max(((tm(e.e) - tm(e.s)) / 30) * RH, RH) - 2;
            return `<button class="ev ${d === NI.d && tm(e.s) <= nm && nm < tm(e.e) ? 'cur' : ''}" data-ev="${e.id}" style="top:${top}px;height:${hh}px;left:calc(${(e.l / e.n) * 100}% + 2px);width:calc(${100 / e.n}% - 4px);--c:${c.c}"><i class="rz t" title="끌어서 시작 시간 바꾸기"></i><i class="rz b" title="끌어서 끝 시간 바꾸기"></i><b>${esc(e.title)}</b>${hh > 30 ? `<small>${e.s}–${shw(e.e)}${e.loc ? ' · ' + esc(e.loc) : ''}</small>` : ''}</button>`;
          })
          .join(
            ''
          )}${gaps(t, de, stopOn(t, d).c)}${d === NI.d ? `<div class="now" style="top:${(nm / 30) * RH}px"></div>` : ''}</div>`;
      })
      .join('');
    const vi = days.indexOf(S.vday);
    const dnav =
      sv === 'day'
        ? `<div class="dnav"><button class="ib" data-vday="${days[vi - 1] || ''}" ${vi < 1 ? 'disabled' : ''} aria-label="이전 날">${ic('back', 18)}</button><div class="dchips">${days.map((d, i) => `<button class="${d === S.vday ? 'on' : ''}" data-vday="${d}"><b>${i + 1}일차</b><small>${md(d)} ${WK[pd(d).getDay()]}${d === NI.d ? ' · 오늘' : ''}</small></button>`).join('')}</div><button class="ib" data-vday="${days[vi + 1] || ''}" ${vi >= days.length - 1 ? 'disabled' : ''} aria-label="다음 날">${ic('arr', 18)}</button></div>`
        : '';
    return `<div class="dh"><h2>일정표</h2><div class="seg"><button class="${sv === 'day' ? 'on' : ''}" data-sv="day">하루</button><button class="${sv === 'week' ? 'on' : ''}" data-sv="week">전체</button></div><button class="btn sm" data-route="${sv === 'day' ? S.vday : S.focus && days.includes(S.focus) ? S.focus : days[0]}">${ic('pin', 16)}동선 보기</button><button class="btn sm ac" data-act="newev">${ic('plus', 16)}일정 추가</button></div>
 <div class="legend">${legend}</div>${dnav}
 <div class="hint" id="hint">빈 칸을 눌러 시작 시간, 다른 빈 칸을 눌러 끝 시간을 고르면 일정이 만들어져요. 일정은 끌어서 옮기고, PC에서는 위아래 끝을 끌어 길이를 바꿀 수 있어요(휴대폰은 길게 눌러 옮기기). 장소가 다른 일정 사이에는 이동 시간과 길찾기가 표시돼요. 모든 시간은 그 도시의 현지 시간이에요.</div>
 <div class="ttw ${sv === 'day' ? 'one' : ''}" id="ttw"><div class="ttg" style="--n:${shown.length}"><div class="tc0"></div>${head}<div class="axis">${axis}</div>${cols}</div></div>`;
  }

  function evForm(o, isNew) {
    const t = T(),
      days = span(t.start, t.end);
    S.ef = o;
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
 <label>위치<input id="eL" value="${esc(o.loc || '')}" placeholder="예: 신주쿠역 동쪽 출구"></label>
 <label>메모<textarea id="eM" style="min-height:70px" placeholder="예약 번호, 준비할 것 등">${esc(o.memo || '')}</textarea></label>
 ${isNew ? `<div class="form2" style="margin:0;grid-template-columns:minmax(0,1fr) 110px"><label>비용 (선택)<input id="eC" inputmode="decimal" placeholder="0" value="${o.cost || ''}"></label><label>통화<select id="eCur">${['KRW', ...curs(t)].map(c => `<option ${c === o.cur ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div><p class="note" style="margin:0">비용을 적으면 경비 내역에도 함께 추가돼요.</p>` : ''}
 <div class="mf">${isNew ? '' : `<button type="button" class="btn dg" data-act="delev">삭제</button><span class="sp"></span>`}<button type="button" class="btn" data-act="close">취소</button><button class="btn ac">${isNew ? '추가' : '저장'}</button></div></form>`);
    setTimeout(() => $('#eT')?.focus(), 60);
  }
  function evView(e) {
    const t = T(),
      c = catOf(t, e.cat),
      s = stopOn(t, e.d);
    modal(`<div class="evd" style="--c:${c.c}"><span class="chip" style="background:color-mix(in srgb,${c.c} 18%,transparent);color:var(--ink)"><i class="dot" style="background:${c.c}"></i>${esc(c.n)}</span><h3 style="margin-top:8px">${esc(e.title)}</h3>
 <div class="r">${ic('clk')}<span>${mdw(e.d)} · ${e.s} – ${shw(e.e)} <span class="mut">(${Math.round((tm(e.e) - tm(e.s)) / 6) / 10}시간)</span></span></div><div class="durq"><span class="mut" style="font-size:14px">길이</span><button class="btn sm" data-evdur="-30" ${tm(e.e) - tm(e.s) <= 30 ? 'disabled' : ''}>−30분</button><button class="btn sm" data-evdur="30" ${tm(e.e) >= 1439 ? 'disabled' : ''}>+30분</button><button class="btn sm" data-evdur="60" ${tm(e.e) >= 1439 ? 'disabled' : ''}>+1시간</button></div>
 ${e.loc && !isU(e.loc) ? `<div class="r">${ic('pin')}<span>${esc(e.loc)}<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.loc + ' ' + s.c)}" target="_blank" rel="noopener">지도에서 보기</a></span></div>` : ''}${e.link || isU(e.loc) ? `<div class="r">${ic('share')}<span><a href="${esc(e.link || e.loc)}" target="_blank" rel="noopener">예약 페이지 열기</a></span></div>` : ''}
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

  /* 경비 */
  function budget(t) {
    if (S.expD === undefined || (S.expD && (S.expD < t.start || S.expD > t.end)))
      S.expD = TODAY >= t.start && TODAY <= t.end ? TODAY : t.start;
    const ok = okM(t),
      solo = ok.length < 2,
      cs = ['KRW', ...curs(t)];
    if (!cs.includes(S.bc)) S.bc = 'KRW';
    const fm = k => money(fromK(k, S.bc), S.bc);
    const tk = totK(t);
    const byCat = ECATS.map(([n, c]) => ({
      n,
      c,
      k: t.exp.filter(e => e.cat === n).reduce((a, e) => a + toK(e.a, e.cur), 0)
    })).filter(x => x.k > 0);
    const mx = Math.max(1, ...byCat.map(x => x.k));
    const xs = xfers(t);
    let h = `<div class="dh"><h2>${solo ? '경비 내역' : '경비 정산'}</h2><div class="seg">${cs.map(c => `<button class="${S.bc === c ? 'on' : ''}" data-bc="${c}">${c === 'KRW' ? '원화' : c}</button>`).join('')}</div></div>
 <p class="mut">${solo ? '혼자 가는 여행은 쓴 돈을 기록하는 가계부로 쓰여요. 친구를 초대하면 N빵 정산이 켜져요.' : '항목마다 낸 사람과 나눌 사람을 정하면, 누가 누구에게 얼마를 보내야 하는지 자동으로 계산해요.'} 금액은 원화나 여행지 통화로 입력할 수 있어요.</p>
 ${(() => {
   const bud = t.bud || 0,
     spent = solo ? tk : tk / ok.length,
     left = bud - spent,
     rem = Math.max(1, diff(TODAY > t.start ? TODAY : t.start, t.end) + 1),
     pct = bud ? Math.min(100, (spent / bud) * 100) : 0,
     over = bud && spent > bud;
   const pm = ['카드', '현금'].map(m => [
     m,
     t.exp.filter(e => (e.pm || '카드') === m).reduce((a, e) => a + toK(e.a, e.cur), 0)
   ]);
   return `<div class="budc"><div class="budh"><div><span class="sub">${solo ? '여행 예산' : '1인 예산'}</span><div class="budi"><input data-bud inputmode="numeric" value="${bud ? bud.toLocaleString('ko-KR') : ''}" placeholder="예: 1,500,000" aria-label="예산(원)"><span>원</span></div></div>${bud ? `<div class="budn"><b class="${over ? 'ov' : ''}">${over ? '예산보다 ' + fm(-left) + ' 더 썼어요' : fm(left) + ' 남았어요'}</b><span class="sub">${solo ? '쓴 돈' : '1인 평균'} ${fm(spent)} / ${fm(bud)}${!over && TODAY <= t.end ? ` · 남은 ${rem}일 동안 하루 ${fm(left / rem)}` : ''}</span></div>` : '<span class="sub">예산을 적으면 얼마나 썼는지 보여 드려요</span>'}</div>
  ${
    bud
      ? `<div class="bar budb ${over ? 'ov' : pct > 85 ? 'warn' : ''}"><i style="width:${pct}%"></i></div>${
          solo
            ? ''
            : `<div class="budp">${ok
                .map(m => {
                  const sh = t.exp
                    .filter(e => e.split.includes(m.id))
                    .reduce((a, e) => a + toK(e.a, e.cur) / e.split.length, 0);
                  return `<div><span>${esc(mName(t, m.id))}</span><div class="bar ${sh > bud ? 'ov' : ''}"><i style="width:${Math.min(100, (sh / bud) * 100)}%"></i></div><span class="num nw">${fm(sh)}</span></div>`;
                })
                .join('')}</div>`
        }`
      : ''
  }
  <div class="budm">${pm.map(([m, k]) => `<span class="chip">${m} ${fm(k)}</span>`).join('')}</div></div>`;
 })()}
 <div class="stats"><div><span class="sub">총 지출</span><b class="num">${fm(tk)}</b></div>${solo ? `<div><span class="sub">하루 평균</span><b class="num">${fm(tk / (nights(t) + 1))}</b></div>` : `<div><span class="sub">1인 평균</span><b class="num">${fm(tk / ok.length)}</b></div>`}<div><span class="sub">내역</span><b>${t.exp.length}건</b></div></div>
 <div class="twocol"><div>`;
    if (!solo) {
      h += `<h3 style="font-size:19px">최종 정산</h3><p class="mut" style="font-size:14px">정산 완료하지 않은 모든 내역을 합쳐, 보내는 횟수가 가장 적도록 정리했어요.</p><div class="xfer">${xs.length ? xs.map(x => `<div><span class="who">${avatar(t, t.members.find(m => m.id === x.from) || { id: x.from })}${esc(mName(t, x.from))} <span class="mut">→</span> ${avatar(t, t.members.find(m => m.id === x.to) || { id: x.to })}${esc(mName(t, x.to))}</span><b>${fm(x.k)}</b></div>`).join('') : '<p class="empty">모두 정산됐어요.</p>'}</div>
  <div class="sec" style="margin-top:20px"><h3 style="font-size:17px">사람별</h3><div class="rows" style="margin-top:6px">${ok
    .map(m => {
      const paid = t.exp.filter(e => e.payer === m.id).reduce((a, e) => a + toK(e.a, e.cur), 0);
      const share = t.exp
        .filter(e => e.split.includes(m.id))
        .reduce((a, e) => a + toK(e.a, e.cur) / e.split.length, 0);
      return `<div><span>${esc(mName(t, m.id))}</span><span class="mut nw">낸 돈 ${fm(paid)} · 내 몫 ${fm(share)}</span></div>`;
    })
    .join('')}</div></div>`;
    }
    h += `<div class="${solo ? '' : 'sec'}" style="${solo ? '' : 'margin-top:20px'}"><h3 style="font-size:17px">분류별</h3><div class="ecat">${byCat.map(x => `<div style="--c:${x.c}"><span>${x.n}</span><div class="bar"><i style="width:${(x.k / mx) * 100}%"></i></div><span class="num nw">${fm(x.k)}</span></div>`).join('') || '<p class="empty">아직 내역이 없어요.</p>'}</div></div>`;
    h += `<form class="efrm" id="expF"><h3 style="font-size:17px;margin-bottom:8px">내역 추가</h3><div class="g"><input id="eX" placeholder="항목 (예: 라멘 저녁)" required aria-label="항목"><input id="eA" inputmode="decimal" placeholder="금액" required aria-label="금액"><select id="eCu" aria-label="통화">${cs.map(c => `<option ${c === S.bc ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
 <div class="g2"><label>분류<select id="eK">${ECATS.map(c => `<option>${c[0]}</option>`).join('')}</select></label><label>결제 수단<select id="ePm"><option ${S.pm !== '현금' ? 'selected' : ''}>카드</option><option ${S.pm === '현금' ? 'selected' : ''}>현금</option></select></label><div class="lb"><span>날짜</span><input type="hidden" id="eDt" value="${S.expD}">${dbtn('exp', S.expD ? mdw(S.expD) : '여행 전 (사전 결제)')}</div>${solo ? '' : `<label>낸 사람<select id="eP">${ok.map(m => `<option value="${m.id}">${esc(mName(t, m.id))}</option>`).join('')}</select></label>`}</div>
 ${solo ? '' : `<div style="margin-top:10px"><span style="font-size:13.5px;color:var(--mut);font-weight:600">나눌 사람 (N빵)</span><div class="pick">${ok.map(m => `<label><input type="checkbox" name="sp" value="${m.id}" checked>${avatar(t, m)}${esc(mName(t, m.id))}</label>`).join('')}</div></div>`}
 <button class="btn ac" style="margin-top:12px;width:100%">추가</button></form></div><div><h3 style="font-size:19px">내역</h3><div style="display:grid;gap:8px;margin-top:10px">`;
    h +=
      t.exp
        .slice()
        .sort((a, b) => (b.d || '').localeCompare(a.d || ''))
        .map(e => {
          const k = toK(e.a, e.cur),
            n = e.split.length || 1,
            each = e.a / n;
          const debt = e.split.filter(id => id !== e.payer);
          return `<div class="exi ${e.done ? 'done' : ''}"><div class="exh"><span class="chip">${e.cat}</span><span class="chip ${e.pm === '현금' ? 'a' : 't'}">${e.pm || '카드'}</span><b>${esc(e.x)}</b><span class="amt">${money(e.a, e.cur)}${e.cur !== S.bc ? `<small>≈ ${fm(k)}</small>` : ''}</span></div>
  ${solo ? `<div class="exs">${dlab(t, e.d)}</div>` : `<div class="exs"><em>${esc(mName(t, e.payer))}</em> 결제 · ${n}명이 나눔 · 1인 ${money(each, e.cur)} · ${dlab(t, e.d)}</div>${debt.length ? `<div class="exs">${debt.map(id => `${esc(mName(t, id))} → ${esc(mName(t, e.payer))} <em class="nw">${money(each, e.cur)}${e.cur !== S.bc ? ' (≈ ' + fm(toK(each, e.cur)) + ')' : ''}</em>`).join('<br>')}</div>` : ''}`}
  <div class="exa">${solo ? '' : `<button class="btn sm" data-xdone="${e.id}">${e.done ? '정산 완료됨 · 되돌리기' : '이 항목 정산 완료'}</button>`}<button class="del" data-dx="${e.id}" aria-label="삭제">${ic('x', 16)}</button></div></div>`;
        })
        .join('') || '<p class="empty">아직 내역이 없어요. 왼쪽에서 추가하세요.</p>';
    return (
      h +
      `</div><p class="note">외화 금액은 ${FXL ? `${FXL.date} 기준 환율` : '예시 환율'}로 원화 환산해요.</p></div></div>`
    );
  }

  /* 날짜 선택 팝업 */
  const dbtn = (key, label, sub = '', icn = 'cal') =>
    `<button type="button" class="dbtn" data-cal="${key}">${ic(icn, 16)}<span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const dlab = (t, d) => (!d || d < t.start ? '사전 결제' : mdw(d));
  function setTrip(t, a, b) {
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
  }
  function openCal(key, el) {
    const t = T();
    let c;
    if (key === 'tS' || key === 'tE')
      c = {
        mode: 'time',
        which: key === 'tS' ? 's' : 'e',
        v: $(key === 'tS' ? '#eS' : '#eE').value
      };
    else if (key.startsWith('tm:')) {
      const id = key.slice(3);
      c = {
        mode: 'time',
        simple: true,
        which: 's',
        hid: '#' + id,
        v: $('#' + id).value || '09:00',
        title: TTL[id] || (id.startsWith('hci') ? '체크인 시간' : '체크아웃 시간')
      };
    } else if (key === 'trip') c = { mode: 'range', a: t.start, b: t.end, min: null };
    else if (key === 'new') c = { mode: 'range', a: S.nf.s, b: S.nf.e, min: TODAY };
    else if (key.startsWith('hsw:')) {
      const i = +key.slice(4),
        s = t.stops[i];
      c = {
        mode: 'day',
        cur: '',
        title: `${s.c}에서 숙소를 옮기는 날`,
        lo: s.from,
        hi: s.to,
        hswI: i
      };
    } else {
      const [k, i, f] = key.split(':');
      const cur =
        k === 'stop'
          ? t.stops[i][f]
          : k === 'exp'
            ? $('#eDt').value
            : k === 'jr'
              ? $('#jD').value
              : $('#eD').value;
      c = {
        mode: 'day',
        cur,
        title:
          k === 'stop'
            ? `${t.stops[i].c} ${f === 'from' ? '도착하는 날' : '떠나는 날'}`
            : k === 'exp'
              ? '결제한 날'
              : k === 'jr'
                ? '어느 날의 기록인가요?'
                : '일정 날짜',
        pre: k === 'exp'
      };
    }
    S.cp = { key, step: 'a', hv: null, m: (c.a || c.cur || t.start).slice(0, 7), ...c };
    if (c.mode === 'time') S.cp.m = '';
    document.querySelectorAll('.dbtn.open').forEach(x => x.classList.remove('open'));
    el.classList.add('open');
    S.cpEl = el;
    drawCal();
    placePop();
  }
  function placePop() {
    const p = $('#pop'),
      el = S.cpEl;
    p.classList.add('on');
    $('#popbd').classList.add('on');
    if (innerWidth <= 600 || !el) return;
    const r = el.getBoundingClientRect(),
      w = p.offsetWidth,
      h = p.offsetHeight;
    const x = Math.min(Math.max(12, r.left), innerWidth - w - 12);
    let y = r.bottom + 6;
    if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 6);
    p.style.left = x + 'px';
    p.style.top = y + 'px';
  }
  function closePop() {
    S.cp = null;
    $('#pop').classList.remove('on');
    $('#popbd').classList.remove('on');
    document.querySelectorAll('.dbtn.open').forEach(x => x.classList.remove('open'));
  }

  const tbigH = (c, v, st) => {
    const mid = v === '23:59',
      dur = c.simple ? 0 : tm(v) - tm(st) + (mid ? 1 : 0);
    return `${shw(v)}${c.which === 'e' && dur > 0 ? `<small>${Math.floor(dur / 60) ? Math.floor(dur / 60) + '시간 ' : ''}${dur % 60 ? (dur % 60) + '분' : ''}</small>` : c.which === 'e' && !c.simple ? '<small>시작보다 뒤로 골라 주세요</small>' : ''}`;
  };
  const WIH = 40,
    WH = {};
  const wmod = (a, n) => ((a % n) + n) % n;
  function whDraw(k) {
    const w = WH[k];
    if (!w) return;
    const base = Math.round(w.pos);
    let s = '';
    for (let o = -3; o <= 3; o++) {
      const i = base + o;
      if (!w.loop && (i < 0 || i >= w.items.length)) continue;
      const ii = wmod(i, w.items.length),
        y = 80 + (i - w.pos) * WIH,
        d = Math.abs(i - w.pos);
      s += `<div class="whi ${d < 0.5 ? 'on' : ''}" style="transform:translateY(${y}px) scale(${1 - Math.min(d, 3) * 0.06});opacity:${Math.max(0.25, 1 - d * 0.28)}" data-wo="${i}">${w.items[ii]}</div>`;
    }
    w.el.innerHTML = s;
  }
  function whVal(k) {
    const w = WH[k];
    return w.loop
      ? wmod(Math.round(w.pos), w.items.length)
      : Math.max(0, Math.min(w.items.length - 1, Math.round(w.pos)));
  }
  function whGo(k, to, ms = 200) {
    const w = WH[k];
    if (!w.loop) to = Math.max(0, Math.min(w.items.length - 1, to));
    cancelAnimationFrame(w.raf);
    const from = w.pos,
      t0 = performance.now();
    const st = now => {
      const p = Math.min(1, (now - t0) / ms),
        e = 1 - Math.pow(1 - p, 3);
      w.pos = from + (to - from) * e;
      whDraw(k);
      if (p < 1) w.raf = requestAnimationFrame(st);
      else {
        w.pos = to;
        w.raf = 0;
        w.tgt = null;
        whDraw(k);
        whRead();
      }
    };
    w.raf = requestAnimationFrame(st);
  }
  function whInit() {
    const c = S.cp;
    document.querySelectorAll('#pop .whs').forEach(el => {
      const k = el.dataset.wh,
        w = (WH[k] = {
          el,
          items: JSON.parse(el.dataset.items),
          pos: +el.dataset.sel,
          loop: el.dataset.loop === '1',
          acc: 0,
          last: 0
        });
      whDraw(k);
      el.addEventListener(
        'wheel',
        e => {
          e.preventDefault();
          let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
          if (e.deltaMode === 1) d *= 33;
          else if (e.deltaMode === 2) d *= 200;
          let st = 0;
          if (Math.abs(d) >= 50) {
            st = Math.sign(d);
            w.acc = 0;
          } else {
            w.acc += d;
            st = Math.trunc(w.acc / 60);
            w.acc -= st * 60;
          }
          if (!st) return;
          if (w.tgt == null || !w.raf) w.tgt = Math.round(w.pos);
          w.tgt += st;
          if (!w.loop) w.tgt = Math.max(0, Math.min(w.items.length - 1, w.tgt));
          whGo(k, w.tgt, 160);
        },
        { passive: false }
      );
      el.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        e.preventDefault();
        cancelAnimationFrame(w.raf);
        w.raf = 0;
        w.tgt = null;
        el.setPointerCapture(e.pointerId);
        w.dr = {
          y: e.clientY,
          p: w.pos,
          mv: false,
          hist: [[performance.now(), e.clientY]],
          it: e.target.closest('[data-wo]')
        };
      });
      el.addEventListener('pointermove', e => {
        const d = w.dr;
        if (!d) return;
        const dy = e.clientY - d.y;
        if (Math.abs(dy) > 4) d.mv = true;
        if (!d.mv) return;
        w.pos = d.p - dy / WIH;
        if (!w.loop) w.pos = Math.max(-0.4, Math.min(w.items.length - 0.6, w.pos));
        d.hist.push([performance.now(), e.clientY]);
        if (d.hist.length > 6) d.hist.shift();
        whDraw(k);
      });
      const up = e => {
        const d = w.dr;
        if (!d) return;
        w.dr = null;
        if (!d.mv) {
          if (d.it) whGo(k, +d.it.dataset.wo);
          return;
        }
        const now = performance.now(),
          rec = d.hist.filter(x => now - x[0] < 90);
        let v = 0;
        if (rec.length > 1) {
          const a = rec[0],
            b = rec[rec.length - 1];
          v = (-(b[1] - a[1]) / Math.max(16, b[0] - a[0]) / WIH) * 1000;
        }
        const extra = Math.abs(v) < 6 ? 0 : Math.max(-4, Math.min(4, v * 0.1));
        whGo(k, Math.round(w.pos + extra), 220 + Math.abs(extra) * 40);
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
  }
  function whRead() {
    const c = S.cp;
    if (!c || c.mode !== 'time' || !WH.h) return;
    const v = `${p2(whVal('h') + whVal('ap') * 12)}:${p2(whVal('m') * 5)}`;
    if (v !== c.v) tApply(v, false);
  }
  function tApply(v, redraw) {
    const c = S.cp,
      st = c.simple ? '' : $('#eS').value;
    if (c.simple) {
      $(c.hid).value = v;
      if (c.hid === '#jTm') S.jTm = v;
    } else if (c.which === 's') {
      const old = tm(st),
        dur = Math.max(30, tm($('#eE').value) - old);
      $('#eS').value = v;
      const ne = ft(Math.min(tm(v) + dur, 1440));
      $('#eE').value = ne;
      document.querySelector('[data-cal="tE"] span').textContent = shw(ne);
    } else if (v === '23:59' || tm(v) > tm(st)) $('#eE').value = v;
    c.v = v;
    S.cpEl.querySelector('span').textContent = shw(
      c.which === 'e' && !c.simple && v !== '23:59' && tm(v) <= tm(st) ? $('#eE').value : v
    );
    if (redraw) return drawCal();
    const tb = $('#tbig');
    if (tb) {
      tb.innerHTML = tbigH(c, v, st);
      tb.classList.toggle('bad', c.which === 'e' && !c.simple && v !== '23:59' && tm(v) <= tm(st));
    }
    document.querySelector('#pop .wheel')?.classList.remove('off');
    document.querySelector('#pop [data-tadd="mid"]')?.classList.remove('on');
  }
  function drawCal() {
    const c = S.cp,
      t = T();
    let h;
    if (c.mode === 'time') {
      const v = c.v || '09:00',
        H = v === '23:59' ? 24 : +v.slice(0, 2),
        M = v === '23:59' ? 0 : +v.slice(3);
      const st = c.simple ? '' : $('#eS').value;
      const dur = tm(v) - tm(st) + (v === '23:59' ? 1 : 0);
      const mid = v === '23:59',
        H0 = mid ? 0 : +v.slice(0, 2),
        M0 = mid ? 0 : +v.slice(3);
      const bad = c.which === 'e' && !mid && tm(v) <= tm(st);
      const col = (k, items, sel) =>
        `<div class="whs" data-wh="${k}" data-sel="${sel}" data-loop="${k === 'ap' ? 0 : 1}" data-items='${JSON.stringify(items)}'></div>`;
      h = `<div class="cph"><b class="l">${c.simple ? esc(c.title) : c.which === 's' ? '시작 시간' : '끝나는 시간'}</b><button class="ib" data-cpx aria-label="닫기">${ic('x', 16)}</button></div>
  <div class="tbig ${bad ? 'bad' : ''}" id="tbig">${tbigH(c, v, st)}</div>
  <div class="wheel ${mid ? 'off' : ''}"><i class="whband"></i>${col('ap', ['오전', '오후'], H0 >= 12 ? 1 : 0)}${col('h', ['12', ...[...Array(11)].map((_, i) => String(i + 1))], H0 % 12)}${col(
    'm',
    [...Array(12)].map((_, i) => p2(i * 5)),
    Math.round(M0 / 5) % 12
  )}</div>
  <p class="whn">끌거나 마우스 휠로 돌려서 고르세요</p>
  ${
    c.which === 'e'
      ? `<div class="tadd"><span class="tph" style="width:100%;margin:0">시작(${st})부터</span>${[
          [30, '30분'],
          [60, '1시간'],
          [90, '1시간 30분'],
          [120, '2시간'],
          [180, '3시간']
        ]
          .map(([n, l]) => `<button data-tadd="${n}">+${l}</button>`)
          .join('')}<button data-tadd="mid" class="${mid ? 'on' : ''}">자정까지</button></div>`
      : ''
  }
  <div class="cpf"><button class="btn sm ac" data-tok style="margin-left:auto;min-width:88px">완료</button></div>`;
    } else if (c.mode === 'day') {
      const days = span(t.start, t.end);
      h = `<div class="cph"><b class="l">${esc(c.title)}</b><button class="ib" data-cpx aria-label="닫기">${ic('x', 16)}</button></div><p class="sub" style="margin:0 0 10px">${c.lo ? `이 날 체크아웃하고 새 숙소에 체크인해요. ${md(c.lo)} 다음 날부터 ${md(c.hi)} 전날까지 고를 수 있어요.` : `${mdw(t.start)} – ${mdw(t.end)} 여행 기간 중 하루를 고르세요.`}</p>
  <div class="tdl">${c.pre ? `<button class="wide ${!c.cur ? 'on' : ''}" data-cd=""><small>여행 전에 미리 낸 돈</small><b style="font-size:15px">사전 결제</b></button>` : ''}${days
    .map((d, i) => {
      const s = stopOn(t, d),
        w = pd(d).getDay();
      const off = c.lo && (d <= c.lo || d >= c.hi || (t.hsw?.[c.hswI] || []).includes(d));
      return `<button class="${d === c.cur ? 'on' : ''}" data-cd="${d}" ${off ? 'disabled' : ''}><small><i class="dot" style="background:${ci(s).cl}"></i>${i + 1}일차 · ${esc(s.c)}</small><b>${md(d)}</b><em style="${d !== c.cur && w === 0 ? 'color:var(--red)' : d !== c.cur && w === 6 ? 'color:var(--ac)' : ''}">${WK[w]}</em></button>`;
    })
    .join('')}</div>`;
    } else {
      const [y, m] = c.m.split('-').map(Number);
      const off = new Date(y, m - 1, 1).getDay(),
        n = new Date(y, m, 0).getDate();
      const b = c.b || (c.step === 'b' && c.hv && c.hv > c.a ? c.hv : null);
      let cells =
        [...WK]
          .map((w, i) => `<span class="w ${i === 0 ? 'su' : i === 6 ? 'sa' : ''}">${w}</span>`)
          .join('') + '<span></span>'.repeat(off);
      for (let d = 1; d <= n; d++) {
        const ds = `${y}-${p2(m)}-${p2(d)}`,
          wd = (off + d - 1) % 7;
        const cls = [
          wd === 0 ? 'su' : wd === 6 ? 'sa' : '',
          ds === TODAY ? 'td' : '',
          ds === c.a ? 'a' : '',
          (b && ds === b) || (!b && ds === c.a) ? 'b' : '',
          b && ds > c.a && ds < b ? 'in' : ''
        ].join(' ');
        cells += `<button class="cd ${cls}" data-cd="${ds}" ${c.min && ds < c.min ? 'disabled' : ''}><span>${d}</span></button>`;
      }
      const nn = c.b ? diff(c.a, c.b) : 0;
      h = `<div class="cps"><div class="${c.step === 'a' ? 'on' : ''}"><small>출발</small><b>${c.a ? mdw(c.a) : '선택'}</b></div><div class="${c.step === 'b' ? 'on' : ''}"><small>귀국</small><b>${c.b ? mdw(c.b) : '선택'}</b></div></div>
  <div class="cph"><button class="ib" data-cm="-1" aria-label="이전 달">${ic('back', 18)}</button><b>${y}년 ${m}월</b><button class="ib" data-cm="1" aria-label="다음 달">${ic('arr', 18)}</button></div>
  <div class="cg">${cells}</div>
  <div class="cpf"><span class="sum">${c.b ? `${nn}박 ${nn + 1}일` : '귀국일을 고르세요'}</span><button class="btn sm" data-cpx>취소</button><button class="btn sm ac" data-cpa ${c.b ? '' : 'disabled'}>적용</button></div>`;
    }
    $('#pop').innerHTML = h;
    if (c.mode === 'time') whInit();
  }

  /* 공항 찾기 */
  const APT = { from: '출발 공항', to: '도착 공항', back: '돌아올 때 출발 공항' };
  function apFind(k) {
    S.apk = k;
    const t = T(),
      st = k === 'to' ? t.stops[0] : k === 'back' ? t.stops.at(-1) : { co: 'KR', c: '서울' };
    modal(
      `<h3>${APT[k]} 고르기</h3><p class="mut" style="font-size:14px">${k === 'from' ? '국내 공항 중에서 고르거나, 검색으로 다른 공항을 찾을 수 있어요.' : `${esc(st.c)} 근처와 ${esc(CO[st.co]?.n || '')}의 공항이에요. 다른 나라 공항은 검색하세요.`}</p><div style="position:relative;margin:12px 0 6px"><input id="apq" placeholder="공항·도시 이름이나 코드 (예: 하네다, HND)" autocomplete="off" style="width:100%;padding-left:38px" aria-label="공항 검색"><span style="position:absolute;left:12px;top:12px;color:var(--mut)">${ic('srch', 18)}</span></div><div class="pl" id="apl"></div><div class="mf"><button class="btn" data-act="close">닫기</button></div>`
    );
    drawAp('');
    setTimeout(() => $('#apq')?.focus(), 60);
  }
  function drawAp(q) {
    const k = S.apk,
      t = T(),
      f = fpOf(t),
      st = k === 'to' ? t.stops[0] : k === 'back' ? t.stops.at(-1) : { co: 'KR', c: '서울' },
      p = cityPos(st),
      cur = f[k];
    const row = a => {
      const km = Math.round(dist(p.lat, p.lon, a.lat, a.lon));
      return `<button class="pi ${a.c === cur ? 'cur' : ''}" data-apick="${a.c}"><b>${esc(a.n)}</b><span class="mut">${a.c}${a.city ? ' · ' + esc(a.city) : ''}${k !== 'from' || a.co !== 'KR' ? ` · 약 ${km.toLocaleString()}km` : ''}</span>${a.c === cur ? '<span class="chip t">선택됨</span>' : ''}</button>`;
    };
    let h = '';
    if (q.trim()) {
      const Q = q.trim();
      const L = APS.filter(
        a =>
          a.c.toLowerCase().includes(Q.toLowerCase()) ||
          match(a.n.replace(/국제공항|공항/g, ''), Q) ||
          (a.city && match(a.city, Q)) ||
          (CO[a.co] && match(CO[a.co].n, Q))
      )
        .sort((a, b) => dist(p.lat, p.lon, a.lat, a.lon) - dist(p.lat, p.lon, b.lat, b.lon))
        .slice(0, 40);
      h = L.length
        ? `<div class="pls">검색 결과</div>` + L.map(row).join('')
        : `<p class="empty" style="padding:10px">‘${esc(Q)}’에 맞는 공항이 없어요.</p>`;
    } else if (k === 'from') {
      h =
        `<div class="pls">대한민국 공항</div>` +
        APS.filter(a => a.co === 'KR')
          .map(row)
          .join('');
    } else {
      const near = APS.filter(a => dist(p.lat, p.lon, a.lat, a.lon) <= 300).sort(
        (a, b) => dist(p.lat, p.lon, a.lat, a.lon) - dist(p.lat, p.lon, b.lat, b.lon)
      );
      const ns = new Set(near.map(a => a.c));
      const rest = APS.filter(a => a.co === st.co && !ns.has(a.c)).sort((a, b) =>
        a.n.localeCompare(b.n, 'ko')
      );
      h =
        (near.length
          ? `<div class="pls">${esc(st.c)} 근처 (300km 이내)</div>` + near.map(row).join('')
          : '') +
        (rest.length
          ? `<div class="pls">${esc(CO[st.co].n)}의 다른 공항</div>` + rest.map(row).join('')
          : '');
    }
    $('#apl').innerHTML = h;
  }

  /* 여행지 선택 */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const cho = s =>
    [...s]
      .map(ch => {
        const c = ch.charCodeAt(0) - 44032;
        return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch;
      })
      .join('');
  const match = (n, q) => {
    const nn = n.toLowerCase().replace(/\s/g, ''),
      qq = q.toLowerCase().replace(/\s/g, '');
    return nn.includes(qq) || (/^[ㄱ-ㅎ]+$/.test(qq) && cho(nn).includes(qq));
  };
  function picker(target) {
    S.pk = { target, co: null, q: '', ct: '전체' };
    modal(
      `<h3>여행지 선택</h3><p class="mut" style="font-size:14px">나라를 고른 다음 도시를 고르세요. 검색은 나라·도시 이름이나 초성(예: ㅂㄹㅅㄹㄴ)도 돼요.</p><div style="position:relative;margin:12px 0 10px"><input id="pq" placeholder="나라나 도시 검색" autocomplete="off" style="width:100%;padding-left:38px" aria-label="검색"><span style="position:absolute;left:12px;top:12px;color:var(--mut)">${ic('srch', 18)}</span></div><div class="cts" id="pct"></div><div class="pl" id="pl"></div><div class="mf"><button class="btn" data-act="close">닫기</button></div>`
    );
    drawPick();
    setTimeout(() => $('#pq')?.focus(), 60);
  }
  function drawPick() {
    const p = S.pk,
      q = p.q.trim();
    $('#pct').innerHTML =
      q || p.co
        ? ''
        : CTS.map(
            c => `<button class="chip ${p.ct === c ? 'a' : ''}" data-ct="${c}">${c}</button>`
          ).join('');
    let h = '';
    if (q) {
      const cm = [],
        km = [];
      Object.values(CO).forEach(co => {
        if (
          match(co.n, q) ||
          co.id.toLowerCase() === q.toLowerCase() ||
          co.cur.toLowerCase() === q.toLowerCase()
        )
          km.push(co);
        co.cities.forEach(c => {
          if (match(c.n, q)) cm.push([co, c]);
        });
      });
      h =
        (cm.length
          ? `<div class="pls">도시</div>` +
            cm
              .slice(0, 40)
              .map(
                ([co, c]) =>
                  `<button class="pi" data-pc="${co.id}" data-pcn="${esc(c.n)}"><b>${esc(c.n)}</b><span class="mut">${esc(co.n)} · ${co.ct}</span></button>`
              )
              .join('')
          : '') +
        (km.length
          ? `<div class="pls">나라</div>` +
            km
              .slice(0, 20)
              .map(
                co =>
                  `<button class="pi" data-pco="${co.id}"><b>${esc(co.n)}</b><span class="mut">${co.cities.length}개 도시 · ${co.cur}</span>${ic('arr', 16)}</button>`
              )
              .join('')
          : '');
      if (!h)
        h = `<p class="empty" style="padding:10px">“${esc(q)}”에 맞는 곳이 없어요. 나라를 먼저 고르면 목록에 없는 도시를 직접 넣을 수 있어요.</p>`;
    } else if (p.co) {
      const co = CO[p.co];
      h =
        `<div style="padding:4px 2px"><button class="btn sm" data-pco="">${ic('back', 16)}모든 나라</button></div><div class="pls">${esc(co.n)} · ${co.cur} · ${co.ct}</div>` +
        co.cities
          .map(
            c =>
              `<button class="pi" data-pc="${co.id}" data-pcn="${esc(c.n)}"><b>${esc(c.n)}</b></button>`
          )
          .join('') +
        `<form id="pcF" class="add" style="grid-template-columns:minmax(0,1fr) auto;padding:0 2px 4px"><input id="pcN" placeholder="목록에 없는 ${esc(co.n)} 도시 직접 입력" required aria-label="도시 이름"><button class="btn">추가</button></form>`;
    } else {
      const list = Object.values(CO)
        .filter(c => p.ct === '전체' || c.ct === p.ct)
        .sort((a, b) => a.n.localeCompare(b.n, 'ko'));
      h =
        `<div class="pls">${list.length}개 나라 · 가나다순</div>` +
        list
          .map(
            co =>
              `<button class="pi" data-pco="${co.id}"><b>${esc(co.n)}</b><span class="mut">${co.cities
                .map(c => c.n)
                .slice(0, 3)
                .join(', ')}${co.cities.length > 3 ? ' 외' : ''}</span>${ic('arr', 16)}</button>`
          )
          .join('');
    }
    $('#pl').innerHTML = h;
  }
  function choose(co, c) {
    const p = S.pk,
      t = T();
    $('#ov').classList.remove('on');
    if (p.target === 'new') {
      S.nf.dest = { co, c };
      return render();
    }
    if (p.target === 'add') {
      const l = t.stops.at(-1);
      t.stops.push({ co, c, from: l.to, to: t.end });
      if (t.fp) t.fp.back = mainAps(t.stops.at(-1))[0];
    } else {
      const i = +p.target,
        s = t.stops[i];
      s.co = co;
      s.c = c;
      if (t.hbook)
        Object.keys(t.hbook).forEach(k => {
          if (k === String(i) || k.startsWith(i + '_')) delete t.hbook[k];
        });
      if (t.hsw) delete t.hsw[i];
      if (t.fp) {
        if (i === 0) t.fp.to = mainAps(s)[0];
        if (i === t.stops.length - 1) t.fp.back = mainAps(s)[0];
      }
      autoEv(t);
    }
    toast(`${c}(${CO[co].n})로 정했어요`);
    render();
  }

  /* 공유(초대) */
  const RN = { owner: '소유자', editor: '편집자', viewer: '뷰어' };
  function invite() {
    const t = T();
    const live = !!(window.TN_AUTH && S.user),
      can = !live || t.own !== false;
    const pend = m =>
      live ? m.id !== 'me' && m.role !== 'owner' && !!m.email && !m.linked : m.st === 'pending';
    const link = live && t.ltok && window.TN_SYNC ? TN_SYNC.joinUrl(t) : '';
    modal(`<h3>‘${esc(t.title)}’ 공유</h3><p class="mut" style="font-size:14px">${live ? '초대한 이메일로 로그인하면 초대가 보이고, 수락하면 이 여행을 함께 볼 수 있어요. 아래 링크를 직접 보내 줘도 돼요.' : '이메일로 초대를 보내면, 상대가 수락한 뒤에 이 여행 계획에 접근할 수 있어요.'}</p>
 ${can ? `<form id="invF" style="display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:8px;margin:14px 0 6px"><input id="iE" type="email" placeholder="친구 이메일 추가" required aria-label="이메일"><select id="iR" aria-label="권한"><option value="editor">편집자</option><option value="viewer">뷰어</option></select><button class="btn ac" style="grid-column:1/-1">초대 보내기</button></form>` : `<p class="note" style="margin:12px 0">멤버 초대와 권한 변경은 여행을 만든 사람만 할 수 있어요.</p>`}
 <div class="pls" style="padding-left:0">액세스 권한이 있는 사람</div>
 ${t.members.map(m => `<div class="mem">${avatar(t, m)}<span>${esc(mName(t, m.id))}${m.id === 'me' ? ' (나)' : ''}<small>${esc(m.email || (live && m.id !== 'me' && !m.linked ? '이름만 있는 동행 · 경비 나누기용' : ''))}${pend(m) ? ' · 초대 대기 중' : ''}</small></span>${m.role === 'owner' ? '<span class="mut" style="font-size:14px">소유자</span>' : m.id === 'me' || !can ? `<span class="mut" style="font-size:14px">${RN[m.role] || ''}</span>` : `${!live && m.st === 'pending' ? `<button class="btn sm" data-accept="${m.id}" title="시제품용: 상대가 수락한 상황을 흉내 내요">수락 처리</button>` : ''}${live && !m.email && !m.linked ? `<button class="btn sm" data-invm="${m.id}">이메일로 초대</button>` : ''}<select data-role="${m.id}" aria-label="권한"><option value="editor" ${m.role === 'editor' ? 'selected' : ''}>편집자</option><option value="viewer" ${m.role === 'viewer' ? 'selected' : ''}>뷰어</option><option value="remove">액세스 삭제</option></select>`}</div>`).join('')}
 <div class="pls" style="padding-left:0;margin-top:8px">일반 액세스</div>
 <div class="acc"><span class="ico">${ic(t.access === 'link' ? 'globe' : 'lock')}</span><div><select id="acc" aria-label="일반 액세스" ${t.role === 'viewer' ? 'disabled' : ''}><option value="restricted" ${t.access !== 'link' ? 'selected' : ''}>제한됨</option><option value="link" ${t.access === 'link' ? 'selected' : ''}>링크가 있는 모든 사용자</option></select><div class="sub">${t.access === 'link' ? '로그인한 사람은 링크로 들어올 수 있어요' : '초대받은 사람만 열 수 있어요'}</div></div>${t.access === 'link' ? `<select id="lrole" aria-label="링크 권한" ${t.role === 'viewer' ? 'disabled' : ''}><option value="viewer" ${t.lrole !== 'editor' ? 'selected' : ''}>뷰어</option><option value="editor" ${t.lrole === 'editor' ? 'selected' : ''}>편집자</option></select>` : ''}</div>
 <div class="mf">${live ? (link ? `<button class="btn" data-copy="${esc(link)}">${ic('share', 16)}링크 복사</button>` : `<button class="btn" disabled title="계정에 저장되면 링크가 생겨요">${ic('share', 16)}링크 준비 중</button>`) : `<button class="btn" data-copy="https://tripnote.example/t/${esc(t.id)}">${ic('share', 16)}링크 복사</button>`}<span class="sp"></span><button class="btn ac" data-act="close">완료</button></div>
 <p class="note">${live ? (t.access === 'link' ? '링크를 받은 사람은 로그인하면 바로 이 여행에 들어와요. ' : '링크로 들어오게 하려면 일반 액세스를 ‘링크가 있는 모든 사용자’로 바꿔 주세요. ') + '초대 메일은 아직 자동으로 가지 않아요.' : '시제품이라 실제 메일은 가지 않아요. 실제 서비스에서는 로그인·메일 발송 서버가 초대와 권한을 처리해요.'}</p>`);
  }

  function inviteMember(t, m) {
    modal(`<h3>‘${esc(m.name || '동행')}’님을 이메일로 초대</h3><p class="mut" style="font-size:14px">이 이메일로 로그인해 초대를 수락하면, 지금까지 ${esc(m.name || '이 동행')}님 앞으로 적힌 경비와 N빵 기록이 그대로 이어져요.</p>
 <form id="invmF" data-mid="${esc(m.id)}" style="display:grid;gap:8px;margin:14px 0 6px"><input id="imE" type="email" placeholder="이메일 주소" required aria-label="이메일"><button class="btn ac">초대하기</button></form><div class="mf"><button class="btn" data-act="close">취소</button></div>`);
  }

  function pastView() {
    const ps = D.trips
      .filter(t => t.status === 'done')
      .sort((a, b) => b.start.localeCompare(a.start));
    const cities = new Set(ps.flatMap(t => t.stops.map(s => s.co + s.c))),
      cos = new Set(ps.flatMap(t => t.stops.map(s => s.co)));
    return `<div class="wrap dt"><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">여행 돌아보기</h1><div class="wmap" id="wmap"><p class="sub" style="padding:20px">지도를 불러오는 중…</p></div><div class="stats"><div><span class="sub">다녀온 여행</span><b>${ps.length}번</b></div><div><span class="sub">나라</span><b>${cos.size}곳</b></div><div><span class="sub">도시</span><b>${cities.size}곳</b></div><div><span class="sub">여행한 날</span><b>${ps.reduce((a, t) => a + nights(t) + 1, 0)}일</b></div></div>
 <div class="grid">${ps.length ? ps.map((t, i) => `<button class="pcard" style="--i:${i}" data-go="trip:${esc(t.id)}"><div class="cv">${cover(t)}</div><div class="bd"><b style="font-size:17px">${esc(t.title)}</b><span class="sub">${t.start.slice(0, 4)}. ${md(t.start)} – ${md(t.end)} · ${t.stops.map(s => esc(s.c)).join(', ')}</span><span style="color:#f5a623">${'★'.repeat(t.rate || 0)}<span style="color:var(--line)">${'★'.repeat(5 - (t.rate || 0))}</span></span></div></button>`).join('') : '<p class="empty">여행 날짜가 지나면 자동으로 여기에 쌓여요.</p>'}</div></div>`;
  }
  const coverSrc = t => (t.coverMode === 'none' ? '' : t.coverPic || allPics(t)[0] || '');
  function coverModal(t) {
    const pics = allPics(t),
      mode = t.coverPic ? 'custom' : t.coverMode === 'none' ? 'none' : 'auto',
      st = {
        custom: '직접 고른 사진이에요.',
        none: '기본 그림으로 고정했어요. 기록에 사진이 있어도 바뀌지 않아요.',
        auto: pics.length
          ? '기록 사진 중 첫 번째를 자동으로 쓰고 있어요.'
          : '기본 그림이에요. 기록에 사진을 올리면 자동으로 그 사진으로 바뀌어요.'
      }[mode];
    modal(`<h3>대표 사진</h3><p class="mut" style="font-size:14px">여행 돌아보기와 지도에서 이 여행을 대표하는 사진이에요.</p><div class="cvp">${cover(t)}</div><p class="sub" style="margin:8px 0 0">${st}</p>
 <div class="share"><label class="btn ac" style="cursor:pointer">${ic('img', 16)}사진 올리기<input type="file" id="cvIn" accept="image/*" style="display:none"></label>${mode !== 'auto' ? `<button class="btn" data-cvmode="auto">기록 사진에서 자동으로</button>` : ''}${mode !== 'none' ? `<button class="btn" data-cvmode="none">기본 그림으로</button>` : ''}</div>
 ${pics.length ? `<div class="tph" style="margin-top:16px">기록 사진에서 고르기</div><div class="cvg">${pics.map((p, i) => `<button class="${mode === 'custom' && t.coverPic === p ? 'on' : ''}" data-cvpick="${i}" aria-label="사진 ${i + 1}을 대표 사진으로"><img src="${esc(p)}" alt=""></button>`).join('')}</div>` : '<p class="note">여행 기록에 사진을 올리면 여기서 골라 대표 사진으로 쓸 수 있어요.</p>'}
 <div class="mf"><button class="btn" data-act="close">완료</button></div>`);
  }
  function cover(t) {
    const r = rng(t.id);
    const cs = t.stops.map(s => ci(s).cl);
    let g = `<rect width="400" height="120" fill="${cs[0]}"/>`;
    for (let i = 0; i < 14; i++) {
      const x = i * 30 + r() * 10,
        h = 30 + r() * 60,
        w = 18 + r() * 18;
      g += `<rect x="${x}" y="${120 - h}" width="${w}" height="${h}" fill="${cs[i % cs.length]}" style="filter:brightness(${0.72 + r() * 0.2})"/>`;
    }
    {
      const src = coverSrc(t);
      if (src)
        return `<img src="${esc(src)}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    }
    g += `<circle cx="${300 + r() * 60}" cy="${30 + r() * 15}" r="16" fill="#fff" opacity=".85"/>`;
    return `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice">${g}</svg>`;
  }

  function newView() {
    const f = S.nf,
      c = f.dest && ci(f.dest);
    return `<div class="wrap dt" style="max-width:640px"><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">새 여행 계획하기</h1><p class="mut">이름과 첫 여행지, 날짜만 정하면 대시보드가 만들어져요. 친구는 만든 뒤에 ‘공유’로 초대하세요.</p>
 <form id="newF" style="display:grid;gap:14px;margin-top:18px"><label>여행 이름<input id="nT" data-nf="t" value="${esc(f.t)}" placeholder="예: 봄 교토 벚꽃 여행" required></label>
 <div class="lb"><span>첫 여행지</span><button type="button" class="dest" data-pickfor="new">${ic('pin', 16)}${c ? `${esc(c.n)} <small>${esc(c.co)}</small>` : '<span class="mut" style="font-weight:500">나라와 도시를 고르세요</span>'}<span style="margin-left:auto" class="mut">${ic('srch', 16)}</span></button></div>
 <div class="lb"><span>여행 기간</span>${dbtn('new', `${mdw(f.s)} – ${mdw(f.e)}`, `${diff(f.s, f.e)}박 ${diff(f.s, f.e) + 1}일`)}</div>
 <button class="btn ac" style="min-height:48px;font-size:16px">대시보드 만들기</button></form></div>`;
  }

  function setView() {
    const s = D.set,
      sw = (k, l, d) =>
        `<div class="srw"><span>${l}<small>${d}</small></span><input type="checkbox" class="sw" data-set="${k}" ${s[k] ? 'checked' : ''} aria-label="${l}"></div>`;
    return `<div class="wrap dt set"><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">설정</h1>
 <div class="sec"><h3>계정</h3><div class="form2"><label>이름<input data-me="name" value="${esc(D.me.name)}"></label><label>이메일<input type="email" data-me="email" value="${esc(D.me.email)}"></label></div>${window.TN_AUTH ? (S.user ? `<div class="srw"><span>연결된 로그인<small>${esc(S.user.email || '이메일 없음')} · ${{ kakao: '카카오', google: 'Google' }[S.user.provider] || S.user.provider}로 로그인했어요</small></span><button class="btn sm dg" data-act="logout">로그아웃</button></div>` : `<div class="srw"><span>로그인<small>로그인하면 여러 기기에서 쓰고 친구와 함께 고칠 수 있어요</small></span><button class="btn sm ac" data-act="login">로그인</button></div>`) : `<div class="srw"><span>연결된 로그인<small>카카오 · Google 로그인은 실제 서비스(GitHub 버전)에서 동작해요</small></span><span class="chip">예시</span></div>`}</div>
 <div class="sec"><h3>환경설정</h3><div class="srw"><span>화면 모드<small>시스템을 고르면 기기 설정을 따라가요</small></span><div class="seg">${[
   ['system', '시스템'],
   ['light', '라이트'],
   ['dark', '다크']
 ]
   .map(
     ([k, n]) =>
       `<button class="${(s.theme || 'system') === k ? 'on' : ''}" data-thm="${k}">${n}</button>`
   )
   .join(
     ''
   )}</div></div><div class="srw"><span>온도 단위</span><div class="seg"><button class="${s.unit === 'C' ? 'on' : ''}" data-unit="C">°C</button><button class="${s.unit === 'F' ? 'on' : ''}" data-unit="F">°F</button></div></div>
 <div class="srw"><span>언어</span><select data-set="lang"><option value="ko" ${s.lang === 'ko' ? 'selected' : ''}>한국어</option><option value="en" ${s.lang === 'en' ? 'selected' : ''}>English</option><option value="ja" ${s.lang === 'ja' ? 'selected' : ''}>日本語</option></select></div></div>
 <div class="sec"><h3>알림</h3>${sw('n1', '항공권 가격 변동', '선택한 날짜의 최저가가 내려가면 알려 줘요')}${sw('n2', '일정 알림', '출발 전날과 각 일정 30분 전')}${sw('n3', '친구 활동', '공유 여행에 친구가 일정을 추가하면')}</div>
 <div class="sec"><h3>데이터</h3>${
   window.TN_SYNC && S.user
     ? (() => {
         const n = D.trips.filter(t => t.localOnly || !t.acct).length,
           m = D.trips.filter(t => t.acct && t.sid).length;
         return `<div class="srw"><span>계정에 저장된 여행 ${m}개<small>${n ? `이 기기에만 있는 여행이 ${n}개 있어요` : '이 기기의 여행이 모두 계정에 저장돼 있어요'}</small></span>${n ? `<button class="btn sm ac" data-act="sync-upload">계정에 올리기</button>` : ''}</div><div class="srw"><span>받은 초대<small>친구가 내 이메일로 보낸 여행 초대를 확인해요</small></span><button class="btn sm" data-act="sync-invites">초대 확인</button></div>`;
       })()
     : ''
 }${LOGIN ? `<div class="srw"><span>예시 여행 추가하기<small>둘러보기용 예시 여행 3개를 내 여행에 더해요. 지금 여행은 그대로예요</small></span><button class="btn sm" data-act="reset">추가</button></div>` : `<div class="srw"><span>예시 데이터로 초기화<small>이 브라우저에 저장된 여행을 예시 여행으로 바꿔요</small></span><button class="btn sm" data-act="reset">초기화</button></div>`}</div></div>`;
  }

  function render() {
    if (S.cp) closePop();
    side();
    top();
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
    if (S.view === 'past') drawWorld();
    if (S.view === 'trip' && S.sec === 'docs') {
      const t = T();
      if (t) drawDocs(t);
    }
    setupTabs();
  }
  /* 빠른 검색 (Ctrl/⌘+K, '/', 위쪽 검색 버튼): 섹션·여행·일정·경비·기록·준비물을 찾아서 바로 이동 */
  const SECK = {
    dates: '날짜 기간 디데이 D-day 출발',
    places: '여행지 도시 경로 나라',
    flight: '항공권 비행기 항공 티켓 공항',
    weather: '날씨 기온 비 우산 눈 예보',
    fx: '환율 환전 통화 엔 달러 유로 돈',
    hotel: '숙소 호텔 숙박 체크인',
    spots: '추천 장소 관광 명소 볼거리',
    food: '식당 맛집 음식 밥 카페',
    sched: '일정표 시간표 스케줄 타임테이블 계획',
    review: '기록 일기 사진 별점 메모 공유',
    budget: '경비 정산 지출 가계부 N빵 엔빵 돈',
    pack: '준비물 짐 체크리스트 챙길',
    docs: '문서 여권 비자 서류 예약 확인서'
  };
  const qcho = s =>
    [...s]
      .map(c => {
        const k = c.charCodeAt(0) - 0xac00;
        return k >= 0 && k < 11172
          ? 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(k / 588)]
          : c;
      })
      .join('');
  const qnorm = s =>
    String(s || '')
      .toLowerCase()
      .replace(/\s+/g, '');
  function qsMatch(q, kw) {
    if (!q) return true;
    const k = qnorm(kw);
    if (k.includes(q)) return true;
    return /^[ㄱ-ㅎ]+$/.test(q) && qcho(k).includes(q);
  }
  function qsItems() {
    const out = [],
      t = S.view === 'trip' ? T() : null,
      add = o => out.push(o);
    if (t) {
      secList(t).forEach(([k, l, i]) =>
        add({
          g: '이 여행',
          l,
          sub: '',
          i,
          kw: l + ' ' + (SECK[k] || ''),
          go: () => {
            setSec(k);
          }
        })
      );
      t.stops.forEach(s =>
        add({
          g: '여행지',
          l: s.c,
          sub: `${ci(s).co} · ${md(s.from)}–${md(s.to)}`,
          i: 'pin',
          kw: s.c + ' ' + ci(s).co,
          go: () => setSec('places'),
          c: 1
        })
      );
      t.ev.forEach(e =>
        add({
          g: '일정',
          l: e.title,
          sub: `${mdw(e.d)} ${e.s}${e.loc ? ' · ' + e.loc : ''}`,
          i: 'clk',
          kw: `${e.title} ${e.loc || ''} ${e.memo || ''}`,
          go: () => {
            setSec('sched');
            S.focus = e.d;
            S.vday = e.d;
          },
          c: 1
        })
      );
      t.exp.forEach(e =>
        add({
          g: '경비',
          l: e.x,
          sub: `${money(e.a, e.cur)}${e.d ? ' · ' + mdw(e.d) : ' · 사전 결제'}`,
          i: 'won',
          kw: `${e.x} ${e.cat || ''}`,
          go: () => setSec('budget'),
          c: 1
        })
      );
      (t.jr || []).forEach(
        j =>
          j.text &&
          add({
            g: '기록',
            l: j.text.length > 40 ? j.text.slice(0, 40) + '…' : j.text,
            sub: mdw(j.d),
            i: 'pen',
            kw: j.text,
            go: () => setSec('review'),
            c: 1
          })
      );
      t.pack.forEach(x =>
        add({
          g: '준비물',
          l: x.x,
          sub: x.d ? '챙김' : '아직',
          i: 'chk',
          kw: x.x,
          go: () => setSec('pack'),
          c: 1
        })
      );
    }
    D.trips
      .filter(x => x !== t)
      .sort((a, b) => b.start.localeCompare(a.start))
      .forEach(x =>
        add({
          g: '여행',
          l: x.title,
          sub: `${md(x.start)}–${md(x.end)} · ${x.stops.map(s => s.c).join(' · ')}${x.status === 'done' ? ' · 다녀온 여행' : ''}`,
          i: x.status === 'done' ? 'hist' : 'pl',
          kw: x.title + ' ' + x.stops.map(s => s.c + ' ' + ci(s).co).join(' '),
          go: () => {
            S.view = 'trip';
            S.id = x.id;
            S.sec = '';
          }
        })
      );
    [
      ['new', '새 여행 계획하기', 'plus', '새 여행 만들기 추가'],
      ['past', '여행 돌아보기', 'hist', '지난 여행 다녀온'],
      ['settings', '설정', 'gear', '설정 계정 로그아웃 테마 단위']
    ].forEach(([k, l, i, kw]) =>
      add({
        g: '이동',
        l,
        sub: '',
        i,
        kw: l + ' ' + kw,
        go: () => {
          const b = document.querySelector(`[data-go="${k}"]`);
          if (b) b.click();
        },
        nav: 1
      })
    );
    return out;
  }
  const QS = { on: false, i: 0, list: [] };
  function qsOpen() {
    if (QS.on) return;
    closeM();
    QS.on = true;
    QS.i = 0;
    let el = $('#qs');
    if (!el) {
      el = document.createElement('div');
      el.id = 'qs';
      el.className = 'qs';
      document.body.append(el);
    }
    el.innerHTML = `<div class="qsb" role="dialog" aria-label="빠른 검색"><div class="qsi">${ic('srch', 18)}<input id="qsIn" placeholder="섹션, 일정, 경비, 기록, 여행 이름…" autocomplete="off" aria-label="검색어"><kbd>Esc</kbd></div><div class="qsl" id="qsL" role="listbox"></div><div class="qsf mut"><span>방향키 이동</span><span>Enter 열기</span><span>초성 검색 OK (예: ㅎㅇ → 환율)</span></div></div>`;
    el.classList.add('on');
    const inp = $('#qsIn');
    inp.addEventListener('input', () => {
      QS.i = 0;
      qsDraw();
    });
    inp.addEventListener('keydown', qsKey);
    qsDraw();
    setTimeout(() => inp.focus(), 0);
  }
  function qsClose() {
    QS.on = false;
    const el = $('#qs');
    if (el) el.classList.remove('on');
  }
  function qsDraw() {
    const raw = $('#qsIn').value.trim(),
      q = qnorm(raw),
      all = qsItems();
    let L = all.filter(o => (q ? qsMatch(q, o.kw) : !o.c));
    if (!q) {
      let tn = 0;
      L = L.filter(o => o.g !== '여행' || ++tn <= 6);
    }
    if (q) {
      const cnt = {};
      L = L.filter(o => (cnt[o.g] = (cnt[o.g] || 0) + 1) <= 6).slice(0, 40);
    }
    QS.list = L;
    if (QS.i >= L.length) QS.i = 0;
    let g = '',
      hs = '';
    const hl = s => {
      if (!raw) return esc(s);
      const i = s.toLowerCase().indexOf(raw.toLowerCase());
      return i < 0
        ? esc(s)
        : esc(s.slice(0, i)) +
            '<mark>' +
            esc(s.slice(i, i + raw.length)) +
            '</mark>' +
            esc(s.slice(i + raw.length));
    };
    const grid = !q;
    L.forEach((o, n) => {
      if (o.g !== g) {
        if (grid && g) hs += '</div>';
        g = o.g;
        hs += `<div class="qsg">${g}</div>` + (grid ? '<div class="qsgr">' : '');
      }
      hs += `<button type="button" class="qso ${grid ? 'tile' : ''} ${n === QS.i ? 'on' : ''}" data-qs="${n}" role="option" aria-selected="${n === QS.i}">${ic(o.i, grid ? 20 : 16)}<span><b>${hl(o.l)}</b>${o.sub && !grid ? `<small>${esc(o.sub)}</small>` : ''}</span></button>`;
    });
    if (grid && g) hs += '</div>';
    $('#qsL').innerHTML =
      hs || `<p class="empty" style="margin:18px">‘${esc(raw)}’에 맞는 결과가 없어요</p>`;
    const on = $('#qsL .qso.on');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function qsGo(n) {
    const o = QS.list[n];
    if (!o) return;
    qsClose();
    if (o.nav) return o.go();
    o.go();
    S.ks = 0;
    render();
  }
  function qsKey(e) {
    if (/^Arrow(Down|Up|Left|Right)$/.test(e.key)) {
      const grid = !$('#qsIn').value.trim();
      if (!grid && /Left|Right/.test(e.key)) return;
      e.preventDefault();
      const n = QS.list.length;
      if (!n) return;
      let st = /Down|Right/.test(e.key) ? 1 : -1;
      if (grid && /Up|Down/.test(e.key)) {
        const cur = $('#qsL .qso.on'),
          gr = cur && cur.parentElement,
          cols = gr ? getComputedStyle(gr).gridTemplateColumns.split(' ').length : 1;
        st *= cols;
        const nx = QS.i + st;
        if (nx < 0 || nx >= n) st = st > 0 ? 1 : -1;
        else {
          QS.i = nx;
          return qsDraw();
        }
      }
      QS.i = (QS.i + st + n) % n;
      qsDraw();
    } else if (e.key === 'Enter') {
      if (e.isComposing) return;
      e.preventDefault();
      qsGo(QS.i);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      qsClose();
    }
  }
  document.addEventListener(
    'click',
    e => {
      if (!QS.on) return;
      const o = e.target.closest('[data-qs]');
      if (o) {
        e.stopPropagation();
        return qsGo(+o.dataset.qs);
      }
      if (e.target.id === 'qs') {
        e.stopPropagation();
        qsClose();
      }
    },
    true
  );
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
      if (S.boot || $('#gate')) return;
      e.preventDefault();
      QS.on ? qsClose() : qsOpen();
    } else if (
      e.key === '/' &&
      !QS.on &&
      !e.target.closest('input,textarea,select,[contenteditable="true"]') &&
      !$('#ov').classList.contains('on') &&
      !S.boot &&
      !$('#gate')
    ) {
      e.preventDefault();
      qsOpen();
    }
  });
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
  addEventListener('popstate', e => {
    const st = e.state;
    if (!st || !st.tn) return;
    /* 창(모달)이나 날짜 선택이 열려 있으면 뒤로가기는 그것만 닫고 화면은 그대로 */
    if (QS.on || S.cp || $('#ov').classList.contains('on')) {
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
  const ro = new ResizeObserver(() => drawRoute());
  ro.observe($('#view'));
  const toast = (m, act, fn) => {
    const e = $('#toast');
    e.textContent = m;
    e.style.pointerEvents = 'none';
    if (act) {
      const b = document.createElement('button');
      b.className = 'ta';
      b.textContent = act;
      b.onclick = () => {
        e.classList.remove('on');
        fn();
      };
      e.append(b);
      e.style.pointerEvents = 'auto';
    }
    e.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(
      () => {
        e.classList.remove('on');
        e.style.pointerEvents = 'none';
      },
      act ? 6000 : 2600
    );
  };
  const copy = (txt, msg) => {
    try {
      navigator.clipboard.writeText(txt).then(
        () => toast(msg),
        () => toast('복사가 막혔어요: ' + txt.slice(0, 60))
      );
    } catch (e) {
      toast('복사가 막혔어요');
    }
  };
  const link = t => (window.TN_SYNC && TN_SYNC.viewUrl ? TN_SYNC.viewUrl(t) : '');
  /* 공개 보기 링크: 로그인 없이 여행 요약·일정·기록·사진을 볼 수 있는 페이지 (GitHub 버전) */
  function pubBox(t) {
    const live = !!(window.TN_SYNC && TN_SYNC.setPublic && S.user);
    if (!live) return '<p class="mut">여행 요약(제목·날짜·경로)을 글로 복사해서 보내요.</p>';
    if (!t.sid)
      return '<p class="mut">여행 요약을 글로 보내요. 계정에 올라간 여행은 로그인 없이 볼 수 있는 공개 링크도 만들 수 있어요.</p>';
    const u = link(t);
    if (u)
      return `<p class="mut">링크를 받은 사람은 로그인 없이 이 여행의 일정, 기록, 사진을 볼 수 있어요. 경비·동행 이메일·준비물·예약 정보·일정 메모는 보이지 않아요.</p><div class="pubu"><input readonly value="${esc(u)}" aria-label="공개 링크" onfocus="this.select()"><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">미리 보기</a>${t.own !== false ? '<button class="btn" data-pub="off">공개 끄기</button>' : ''}</div>`;
    return t.own !== false
      ? `<p class="mut">요약 글만 보내거나, 로그인 없이 일정·기록·사진을 볼 수 있는 공개 링크를 만들어 함께 보낼 수 있어요.</p><button class="btn ac" data-pub="on" style="margin:4px 0 10px">공개 링크 만들기</button>`
      : '<p class="mut">여행 요약을 글로 보내요. 여행을 만든 사람이 공개 링크를 켜면 링크도 함께 보낼 수 있어요.</p>';
  }
  const summary = t =>
    `[여행 노트] ${t.title}\n${t.start} ~ ${t.end} (${nights(t)}박 ${nights(t) + 1}일)\n${t.stops.map(s => s.c).join(' → ')}${t.rate ? '\n' + '★'.repeat(t.rate) : ''}${t.memo ? '\n' + t.memo : ''}${link(t) ? '\n' + link(t) : ''}`;
  function modal(h) {
    $('#md').innerHTML = h;
    $('#ov').classList.add('on');
  }
  const closeM = () => $('#ov').classList.remove('on');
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
  function fdur(t, d0, a0, z1, z2, d) {
    if (!d0 || !a0) return null;
    const o1 = tzOff(z1, d),
      o2 = tzOff(z2, d);
    let m = tm(a0) - o2 - (tm(d0) - o1);
    while (m <= 0) m += 1440;
    if (m > 1440) return null;
    return { m, n: Math.floor((tm(d0) - o1 + m + o2) / 1440) };
  }
  function autoEv(t) {
    t.ev = t.ev.filter(e => !e.auto);
    const b = t.fbook || {},
      f = fpOf(t),
      nm = `${b.air || ''} ${b.no || ''}`.trim();
    const seg = (d, s0, e0, ti, loc, du, memo) => {
      const e1 = e0 && tm(e0) > tm(s0) ? e0 : ft(Math.min(tm(s0) + (du || 120), 1439));
      t.ev.push({
        ...E(d, s0, e1, ti, 'fly', loc, memo),
        auto: 1,
        ...(memo ? { loc2: memo.split(' → ')[1].split(' (')[0] } : {})
      });
    };
    const bk = (f.diff && f.back) || f.to;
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
          link = h.link || (isU(h.addr) ? h.addr : '');
        t.ev.push({
          ...E(g.from, c1, ft(Math.min(tm(c1) + 60, 1440)), `체크인 · ${h.name}`, 'stay', loc),
          link,
          auto: 1
        });
        if (g.to > g.from)
          t.ev.push({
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
      if (d.share === 'kakao')
        return copy(txt, '내용을 복사했어요. 카카오톡 대화방에 붙여 넣으세요');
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
    Object.assign(ev, { d: o.d, s: o.s, e: o.e, auto: 0 });
    S.focus = o.d;
    S.ks = 1;
    render();
    toast(`${mdw(o.d)} ${o.s}로 옮겼어요`, '되돌리기', () => {
      Object.assign(ev, old);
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
    sm.textContent = `${ft(DG.ns)}–${shw(ft(DG.ne))} · ${Math.round((DG.ne - DG.ns) / 6) / 10}시간`;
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
    Object.assign(ev, { s: o.s, e: o.e, auto: 0 });
    S.ks = 1;
    render();
    toast(`${o.s}–${shw(o.e)}로 바꿨어요`, '되돌리기', () => {
      Object.assign(ev, old);
      S.ks = 1;
      render();
    });
  }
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
}
