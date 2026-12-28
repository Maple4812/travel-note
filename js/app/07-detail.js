/* 여행 노트 — 섹션 화면
 * 섹션(날짜·여행지·날씨·환율·기록·준비물 등) 화면을 고르고 그리는 곳
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
function detail(t) {
  return detail0(t, S.sec);
}
const viewerNote = t =>
  `<div class="vwn">${ic('lock', 16)}<span><b>보기 전용으로 공유받은 여행이에요.</b> 여기서 고친 내용은 저장되지 않고, 다시 불러올 때 원래대로 돌아가요.</span></div>`;
function detail0(t, k) {
  let h = `<div class="tabw" id="tabw"><button class="btn sm tbk" data-sec="" aria-label="대시보드">${ic('back', 16)}<span>대시보드</span></button><div class="tabsx"><button class="tar l" data-tabsc="-1" aria-label="왼쪽으로" tabindex="-1">${ic('back', 16)}</button><div class="tabs" id="tabs">${tabBar(t, k)}</div><button class="tar r" data-tabsc="1" aria-label="오른쪽으로" tabindex="-1">${ic('arr', 16)}</button></div></div>`;
  const days = span(t.start, t.end);
  if (k === 'dates') {
    const f = pd(t.start).getDay(),
      cells = [...Array(f).fill('')].concat(days);
    h += `<div class="dh"><h2>여행 날짜</h2></div><div class="lb" style="max-width:420px;margin:12px 0 16px"><span>여행 기간</span>${dbtn('trip', `${mdw(t.start)} – ${mdw(t.end)}`, `${nights(t)}박 ${nights(t) + 1}일`)}</div>
  <p class="mut">날짜를 누르면 그날 일정표로 이동해요.</p><div class="cal">${[...WK].map(w => `<span class="h">${w}</span>`).join('')}${cells
    .map(d => {
      if (!d) return '<span></span>';
      const n = t.ev.filter(e => e.d === d).length;
      const s = stopOn(t, d);
      return `<button data-calday="${d}" style="background:color-mix(in srgb,${ci(s).cl} 16%,transparent)"><b>${pd(d).getDate()}</b><br><small>${esc(s.c)}</small><br><small class="mut">${n ? n + '개 일정' : '비어 있음'}</small></button>`;
    })
    .join(
      ''
    )}</div><p class="note">${nights(t)}박 ${nights(t) + 1}일 · 도시를 옮기는 날은 다음 도시 색으로 표시돼요.</p>`;
  } else if (k === 'spots') h += spotsSec(t);
  else if (k === 'food') h += foodSec(t);
  else if (k === 'places') {
    h += `<div class="dh"><h2>여행지</h2><button class="btn sm ac" data-act="addstop">${ic('plus', 16)}도시 추가</button></div><p class="mut">나라를 먼저 고르고 도시를 고르거나, 검색으로 바로 찾을 수 있어요. 날짜마다 다른 도시를 정하면 항공권·숙소·날씨·환율이 함께 바뀌어요.</p>
  <div style="margin-top:14px">${t.stops.map((s, i) => `<div class="srow"><div class="lb"><span>나라 · 도시</span><button class="dest" data-pickfor="${i}">${ic('pin', 16)}${esc(s.c)} <small>${esc(ci(s).co)}</small><span style="margin-left:auto" class="mut">${ic('srch', 16)}</span></button></div><div class="lb"><span>도착</span>${dbtn(`stop:${i}:from`, mdw(s.from))}</div><div class="lb"><span>떠남</span>${dbtn(`stop:${i}:to`, mdw(s.to))}</div><button class="del" data-rmstop="${i}" aria-label="삭제" ${t.stops.length < 2 ? 'disabled' : ''}>${ic('x')}</button></div>`).join('')}</div>
  <div class="spots">${t.stops
    .map(s => {
      const c = ci(s);
      return `<div class="spot"><b>${esc(c.n)}</b><p>${esc(c.co)}${c.ap ? ' · 공항 ' + c.ap : ''} · 통화 ${c.cur} · 인천에서 약 ${c.hrs < 8 ? c.hrs.toFixed(1) : Math.round(c.hrs)}시간</p><p class="tzl">${ic('clk', 14)}지금 현지 ${ft(zP(tzOf(s)).m)} · ${tzLab(s, s.from)}</p></div>`;
    })
    .join('')}</div>`;
  } else if (k === 'flight') h += flightSec(t);
  else if (k === 'hotel') h += hotelSec(t);
  else if (k === 'weather') {
    const ws = days.map(d => ({ d, st: stopOn(t, d), ...wx(stopOn(t, d), d) }));
    const mn = Math.min(...ws.map(w => w.lo)) - 2,
      mx = Math.max(...ws.map(w => w.hi)) + 2;
    const tips = [];
    if (Math.min(...ws.map(w => w.lo)) < 6) tips.push('아침저녁이 추워요. 두꺼운 외투를 챙기세요.');
    if (ws.some(w => w.k === 'rain'))
      tips.push('비 예보가 있는 날이 있어요. 접이식 우산을 챙기세요.');
    else if (ws.some(w => w.k === 'avg' && w.pop >= 45))
      tips.push('평년에 비가 잦은 시기예요. 접이식 우산을 챙기세요.');
    if (ws.some(w => w.k === 'snow')) tips.push('눈 예보가 있어요. 미끄럽지 않은 신발을 챙기세요.');
    if (Math.max(...ws.map(w => w.hi)) > 30)
      tips.push('한낮 기온이 30도를 넘어요. 선크림과 물을 챙기세요.');
    h += `<div class="dh"><h2>여행 기간 날씨</h2></div>${tips.map(x => `<p class="chip a" style="white-space:normal;margin:4px 6px 4px 0;padding:6px 12px">${x}</p>`).join('')}<div style="margin-top:10px">${ws.map(w => `<div class="wrow"><span class="nw"><b>${mdw(w.d)}</b></span><span class="wc mut">${esc(w.st.c)}</span>${ico(w.k)}<div><div class="trk"><i style="left:${((w.lo - mn) / (mx - mn)) * 100}%;right:${100 - ((w.hi - mn) / (mx - mn)) * 100}%"></i></div><small class="mut">${WXN[w.k]} · ${deg(w.lo)} / ${deg(w.hi)}${LIVE ? ` · <span class="wsrc ${w.src}">${WXS[w.src]}</span>` : ''}</small></div><span class="mut num" style="text-align:right">${w.src === 'f' ? (w.mm != null ? `☂ ${w.mm}mm` : '') : `☂ ${w.pop}%`}</span></div>`).join('')}</div><p class="note">${LIVE ? `오늘부터 열흘 안쪽은 노르웨이 기상청의 실제 예보예요(☂ 예상 강수량). 그보다 먼 날짜는 평년 기후로 추정한 값(☂ 비 올 확률)이라, 출발이 가까워지면 예보로 바뀌어요. 날씨 데이터: <a href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a> (CC BY 4.0)` : '평년 기후를 바탕으로 만든 예시예요. 실제 서비스는 출발 2주 전부터 날씨 API의 실제 예보로 바뀌어요.'}</p>`;
  } else if (k === 'fx') {
    const cu = curs(t);
    h +=
      `<div class="dh"><h2>환율</h2></div>` +
      (cu.length
        ? `<p class="mut">여행지에서 쓰는 통화예요. 금액을 입력하면 바로 바꿔 계산해요.</p><div class="fx">${cu
            .map(c => {
              const u = fxu(c);
              return `<div class="fxc"><div class="sub">${CURN[c] || c}</div><div class="big num">${u.toLocaleString()} ${c} = ${won(FXR[c] * u)}</div>
  <div class="conv"><input inputmode="decimal" data-fx="${c}:k" value="100000" aria-label="원화"><span class="mut">⇄</span><input inputmode="decimal" data-fx="${c}:l" value="${(100000 / FXR[c]).toFixed(ZD.has(c) ? 0 : 2)}" aria-label="${c}"></div><div class="sub" style="display:flex;justify-content:space-between;margin-top:4px"><span>KRW</span><span>${c}</span></div>
  <div class="sub" style="margin-top:10px">1인 경비 ${won(totK(t) / Math.max(1, okM(t).length))} ≈ ${money(fromK(totK(t) / Math.max(1, okM(t).length), c), c)}</div></div>`;
            })
            .join('')}</div>${fxChart(cu)}<p class="note">${fxNote()}</p>`
        : '<p class="empty">국내 여행이라 환전이 필요 없어요.</p>');
  } else if (k === 'sched') h += sched(t, days);
  else if (k === 'budget') h += budget(t);
  else if (k === 'pack') {
    const n = t.pack.filter(p => p.d).length;
    h += `<div class="dh"><h2>준비물</h2><span class="chip t">${n}/${t.pack.length} 완료</span><button class="btn sm ac" data-act="packsug">${ic('star', 14)}이 여행에 맞게 추천받기</button></div><div class="bar" style="margin:10px 0 6px"><i style="width:${t.pack.length ? (n / t.pack.length) * 100 : 0}%"></i></div>${t.pack.map((p, i) => `<div class="ck ${p.d ? 'd' : ''}"><input type="checkbox" id="pk${i}" data-pk="${i}" ${p.d ? 'checked' : ''}><label for="pk${i}" style="flex:1;color:var(--ink);font-size:15.5px;font-weight:400;display:block"><span>${esc(p.x)}</span></label><button type="button" class="del" data-dp="${i}" aria-label="삭제">${ic('x', 16)}</button></div>`).join('')}<form class="add" id="packF" style="grid-template-columns:minmax(0,1fr) auto"><input id="pX" placeholder="준비물 추가 (예: 상비약)" required aria-label="준비물"><button class="btn ac">추가</button></form>`;
  } else if (k === 'docs')
    h += `<div class="dh"><h2>여행 문서</h2></div><div id="docsArea"><p class="sub">불러오는 중…</p></div>`;
  else if (k === 'review') h += reviewSec(t);
  return h;
}
/* ---------- 여행 기록: 날짜별·시간순 타임라인 (다녀온 여행은 이 화면이 첫 화면) ---------- */
const jrT = j =>
  j.tm !== undefined
    ? j.tm
    : (() => {
        const a = new Date(j.at);
        return `${p2(a.getHours())}:${p2(a.getMinutes())}`;
      })();
