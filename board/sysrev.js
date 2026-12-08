/* Самбар · СИСТЕМ ДҮГНЭЛТ (блок SYSREV v1, 2026-12-08 — эзэн 16:08: «орход чиний хийж буй ажлыг дүгнэж чадахуйц амар хуудас»).
   Зорилго: Claude-ийн бараа олох шугамыг 30 секундэд дүгнэх — гарц (бэлэн бараа), хурд, оносон хувь, мөнгө, амласан шийдвэрүүдийн дүн.
   Өгөгдөл: ?view=sysrev → sysrev_board(p). Зөвхөн УНШИНА, n8n 0. Загвар: Fable 5.2 хяналт (12/08).
   Бүтэц: 1 мөр дүгнэлт → 4 KPI → 3 зураг/хүснэгт (юүлүүр · хугацааны зурвас · таамаг↔дүн) → эвхсэн (хуваарьт ажил, дүрэм). */
function renderSysrev(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const A = (v) => (Array.isArray(v) ? v : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ub = (iso) => (iso ? new Date(new Date(iso).getTime() + 8 * 3600000).toISOString() : '');
  const md = (iso) => (iso ? ub(iso).slice(5, 10).replace('-', '/') : '—');
  const mdhm = (iso) => (iso ? md(iso) + ' ' + ub(iso).slice(11, 16) : '—');
  const num = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') : '—');
  const mnt = (v) => (has(v) ? num(v) + '₮' : '—');
  const big = (v) => { if (!has(v)) return '—'; const x = n(v); return x >= 1e6 ? (x / 1e6).toFixed(1).replace('.0', '') + ' сая₮' : x >= 1e3 ? Math.round(x / 1e3) + 'k₮' : Math.round(x) + '₮'; };
  const day = (a, b) => (a && b ? (new Date(b).getTime() - new Date(a).getTime()) / 86400000 : null);
  const short = (s) => { s = String(s || ''); const i = s.indexOf(' · '); const j = s.indexOf(' ('); const k = [i, j].filter((x) => x > 8); return k.length ? s.slice(0, Math.min.apply(null, k)) : s; };

  const noon = (dt) => (dt ? dt + 'T12:00:00+08:00' : null);
  /* v2 (Fable F3): тест = эхэлснээс test_end (min хаагдсан, PO) хүртэл; шийдвэр = test_end → PO; карго = PO → ирсэн/ETA. Давхар тоолохгүй. */
  const segs = (t) => {
    const a = Math.max(0, n(day(t.launched, t.test_end || t.closed)));
    let b = 0, c = 0;
    if (t.po && t.po.placed) { b = Math.max(0, n(day(t.test_end || t.closed, noon(t.po.placed)))); c = Math.max(0, n(day(noon(t.po.placed), t.po.received || noon(t.po.eta)))); }
    return [a, b, c];
  };
  const R = d.ready || {};
  const M = d.money || {};
  const H = d.hits || {};
  const F = d.funnel14 || {};
  const RN = d.runs_7d || {};
  const tests = A(d.tests);
  const ledger = A(d.ledger);
  const out = [];
  const o = (s) => out.push(s);

  const CSS = '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.svw{display:flex;flex-direction:column;gap:14px;min-width:0}.svw>*{min-width:0;max-width:100%}.svw .t1,.svw .t2,.svw .svn,.svw .nm,.svw td{overflow-wrap:anywhere;white-space:normal}'
    + '.svw .hero{display:flex;gap:14px;align-items:center;background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--hc);border-radius:14px;padding:16px 18px}.svw .hero .tx{flex:1 1 auto;min-width:0}'
    + '.svw .hero .t1{font-size:17px;font-weight:700;line-height:1.35}.svw .hero .t2{font-size:12.5px;color:var(--ink2);margin-top:3px;line-height:1.5}'
    + '.svw .cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:15px 16px;display:flex;flex-direction:column;gap:10px}'
    + '.svw .ch{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.svw .ch b{font-size:13.5px}.svw .ch span{font-size:11.5px;color:var(--mut)}'
    + '.svw .svf{display:grid;grid-template-columns:minmax(96px,150px) minmax(0,1fr) 44px;gap:8px;align-items:center;font-size:12.5px}.svw .svf .bar{height:14px;border-radius:7px;background:var(--s2);overflow:hidden}.svw .svf .bar i{display:block;height:100%;background:var(--blue);border-radius:7px}.svw .svf .bar i.fg{background:var(--good)}.svw .svf .bar i.fw{background:var(--warn)}.svw .svf em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums;font-weight:650}'
    + '.svw .svt{display:grid;grid-template-columns:minmax(110px,190px) minmax(0,1fr);gap:6px 10px;align-items:center;font-size:12.5px;border-top:1px solid var(--ln3);padding-top:8px}.svw .svt:first-of-type{border-top:0;padding-top:0}'
    + '.svw .svt .nm{font-weight:650;line-height:1.3}.svw .svt .nm small{display:block;font-weight:400;color:var(--mut);font-size:11px}'
    + '.svw .svs{display:flex;height:16px;border-radius:8px;overflow:hidden;background:var(--s2)}.svw .svs i{display:block;height:100%}.svw .svs .s1{background:var(--blue)}.svw .svs .s2{background:var(--warn)}.svw .svs .s3{background:var(--mut);opacity:.55}'
    + '.svw .svt .lb{grid-column:2;font-size:11px;color:var(--mut)}'
    + '.svw .srlg{display:flex;gap:12px;flex-wrap:wrap;font-size:11px;color:var(--mut)}.svw .srlg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}'
    + '.svw table{width:100%;border-collapse:collapse;font-size:12px}.svw th{text-align:left;font-size:11px;color:var(--mut);font-weight:600;padding:4px 6px;border-bottom:1px solid var(--ln)}.svw td{padding:6px;border-bottom:1px solid var(--ln3);vertical-align:top}'
    + '.svw .pill{font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:99px;white-space:nowrap;background:var(--s2);color:var(--mut)}.svw .pill.pbad{background:var(--crit-a);color:var(--crit)}.svw .pill.pok{background:var(--good-a);color:var(--good)}.svw .pill.pwait{background:var(--warn-a);color:var(--warn)}'
    + '.svw details.more{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:12px 16px}.svw details.more>summary{cursor:pointer;font-weight:650;font-size:13px;color:var(--ink2)}.svw details.more[open]>summary{margin-bottom:10px}'
    + '.svw .svn{font-size:11.5px;color:var(--mut);line-height:1.5;margin:0}.svw .svl{font-size:12px;line-height:1.5;border-top:1px solid var(--ln3);padding:7px 0}.svw .svl:first-of-type{border-top:0}.svw .svl small{color:var(--mut)}'
    + '.svw .tw{overflow-x:auto;max-width:100%}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Систем дүгнэлт</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Систем дүгнэлт</div><div class="bs">Claude-ийн бараа олох шугам · гарц, хурд, оносон, мөнгө · ' + esc(mdhm(d.as_of)) + ' УБ</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('sysrev', themeQ) : '');
  o('<div class="svw">');

  if (!d.ready) {
    o('<div class="al crit"><span class="tag">алдаа</span><span>Өгөгдөл ирсэнгүй (sysrev_board).</span></div></div></div></body></html>');
    return out.join('');
  }

  // 1 · нэг мөр дүгнэлт
  const pack = n(R.pack), waiting = n(R.waiting), openT = n(R.open_tests), pool = n(M.pool);
  let hc, t1, t2;
  if (pack >= 1) { hc = 'var(--good)'; t1 = pack + ' бараа бэлэн — бичлэг хийх, нээхэд бүх зүйл бэлдэгдсэн'; }
  else if (waiting > 0 || openT > 0) { hc = 'var(--warn)'; t1 = 'Бэлэн багц 0 — ' + waiting + ' бараа хагас бэлэн, ' + openT + ' тест явж байна'; }
  else { hc = 'var(--crit)'; t1 = 'Бэлэн бараа ч, хүлээж буй бараа ч алга — шугам зогссон'; }
  const after = Math.max(0, n(M.cash) + n(M.receivable) - n(M.reserve_total));
  t2 = 'Сан ' + mnt(pool) + (pool <= 0 ? ' — шинэ бараа захиалахгүй. Nexpress-ийн ' + mnt(M.receivable) + ' орсон ч сан ≈ ' + big(after) + ' (бэлэн + авлага − нөөц).' : ' — шинэ бараанд зарцуулж болно.')
    + ' Энэ хуудас Claude-ийн ажлыг үр дүнгээр нь дүгнэнэ: амласан бараа гарсан уу, хэдэн хоногт, хэдэн төгрөгөөр, оносон уу.';
  o('<div class="hero" style="--hc:' + hc + '"><div class="tx"><div class="t1">' + esc(t1) + '</div><div class="t2">' + esc(t2) + '</div></div></div>');

  // 2 · KPI
  const won = tests.filter((t) => t.result === 'win');
  const last = tests.find((t) => t.result === 'win' && t.po && t.po.placed);
  let speed = '—', speedS = 'ялсан тест + захиалга алга';
  if (last) {
    const g = segs(last);
    speed = Math.round(g[0] + g[1] + g[2]) + ' хоног';
    speedS = short(last.name) + ': тест ' + g[0].toFixed(1) + ' · шийдвэр ' + g[1].toFixed(0) + ' · карго ' + g[2].toFixed(0) + (last.po.received ? '' : ' (ETA-аар)');
  }
  const spendAll = tests.reduce((s, t) => s + n(t.spend), 0);
  o('<div class="krow krow4">'
    + '<div class="k ' + (pack >= 1 ? 'good' : 'warn') + '"><div class="kl">Бэлэн багц</div><div class="kv">' + pack + '</div><div class="ks">зорилт ≥1 · хагас бэлэн ' + waiting + '</div></div>'
    + '<div class="k"><div class="kl">Нээснээс бараа ирэх хүртэл</div><div class="kv">' + esc(speed) + '</div><div class="ks">' + esc(speedS) + '</div></div>'
    + '<div class="k"><div class="kl">Оносон</div><div class="kv">' + n(H.win) + ' / ' + (n(H.win) + n(H.loss)) + '</div><div class="ks">дүгнэгдсэн тест' + (n(H.owner_go) ? ' · дүрмээр биш, эзний шийдвэрээр ' + n(H.owner_go) : '') + ' · явж буй ' + n(H.open) + ' · бүх тестийн зар ÷ ялагч ' + (won.length ? big(spendAll / won.length) : '—') + '</div></div>'
    + '<div class="k ' + (pool > 0 ? 'good' : 'warn') + '"><div class="kl">Захиалгын сан</div><div class="kv">' + esc(big(pool)) + '</div><div class="ks">бэлэн ' + esc(big(M.cash)) + ' (USD карт орсон, гүйлгээ ' + esc(md(M.cash_as_of)) + ') − нөөц ' + esc(big(M.reserve_total)) + ' · замд ' + n(M.open_po_n) + ' PO ' + esc(big(M.open_po_mnt)) + '</div></div>'
    + '</div>');

  // 3 · юүлүүр (14 хоног)
  const rows = [
    ['Түргэн харц', F.peek, ''], ['↳ таны «тийм»', F.peek_yes, ''], ['Карт (бүх эх)', F.cards, ''],
    ['Эцсийн шалгалтад', F.owner_ok, ''], ['Бэлэн багц', F.pack, 'fw'], ['Нээсэн (тест)', F.launched, ''], ['Ялсан', F.won, 'fg']];
  const mx = Math.max.apply(null, rows.map((r) => n(r[1])).concat([1]));
  o('<div class="cd"><div class="ch"><b>Шугам · сүүлийн 14 хоног</b><span>хаана гацаж байна</span></div>');
  rows.forEach((r) => o('<div class="svf"><span>' + esc(r[0]) + '</span><div class="bar"><i class="' + r[2] + '" style="width:' + (n(r[1]) ? Math.max(2, Math.round(n(r[1]) / mx * 100)) : 0) + '%"></i></div><em>' + num(r[1]) + '</em></div>'));
  o('<p class="svn">Карт нь «тийм»-ээс гадна цөөрөм ба таны өөрийн оруулсан барааас ч үүсдэг. «Бэлэн багц» = 1688 яг хувилбар, өртөг, үнэ, Монголын шалгалт, бичлэгийн материал, ботын баримт, эхний тоо бүгд бэлэн.</p></div>');

  // 4 · хугацааны зурвас
  o('<div class="cd"><div class="ch"><b>Бараа бүр хэдэн хоногт гарсан</b><span>тест → шийдвэр → карго</span></div>');
  o('<div class="srlg"><span><i style="background:var(--blue)"></i>тест</span><span><i style="background:var(--warn)"></i>шийдвэр, төлбөр</span><span><i style="background:var(--mut);opacity:.55"></i>карго (ирээгүй бол таамаг)</span></div>');
  tests.forEach((t) => {
    const g = segs(t), a = g[0], b = g[1], c = g[2];
    const tot = Math.max(a + b + c, 1), W = 40;
    const pct = (x) => Math.min(100, x / W * 100);
    const res = t.result === 'win' ? '<span class="pill pok">ялсан</span>' : t.result === 'loss' ? '<span class="pill pbad">ялагдсан</span>' : '<span class="pill pwait">явж байна</span>';
    o('<div class="svt"><div class="nm">' + esc(short(t.name)) + ' ' + res + '<small>' + esc(md(t.launched)) + ' · зар ' + esc(mnt(t.spend)) + '</small></div>'
      + '<div class="svs" title="' + esc(Math.round(tot) + ' хоног') + '"><i class="s1" style="width:' + pct(a) + '%"></i><i class="s2" style="width:' + pct(b) + '%"></i><i class="s3" style="width:' + pct(c) + '%"></i></div>'
      + '<div class="lb">' + esc('тест ' + a.toFixed(1) + ' · шийдвэр ' + b.toFixed(0) + ' · карго ' + c.toFixed(0) + ' = ' + Math.round(a + b + c) + ' хоног' + (t.po ? ' · PO' + t.po.po : ' · захиалга алга')) + '</div></div>');
  });
  o('<p class="svn">Шкал 40 хоног. Тест PO-оор дуусна гэж тооцно (хожуу «хаасан» нь хугацааг уртасгахгүй). Зар = эхний 72 цаг эсвэл PO хүртэл.</p></div>');

  // 5 · таамаг ↔ дүн
  const od = n(d.ledger_overdue);
  o('<div class="cd"><div class="ch"><b>Амласан шийдвэр ↔ бодит дүн</b><span>' + (od ? od + ' шийдвэр дүгнэгдээгүй хоцорсон' : 'бүгд цагтаа') + '</span></div><div class="tw"><table><thead><tr><th>Огноо</th><th>Шийдвэр</th><th>Дүгнэх</th><th>Дүн</th></tr></thead><tbody>');
  ledger.slice(0, 12).forEach((l) => {
    const st = l.closed ? '<span class="pill pok">дүгнэсэн</span>' : l.overdue ? '<span class="pill pbad">хоцорсон</span>' : '<span class="pill">хүлээж</span>';
    const oc = l.outcome ? esc(typeof l.outcome === 'string' ? l.outcome : JSON.stringify(l.outcome).slice(0, 140)) : '';
    const fc = l.fc && has(l.fc.qty) ? '<br><small>таамаг: ' + num(l.fc.qty) + 'ш' + (has(l.fc.sell_day) ? ' · өдөрт ' + n(l.fc.sell_day) : '') + (has(l.fc.days_to_sell) ? ' · ' + num(l.fc.days_to_sell) + ' хоногт зарагдана' : '') + '</small>' : '';
    o('<tr><td>' + esc(md(l.at)) + '<br><small>' + esc(l.by || '') + '</small></td><td>' + esc(l.title) + fc + '</td><td>' + esc(l.review_from ? String(l.review_from).slice(5).replace('-', '/') : '—') + '</td><td>' + st + (oc ? '<br><small>' + oc + '</small>' : '') + '</td></tr>');
  });
  o('</tbody></table></div><p class="svn">Шийдвэр бүрийг (тест нээх, PO, зар, систем өөрчлөлт) гаргахдаа таамгийг нь хөлдөөж бичнэ; дүгнэх өдөр нь бодит дүнтэй тулгана. «Хоцорсон» = дүгнэх өдөр нь өнгөрсөн ч хэн ч дүгнээгүй — Claude-ийн өр.</p></div>');

  // 6 · эвхсэн: хуваарьт ажил
  o('<details class="more"><summary>Хайгч, судлаачийн ажиллагаа · 7 хоног: ' + n(RN.runs) + ' ажиллагаа, ' + n(RN.empty) + ' нь хоосон, ' + n(RN.watch_alerts) + ' сэрэмжлүүлэг</summary>');
  A(d.runs).forEach((r) => o('<div class="svl"><small>' + esc(mdhm(r.at)) + ' · ' + esc(r.task === 'deep' ? 'судлаач' : r.task === 'search' ? 'хайгч' : r.task) + ' · ' + (r.ok ? 'ok' : '⚠') + '</small><br>' + esc(r.why || '') + '</div>'));
  o('<p class="svn">Бараа хайгчийн сүүлийн ажиллагаа: ' + esc(mdhm(d.search_last)) + '. «Хоосон» = судлаач «дараалал хоосон» гэж МЭДЭЭЛСЭН (12/06–07-д Монголын шалгалт хүлээж буй 5 карт байсан ч) — дарааллын тодорхойлолт засагдах ёстой.</p></details>');

  // 7 · эвхсэн: дүрэм ба шударга тэмдэглэл
  o('<details class="more"><summary>Хэрхэн тооцдог · шударга тэмдэглэл</summary>'
    + '<p class="svn">' + esc(R.pack_rule || '') + '</p>'
    + '<p class="svn">Оносон = product_tests-ийн ялсан/ялагдсан (зогсоосон, эхлээгүй тест тоологдохгүй). Зарын зардал = тест эхэлснээс хаагдах хүртэлх ad_spend. Сан = dos_pool (банкны үлдэгдэл − 14 хоногийн зар, програм, зээл, карго, 300k доод). Замд яваа PO = аль хэдийн төлсөн, хүлээж аваагүй.</p>'
    + '<p class="svn">Шударга тэмдэглэл (Fable 12/08): судлаачийн «ялах магадлал» болон хиймэл хэрэглэгч (SIM) хараахан урагш шалгагдаагүй — RS5-ийн 13% нь ялсны дараа дахин тооцоолсон тоо. RGB тест 24 цагт 4 хаягтай захиалгатай (WIN дүрэм ≥5; 12/08 байдлаар). Иймээс энэ хуудас оноо биш, зөвхөн бодит дүнг харуулна.</p></details>');

  o('</div><footer><span>sysrev_board</span><span>зөвхөн уншина</span></footer></div></body></html>');
  return out.join('');
}
