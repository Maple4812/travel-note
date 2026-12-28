/* 여행 노트 — 경비
 * 경비 화면과 정산, 일정↔경비 연결
 *
 * 화면 코드는 js/app/ 안의 파일 17개로 나뉘어 있고, index.html에서 번호 순서대로 불러와요.
 * 파일끼리는 같은 전역 이름(const·function)을 함께 써요. 페이지를 열 때 바로 실행되는 코드는
 * 앞 번호 파일에 있는 것만 쓸 수 있어요.
 */
function syncExp(t, key, title, price, cat) {
  const ids = okM(t).map(m => m.id);
  let e = t.exp.find(x => x.src === key);
  if (price > 0) {
    if (e) Object.assign(e, { a: price, x: title });
    else
      t.exp.push({
        id: uid(),
        src: key,
        x: title,
        a: price,
        cur: 'KRW',
        payer: 'me',
        split: ids,
        cat,
        d: ''
      });
  } else if (e) t.exp = t.exp.filter(x => x !== e);
}
/* 경비 */
function budget(t) {
  if (S.expD === undefined || (S.expD && (S.expD < t.start || S.expD > t.end)))
    S.expD = TODAY >= t.start && TODAY <= t.end ? TODAY : t.start;
  const ok = okM(t),
    solo = ok.length < 2,
    cs = ['KRW', ...curs(t)];
  if (!cs.includes(S.bc)) S.bc = 'KRW';
  const fm = k => money(fromK(k, S.bc), S.bc);
  const tk = totK(t);
  const byCat = ECATS.map(([n, c]) => ({
    n,
    c,
    k: t.exp.filter(e => e.cat === n).reduce((a, e) => a + toK(e.a, e.cur), 0)
  })).filter(x => x.k > 0);
  const mx = Math.max(1, ...byCat.map(x => x.k));
  const xs = xfers(t);
  let h = `<div class="dh"><h2>${solo ? '경비 내역' : '경비 정산'}</h2><div class="seg">${cs.map(c => `<button class="${S.bc === c ? 'on' : ''}" data-bc="${c}">${c === 'KRW' ? '원화' : c}</button>`).join('')}</div></div>
 <p class="mut">${solo ? '혼자 가는 여행은 쓴 돈을 기록하는 가계부로 쓰여요. 친구를 초대하면 N빵 정산이 켜져요.' : '항목마다 낸 사람과 나눌 사람을 정하면, 누가 누구에게 얼마를 보내야 하는지 자동으로 계산해요.'} 금액은 원화나 여행지 통화로 입력할 수 있어요.</p>
 ${(() => {
   const bud = t.bud || 0,
     spent = solo ? tk : tk / ok.length,
     left = bud - spent,
     rem = Math.max(1, diff(TODAY > t.start ? TODAY : t.start, t.end) + 1),
     pct = bud ? Math.min(100, (spent / bud) * 100) : 0,
     over = bud && spent > bud;
   const pm = ['카드', '현금'].map(m => [
     m,
     t.exp.filter(e => (e.pm || '카드') === m).reduce((a, e) => a + toK(e.a, e.cur), 0)
   ]);
   return `<div class="budc"><div class="budh"><div><span class="sub">${solo ? '여행 예산' : '1인 예산'}</span><div class="budi"><input data-bud inputmode="numeric" value="${bud ? bud.toLocaleString('ko-KR') : ''}" placeholder="예: 1,500,000" aria-label="예산(원)"><span>원</span></div></div>${bud ? `<div class="budn"><b class="${over ? 'ov' : ''}">${over ? '예산보다 ' + fm(-left) + ' 더 썼어요' : fm(left) + ' 남았어요'}</b><span class="sub">${solo ? '쓴 돈' : '1인 평균'} ${fm(spent)} / ${fm(bud)}${!over && TODAY <= t.end ? ` · 남은 ${rem}일 동안 하루 ${fm(left / rem)}` : ''}</span></div>` : '<span class="sub">예산을 적으면 얼마나 썼는지 보여 드려요</span>'}</div>
  ${
    bud
      ? `<div class="bar budb ${over ? 'ov' : pct > 85 ? 'warn' : ''}"><i style="width:${pct}%"></i></div>${
          solo
            ? ''
            : `<div class="budp">${ok
                .map(m => {
                  const sh = t.exp
                    .filter(e => e.split.includes(m.id))
                    .reduce((a, e) => a + toK(e.a, e.cur) / e.split.length, 0);
                  return `<div><span>${esc(mName(t, m.id))}</span><div class="bar ${sh > bud ? 'ov' : ''}"><i style="width:${Math.min(100, (sh / bud) * 100)}%"></i></div><span class="num nw">${fm(sh)}</span></div>`;
                })
                .join('')}</div>`
        }`
      : ''
  }
  <div class="budm">${pm.map(([m, k]) => `<span class="chip">${m} ${fm(k)}</span>`).join('')}</div></div>`;
 })()}
 <div class="stats"><div><span class="sub">총 지출</span><b class="num">${fm(tk)}</b></div>${solo ? `<div><span class="sub">하루 평균</span><b class="num">${fm(tk / (nights(t) + 1))}</b></div>` : `<div><span class="sub">1인 평균</span><b class="num">${fm(tk / ok.length)}</b></div>`}<div><span class="sub">내역</span><b>${t.exp.length}건</b></div></div>
 <div class="twocol"><div>`;
  if (!solo) {
    h += `<h3 style="font-size:19px">최종 정산</h3><p class="mut" style="font-size:14px">정산 완료하지 않은 모든 내역을 합쳐, 보내는 횟수가 가장 적도록 정리했어요.</p><div class="xfer">${xs.length ? xs.map(x => `<div><span class="who">${avatar(t, t.members.find(m => m.id === x.from) || { id: x.from })}${esc(mName(t, x.from))} <span class="mut">→</span> ${avatar(t, t.members.find(m => m.id === x.to) || { id: x.to })}${esc(mName(t, x.to))}</span><b>${fm(x.k)}</b></div>`).join('') : '<p class="empty">모두 정산됐어요.</p>'}</div>
  <div class="sec" style="margin-top:20px"><h3 style="font-size:17px">사람별</h3><p class="mut" style="font-size:13px;margin:2px 0 8px">이름을 누르면 그 사람이 쓴 내역을 볼 수 있어요.</p><div class="ppl">${ok.map(m => personCard(t, m, xs, fm)).join('')}</div></div>`;
  }
  h += `<div class="${solo ? '' : 'sec'}" style="${solo ? '' : 'margin-top:20px'}"><h3 style="font-size:17px">분류별</h3><div class="ecat">${byCat.map(x => `<div style="--c:${x.c}"><span>${x.n}</span><div class="bar"><i style="width:${(x.k / mx) * 100}%"></i></div><span class="num nw">${fm(x.k)}</span></div>`).join('') || '<p class="empty">아직 내역이 없어요.</p>'}</div></div>`;
  h += `<form class="efrm" id="expF"><h3 style="font-size:17px;margin-bottom:8px">내역 추가</h3><div class="g"><input id="eX" placeholder="항목 (예: 라멘 저녁)" required aria-label="항목"><input id="eA" inputmode="decimal" placeholder="금액" required aria-label="금액"><select id="eCu" aria-label="통화">${cs.map(c => `<option ${c === S.bc ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
 <div class="g2"><label>분류<select id="eK">${ECATS.map(c => `<option>${c[0]}</option>`).join('')}</select></label><label>결제 수단<select id="ePm"><option ${S.pm !== '현금' ? 'selected' : ''}>카드</option><option ${S.pm === '현금' ? 'selected' : ''}>현금</option></select></label><div class="lb"><span>날짜</span><input type="hidden" id="eDt" value="${S.expD}">${dbtn('exp', S.expD ? mdw(S.expD) : '여행 전 (사전 결제)')}</div>${solo ? '' : `<label>결제한 사람<select id="eP" onchange="expMode()">${ok.map(m => `<option value="${m.id}">${esc(mName(t, m.id))}</option>`).join('')}</select></label>`}</div>
 ${
   solo
     ? ''
     : (() => {
         const md = S.emode === 'mine' ? 'mine' : 'split',
           p0 = ok[0] && ok[0].id;
         return `<div class="seg ecm" role="radiogroup" aria-label="개인 비용인지 N빵인지" style="margin-top:12px">${[
           ['mine', '개인'],
           ['split', 'N빵']
         ]
           .map(
             ([v, l]) =>
               `<label><input type="radio" name="emode" value="${v}" onchange="expMode()" ${v === md ? 'checked' : ''}><span>${l}</span></label>`
           )
           .join('')}</div>
 <p class="note" id="eMdN" style="margin:6px 0 0">${md === 'mine' ? '결제한 사람 혼자 쓴 돈이에요. 정산하지 않아요.' : '결제한 사람이 아래 사람들에게서 나눠 받아요.'}</p>
 <div id="eSpW" style="margin-top:10px" ${md === 'mine' ? 'hidden' : ''}><span style="font-size:13.5px;color:var(--mut);font-weight:600">정산받을 사람</span><div class="pick">${ok.map(m => `<label data-spm="${esc(m.id)}" ${m.id === p0 ? 'hidden data-auto="1"' : ''}><input type="checkbox" name="sp" value="${esc(m.id)}" ${m.id === p0 ? '' : 'checked'} onchange="expMode()">${avatar(t, m)}${esc(mName(t, m.id))}</label>`).join('')}</div><p class="note" id="eSpN" style="margin:6px 0 0">결제한 사람까지 ${ok.length}명이 똑같이 나눠요</p></div>`;
       })()
 }
 <button class="btn ac" style="margin-top:12px;width:100%">추가</button></form></div><div><h3 style="font-size:19px">내역</h3><div style="display:grid;gap:8px;margin-top:10px">`;
  h +=
    t.exp
      .slice()
      .sort((a, b) => (b.d || '').localeCompare(a.d || ''))
      .map(e => {
        const k = toK(e.a, e.cur),
          n = e.split.length || 1,
          each = e.a / n;
        const debt = e.mode === 'each' ? [] : e.split.filter(id => id !== e.payer);
        return `<div class="exi ${e.done ? 'done' : ''}"><div class="exh"><span class="chip">${esc(e.cat)}</span><span class="chip ${e.pm === '현금' ? 'a' : 't'}">${e.pm === '현금' ? '현금' : '카드'}</span><b>${esc(e.x)}</b><span class="amt">${money(e.a, e.cur)}${e.cur !== S.bc ? `<small>≈ ${fm(k)}</small>` : ''}</span></div>
  ${solo ? `<div class="exs">${dlab(t, e.d)}</div>` : `<div class="exs">${e.mode === 'each' ? `<em>각자 냄</em> · ${e.split.map(id => esc(mName(t, id))).join(', ')} · 1인 ${money(each, e.cur)}` : n === 1 && e.split[0] === e.payer ? `<em>${esc(mName(t, e.payer))}</em>만의 비용` : `<em>${esc(mName(t, e.payer))}</em> 결제 · ${n}명이 나눔 · 1인 ${money(each, e.cur)}`} · ${dlab(t, e.d)}</div>${debt.length ? `<div class="exs">${debt.map(id => `${esc(mName(t, id))} → ${esc(mName(t, e.payer))} <em class="nw">${money(each, e.cur)}${e.cur !== S.bc ? ' (≈ ' + fm(toK(each, e.cur)) + ')' : ''}</em>`).join('<br>')}</div>` : ''}`}
  <div class="exa">${solo || !debt.length ? '' : `<button class="btn sm" data-xdone="${e.id}">${e.done ? '정산 완료됨 · 되돌리기' : '이 항목 정산 완료'}</button>`}<button class="del" data-dx="${e.id}" aria-label="삭제">${ic('x', 16)}</button></div></div>`;
      })
      .join('') || '<p class="empty">아직 내역이 없어요. 왼쪽에서 추가하세요.</p>';
  return (
    h +
    `</div><p class="note">외화 금액은 ${FXL ? `${FXL.date} 기준 환율` : '예시 환율'}로 원화 환산해요.</p></div></div>`
  );
}

/* ---------- 클릭 처리 (경비) ----------
 * 숫자는 확인 순서예요. 작은 번호부터 차례로 확인하고, 처리했으면 NEXT가 아닌 값을 돌려줘요. */
onClick(61, function clickBudget(e, b, d, t) {
  if (d.bc) {
    S.bc = d.bc;
    return render();
  }
  return NEXT;
});

onClick(117, function clickBudget2(e, b, d, t) {
  if (d.xdone) {
    const x = t.exp.find(q => q.id === d.xdone);
    x.done = !x.done;
    save();
    S.ks = 1;
    return render();
  }
  return NEXT;
});

onClick(119, function clickBudget3(e, b, d, t) {
  if (d.dx) {
    if (!d.ok) {
      const x = t.exp.find(y => y.id === d.dx);
      return modal(
        `<h3>이 경비 내역을 정말 삭제하시겠습니까?</h3>${x ? `<p class="mut">${esc(x.x)} · ${money(x.a, x.cur)}</p>` : ''}<p class="mut">삭제하면 되돌릴 수 없어요.</p><div class="mf"><button class="btn" data-act="close">취소</button><button class="btn ac" style="background:var(--red);border-color:var(--red)" data-dx="${d.dx}" data-ok="1">삭제</button></div>`
      );
    }
    t.exp = t.exp.filter(x => x.id !== d.dx);
    closeM();
    toast('경비 내역을 삭제했어요');
    S.ks = 1;
    return render();
  }
  return NEXT;
});