const jrK = j =>
  j.tm === '' ? -1 : j.tm ? tm(j.tm) : new Date(j.at).getHours() * 60 + new Date(j.at).getMinutes();
const jrSorted = t => {
  const nw = !!D.set.jnew;
  return (t.jr || [])
    .slice()
    .sort(
      (a, b) =>
        (a.d.localeCompare(b.d) || jrK(a) - jrK(b) || (a.at || 0) - (b.at || 0)) * (nw ? -1 : 1)
    );
};
const jrLink = (j, city) =>
  j.lk && /^https:\/\/www\.google\.com\/maps\//.test(j.lk) ? j.lk : gmq(j.loc + ' ' + city);
function reviewSec(t) {
  const done = t.status === 'done',
    days = span(t.start, t.end),
    jr = t.jr || [],
    nw = !!D.set.jnew;
  if (!S.jD || S.jD < t.start || S.jD > t.end)
    S.jD = TODAY >= t.start && TODAY <= t.end ? TODAY : t.start;
  const js = jrSorted(t),
    pics = allPics(t),
    cities = [...new Set(t.stops.map(s => s.c))],
    cv = coverSrc(t);
  const hero = `<section class="rvh ${cv ? 'has' : ''}">${cv ? `<img class="rvbg" src="${esc(cv)}" alt="">` : ''}<div class="rvht"><span class="chip">${done ? '다녀온 여행' : '여행 기록'}</span><h2>${esc(t.title)}</h2><p>${t.start.slice(0, 4)}. ${md(t.start)} – ${md(t.end)} · ${nights(t)}박 ${nights(t) + 1}일 · ${cities.map(c => esc(c)).join(' → ')}</p>${t.rate ? `<div class="rvst" aria-label="별점 ${t.rate}점">${'★'.repeat(t.rate)}<i>${'★'.repeat(5 - t.rate)}</i></div>` : ''}${t.memo ? `<blockquote>${esc(t.memo)}</blockquote>` : ''}</div></section>
 <div class="rvstats"><div><b>${nights(t) + 1}</b><span>일</span></div><div><b>${jr.length}</b><span>기록</span></div><div><b>${pics.length}</b><span>사진</span></div><div><b>${cities.length}</b><span>도시</span></div></div>`;
  const gal = pics.length
    ? `<div class="rvgal">${pics
        .slice(0, 10)
        .map(
          (p, i) =>
            `<button type="button" data-jbig="p${i}" aria-label="사진 크게 보기"><img src="${esc(p)}" alt="" loading="lazy"></button>`
        )
        .join(
          ''
        )}${pics.length > 10 ? `<button type="button" class="more" data-jbig="p10">+${pics.length - 10}</button>` : ''}</div>`
    : '';
  const jl = S.jLoc || null,
    c0 = ci(stopOn(t, S.jD)),
    ed = S.jEdit && jr.find(j => j.id === S.jEdit),
    open = ed || S.jForm || !jr.length || !done;
  if (S.jEdit && !ed) S.jEdit = null;
  const form = open
    ? `<form class="jform ${ed ? 'edit' : ''}" id="jF">${ed ? `<div class="jfh"><b>${ic('pen', 15)}기록 고치기</b><button type="button" class="btn sm" data-act="jcancel">취소</button></div>` : ''}<textarea id="jT" oninput="S.jText=this.value" placeholder="${done ? '기억에 남는 순간을 적어 보세요' : '지금 이 순간을 남겨 보세요 (예: 첫 끼는 이치란 라멘!)'}" aria-label="기록 내용">${esc(S.jText || '')}</textarea><div class="jprev" id="jPrev">${S.jPic ? `<img src="${esc(S.jPic)}" alt="첨부 사진"><button type="button" class="btn sm" data-act="jpicx">${ic('x', 14)}사진 빼기</button>` : ''}</div>
 <div class="lfw"><input id="jL" placeholder="어디였나요? (선택 · 장소 이름을 적으면 구글 지도 후보가 떠요)" autocomplete="off" value="${esc(jl ? jl.name : '')}" oninput="acInput(this)" onkeydown="acKey(event,this)" onblur="setTimeout(()=>acHide(this),180)" data-lat="${c0.lat}" data-lon="${c0.lon}" aria-label="장소" role="combobox" aria-autocomplete="list"><div class="lsug" role="listbox" hidden></div><div class="acp">${jl && jl.pid ? acChip(jl.addr || jl.name) : ''}</div></div>
 <div class="jrow"><input type="hidden" id="jD" value="${S.jD}">${dbtn('jr', mdw(S.jD))}<input type="hidden" id="jTm" value="${S.jTm || nowT()}"><span class="jtm ${S.jNoT ? 'off' : ''}">${dbtn('tm:jTm', shw(S.jTm || nowT()), '', 'clk')}</span><label class="tog"><input type="checkbox" id="jNoT" ${S.jNoT ? 'checked' : ''}>시간 없이</label><label class="btn sm" style="cursor:pointer">${ic('img', 16)}사진<input type="file" id="jPic" accept="image/*" style="display:none"></label><span style="flex:1"></span>${done && jr.length && !ed ? '<button type="button" class="btn sm" data-jform="0">접기</button>' : ''}<button class="btn ac">${ed ? '고치기' : '기록하기'}</button></div></form>`
    : `<button type="button" class="rvadd" data-jform="1">${ic('plus', 18)}<span><b>기록 더하기</b><small>사진·장소·이야기를 날짜와 시간에 맞춰 남겨요</small></span></button>`;
  if (S.jDay && !days.includes(S.jDay)) S.jDay = '';
  const byD = {};
  js.forEach(j => {
    if (!S.jDay || j.d === S.jDay) (byD[j.d] = byD[j.d] || []).push(j);
  });
  const cnt = {};
  jr.forEach(j => (cnt[j.d] = (cnt[j.d] || 0) + 1));
  const order = Object.keys(byD).sort((a, b) => (nw ? b.localeCompare(a) : a.localeCompare(b)));
  const tl = order
    .map(d => {
      const L = byD[d],
        i = days.indexOf(d),
        s = stopOn(t, d),
        evs = done ? t.ev.filter(e => e.d === d).sort((a, b) => tm(a.s) - tm(b.s)) : [];
      return `<section class="rvday"><header><span class="rvdn">${i >= 0 ? i + 1 + '일차' : '여행 밖'}</span><b>${mdw(d)}</b><span class="mut">${esc(s.c)} · 기록 ${L.length}개</span></header>${
        evs.length
          ? `<div class="rvev"><small>이날 일정</small>${evs
              .slice(0, 8)
              .map(e => `<span>${e.s} ${esc(e.title)}</span>`)
              .join('')}${evs.length > 8 ? `<span>외 ${evs.length - 8}개</span>` : ''}</div>`
          : ''
      }
  <ol class="rvl">${L.map(j => {
    const tt = jrT(j);
    return `<li class="rvi"><time>${tt ? shw(tt) : ''}</time><i class="rvdot" aria-hidden="true"></i><div class="rvc">${j.pic ? `<button type="button" class="rvph" data-jbig="${esc(j.id)}" aria-label="사진 크게 보기"><img src="${esc(j.pic)}" alt="기록 사진" loading="lazy"></button>` : ''}${j.text ? `<p>${esc(j.text)}</p>` : ''}${j.loc ? `<a class="rvloc" href="${esc(jrLink(j, s.c))}" target="_blank" rel="noopener">${ic('pin', 13)}${esc(j.loc)}</a>` : ''}</div><span class="rvact"><button class="del" data-jedit="${esc(j.id)}" aria-label="기록 고치기" title="고치기">${ic('pen', 15)}</button><button class="del" data-dj="${esc(j.id)}" aria-label="기록 삭제" title="삭제">${ic('x', 15)}</button></span></li>`;
  }).join('')}</ol></section>`;
    })
    .join('');
  const empty = `<div class="rvempty">${ic('pen', 26)}<b>${done ? '이 여행의 첫 기록을 남겨 보세요' : '아직 기록이 없어요'}</b><span class="mut">날짜와 시간, 사진, 장소를 함께 적으면 하루하루가 타임라인으로 정리돼요.</span></div>`;
  const dayChips = jr.length
    ? `<div class="rvdays" role="tablist" aria-label="날짜 고르기"><button class="${S.jDay ? '' : 'on'}" data-jday="">전체 <small>${jr.length}</small></button>${days.map((d, i) => `<button class="${S.jDay === d ? 'on' : ''} ${cnt[d] ? '' : 'none'}" data-jday="${d}" title="${mdw(d)}">${i + 1}일차 <small>${cnt[d] || 0}</small></button>`).join('')}</div>`
    : '';
  const tools = jr.length
    ? `<div class="rvtool"><h3>타임라인</h3>${jr.length > 1 && !S.jDay ? `<div class="seg"><button class="${nw ? '' : 'on'}" data-jord="old">첫날부터</button><button class="${nw ? 'on' : ''}" data-jord="new">마지막 날부터</button></div>` : ''}</div>${dayChips}`
    : '';
  const aside = `<aside class="rva"><div class="sec" style="margin-top:0;border-top:0;padding-top:0"><h3>${done ? '별점' : '지금까지의 별점'}</h3><div class="stars">${[1, 2, 3, 4, 5].map(x => `<button class="${x <= (t.rate || 0) ? 'on' : ''}" data-rate="${x}" aria-label="${x}점">★</button>`).join('')}</div>
  <label style="margin-top:14px">한 줄 요약<textarea id="memo" style="min-height:80px" placeholder="이 여행을 한 줄로 남긴다면?">${esc(t.memo || '')}</textarea></label></div>
  <div class="sec"><h3>대표 사진</h3><button class="cvmini" data-act="cover"><span class="cvp">${cover(t)}</span><span><b>${t.coverPic ? '직접 고른 사진' : t.coverMode === 'none' ? '기본 그림' : pics.length ? '기록 사진에서 자동' : '기본 그림'}</b><small>눌러서 바꾸기</small></span></button></div>
  <div class="sec"><h3>사진 더 올리기</h3><p class="mut" style="font-size:13.5px;margin:0 0 8px">기록과 따로 사진만 모아 둘 수 있어요.</p><label class="upl">${ic('img')}사진 올리기<input type="file" id="phIn" accept="image/*" multiple></label>${(t.pics || []).length ? `<div class="ph">${(t.pics || []).map((p, i) => `<div><img src="${esc(p)}" alt="여행 사진 ${i + 1}"><button class="del" data-dpic="${i}" aria-label="사진 삭제">${ic('x', 14)}</button></div>`).join('')}</div>` : ''}</div>
  <div class="sec"><h3>${done ? '내 여행 공유하기' : '친구에게 공유하기'}</h3>${pubBox(t)}${link(t) ? '<div class="share"><button class="btn" data-share="link">링크 복사</button></div>' : ''}</div>
  ${done ? `<div class="sec"><h3>다음 여행</h3><p class="mut">도시와 일정 구성을 그대로 복사해 새 계획을 만들거나, 이 여행을 다시 계획 중으로 되돌릴 수 있어요.</p><div class="share"><button class="btn ac" data-act="replan">이 여행으로 새 계획</button><button class="btn" data-act="unfinish">${ic('undo', 16)}계획 중으로 되돌리기</button></div></div>` : ''}${t.own !== false ? `<div class="sec"><button class="btn dg" data-act="deltrip">${ic('trash', 16)}이 여행 삭제</button></div>` : ''}</aside>`;
  return `<div class="rvw"><div class="rvm">${hero}${gal}${form}${tools}${tl || (S.jDay && jr.length ? `<div class="rvempty">${ic('pen', 26)}<b>${mdw(S.jDay)}에는 아직 기록이 없어요</b><button class="btn sm" data-jform="1">이날 기록 남기기</button></div>` : empty)}</div>${aside}</div>`;
}
/* 사진 크게 보기: 기록 사진(id) 또는 전체 사진 목록 번호(p0, p1…) */
function jrBig(t, key) {
  const pics = allPics(t);
  let i = key[0] === 'p' && /^p\d+$/.test(key) ? +key.slice(1) : -1,
    j = null;
  if (i < 0) {
    j = (t.jr || []).find(x => x.id === key);
    if (!j) return;
    i = pics.indexOf(j.pic);
  }
  const p = pics[i];
  if (!p) return;
  j = j || (t.jr || []).find(x => x.pic === p);
  const cap = j
    ? `<p class="rvcap"><b>${mdw(j.d)}${jrT(j) ? ' ' + shw(jrT(j)) : ''}</b>${j.text ? ' · ' + esc(j.text) : ''}${j.loc ? ` · ${ic('pin', 12)}${esc(j.loc)}` : ''}</p>`
    : '';
  modal(
    `<div class="rvlb"><img src="${esc(p)}" alt="">${cap}<div class="mf">${pics.length > 1 ? `<button class="btn" data-jbig="p${(i - 1 + pics.length) % pics.length}" aria-label="이전 사진">‹ 이전</button><span class="mut">${i + 1} / ${pics.length}</span><button class="btn" data-jbig="p${(i + 1) % pics.length}" aria-label="다음 사진">다음 ›</button>` : ''}<span class="sp"></span><button class="btn ac" data-act="close">닫기</button></div></div>`
  );
  $('#md')?.classList.add('wide');
}
/* 장소 칸 공통: 장소 이름을 적으면 구글 지도 후보를 띄워 고르게 해요 (input에 data-lat·data-lon으로 근처를 알려 줘요) */
const AC = { list: [], sel: -1, t: 0, tok: null, inp: null };
const acChip = nm =>
  `<span class="lchip">${ic('pin', 13)}<span>구글 지도 위치로 정해졌어요${nm ? ` · ${esc(nm)}` : ''}</span></span>`;
