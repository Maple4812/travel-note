/* 여행 노트 — 나라·도시·시간대
 * 도시 정보(ci), 통화·금액 표시, 시간대 계산
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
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
/* 목록에 없는 도시(사용자가 직접 넣은 곳)의 좌표: OpenStreetMap에서 찾아 이 기기에 기억해 둬요 (찾기 전엔 그 나라 첫 도시 좌표) */
const CITYK = 'tripnote-cityll-v1';
let CITYX = null,
  CGP = Promise.resolve();
const CGQ = new Set();
const cityX = () =>
  (CITYX ??= (() => {
    try {
      return JSON.parse(localStorage.getItem(CITYK)) || {};
    } catch (e) {
      return {};
    }
  })());
const citySave = () => {
  try {
    localStorage.setItem(CITYK, JSON.stringify(CITYX));
  } catch (e) {}
};
function cityGeo(co, c) {
  const k = co + '|' + c,
    X = cityX();
  if (!LIVE || CGQ.has(k) || (X[k] && X[k].fail && Date.now() - X[k].fail < 7 * 864e5)) return;
  CGQ.add(k);
  CGP = CGP.then(async () => {
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=ko&countrycodes=${enc(co.toLowerCase())}&q=${enc(c)}`
      );
      const j = await r.json();
      if (j && j[0]) {
        X[k] = { lat: +j[0].lat, lon: +j[0].lon };
        delete CC[k];
        citySave();
        if (!S.boot) {
          S.ks = 1;
          render();
        }
      } else {
        X[k] = { fail: Date.now() };
        citySave();
      }
    } catch (e) {}
    CGQ.delete(k);
    await new Promise(r => setTimeout(r, 1100));
  });
}
function ci(s) {
  if (!s || !s.co) s = { co: (s && s.co) || 'KR', c: (s && s.c) || '' };
  const k = s.co + '|' + s.c;
  if (CC[k]) return CC[k];
  const co = CO[s.co] || CO.JP;
  let b = co.cities.find(x => x.n === s.c);
  if (!b) {
    const x = cityX()[k];
    if (x && x.lat != null) b = { ...co.cities[0], n: s.c, lat: x.lat, lon: x.lon };
    else {
      b = co.cities[0];
      if (CO[s.co] && s.c) setTimeout(() => cityGeo(s.co, s.c), 0);
    }
  }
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
          : ['대한항공', '아시아나항공', '에미레이트항공', '카타르항공', '터키항공', '루프트한자'],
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
