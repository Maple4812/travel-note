/* 여행 노트 — 항공권·숙소
 * 공항 찾기, 항공권·숙소 검색 링크와 예약 기록
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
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
/* 제휴 링크: js/partners.js에 아고다 CID, 트립닷컴 Allianceid·SID를 넣으면 그 링크로 열려요. 비어 있으면 '준비 중' */
const PARTNER = () => window.TN_PARTNERS || {};
function affUrl(nm, u) {
  const P = PARTNER(),
    j = u.includes('?') ? '&' : '?';
  if (nm === '아고다' && P.agodaCid) return u + j + 'cid=' + encodeURIComponent(P.agodaCid);
  if (nm === '트립닷컴' && P.tripAllianceId && P.tripSid)
    return (
      u +
      j +
      'Allianceid=' +
      encodeURIComponent(P.tripAllianceId) +
      '&SID=' +
      encodeURIComponent(P.tripSid) +
      '&trip_sub1=tripnote'
    );
  return '';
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
const affNote = () => {
  const P = PARTNER(),
    L = [P.agodaCid && '아고다', P.tripAllianceId && P.tripSid && '트립닷컴'].filter(Boolean);
  return L.length
    ? `<p class="adnote"><b>광고</b> ${L.join('·')} 링크는 제휴 링크예요. 이 링크로 예약하면 여행 노트가 해당 회사에서 예약 금액의 일부를 수수료로 받아요. 예약하는 분이 내는 가격은 같아요.</p>`
    : '';
};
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
    .map(([nm, u, d, ok], j) => {
      const au = j ? affUrl(nm, u) : '';
      return j === 0 || au
        ? `<a class="go2" href="${esc(au || u)}" target="_blank" rel="${au ? 'sponsored noopener' : 'noopener'}"><b>${nm}${au ? ' <span class="chip ad">광고 · 제휴</span>' : ''}</b><small>${d && !ok ? esc(d) : `${md(g.from)} 체크인 · ${n}박 · 객실 ${h.rooms}개 · ${h.adult + h.child}명`}</small>${ic('arr', 18)}</a>`
        : `<button type="button" class="go2 soon" data-soon="${nm}"><b>${nm} <span class="chip">준비 중</span></b><small>제휴 프로그램 연동 후 열릴 예정이에요</small>${ic('arr', 18)}</button>`;
    })
    .join(
      ''
    )}${affNote()}<button type="button" class="btn sm" data-copy="${esc(`${EN[s.c] || s.c} · ${g.from} ~ ${g.to} (${n}박) · 객실 ${h.rooms}개 · 성인 ${h.adult}명${h.child ? ' · 어린이 ' + h.child + '명' : ''}`)}" data-cmsg="검색 정보를 복사했어요. 사이트 검색창에 붙여 넣으세요" style="justify-self:start">${ic('note', 14)}검색 정보 복사</button></div>
  <form class="efrm" style="margin:0" data-hbf="${k}"><h3 style="font-size:16px;margin-bottom:8px">예약한 숙소${many ? ' ' + (g.j + 1) : ''}</h3><div class="g2" style="margin:0"><label>숙소 이름<input name="name" value="${esc(b.name || '')}" placeholder="예: 신주쿠 그레이서리 호텔" required></label><label>주소 또는 예약 링크 (선택)<input name="addr" value="${esc(b.addr || b.link || '')}" placeholder="주소는 지도·길찾기에, 링크는 예약 페이지로 쓰여요"></label></div>
  <div class="g2">${tbtn('hci' + k, b.ci || '15:00', '체크인')}${tbtn('hco' + k, b.co || '11:00', '체크아웃')}<label>총 금액 (원, 선택)<input name="price" inputmode="numeric" value="${b.price || ''}" placeholder="예: 320000"></label></div>
  <div class="mf" style="margin-top:12px">${b.name ? `<button type="button" class="btn dg" data-hbdel="${k}">지우기</button><span class="sp"></span>` : ''}<button class="btn ac">${b.name ? '고치기' : '기록하기'}</button></div></form></div></div>`;
  };
  return `<div class="dh"><h2>숙소</h2></div><p class="mut">인원과 객실 수를 고르면 도시마다 체크인·체크아웃 날짜가 채워진 숙소 검색 결과로 이동해요. 예약한 숙소를 적어 두면 일정표에 체크인·체크아웃이 들어가요.</p>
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

/* ---------- 클릭 처리 (항공권·숙소) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(39, function clickTravel(e, b, d, t) {
  if (d.sort) {
    S.sort = d.sort;
    return render();
  }
  return NEXT;
});

onClick(41, function clickTravel2(e, b, d, t) {
  if (d.apset) {
    const [k, c] = d.apset.split(':'),
      o = fpOf(t);
    o[k] = c;
    t.fp = o;
    if (t.fbook?.od || t.fbook?.rd) autoEv(t);
    S.ks = 1;
    return render();
  }
  return NEXT;
});

onClick(44, function clickTravel3(e, b, d, t) {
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
  return NEXT;
});
