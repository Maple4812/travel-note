// 여행 노트 — 식당 찾기 중계 함수 (Google Places API (New) · Text Search)
//
// 왜 필요한가요: Google API 키를 브라우저에 두면 누구나 가져다 쓸 수 있어요.
// 키는 Supabase 비밀 값(GOOGLE_PLACES_KEY)에만 두고, 이 함수가 대신 Google에 물어요.
// 로그인한 사용자만 부를 수 있어요. 앱이 보낸 로그인 토큰을 Supabase 인증 서버에 물어 확인해요.
// 한 사람이 하루에 너무 많이 부르지 않게 사용량도 세요 (서버 인스턴스 메모리 기준, 대략적인 제한).
//
// 사용: POST /functions/v1/places
//   { q: "라멘 신주쿠", lat, lon, radius?, sort?: "rate"|"rev"|"near", open?: bool, price?: 1|2|3, kind?: "restaurant"|"cafe"|"bar" }
// 돌려주는 것: { places: [{ id, name, addr, lat, lon, rating, count, price, open, type, url }] }
// (사진은 쓰지 않아요: 식당을 누르면 Google 장소 카드가 브라우저 키로 직접 보여 줘요)
//
// Google 약관: Places 결과는 저장하지 않아요(이 함수는 아무것도 기억하지 않아요). place id만 저장할 수 있어요.
// 앱 화면에는 'Google Maps' 출처를 함께 표시해요.

const KEY = Deno.env.get('GOOGLE_PLACES_KEY') ?? '';
const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const DAILY = 60; // 한 사람 하루 검색 수
const used = new Map<string, { day: string; n: number }>();

async function userId(req: Request): Promise<string | null> {
  const auth = req.headers.get('authorization') ?? '';
  if (!auth.startsWith('Bearer ') || !SB_URL) return null;
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { authorization: auth, apikey: SB_ANON } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u?.id ?? null;
}
const API = 'https://places.googleapis.com/v1/places:searchText';
const FIELDS = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.location',
  'places.rating',
  'places.userRatingCount',
  'places.priceLevel',
  'places.currentOpeningHours.openNow',
  'places.primaryTypeDisplayName',
  'places.googleMapsUri'
].join(',');
const PRICE: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4
};
const PRICE_REQ = ['', 'PRICE_LEVEL_INEXPENSIVE', 'PRICE_LEVEL_MODERATE', 'PRICE_LEVEL_EXPENSIVE'];
// 우리 사이트(배포 주소·Vercel 미리보기·내 컴퓨터)에서 온 요청만 브라우저가 결과를 읽을 수 있게 해요
const ORIGIN_OK = /^(https:\/\/travel-note[\w-]*\.vercel\.app|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const cors = (req: Request) => {
  const o = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGIN_OK.test(o) ? o : 'https://travel-note-roan.vercel.app',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    Vary: 'Origin'
  };
};
const out = (CORS: Record<string, string>, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });

Deno.serve(async req => {
  const CORS = cors(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (!KEY) return out(CORS, { error: '식당 찾기가 아직 설정되지 않았어요' }, 503);
  if (req.method !== 'POST') return out(CORS, { error: 'POST만 돼요' }, 405);
  const uid = await userId(req);
  if (!uid) return out(CORS, { error: '로그인이 필요해요' }, 401);
  const day = new Date().toISOString().slice(0, 10);
  const c = used.get(uid);
  const cnt = c && c.day === day ? c.n : 0;
  if (cnt >= DAILY) return out(CORS, { error: '오늘 식당 찾기를 많이 썼어요. 내일 다시 해 주세요' }, 429);
  used.set(uid, { day, n: cnt + 1 }); // 확실한 상한은 Google Cloud의 하루 사용량 한도가 맡아요
  let p: any;
  try {
    p = await req.json();
  } catch {
    return out(CORS, { error: '요청 형식이 잘못됐어요' }, 400);
  }
  const q = String(p.q ?? '').trim().slice(0, 120);
  const lat = Number(p.lat),
    lon = Number(p.lon);
  if (!q) return out(CORS, { error: '검색어가 필요해요' }, 400);
  const body: Record<string, unknown> = {
    textQuery: q,
    languageCode: 'ko',
    regionCode: 'KR',
    includedType: ['cafe', 'bar'].includes(p.kind) ? p.kind : 'restaurant',
    pageSize: 15
  };
  if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    const radius = Math.min(Math.max(Number(p.radius) || 3000, 300), 30000);
    body.locationBias = { circle: { center: { latitude: lat, longitude: lon }, radius } };
    if (p.sort === 'near') body.rankPreference = 'DISTANCE';
  }
  if (p.open) body.openNow = true;
  if (PRICE_REQ[Number(p.price)]) body.priceLevels = [PRICE_REQ[Number(p.price)]];

  const r = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY, 'X-Goog-FieldMask': FIELDS },
    body: JSON.stringify(body)
  });
  if (!r.ok) {
    const t = await r.text();
    console.error('Places API', r.status, t.slice(0, 300));
    return out(CORS, { error: r.status === 429 ? '오늘 식당 찾기 사용량을 다 썼어요' : '식당을 찾지 못했어요', g: r.status }, 502);
  }
  const j = await r.json();
  const places = (j.places ?? []).map((x: any) => ({
    id: x.id,
    name: x.displayName?.text ?? '',
    addr: x.formattedAddress ?? '',
    lat: x.location?.latitude ?? null,
    lon: x.location?.longitude ?? null,
    rating: x.rating ?? null,
    count: x.userRatingCount ?? 0,
    price: x.priceLevel in PRICE ? PRICE[x.priceLevel] : null,
    open: x.currentOpeningHours?.openNow ?? null,
    type: x.primaryTypeDisplayName?.text ?? '',
    url: x.googleMapsUri ?? ''
  }));
  return out(CORS, { places });
});
