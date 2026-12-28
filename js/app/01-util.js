/* 여행 노트 — 공통 도구
 * 날짜·숫자·HTML 이스케이프, 아이콘, 토스트, 모달, 클릭 처리 등록(onClick) 같은 작은 도우미
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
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
const I = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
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
/* 다비아 로고 (D 안에 위치 핀) */
const logoMark = S =>
  `<svg width="${S}" height="${S}" viewBox="110 92 292 328" aria-hidden="true"><path d="M150 132 H246 A124 124 0 0 1 246 380 H150 Z" fill="none" stroke="#fff" stroke-width="48" stroke-linejoin="round"/><path fill="#fff" fill-rule="evenodd" d="M258 318 C258 318 212 274 212 242 A46 46 0 0 1 304 242 C304 274 258 318 258 318 Z M274 242 A16 16 0 1 0 242 242 A16 16 0 1 0 274 242 Z"/></svg>`;
const ic = (k, s = 18) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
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
function modal(h) {
  $('#md').innerHTML = h;
  $('#ov').classList.add('on');
}
/* 바깥 클릭으로 닫기: 누른 곳과 뗀 곳이 모두 바깥(배경)일 때만. 창 안에서 끌다가 바깥에서 떼면 닫지 않아요 */
let DOWNT = null,
  UPT = null;
document.addEventListener(
  'pointerdown',
  e => {
    DOWNT = e.target;
  },
  true
);
document.addEventListener(
  'pointerup',
  e => {
    UPT = e.target;
  },
  true
);
const closeM = () => $('#ov').classList.remove('on');

/* 클릭 처리 등록: 각 파일이 onClick(순서, 함수)로 자기 버튼 처리를 등록해요.
 * 처리 함수는 (e, b, d, t)를 받아요. e 이벤트, b 누른 요소, d 그 요소의 data-속성, t 지금 여행.
 * 처리하지 않았으면 NEXT를 돌려줘서 다음 함수가 확인하게 해요. */
const NEXT = Symbol('다음 처리로');
const CLICKS = [];
function onClick(order, fn) {
  CLICKS.push([order, fn]);
  CLICKS.sort((a, b) => a[0] - b[0]);
}
