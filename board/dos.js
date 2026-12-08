/* Самбар · ШУУД ЗАХИАЛГА (блок DOS v1, 2026-12-08 — эзэн: «тест хийхгүйгээр win барааг шууд захиалж ажиллая»)
   Өгөгдөл: ?view=dos → dos_board(p): сан (бэлэн мөнгө − нөөц) + wp_card «owner_ok» карт бүрийн нотолгооны хаалга (dos_gate).
   Дүрэм: E1 Монголд эрэлт нотлогдсон И (E2 бодит бичлэг ЭСВЭЛ E3 гадаадад өсөлт) И E4 ашиг/үнэ/туг → эхний захиалга ≤ cap.
   Зөвхөн УНШИНА, n8n нэмэхгүй. Бүтэц: 1 мөр дүгнэлт → 4 KPI → давсан бараа → сангийн задаргаа → давaaгүй (нээгддэг) → бүртгэл. */
function renderDos(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const A = (v) => (Array.isArray(v) ? v : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ub = (iso) => (iso ? new Date(new Date(iso).getTime() + 8 * 3600000).toISOString() : '');
  const mdhm = (iso) => (iso ? ub(iso).slice(5, 10).replace('-', '/') + ' ' + ub(iso).slice(11, 16) : '—');
  const num = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') : '—');
  const mnt = (v) => (has(v) ? num(v) + '₮' : '—');
  const P = d.pool || {};
  const R = P.reserve || {};
  const cards = A(d.cards);
  const pass = cards.filter((c) => c.pass && !c.already);
  const done = cards.filter((c) => c.pass && c.already);
  const fail = cards.filter((c) => !c.pass);
  const out = [];
  const o = (s) => out.push(s);

  const CSS = '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.ds{display:flex;flex-direction:column;gap:14px;min-width:0}.ds>*{min-width:0;max-width:100%}.ds .hero .tx{flex:1 1 auto;min-width:0}.ds .t1,.ds .t2,.ds .note,.ds .why,.ds .nm,.ds .lg{overflow-wrap:anywhere;white-space:normal}'
    + '.ds .hero{display:flex;gap:14px;align-items:center;background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--hc);border-radius:14px;padding:16px 18px}'
    + '.ds .hero .t1{font-size:17px;font-weight:700;line-height:1.35}.ds .hero .t2{font-size:12.5px;color:var(--ink2);margin-top:3px;line-height:1.5}'
    + '.ds .cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:15px 16px;display:flex;flex-direction:column;gap:10px}'
    + '.ds .ch{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.ds .ch b{font-size:13.5px}.ds .ch span{font-size:11.5px;color:var(--mut)}'
    + '.ds .it{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;border-top:1px solid var(--ln3);padding-top:10px}.ds .it:first-of-type{border-top:0;padding-top:0}'
    + '.ds .it .nm{font-weight:650;font-size:13.5px;line-height:1.35}.ds .it .nm small{display:block;font-weight:400;font-size:11px;color:var(--mut);margin-top:2px}'
    + '.ds .it .qt{text-align:right;font-variant-numeric:tabular-nums;font-size:13px}.ds .it .qt b{font-size:15px}.ds .it .qt small{display:block;color:var(--mut);font-size:11px}'
    + '.ds .ev{display:flex;flex-wrap:wrap;gap:5px;grid-column:1/-1}.ds .ev i{font-style:normal;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:99px;background:var(--s2);color:var(--mut)}.ds .ev i.ok{background:var(--good-a);color:var(--good)}'
    + '.ds .why{grid-column:1/-1;font-size:11.5px;color:var(--ink2);line-height:1.45}'
    + '.ds .rs{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;font-size:12.5px}.ds .rs em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}.ds .rs .tot{font-weight:700;border-top:1px solid var(--ln);padding-top:6px}'
    + '.ds details.more{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:12px 16px}.ds details.more>summary{cursor:pointer;font-weight:650;font-size:13px;color:var(--ink2)}.ds details.more[open]>summary{margin-bottom:10px}'
    + '.ds .note{font-size:11.5px;color:var(--mut);line-height:1.5;margin:0}.ds .lg{font-size:12px;line-height:1.5;border-top:1px solid var(--ln3);padding:7px 0}.ds .lg:first-of-type{border-top:0}.ds .lg small{color:var(--mut)}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Шууд захиалга</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Шууд захиалга</div><div class="bs">тестгүй · нотолгооны хаалга · зөвхөн сангийн мөнгөөр · ' + esc(mdhm(P.as_of)) + ' УБ</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('dos', themeQ) : '');
  o('<div class="ds">');

  if (!d.pool) {
    o('<div class="al crit"><span class="tag">алдаа</span><span>Өгөгдөл ирсэнгүй (dos_board).</span></div></div></div></body></html>');
    return out.join('');
  }

  // 1 · дүгнэлт
  const pool = n(P.pool);
  const canBuy = pass.filter((c) => n(c.first_cost) > 0 && n(c.first_cost) <= pool);
  let t1, t2, hc;
  if (pool <= 0) {
    hc = 'var(--warn)';
    t1 = 'Сан 0 — шинэ бараа захиалахгүй';
    t2 = 'Бэлэн мөнгө ' + mnt(P.cash) + ' < нөөц ' + mnt(P.reserve_total) + '. Nexpress-ийн тооцоо (' + mnt(P.receivable) + ') дансанд орсны дараа сан нээгдэнэ. Хаалга давсан ' + pass.length + ' бараа хүлээж байна.';
  } else if (canBuy.length) {
    hc = 'var(--good)';
    t1 = canBuy.length + ' бараа шууд захиалж болно — сан ' + mnt(pool);
    t2 = 'Эхний захиалга нэг бараанд ≤ ' + mnt(pass[0] && pass[0].cap) + '. Захиалсан өдөр зар асаана, 40 цагт сайн бол тэр өдөртөө нэмж захиална.';
  } else {
    hc = 'var(--mut)';
    t1 = 'Сан ' + mnt(pool) + ' — хаалга давсан бараа алга эсвэл сан хүрэхгүй';
    t2 = 'Шинэ карт Хайлт хуудсанд нэмэгдэх бүрт хаалга өөрөө шалгана.';
  }
  o('<div class="hero" style="--hc:' + hc + '"><div class="tx"><div class="t1">' + esc(t1) + '</div><div class="t2">' + esc(t2) + '</div></div></div>');

  // 2 · KPI
  o('<div class="krow krow4">'
    + '<div class="k"><div class="kl">Бэлэн мөнгө</div><div class="kv">' + esc(mnt(P.cash)) + '</div><div class="ks">самбарын дансны үлдэгдэл</div></div>'
    + '<div class="k"><div class="kl">Нөөц (хасагдана)</div><div class="kv">' + esc(mnt(P.reserve_total)) + '</div><div class="ks">зар, програм, зээл, карго, доод</div></div>'
    + '<div class="k ' + (pool > 0 ? 'good' : 'warn') + '"><div class="kl">Захиалгын сан</div><div class="kv">' + esc(mnt(pool)) + '</div><div class="ks">шинэ бараанд зарцуулж болох</div></div>'
    + '<div class="k"><div class="kl">Хаалга давсан шинэ</div><div class="kv">' + pass.length + ' / ' + (cards.length - done.length) + '</div><div class="ks">+ ' + done.length + ' аль хэдийн захиалсан</div></div>'
    + '</div>');

  const chips = (c) => '<div class="ev">'
    + '<i class="' + (c.e1_mn_demand ? 'ok' : '') + '">E1 Монголд эрэлт' + (n(c.mn_same) ? ' · «Мөн» ' + num(c.mn_same) : '') + '</i>'
    + '<i class="' + (c.e2_wow_video ? 'ok' : '') + '">E2 бодит бичлэг</i>'
    + '<i class="' + (c.e3_momentum ? 'ok' : '') + '">E3 гадаадад өсөлт' + (has(c.sold_7d) ? ' · 7х ' + num(c.sold_7d) : '') + '</i>'
    + '<i class="' + (c.e4_money ? 'ok' : '') + '">E4 ашиг/үнэ</i></div>';

  // 3 · давсан бараа
  o('<div class="cd"><div class="ch"><b>Шууд захиалж болох бараа</b><span>эхний захиалга = cap ÷ буух өртөг</span></div>');
  if (!pass.length) o('<p class="note">Одоогоор хаалга давсан бараа алга.</p>');
  pass.forEach((c) => {
    const fits = n(c.first_cost) <= pool && pool > 0;
    o('<div class="it"><div class="nm">' + esc(c.product) + '<small>зарах ' + esc(mnt(c.sell_mnt)) + ' · буух өртөг ' + esc(mnt(c.landed_mnt)) + ' · карт #' + esc(c.card_id) + '</small></div>'
      + '<div class="qt"><b>' + esc(num(c.first_qty)) + ' ш</b><small>' + esc(mnt(c.first_cost)) + (fits ? ' · сан хүрнэ' : ' · сан хүрэхгүй') + '</small></div>' + chips(c) + '</div>');
  });
  if (done.length) o('<p class="note">Хаалга давсан, аль хэдийн тестлэгдэж захиалагдсан: ' + done.map((c) => esc(c.product.split('(')[0].trim())).join(', ') + ' — хоёулаа бодит ялагч болсон (хаалганы баталгаа).</p>');
  o('</div>');

  // 4 · сангийн задаргаа
  o('<div class="cd"><div class="ch"><b>Сан хэрхэн тооцогдов</b><span>зарын өдрийн дундаж ' + esc(mnt(P.ads_day)) + '</span></div><div class="rs">'
    + '<span>Бэлэн мөнгө</span><em>' + esc(mnt(P.cash)) + '</em>'
    + '<span>− Одоогийн зар (14 хоног)</span><em>' + esc(mnt(R.ads)) + '</em>'
    + '<span>− Програмын төлбөр (14 хоног)</span><em>' + esc(mnt(R.subs)) + '</em>'
    + '<span>− Зээлийн төлбөр (14 хоногт ирэх)</span><em>' + esc(mnt(R.loan)) + '</em>'
    + '<span>− Замд яваа барааны карго</span><em>' + esc(mnt(R.cargo)) + '</em>'
    + '<span>− Аюулгүйн доод үлдэгдэл</span><em>' + esc(mnt(R.floor)) + '</em>'
    + '<span class="tot">= Захиалгын сан</span><em class="tot">' + esc(mnt(pool)) + '</em></div>'
    + '<p class="note">' + esc(P.rule || '') + '. Хүлээгдэж буй Nexpress: ' + esc(mnt(P.receivable)) + ' (дансанд орох хүртэл тооцохгүй).</p></div>');

  // 5 · давaaгүй
  o('<details class="more"><summary>Хаалга давaaгүй ' + fail.length + ' бараа — яагаад</summary>');
  fail.forEach((c) => {
    o('<div class="it"><div class="nm">' + esc(c.product) + '<small>карт #' + esc(c.card_id) + ' · зарах ' + esc(mnt(c.sell_mnt)) + '</small></div><div class="qt"></div>' + chips(c)
      + '<div class="why">' + A(c.why_not).map(esc).join(' · ') + '</div></div>');
  });
  o('</details>');

  // 6 · бүртгэл
  o('<details class="more"><summary>Шийдвэр, захиалга, үр дүнгийн бүртгэл (' + A(d.log).length + ')</summary>');
  A(d.log).forEach((l) => o('<div class="lg"><small>' + esc(mdhm(l.at)) + ' · ' + esc(l.kind) + '</small><br>' + esc(l.note || '') + '</div>'));
  o('<p class="note">' + esc(d.note || '') + ' Хаалгыг 12/08-нд 20 карт дээр шалгахад 3 давсан: RS5, RGB (хоёулаа бодит ялагч) + XXL RGB дэвсгэр. Энэ нь гараар тохируулсан шалгалт — шууд захиалгын 10 үр дүн цугласны дараа дахин тохируулна.</p></details>');

  o('</div><footer><span>dos_board</span><span>зөвхөн уншина</span></footer></div></body></html>');
  return out.join('');
}
