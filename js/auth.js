/* 여행 노트 — 로그인 (Supabase Auth: 카카오 · Google)
 *
 * 하는 일
 *  1) config.js의 값으로 Supabase에 연결해요.
 *  2) 로그인 상태가 바뀔 때마다 앱(js/app)의 window.TN_onAuth(user)를 불러 화면을 다시 그려요.
 *  3) 앱은 window.TN_AUTH.signIn('kakao' | 'google'), signOut()을 불러요.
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
          options: {
            redirectTo: location.origin + location.pathname,
            // 로그아웃 뒤 다시 로그인할 때 이전 계정으로 바로 들어가지 않고 계정을 고르는 화면을 보여 줘요
            queryParams: { prompt: 'select_account' }
          }
        })
        .then(r => {
          if (r.error) throw r.error;
        });
    },
    // 내 프로필 이름 (다른 사람에게 보이는 이름). 설정에서 고치면 여기에 저장돼요
    myName() {
      if (!A.user) return Promise.resolve('');
      try {
        return Promise.resolve(sb.from('profiles').select('name').eq('id', A.user.id).limit(1))
          .then(r => (r.error || !r.data || !r.data[0] ? '' : r.data[0].name || ''))
          .catch(() => '');
      } catch (e) {
        return Promise.resolve('');
      }
    },
    setName(name) {
      if (!A.user) return Promise.resolve();
      return sb
        .from('profiles')
        .update({ name: String(name || '').trim().slice(0, 60) })
        .eq('id', A.user.id)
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

  // 인터넷이 없을 때: 로그인 연장(토큰 새로 받기)이 안 돼도 로그아웃된 것처럼 굴지 않고,
  // 이 기기에 남아 있는 로그인 정보로 앱을 열어요. 연결되면 Supabase가 알아서 다시 연장해요.
  const storeKey = 'sb-' + new URL(C.supabaseUrl).hostname.split('.')[0] + '-auth-token';
  function savedSession() {
    try {
      const s = JSON.parse(localStorage.getItem(storeKey));
      const v = s && (s.currentSession || s);
      return v && v.user ? v : null;
    } catch (e) {
      return null;
    }
  }
  const netErr = err =>
    navigator.onLine === false ||
    !!(err && /fetch|network|timeout|retryable/i.test(`${err.name} ${err.message}`));
  let offlineUser = false;

  sb.auth
    .getSession()
    .then(({ data, error }) => {
      if (!data.session && netErr(error) && savedSession()) {
        offlineUser = true;
        return push(toUser(savedSession()));
      }
      push(toUser(data.session));
    })
    .catch(err => {
      const s = netErr(err) ? savedSession() : null;
      offlineUser = !!s;
      push(toUser(s));
    });
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION') return; // 처음 상태는 위의 getSession()이 알려 줘요
    // 오프라인으로 연 동안에는 '세션 없음'을 직접 로그아웃했을 때만 받아들여요
    if (!session && offlineUser && event !== 'SIGNED_OUT') return;
    if (session) offlineUser = false;
    push(toUser(session));
  });
})();