const acBox = inp => inp && inp.closest('.lfw');
function acHide(inp) {
  const b = acBox(inp)?.querySelector('.lsug');
  if (b) b.hidden = true;
  AC.sel = -1;
}
function acInput(inp) {
  const w = acBox(inp);
  w.querySelector('.acp').innerHTML = '';
  if (inp.id === 'jL') S.jLoc = inp.value.trim() ? { name: inp.value.trim() } : null;
  clearTimeout(AC.t);
  const q = inp.value.trim();
  if (q.length < 2 || isU(q) || !(window.TN_CONFIG && TN_CONFIG.mapsKey)) return acHide(inp);
  AC.t = setTimeout(() => acFetch(inp, q), 320);
}
async function acFetch(inp, q) {
  try {
    await gmpLoad();
    const P = await google.maps.importLibrary('places');
    AC.tok ??= new P.AutocompleteSessionToken();
    const lat = +inp.dataset.lat,
      lon = +inp.dataset.lon,
      o = { input: q, sessionToken: AC.tok, language: 'ko' };
    if (isFinite(lat) && isFinite(lon) && (lat || lon))
      o.locationBias = { center: { lat, lng: lon }, radius: 30000 };
    const { suggestions } = await P.AutocompleteSuggestion.fetchAutocompleteSuggestions(o);
    if (!inp.isConnected || inp.value.trim() !== q) return;
    AC.inp = inp;
    AC.list = suggestions
      .map(s => s.placePrediction)
      .filter(Boolean)
      .slice(0, 6);
    AC.sel = -1;
    acShow(inp);
  } catch (e) {
    acHide(inp);
  }
}
function acShow(inp) {
  const b = acBox(inp)?.querySelector('.lsug');
  if (!b) return;
  if (!AC.list.length) return acHide(inp);
  b.innerHTML =
    AC.list
      .map(
        (p, i) =>
          `<button type="button" role="option" class="lso ${i === AC.sel ? 'on' : ''}" data-acpick="${i}" aria-selected="${i === AC.sel}">${ic('pin', 14)}<span><b>${esc(p.mainText?.text || p.text?.text || '')}</b><small>${esc(p.secondaryText?.text || '')}</small></span></button>`
      )
      .join('') + '<div class="lsft">Google 지도 제공</div>';
  b.hidden = false;
}
function acKey(e, inp) {
  const b = acBox(inp)?.querySelector('.lsug');
  if (!b || b.hidden) return;
  const n = AC.list.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    AC.sel = (AC.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    acShow(inp);
  } else if (e.key === 'Enter' && AC.sel >= 0) {
    e.preventDefault();
    acPick(AC.sel);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    acHide(inp);
  }
}
async function acPick(i) {
  const inp = AC.inp,
    p = AC.list[i];
  if (!inp || !p) return;
  acHide(inp);
  try {
    const pl = p.toPlace();
    await pl.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
    const name = pl.displayName || p.mainText?.text || '',
      ll = [pl.location.lat(), pl.location.lng()];
    inp.value = name;
    const db = geoDB();
    db['pid:' + pl.id] = { ll, at: Date.now(), s: 'g' };
    geoSave();
    AC.tok = null;
    acBox(inp).querySelector('.acp').innerHTML = acChip(pl.formattedAddress || name);
    if (inp.id === 'jL') S.jLoc = { name, pid: pl.id, addr: pl.formattedAddress || '' };
  } catch (e) {
    toast('장소 정보를 불러오지 못했어요');
  }
}

