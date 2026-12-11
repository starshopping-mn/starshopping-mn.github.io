/* Самбар · WIN PRODUCT (блок WN, 2026-12-11 — эзэн 12/11 00:15: «Win бараа олох бүх хуудсыг нэг WIN Product хуудас болго;
   чи 100% бие дааж өдөр бүр сэрж ажилла, би эцсийн барааг батлана; сайжруулалтын нэг мөрийн засвар энэ бүлэгт»).
   Өгөгдөл: ?view=win → board_read 'win' → win_hub(). Бусад табууд (Хайлт, Тест, Шууд захиалга, Систем дүгнэлт) нь хуучин хуудсууд —
   app.js тэдгээрийн дээр ижил табын мөр зурна. Энд: tab=decide (анхдагч) ба tab=improve. */
function renderWin(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const tab = Q.tab === 'improve' ? 'improve' : 'decide';
  const A = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mnt = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') + '₮' : '—');
  const ub = (s) => { if (!s) return '—'; const t = new Date(new Date(s).getTime() + 8 * 3600e3).toISOString(); return t.slice(5, 10).replace('-', '/') + ' ' + t.slice(11, 16); };
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => (typeof x === 'string' ? x : JSON.stringify(x)));

  const P = A(d.pending), D = A(d.decided), W = A(d.worklog), I = A(d.improve), F = A(d.finder), S = d.satisfaction || {}, C = d.cards || {};
  const out = [];
  const o = (s) => out.push(s);
  const CSS = '.w{max-width:1200px;margin:0 auto;padding:14px 16px 60px}'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.wn{display:flex;flex-direction:column;gap:16px;margin-top:6px}'
    + '.wn .vd{background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--gold);border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.45}'
    + '.wn .wk{grid-template-columns:repeat(4,minmax(0,1fr));margin:0}@media(max-width:620px){.wn .wk{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.wn .wc{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;min-width:0}'
    + '.wn .wc.pro{border-color:var(--gold-ln)}.wn .wch{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.wn .wcn{font-size:17px;font-weight:700}'
    + '.wn .tag{font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;border:1px solid currentColor}'
    + '.wn .why{font-size:14px;line-height:1.55}.wn .why b{color:var(--gold)}'
    + '.wn .meta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}@media(max-width:700px){.wn .meta{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.wn .meta div{background:var(--s2);border-radius:9px;padding:8px 10px;min-width:0}.wn .meta i{display:block;font-style:normal;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);font-weight:700}'
    + '.wn .meta b{display:block;font-size:14px;font-variant-numeric:tabular-nums;margin-top:2px;overflow-wrap:anywhere}'
    + '.wn .rk{font-size:13px;color:var(--ink2);line-height:1.5}.wn .ev a{color:var(--f3);font-size:12.5px;margin-right:10px;word-break:break-all}'
    + '.wn .dec{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.wn .dec input{flex:1;min-width:180px;font:inherit;font-size:13px;padding:8px 10px;border:1px solid var(--ln2);border-radius:8px;background:var(--s2);color:var(--ink)}'
    + '.wn .bt{font:inherit;font-weight:700;font-size:13px;padding:8px 16px;border-radius:999px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);cursor:pointer}'
    + '.wn .bt.ok{background:var(--good);border-color:var(--good);color:#fff}.wn .bt.no{color:var(--crit);border-color:var(--crit)}.wn .msg{font-size:12.5px;color:var(--mut)}'
    + '.wn .cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:16px 18px;min-width:0}.wn .cd h3{margin:0 0 8px;font-size:14px}'
    + '.wn .g2{display:grid;grid-template-columns:1.15fr 1fr;gap:14px}@media(max-width:980px){.wn .g2{grid-template-columns:1fr}}'
    + '.wn .ln{font-size:13px;line-height:1.5;padding:7px 0;border-bottom:1px solid var(--ln3)}.wn .ln:last-child{border-bottom:0}.wn .ln small{color:var(--mut)}'
    + '.wn .em{color:var(--mut);font-size:13px;padding:16px;border:1px dashed var(--ln2);border-radius:12px;text-align:center;background:var(--s1)}'
    + '.wn details{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:12px 16px}.wn summary{cursor:pointer;font-weight:650}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Win Product</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Starshopping</div><div class="bs">win product · Claude шийднэ, та батална · ' + esc(ub(d.as_of)) + '</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('win', themeQ) : '');
  o('<div class="wn">');

  const pros = P.filter((x) => x.verdict === 'win_pro');
  const last = W[0];
  if (tab === 'decide') {
    // 1 · дүгнэлт
    o('<div class="vd">' + (pros.length ? '<b>' + pros.length + ' Win Pro бараа таны шийдвэрийг хүлээж байна.</b> Баталбал «Нөөц» хуудас руу шилжиж, эхний татан авалтыг (14 хоног) Claude бэлдэнэ.'
      : '<b>Одоогоор таны шийдвэр хүлээсэн Win Pro бараа алга.</b> Claude өдөр бүр 13:40, 21:40-д хайгч ба судлаачийн олсныг шүүж энд гаргана.')
      + (last ? '<div class="rk" style="margin-top:6px">Claude сүүлд: ' + esc(ub(last.at)) + ' (' + esc(last.run) + ')' + (last.note ? ' — ' + esc(last.note) : '') + '</div>' : '') + '</div>');
    // 2 · KPI
    const kpi = (lab, val, sub, cls) => '<div class="k ' + (cls || '') + '"><div class="kl">' + lab + '</div><div class="kv">' + val + '</div><div class="ks">' + sub + '</div></div>';
    o('<div class="kpi wk">'
      + kpi('Таны сэтгэл ханамж', has(S.pct) ? S.pct + '%' : '—', 'Win Pro-оос баталсан · зорилт ' + n(S.target) + '% (одоо ~' + n(S.baseline) + '%)', has(S.pct) ? (S.pct >= 80 ? 'good' : S.pct < 50 ? 'crit' : 'warn') : '')
      + kpi('Шийдвэр хүлээж буй', String(pros.length), 'Win Pro · ажиглалт ' + (P.length - pros.length), pros.length ? 'warn' : '')
      + kpi('Хайгч/судлаач', String(F.length), 'сүүлийн ажиллагаа · ' + (F[0] ? ub(F[0].at) : '—'), '')
      + kpi('Картууд', String(n(C.all)), 'таалагдсан ' + n(C.owner_ok) + ' · хаагдсан ' + n(C.closed), '')
      + '</div>');
    // 2a · тест бэлтгэл (TL — Win Pro батлагдсанаас зар асах хүртэл; хэн юу хийх)
    const PL = A(d.pipeline);
    if (PL.length) {
      o('<div class="cd"><h3>Тест бэлтгэл · зар 09:00-д асна</h3>' + PL.map((t) => '<div class="ln"><b>№' + esc(t.test_id) + ' · ' + esc(t.name || t.slug || '') + '</b><br>'
        + '<span style="color:' + (t.who === 'owner' ? 'var(--warn)' : 'var(--good)') + ';font-weight:700">' + (t.who === 'owner' ? 'ТАНЫ АЛХАМ' : 'CLAUDE') + '</span> · ' + esc(t.next || '')
        + (Array.isArray(t.missing) && t.missing.length ? '<br><small>Дутуу: ' + esc(t.missing.join(', ')) + '</small>' : '') + '</div>').join('') + '</div>');
    }
    // 2b · явж буй тест (TR v1 test_read — 6ц эрүүл мэнд · 12ц эрт дохио · 24ц+ шийдвэр)
    const T = A(d.tests);
    if (T.length) {
      const vc = (v) => ({ win: 'var(--good)', early_win: 'var(--good)', not_win: 'var(--crit)', invalid: 'var(--crit)', fix: 'var(--crit)', extend: 'var(--warn)', quiet: 'var(--mut)', on_track: 'var(--gold)' })[v] || 'var(--ink2)';
      o('<div class="cd"><h3>Явж буй тест · $10 / 24 цаг</h3>' + T.map((t) => '<div class="ln"><b style="color:' + vc(t.verdict) + '">' + esc(t.line || t.slug || '') + '</b>'
        + (t.next ? '<br><small>Дараагийн алхам: ' + esc(t.next) + '</small>' : '')
        + (Array.isArray(t.warnings) && t.warnings.length ? '<br><small>⚠ ' + esc(t.warnings.join(' · ')) + '</small>' : '') + '</div>').join('')
        + '<div class="rk" style="margin-top:6px">Дүрэм: 12 цагт ≥3 хаягтай = эрт дохио (татгалзахгүй) · 24 цагт ≥3 хаягтай + ашигтай байх магадлал ≥85% = WIN · 1–2 бол +24ц сунгана (72ц хүртэл).</div></div>');
    }
    // 3 · шийдвэрийн картууд
    if (!P.length) o('<div class="em">Шийдвэр хүлээж буй бараа алга.</div>');
    P.forEach((w) => {
      const po = w.first_po || {}, ev = Array.isArray(w.evidence) ? w.evidence : [];
      o('<section class="wc ' + (w.verdict === 'win_pro' ? 'pro' : '') + '" data-id="' + esc(w.id) + '"><div class="wch"><span class="wcn">' + esc(w.product) + '</span>'
        + '<span class="tag" style="color:' + (w.verdict === 'win_pro' ? 'var(--gold)' : 'var(--f3)') + '">' + (w.verdict === 'win_pro' ? 'WIN PRO' : 'Ажиглалт') + (has(w.confidence) ? ' · ' + w.confidence + '%' : '') + '</span>'
        + '<span class="rk" style="margin-left:auto">' + esc(ub(w.made_at)) + '</span></div>');
      o('<div class="why"><b>Монголд яагаад зарагдах вэ:</b> ' + esc(w.why_mn || '—') + '</div>');
      if (w.buyer) o('<div class="rk"><b>Хэн авах вэ:</b> ' + esc(w.buyer) + '</div>');
      if (w.risks) o('<div class="rk"><b>Эрсдэл:</b> ' + esc(w.risks) + '</div>');
      o('<div class="meta"><div><i>Зарах үнэ</i><b>' + mnt(w.price_mnt) + '</b></div><div><i>Өртөг (буусан)</i><b>' + mnt(w.cost_mnt) + '</b></div>'
        + '<div><i>Эхний татан авалт</i><b>' + (has(po.qty) ? n(po.qty) + 'ш' + (has(po.lo) ? ' (' + n(po.lo) + '–' + n(po.hi) + ')' : '') : '—') + '</b></div>'
        + '<div><i>Мөнгө</i><b>' + (has(po.cost_mnt) ? mnt(po.cost_mnt) : '—') + '</b></div></div>');
      if (ev.length || w.src_url) o('<div class="ev">' + (w.src_url ? '<a href="' + esc(w.src_url) + '" target="_blank" rel="noopener">эх үүсвэр</a>' : '')
        + ev.slice(0, 6).map((e, i) => { const u = typeof e === 'string' ? e : e && e.url; const t = e && e.what ? e.what : 'нотолгоо ' + (i + 1); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t) + '</a>' : ''; }).join('') + '</div>');
      o('<div class="dec"><input placeholder="Шалтгаан (хасах бол заавал — систем үүнээс сурна)" maxlength="300"><button class="bt ok" data-d="approve">Батлах</button><button class="bt no" data-d="reject">Хасах</button><span class="msg"></span></div></section>');
    });
    // 4 · сүүлийн шийдвэрүүд + Claude-ийн хассан
    o('<div class="g2"><div class="cd"><h3>Таны сүүлийн шийдвэрүүд</h3>' + (D.length ? D.map((w) => '<div class="ln">' + (w.owner_decision === 'approve' ? '✓ ' : '✕ ') + '<b>' + esc(w.product) + '</b> <small>' + esc(ub(w.owner_at)) + (w.owner_reason ? ' · ' + esc(w.owner_reason) : '') + '</small></div>').join('') : '<div class="rk">Одоохондоо алга.</div>') + '</div>');
    o('<div class="cd"><h3>Claude-ийн хассан (яагаад)</h3>' + (A(d.rejected_by_claude).length ? A(d.rejected_by_claude).map((w) => '<div class="ln"><b>' + esc(w.product) + '</b> <small>' + esc(ub(w.at)) + '</small><br><small>' + esc(w.risks || '') + '</small></div>').join('') : '<div class="rk">Одоохондоо алга.</div>') + '</div></div>');
  } else {
    // САЙЖРУУЛАЛТ
    o('<div class="vd"><b>Win бараа олох системийн засварын бүртгэл.</b> Таны «Хасах» шалтгаан бүр ба Claude-ийн өдөр тутмын дүгнэлт энд нэг мөр болж орно. Зорилт: таны сэтгэл ханамж ' + n(S.baseline) + '% → ' + n(S.target) + '%.</div>');
    o('<div class="g2"><div class="cd"><h3>Засварууд</h3>' + (I.length ? I.map((x) => '<div class="ln">' + (x.status === 'done' ? '✓ ' : x.status === 'rejected' ? '✕ ' : '• ') + esc(x.line) + ' <small>' + esc(ub(x.at)) + ' · ' + esc(x.source || '') + '</small></div>').join('') : '<div class="rk">Одоохондоо алга.</div>') + '</div>');
    o('<div class="cd"><h3>Хайгч, судлаачийн сүүлийн ажиллагаа</h3>' + (F.length ? F.map((f) => '<div class="ln"><b>' + esc(f.task === 'search' ? 'Хайгч' : 'Судлаач') + '</b> <small>' + esc(ub(f.at)) + ' · ' + (has(f.min) ? n(f.min).toFixed(0) + ' мин' : '') + (has(f.evidence) ? ' · нотолгоо ' + n(f.evidence) : '') + (has(f.reels) ? ' · reel ' + n(f.reels) : '') + '</small>'
      + (A(f.walls).length ? '<br><small style="color:var(--crit)">Хаалт: ' + A(f.walls).slice(0, 3).map(esc).join(' · ') + '</small>' : '') + '</div>').join('') : '<div class="rk">Алга.</div>') + '</div></div>');
  }
  // Claude-ийн санах ой (хоёр табад)
  o('<details' + (tab === 'improve' ? ' open' : '') + '><summary>Claude-ийн ажлын санах ой (сүүлийн ' + W.length + ')</summary>' + (W.length ? W.map((l) => '<div class="ln"><b>' + esc(ub(l.at)) + ' · ' + esc(l.run) + (l.page ? ' · ' + esc(l.page) : '') + '</b>'
    + (list(l.done).length ? '<br><small>Хийсэн: ' + list(l.done).map(esc).join(' · ') + '</small>' : '')
    + (list(l.next).length ? '<br><small>Дараа: ' + list(l.next).map(esc).join(' · ') + '</small>' : '')
    + (list(l.open).length ? '<br><small style="color:var(--warn)">Таны оролцоо: ' + list(l.open).map(esc).join(' · ') + '</small>' : '') + '</div>').join('') : '<div class="rk">Claude-ийн анхны ажиллагаа хараахан болоогүй.</div>') + '</details>');

  o('</div></div>');
  // Батлах / Хасах — ssRpc('win_owner_decide') (түлхүүрийг сервер шалгана). Цонх (alert/confirm) ашиглахгүй.
  o('<script>(function(){document.querySelectorAll(".wc .dec .bt").forEach(function(b){b.addEventListener("click",function(){var sec=b.closest(".wc"),dec=b.closest(".dec"),inp=dec.querySelector("input"),msg=dec.querySelector(".msg"),d=b.getAttribute("data-d"),r=(inp.value||"").trim();'
    + 'if(d==="reject"&&r.length<3){msg.textContent="Хасах шалтгаанаа бичнэ үү";inp.focus();return;}'
    + 'dec.querySelectorAll(".bt").forEach(function(x){x.disabled=true});msg.textContent="Хадгалж байна…";'
    + '(window.ssRpc?window.ssRpc("win_owner_decide",{id:Number(sec.getAttribute("data-id")),decision:d,reason:r}):Promise.reject(new Error("rpc"))).then(function(){msg.textContent=d==="approve"?"✓ Батлагдлаа — Нөөц хуудас руу шилжинэ":"✕ Хасагдлаа — шалтгаанаас систем сурна";sec.style.opacity=".55"}).catch(function(e){msg.textContent="Алдаа: "+e.message;dec.querySelectorAll(".bt").forEach(function(x){x.disabled=false})});});});})();</script>');
  o('</body></html>');
  return out.join('');
}
