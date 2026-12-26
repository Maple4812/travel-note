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
  else if (k === 'review') {
    const done = t.status === 'done';
    if (!S.jD || S.jD < t.start || S.jD > t.end)
      S.jD = TODAY >= t.start && TODAY <= t.end ? TODAY : done ? t.end : t.start;
    const jk = j =>
      j.tm === ''
        ? -1
        : j.tm
          ? tm(j.tm)
          : new Date(j.at).getHours() * 60 + new Date(j.at).getMinutes();
    const JS = D.set.jsort || 'time',
      JO = D.set.jold ? -1 : 1,
      up = JS === 'up';
    const js = (t.jr || [])
      .slice()
      .sort(
        (a, b) =>
          JO *
          (up
            ? (b.at || 0) - (a.at || 0)
            : b.d.localeCompare(a.d) || jk(b) - jk(a) || (b.at || 0) - (a.at || 0))
      );
    let last = '',
      tl = '';
    const upD = j => {
        const a = new Date(j.at || 0);
        return `${a.getMonth() + 1}월 ${a.getDate()}일`;
      },
      upT = j => {
        const a = new Date(j.at || 0);
        return `${p2(a.getHours())}:${p2(a.getMinutes())}`;
      };
    js.forEach(j => {
      const tt =
        j.tm !== undefined
          ? j.tm
          : (() => {
              const at = new Date(j.at);
              return `${p2(at.getHours())}:${p2(at.getMinutes())}`;
            })();
      if (up) {
        const g = upD(j);
        if (g !== last) {
          last = g;
          tl += `<div class="jday"><b>${g}</b><span class="mut">올린 기록</span></div>`;
        }
        tl += `<div class="je"><time title="올린 시각">${upT(j)}</time><div><small class="jmeta">${mdw(j.d)}${tt ? ' ' + shw(tt) : ''} · ${esc(stopOn(t, j.d).c)}</small><p>${esc(j.text)}</p>`;
      } else {
        if (j.d !== last) {
          last = j.d;
          tl += `<div class="jday"><b>${mdw(j.d)}</b><span class="mut">${span(t.start, t.end).indexOf(j.d) + 1}일차 · ${esc(stopOn(t, j.d).c)}</span></div>`;
        }
        tl += `<div class="je">${tt ? `<time>${shw(tt)}</time>` : '<time class="nt" title="시간 없음"></time>'}<div><p>${esc(j.text)}</p>`;
      }
      tl += `${j.pic ? `<img src="${esc(j.pic)}" alt="기록 사진">` : ''}</div><button class="del" data-dj="${j.id}" aria-label="삭제">${ic('x', 16)}</button></div>`;
    });
    h += `<div class="dh"><h2>여행 기록</h2></div><p class="mut">${done ? '다녀온 여행의 순간들이에요. 더 남기고 싶은 이야기가 있으면 이어서 적어 보세요.' : '여행 계획을 보면서, 또 여행 중에 바로바로 기록해 보세요. 여행이 끝나면 여행 돌아보기에서 그대로 볼 수 있어요.'}</p>
  <div class="twocol" style="margin-top:14px"><div><h3 style="font-size:19px;margin-bottom:8px">여행 일기</h3>
  <form class="jform" id="jF"><textarea id="jT" placeholder="${done ? '기억에 남는 순간을 적어 보세요' : '지금 이 순간을 남겨 보세요 (예: 첫 끼는 이치란 라멘!)'}" aria-label="기록 내용"></textarea><div class="jprev" id="jPrev">${S.jPic ? `<img src="${esc(S.jPic)}" alt="첨부 사진">` : ''}</div>
  <div class="jrow"><input type="hidden" id="jD" value="${S.jD}">${dbtn('jr', mdw(S.jD))}<input type="hidden" id="jTm" value="${S.jTm || nowT()}"><span class="jtm ${S.jNoT ? 'off' : ''}">${dbtn('tm:jTm', shw(S.jTm || nowT()), '', 'clk')}</span><label class="tog"><input type="checkbox" id="jNoT" ${S.jNoT ? 'checked' : ''}>시간 없이</label><label class="btn sm" style="cursor:pointer">${ic('img', 16)}사진<input type="file" id="jPic" accept="image/*" style="display:none"></label><span style="flex:1"></span><button class="btn ac">기록하기</button></div></form>
  ${js.length > 1 ? `<div class="jsort"><div class="seg"><button class="${up ? '' : 'on'}" data-jsort="time">시간순</button><button class="${up ? 'on' : ''}" data-jsort="up">업로드순</button></div><div class="seg"><button class="${JO > 0 ? 'on' : ''}" data-jsort="new">최신순</button><button class="${JO > 0 ? '' : 'on'}" data-jsort="old">오래된순</button></div></div>` : ''}
  ${tl || '<p class="empty" style="margin-top:14px">아직 기록이 없어요. 첫 기록을 남겨 보세요.</p>'}</div>
  <div><h3 style="font-size:17px;margin:6px 0">${done ? '별점' : '지금까지의 별점'}</h3><div class="stars">${[1, 2, 3, 4, 5].map(x => `<button class="${x <= (t.rate || 0) ? 'on' : ''}" data-rate="${x}" aria-label="${x}점">★</button>`).join('')}</div>
  <label style="margin-top:16px">한 줄 요약<textarea id="memo" style="min-height:80px" placeholder="이 여행을 한 줄로 남긴다면?">${esc(t.memo || '')}</textarea></label>
  <div class="sec"><h3>대표 사진</h3><button class="cvmini" data-act="cover"><span class="cvp">${cover(t)}</span><span><b>${t.coverPic ? '직접 고른 사진' : t.coverMode === 'none' ? '기본 그림' : allPics(t).length ? '기록 사진에서 자동' : '기본 그림'}</b><small>눌러서 바꾸기</small></span></button></div><div class="sec"><h3>사진</h3><label class="upl">${ic('img')}사진 올리기<input type="file" id="phIn" accept="image/*" multiple></label><div class="ph">${(t.pics || []).map((p, i) => `<div><img src="${esc(p)}" alt="여행 사진 ${i + 1}"><button class="del" data-dpic="${i}" aria-label="사진 삭제">${ic('x', 14)}</button></div>`).join('')}${(
    t.jr || []
  )
    .filter(j => j.pic)
    .map(j => `<div><img src="${esc(j.pic)}" alt="일기 사진"></div>`)
    .join('')}</div></div>
  <div class="sec"><h3>${done ? '내 여행 공유하기' : '친구에게 공유하기'}</h3>${pubBox(t)}<div class="share"><button class="btn" data-share="kakao">카카오톡</button><button class="btn" data-share="insta">인스타그램 DM</button><button class="btn" data-share="mail">메일</button>${link(t) ? '<button class="btn" data-share="link">링크 복사</button>' : ''}</div><p class="note" id="mailt"></p></div>
  ${done ? `<div class="sec"><h3>다음 여행</h3><p class="mut">도시와 일정 구성을 그대로 복사해 새 계획을 만들거나, 이 여행을 다시 계획 중으로 되돌릴 수 있어요.</p><div class="share"><button class="btn ac" data-act="replan">이 여행으로 새 계획</button><button class="btn" data-act="unfinish">${ic('undo', 16)}계획 중으로 되돌리기</button></div></div>` : ''}</div></div>`;
  }
  return h;
}

/* ---------- 클릭 처리 (섹션 화면) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(62, function clickDetail(e, b, d, t) {
  if (d.jsort) {
    if (d.jsort === 'new' || d.jsort === 'old') D.set.jold = d.jsort === 'old';
    else D.set.jsort = d.jsort;
    S.ks = 1;
    return render();
  }
  return NEXT;
});

onClick(100, function clickDetail2(e, b, d, t) {
  if (d.dj) {
    if (!d.ok)
      return modal(
        `<h3>이 기록을 정말 삭제하시겠습니까?</h3><p class="mut">삭제하면 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-dj="${d.dj}" data-ok="1">삭제</button></div>`
      );
    t.jr = (t.jr || []).filter(x => x.id !== d.dj);
    closeM();
    toast('기록을 삭제했어요');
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
