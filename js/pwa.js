/* 여행 노트 — 앱처럼 쓰기 (PWA)
 *
 * 하는 일
 *  1) 서비스 워커(sw.js)를 등록해서, 인터넷이 없어도 앱이 열리게 해요.
 *  2) 새 버전이 배포되면 받자마자 자리를 맡고(sw.js), "새 버전이 준비됐어요 · 새로고침" 안내를 띄워요.
 *     앱 파일은 인터넷 먼저라, 안내를 놓쳐도 다음 새로고침 때 최신 버전이 열려요.
 *  3) 인터넷이 끊기거나 다시 연결되면 알려 주고, 끊긴 동안에는 화면 아래에 '오프라인' 표시를 둬요.
 *     (끊긴 동안 고친 내용은 이 기기에 저장돼 있다가, 연결되면 sync.js가 서버에 올려요.)
 *
 * file:// 로 열었거나 브라우저가 지원하지 않으면 조용히 꺼져요.
 */
(function () {
  const app = () => window.TN_APP;
  const toast = (m, act, fn) => {
    const a = app();
    if (a && a.toast) a.toast(m, act, fn);
  };

  // ---------- 오프라인 표시 ----------
  const style = document.createElement('style');
  style.textContent =
    '#offbadge{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:70;display:none;' +
    'align-items:center;gap:6px;padding:6px 12px;border-radius:99px;font-size:12.5px;font-weight:600;' +
    'background:var(--ink,#122033);color:var(--bg,#fff);box-shadow:0 6px 20px rgba(0,0,0,.18);pointer-events:none}' +
    'html.offline #offbadge{display:inline-flex}#offbadge i{width:7px;height:7px;border-radius:50%;background:#f5a623}';
  document.head.append(style);
  const badge = document.createElement('div');
  badge.id = 'offbadge';
  badge.setAttribute('role', 'status');
  badge.innerHTML = '<i></i>오프라인 · 이 기기에 저장 중';
  document.body.append(badge);
  const setOffline = off => document.documentElement.classList.toggle('offline', off);
  setOffline(navigator.onLine === false);
  window.addEventListener('offline', () => {
    setOffline(true);
    toast('인터넷이 끊겼어요. 고친 내용은 이 기기에 저장했다가, 연결되면 자동으로 올려요.');
  });
  window.addEventListener('online', () => {
    setOffline(false);
    toast('다시 연결됐어요.');
  });

  // ---------- 서비스 워커 ----------
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  let reloading = false;
  let asked = false;
  const hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    if (asked) {
      reloading = true;
      location.reload();
    } else if (hadCtl) {
      // 새 버전이 받자마자 자리를 맡았어요. 지금 화면은 예전 코드라 새로고침하면 바뀐 기능이 적용돼요
      toast('새 버전이 준비됐어요.', '새로고침', () => {
        reloading = true;
        location.reload();
      });
    }
  });
  function offerUpdate(reg) {
    const w = reg.waiting;
    if (!w || !navigator.serviceWorker.controller) return; // 첫 설치 때는 안내하지 않아요
    toast('새 버전이 있어요.', '새로고침', () => {
      asked = true;
      w.postMessage('skipWaiting');
    });
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js')
      .then(reg => {
        if (reg.waiting) offerUpdate(reg);
        reg.addEventListener('updatefound', () => {
          const n = reg.installing;
          if (n)
            n.addEventListener('statechange', () => {
              if (n.state === 'installed') offerUpdate(reg);
            });
        });
        // 앱으로 다시 돌아올 때마다 새 버전이 있는지 확인해요
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch(e => console.warn('[여행 노트] 오프라인 기능을 켜지 못했어요:', e));
  });
})();
