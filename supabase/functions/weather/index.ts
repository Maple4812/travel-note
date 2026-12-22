// 여행 노트 — 날씨 중계 함수 (MET Norway Locationforecast)
//
// 왜 필요한가요: 노르웨이 기상청 API는 요청마다 앱 이름(User-Agent)을 밝혀야 하는데,
// 브라우저에서는 그 값을 바꿀 수 없어요. 그래서 이 함수가 앱 이름을 붙여 대신 받아 와요.
//
// 사용: GET /functions/v1/weather?lat=35.68&lon=139.69
// 돌려주는 것: { updated, series: [[UTC 시각(ms), 기온, 날씨 코드, 강수량(mm)], ...] }
//   - 날씨 코드는 다음 1시간(없으면 6시간) 예보의 symbol_code (예: clearsky_day, rain, snow)
//   - 하루로 묶는 일(현지 날짜 기준 최고·최저)은 앱에서 해요 (도시마다 시간대가 달라서)
//
// 데이터: MET Norway, CC BY 4.0 (앱 화면에 출처를 표시해요). 상업적 이용 가능.
// 로그인 없이 부를 수 있는 공개 함수예요 (날씨는 개인 정보가 아니에요).

const UA = 'travel-note/1.0 (+https://github.com/Maple4812/travel-note)';
const MET = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info'
};

// 같은 위치를 여러 사람이 볼 때 기상청에 다시 묻지 않도록 잠깐 기억해 둬요 (함수 인스턴스가 살아 있는 동안)
const memo = new Map<string, { until: number; body: string }>();

function json(body: string, status = 200, maxAge = 0) {
  return new Response(body, {
    status,
    headers: {
      ...CORS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': maxAge ? `public, max-age=${maxAge}` : 'no-store'
    }
  });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'GET') return json('{"error":"GET만 돼요"}', 405);
  const u = new URL(req.url);
  const lat = Number(u.searchParams.get('lat'));
  const lon = Number(u.searchParams.get('lon'));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return json('{"error":"lat, lon이 필요해요"}', 400);
  // 기상청 요청 규칙: 소수점 4자리까지. 캐시가 잘 맞도록 2자리(약 1km)로 맞춰요.
  const la = lat.toFixed(2),
    lo = lon.toFixed(2),
    key = `${la},${lo}`;
  const hit = memo.get(key);
  if (hit && hit.until > Date.now()) return json(hit.body, 200, 1800);

  const r = await fetch(`${MET}?lat=${la}&lon=${lo}`, { headers: { 'User-Agent': UA } });
  if (!r.ok) return json(JSON.stringify({ error: `기상청 응답 ${r.status}` }), 502);
  const data = await r.json();
  const series = (data?.properties?.timeseries ?? []).map((x: any) => {
    const d = x.data ?? {};
    const n1 = d.next_1_hours,
      n6 = d.next_6_hours;
    return [
      Date.parse(x.time),
      d.instant?.details?.air_temperature ?? null,
      (n1 ?? n6)?.summary?.symbol_code ?? null,
      n1 ? (n1.details?.precipitation_amount ?? 0) : null
    ];
  });
  const body = JSON.stringify({ updated: data?.properties?.meta?.updated_at ?? null, series });
  // 기상청이 알려 준 만료 시각까지 (없으면 30분) 기억해요
  const exp = Date.parse(r.headers.get('Expires') ?? '') || Date.now() + 30 * 60e3;
  memo.set(key, { until: Math.max(exp, Date.now() + 10 * 60e3), body });
  if (memo.size > 500) memo.delete(memo.keys().next().value!);
  return json(body, 200, 1800);
});
