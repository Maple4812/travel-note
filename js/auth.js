/* 여행 노트 — 로그인 (Supabase Auth: 카카오 · Google)
 *
 * 하는 일
 *  1) config.js의 값으로 Supabase에 연결해요.
 *  2) 로그인 상태가 바뀔 때마다 app.js의 window.TN_onAuth(user)를 불러 화면을 다시 그려요.
 *  3) app.js는 window.TN_AUTH.signIn('kakao' | 'google'), signOut()을 불러요.
 *
 * 설정이 없거나 Supabase 라이브러리를 못 불러오면 조용히 꺼지고, 앱은 로그인 없이 동작해요.
 */
(function () {
  const C = window.TN_CONFIG || {};
  if (!C.supabaseUrl || !C.supabaseKey) {
    console.info('[여행 노트] config.js가 비어 있어서 로그인 없이 동작해요.');
    return;
  }
  if (!window.supabase || !window.supabase.createClient) {
    console.warn('[여행 노트] Supabase 라이브러리를 불러오지 못했어요.');
    return;
  }

  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);

  // Supabase 사용자 정보를 앱에서 쓰기 좋은 모양으로 바꿔요
  function toUser(session) {
    if (!session) return null;
    const u = session.user,
      m = u.user_metadata || {};
    return {
      id: u.id,
      email: u.email || m.email || '',
      name: m.name || m.full_name || m.nickname || m.preferred_username || '',
      avatar: m.avatar_url || m.picture || '',
      provider: (u.app_metadata && u.app_metadata.provider) || ''
    };
  }

  const A = (window.TN_AUTH = {
    ready: false,
    user: null,
    providers: C.providers || ['google'], // 로그인 창에 보일 버튼 (카카오는 비즈 앱 전환 후 config.js에 'kakao' 추가)
    client: sb, // 다음 단계(데이터 저장)에서 이 연결을 그대로 써요
    signIn(provider) {
      return sb.auth
        .signInWithOAuth({
          provider,
          // 로그인 후 지금 보던 주소로 돌아와요 (Supabase의 Redirect URLs에 등록돼 있어야 해요)
          options: { redirectTo: location.origin + location.pathname }
        })
        .then(r => {
          if (r.error) throw r.error;
        });
    },
    signOut() {
      return sb.auth.signOut().then(r => {
        if (r.error) throw r.error;
      });
    }
  });

  function push(user) {
    A.user = user;
    A.ready = true;
    if (typeof window.TN_onAuth === 'function') window.TN_onAuth(user);
  }

  sb.auth.getSession().then(({ data }) => push(toUser(data.session)));
  sb.auth.onAuthStateChange((_event, session) => push(toUser(session)));
})();
