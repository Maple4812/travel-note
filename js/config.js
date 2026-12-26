/* 여행 노트 — 연결 설정
 *
 * Supabase 대시보드 → Project Settings → API Keys(또는 Data API)에서 값을 복사해 넣어요.
 *  - supabaseUrl : https://xxxx.supabase.co 형태의 Project URL
 *  - supabaseKey : sb_publishable_ 로 시작하는 Publishable key
 *
 * Publishable key는 브라우저에 공개돼도 되는 키예요. 데이터는 데이터베이스의 권한 규칙(RLS)이 지켜 줘요.
 * 단, sb_secret_ 로 시작하는 Secret key는 절대 여기에 넣으면 안 돼요!
 *
 * 값이 비어 있으면 로그인 없이 지금처럼 이 기기에만 저장하는 모드로 동작해요.
 */
window.TN_CONFIG = {
  supabaseUrl: 'https://rwarstylabgwavdvxsqn.supabase.co',
  supabaseKey: 'sb_publishable_tVCC-38bUZ-IjkNYcCm_og_5Q4F9oz_',
  mapsKey: 'AIzaSyC3bbS33hMKINu0_tT26XscXO8wmGHdJ8Y'
};