/* ---------- 클릭 처리 (섹션 화면) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(86, function clickDetail(e, b, d, t) {
  if (d.jsort) {
    if (d.jsort === 'new' || d.jsort === 'old') D.set.jold = d.jsort === 'old';
    else D.set.jsort = d.jsort;
    S.ks = 1;
    return render();
  }
  return NEXT;
});

onClick(124, function clickDetail2(e, b, d, t) {
  if (d.dj) {
    if (!d.ok)
      return modal(
        `<h3>이 기록을 정말 삭제하시겠습니까?</h3><p class="mut">${TRDAYS}일 동안 설정 › 최근 지운 항목에서 되돌릴 수 있어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-dj="${d.dj}" data-ok="1">삭제</button></div>`
      );
    const jx = (t.jr || []).find(x => x.id === d.dj);
    t.jr = (t.jr || []).filter(x => x.id !== d.dj);
    closeM();
    if (jx) {
      const lid = trashPut('journal', t, jx);
      toast('기록을 삭제했어요', '되돌리기', () =>
        undoDel(
          'journal',
          t,
          jx,
          () => {
            t.jr = t.jr || [];
            if (!t.jr.includes(jx)) t.jr.push(jx);
            save();
          },
          lid
        )
      );
    }
    S.ks = 1;
    return render();
  }
  if (d.dpic) {
    if (!d.ok)
      return modal(
        `<h3>이 사진을 정말 삭제하시겠습니까?</h3><p class="mut">삭제하면 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-dpic="${d.dpic}" data-ok="1">삭제</button></div>`
      );
    t.pics.splice(+d.dpic, 1);
    closeM();
    toast('사진을 삭제했어요');
    S.ks = 1;
    return render();
  }
  if (d.rate) {
    t.rate = +d.rate;
    S.ks = 1;
    return render();
  }
  return NEXT;
});
