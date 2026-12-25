// 여행 노트 — 식당 찾기 중계 함수 (Google Places API (New) · Text Search)
//
// 왜 필요한가요: Google API 키를 브라우저에 두면 누구나 가져다 쓸 수 있어요.
// 키는 Supabase 비밀 값(GOOGLE_PLACES_KEY)에만 두고, 이 함수가 대신 Google에 물어요.
// 로그인한 사용자만 부를 수 있어요. 앱이 보낸 로그인 토큰을 Supabase 인증 서버에 물어 확인해요.
// 한 사람이 하루에 너무 많이 부르지 않게 사용량도 세요 (서버 인스턴스 메모리 기준, 대략적인 제한).
//
// 사용: POST /functions/v1/places
//   { q: "라멘 신주쿠", lat, lon, radius?, sort?: "rate"|"rev"|"near", open?: bool, price?: 1|2|3, kind?: "restaurant"|"cafe"|"bar" }
// 돌려주는 것: { places: [{ id, name, addr, lat, lon, rating, count, price, open, type, url, photos }] }
//   photos: [{ t: 사진 열쇠, a: 찍은 사람, u: 그 사람 페이지 }] (최대 4장)
// 사진: GET /functions/v1/places?photo=<사진 열쇠>&w=480 → 사진 주소로 넘겨줘요.
//   <img>는 로그인 토큰을 못 보내서, 대신 검색 결과에 6~12시간짜리 서명을 붙인 열쇠를 줘요.
//   넘겨주는 응답은 그 브라우저에서만 1시간 다시 쓰게 해서, 새로고침·다시 그리기로는 Google 요청이 늘지 않아요.
//   사진 한 장을 볼 때마다 Google 사진 요청이 1번 쓰여요 (앱은 보이는 사진만 불러요).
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
  'places.googleMapsUri',
  'places.photos'
].join(',');
const PRICE: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4
};
const PRICE_REQ = ['', 'PRICE_LEVEL_INEXPENSIVE', 'PRICE_LEVEL_MODERATE', 'PRICE_LEVEL_EXPENSIVE'];
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info'
};
const enc = new TextEncoder();
let hmacKey: CryptoKey | null = null;
const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function sig(msg: string) {
  hmacKey ??= await crypto.subtle.importKey('raw', enc.encode('photo:' + KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', hmacKey, enc.encode(msg))).slice(0, 22);
}
// 만료 시각을 6시간 단위로 맞춰서, 같은 사진은 새로고침해도 같은 주소가 나와요 → 브라우저가 다시 쓸 수 있어요.
async function photoToken(name: string) {
  const W = 6 * 3600;
  const exp = (Math.floor(Date.now() / 1000 / W) + 2) * W;
  return `${b64u(enc.encode(name))}.${exp}.${await sig(name + '|' + exp)}`;
}
async function photoName(tok: string): Promise<string | null> {
  const [n, exp, s] = tok.split('.');
  if (!n || !exp || !s || Number(exp) < Date.now() / 1000) return null;
  let name = '';
  try {
    name = new TextDecoder().decode(Uint8Array.from(atob(n.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  } catch {
    return null;
  }
  if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(name)) return null;
  return (await sig(name + '|' + exp)) === s ? name : null;
}
async function photo(req: Request) {
  const u = new URL(req.url);
  const name = await photoName(u.searchParams.get('photo') ?? '');
  if (!name) return new Response('bad photo', { status: 403, headers: CORS });
  const w = Math.min(Math.max(Number(u.searchParams.get('w')) || 480, 120), 1200);
  const r = await fetch(`https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}&skipHttpRedirect=true`, {
    headers: { 'X-Goog-Api-Key': KEY }
  });
  const j = r.ok ? await r.json().catch(() => null) : null;
  if (!j?.photoUri) return new Response('no photo', { status: r.status === 429 ? 429 : 404, headers: CORS });
  return new Response(null, { status: 302, headers: { ...CORS, Location: j.photoUri, 'Cache-Control': 'private, max-age=3600' } });
}

const out = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (!KEY) return out({ error: '식당 찾기가 아직 설정되지 않았어요' }, 503);
  if (req.method === 'GET') return photo(req);
  if (req.method !== 'POST') return out({ error: 'POST만 돼요' }, 405);
  const uid = await userId(req);
  if (!uid) return out({ error: '로그인이 필요해요' }, 401);
  const day = new Date().toISOString().slice(0, 10);
  const c = used.get(uid);
  const cnt = c && c.day === day ? c.n : 0;
  if (cnt >= DAILY) return out({ error: '오늘 식당 찾기를 많이 썼어요. 내일 다시 해 주세요' }, 429);
  used.set(uid, { day, n: cnt + 1 }); // 확실한 상한은 Google Cloud의 하루 사용량 한도가 맡아요
  let p: any;
  try {
    p = await req.json();
  } catch {
    return out({ error: '요청 형식이 잘못됐어요' }, 400);
  }
  const q = String(p.q ?? '').trim().slice(0, 120);
  const lat = Number(p.lat),
    lon = Number(p.lon);
  if (!q) return out({ error: '검색어가 필요해요' }, 400);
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
    return out({ error: r.status === 429 ? '오늘 식당 찾기 사용량을 다 썼어요' : '식당을 찾지 못했어요', g: r.status }, 502);
  }
  const j = await r.json();
  const places = await Promise.all((j.places ?? []).map(async (x: any) => ({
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
    url: x.googleMapsUri ?? '',
    photos: await Promise.all(
      (x.photos ?? []).slice(0, 4).map(async (ph: any) => ({
        t: await photoToken(ph.name),
        a: ph.authorAttributions?.[0]?.displayName ?? '',
        u: ph.authorAttributions?.[0]?.uri ?? ''
      }))
    )
  })));
  return out({ places });
});
