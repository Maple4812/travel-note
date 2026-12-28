/* 여행 노트 — 공개 보기 페이지 (view.html?p=토큰)
 * 로그인 없이, 여행 주인이 공개한 여행의 요약·일정·기록·사진만 보여 줘요.
 * 데이터는 public_trip(토큰) 함수 하나로 받아요. 경비·동행·준비물·예약 정보는 서버에서부터 오지 않아요.
 */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const BUCKET = 'trip-photos';
  const CATS = {
    fly: ['항공', '#6a5cff'],
    move: ['이동', '#2f7fd6'],
    stay: ['숙소', '#0b8584'],
    food: ['식사', '#e0962b'],
    see: ['관광', '#f2522e'],
    shop: ['쇼핑', '#d23f84'],
    rest: ['휴식', '#1aa36b'],
    etc: ['기타', '#7b7f88']
  };
  const CO = {};
  try {
    String(window.RAW || (typeof RAW !== 'undefined' ? RAW : ''))
      .split('\n')
      .forEach(l => {
        const p = l.split('|');
        if (p[0] && p[1]) CO[p[0].trim()] = p[1];
      });
  } catch (e) {}

  const pd = s => {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const WD = '일월화수목금토';
  const md = s => {
    const d = pd(s);
    return `${d.getMonth() + 1}.${d.getDate()}`;
  };
  const mdw = s => `${md(s)} (${WD[pd(s).getDay()]})`;
  const nights = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const range = (a, b) => {
    const A = pd(a),
      B = pd(b);
    return `${A.getFullYear()}.${A.getMonth() + 1}.${A.getDate()} – ${A.getFullYear() !== B.getFullYear() ? B.getFullYear() + '.' : ''}${B.getMonth() + 1}.${B.getDate()}`;
  };
  const shw = t => (t === '23:59' ? '24:00' : t);

  function fail(title, msg) {
    document.title = '여행 노트';
    $('#v').innerHTML =
      `<div class="vempty"><div class="big">🧳</div><h1>${esc(title)}</h1><p>${esc(msg)}</p><a class="btn ac" href="./">여행 노트 열기</a></div>`;
  }

  async function signed(sb, paths) {
    const out = {};
    if (!paths.length) return out;
    try {
      const r = await sb.storage.from(BUCKET).createSignedUrls(paths, 3600);
      (r.data || []).forEach(x => {
        if (x && x.signedUrl && x.path) out[x.path] = x.signedUrl;
      });
    } catch (e) {
      /* 사진 없이 보여 줘요 */
    }
    return out;
  }

  function render(T, U) {
    const pics = [...(T.photos || []), ...(T.journal || []).map(j => j.pic)].filter(Boolean);
    const cover = (T.cover && U[T.cover]) || pics.map(p => U[p]).find(Boolean) || '';
    const cats = Object.create(null);
    Object.keys(CATS).forEach(k => (cats[k] = CATS[k]));
    (T.cats || []).forEach(c => (cats[c.k] = [c.n, c.c]));
    const n = nights(T.start, T.end),
      done = T.status === 'done';
    const route = (T.stops || [])
      .map(
        s =>
          `<span class="stop"><b>${esc(s.c)}</b><small>${esc(CO[s.co] || s.co)} · ${md(s.from)}–${md(s.to)}</small></span>`
      )
      .join('<i class="arr">→</i>');
    document.title = `${T.title} · 여행 노트`;

    // 일정: 날짜별로
    const days = {};
    (T.events || []).forEach(e => (days[e.d] = days[e.d] || []).push(e));
    const sched = Object.keys(days)
      .sort()
      .map(
        d =>
          `<div class="day"><h3>${mdw(d)}<small>${esc(cityOn(T, d))}</small></h3><ul>${days[d]
            .map(e => {
              const c = cats[e.cat] || cats.etc;
              return `<li><span class="tm num">${e.s}–${shw(e.e)}</span><i class="dot" style="background:${/^#[0-9a-fA-F]{3,8}$/.test(c[1] || '') ? c[1] : '#999'}" title="${esc(c[0])}"></i><div><b>${esc(e.x)}</b>${e.loc ? `<small>${esc(e.loc)}</small>` : ''}</div></li>`;
            })
            .join('')}</ul></div>`
      )
      .join('');

    // 기록
    const jr = (T.journal || []).filter(j => j.text || (j.pic && U[j.pic]));
    const journal = jr
      .map(
        j =>
          `<article class="jr"><div class="jh">${mdw(j.d)}${j.tm ? ` · ${j.tm}` : ''}</div>${j.pic && U[j.pic] ? `<img src="${esc(U[j.pic])}" alt="여행 기록 사진" loading="lazy" data-big>` : ''}${j.text ? `<p>${esc(j.text)}</p>` : ''}${j.loc ? `<small class="jloc">${esc(j.loc)}</small>` : ''}</article>`
      )
      .join('');

    const photos = (T.photos || []).map(p => U[p]).filter(Boolean);

    $('#v').innerHTML = `
      <section class="hero${cover ? ' has' : ''}">${cover ? `<img src="${esc(cover)}" alt="" data-big>` : ''}
        <div class="ht"><span class="chip">${done ? '다녀온 여행' : '계획 중인 여행'}</span><h1>${esc(T.title)}</h1>
        <p class="num">${range(T.start, T.end)} · ${n}박 ${n + 1}일 · ${esc(T.owner)}님의 여행</p></div></section>
      ${route ? `<div class="route">${route}</div>` : ''}
      ${done && (T.rating || T.memo) ? `<section class="card rv">${T.rating ? `<div class="stars">${'★'.repeat(T.rating)}<span>${'★'.repeat(5 - T.rating)}</span></div>` : ''}${T.memo ? `<p>${esc(T.memo)}</p>` : ''}</section>` : ''}
      ${sched ? `<section><h2>일정</h2>${sched}</section>` : ''}
      ${journal ? `<section><h2>여행 기록</h2><div class="jrs">${journal}</div></section>` : ''}
      ${photos.length ? `<section><h2>사진</h2><div class="grid">${photos.map(u => `<img src="${esc(u)}" alt="여행 사진" loading="lazy" data-big>`).join('')}</div></section>` : ''}
      ${!sched && !journal && !photos.length ? '<p class="mut" style="text-align:center;margin:40px 0">아직 채워진 일정이나 기록이 없어요.</p>' : ''}
      <footer>이 페이지는 여행을 만든 사람이 공개한 내용만 보여 줘요. 공개를 끄면 이 링크는 더 이상 열리지 않아요.</footer>`;
  }

  function cityOn(T, d) {
    let c = (T.stops || [])[0];
    (T.stops || []).forEach(s => {
      if (s.from <= d && d <= s.to) c = s;
    });
    return c ? c.c : '';
  }

  // 사진 크게 보기
  document.addEventListener('click', e => {
    const im = e.target.closest('img[data-big]');
    const lb = $('#lb');
    if (im) {
      lb.querySelector('img').src = im.src;
      lb.hidden = false;
      return;
    }
    if (e.target.closest('#lb')) lb.hidden = true;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') $('#lb').hidden = true;
  });

  async function main() {
    const tok = new URLSearchParams(location.search).get('p') || '';
    const C = window.TN_CONFIG || {};
    if (!tok) return fail('링크가 올바르지 않아요', '받은 링크 전체를 다시 열어 보세요.');
    if (!C.supabaseUrl || !C.supabaseKey || !window.supabase)
      return fail('잠시 후 다시 열어 주세요', '여행 노트 서버에 연결하지 못했어요.');
    const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    let r;
    try {
      r = await sb.rpc('public_trip', { p_token: tok });
    } catch (e) {
      r = { error: e };
    }
    if (r.error)
      return fail(
        '잠시 후 다시 열어 주세요',
        '여행을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'
      );
    if (!r.data)
      return fail('볼 수 없는 링크예요', '여행을 만든 사람이 공개를 껐거나, 링크가 바뀌었어요.');
    const T = r.data;
    const paths = [
      ...new Set(
        [T.cover, ...(T.photos || []), ...(T.journal || []).map(j => j.pic)].filter(Boolean)
      )
    ];
    render(T, {}); // 글부터 바로 보여 주고
    if (paths.length) render(T, await signed(sb, paths)); // 사진이 준비되면 다시 그려요
  }
  main();
})();
