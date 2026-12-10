/* Самбар · НӨӨЦ (блок NC, 2026-12-11 — эзэн 12/10 23:14: «Нөөц хуудсыг том хуудас болго; win болсон бараа
   нөөц хуудас руу шилжиж, тус барааг эцэс хүртэл нөөц хуудас тодорхойлно»).
   Өгөгдөл: ?view=nooc → board_read 'nooc' → stock_lifecycle() (restock_plan KW + purchase_orders + wc_floor).
   Бүтэц (starshopping-board-page-design): дүгнэлт → KPI 4 → бараа бүрийн амьдралын мөчлөг (шат + дараагийн алхам)
   → 2 график (нөөцийн хоног, 14 хоногийн захиалга) → дүрэм ба хуучин «Нөөц · PO» хуудас <details>-д. */
function renderNooc(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const tq = themeQ ? '&theme=' + themeQ : '';
  const A = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const bn = (v) => { if (!has(v)) return '—'; const x = Math.abs(n(v)); const s = x >= 1e6 ? (x / 1e6).toFixed(2).replace(/\.?0+$/, '') + ' сая' : x >= 1e3 ? Math.round(x / 1e3) + ' мянга' : String(Math.round(x)); return (n(v) < 0 ? '−' : '') + s; };
  const mnt = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') + '₮' : '—');
  const day = (s) => (s ? String(s).slice(5, 10).replace('-', '/') : '—');

  const P = A(d.products), WC = d.wc || {};
  const STAGES = [['winpro', 'Win Pro'], ['transit', 'Замд'], ['arrived', 'Ирсэн'], ['reorder', 'Дахин татах'], ['selling', 'Борлуулалт'], ['falling', 'Уналт · дэмжлэг'], ['closed', 'Хаагдсан']];
  const stIdx = (s) => (s === 'idle' ? 5 : Math.max(0, STAGES.findIndex((x) => x[0] === s)));
  const lvC = { crit: 'var(--crit)', warn: 'var(--warn)', good: 'var(--good)', info: 'var(--f3)', mute: 'var(--mut)' };

  const out = [];
  const o = (s) => out.push(s);
  const CSS = '.w{max-width:1200px;margin:0 auto;padding:14px 16px 60px}'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.nck.kpi{grid-template-columns:repeat(4,minmax(0,1fr));margin:0}@media(max-width:620px){.nck.kpi{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.nc{display:flex;flex-direction:column;gap:18px;margin-top:10px}'
    + '.nc .vd{background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--warn);border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.45;display:flex;gap:12px;flex-wrap:wrap;align-items:baseline}'
    + '.nc .vd.crit{border-left-color:var(--crit)}.nc .vd.good{border-left-color:var(--good)}.nc .vd small{color:var(--mut);font-size:12px;margin-left:auto}'
    + '.nc .lc{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;min-width:0}'
    + '.nc .lch{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.nc .lcn{font-size:17px;font-weight:700}.nc .lcs{font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:999px;border:1px solid currentColor}'
    + '.nc .lsteps{display:flex;gap:4px;flex-wrap:wrap}.nc .lsteps span{font-size:11px;padding:4px 9px;border-radius:7px;background:var(--s2);color:var(--mut);white-space:nowrap}'
    + '.nc .lsteps span.on{background:var(--ink);color:var(--bg);font-weight:700}.nc .lsteps span.past{color:var(--ink2)}'
    + '.nc .nxt{font-size:14px;line-height:1.5;color:var(--ink)}.nc .nxt b{color:var(--gold)}'
    + '.nc .fx{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}@media(max-width:760px){.nc .fx{grid-template-columns:repeat(3,minmax(0,1fr))}}'
    + '.nc .fx div{background:var(--s2);border-radius:9px;padding:8px 10px;min-width:0}.nc .fx i{display:block;font-style:normal;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);font-weight:700}'
    + '.nc .fx b{display:block;font-size:15px;font-variant-numeric:tabular-nums;margin-top:2px;overflow-wrap:anywhere}'
    + '.nc .spk{display:flex;align-items:flex-end;gap:2px;height:34px}.nc .spk i{flex:1;background:var(--f3);border-radius:2px 2px 0 0;min-height:1px;opacity:.85}'
    + '.nc .g2{display:grid;grid-template-columns:1.15fr 1fr;gap:14px}@media(max-width:980px){.nc .g2{grid-template-columns:1fr}}'
    + '.nc .cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:16px 18px;min-width:0}.nc .cd h3{margin:0 0 10px;font-size:14px}'
    + '.nc .br{display:grid;grid-template-columns:150px 1fr 64px;gap:8px;align-items:center;font-size:12.5px;margin:7px 0}.nc .br .bt{height:12px;background:var(--s2);border-radius:6px;position:relative;overflow:hidden}'
    + '.nc .br .bt i{position:absolute;left:0;top:0;bottom:0;border-radius:6px}.nc .br .bt u{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--ink);opacity:.5}'
    + '.nc .br>span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nc .sb{font-size:12px;color:var(--ink2);line-height:1.45}.nc details{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:12px 16px}.nc summary{cursor:pointer;font-weight:650}'
    + '.nc ol{margin:8px 0 0 18px;padding:0;font-size:13px;line-height:1.55}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Нөөц</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Starshopping</div><div class="bs">нөөц · бараа бүрийн амьдралын мөчлөг · ' + esc(d.as_of || '') + '</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('nooc', themeQ) : '');
  o('<div class="nc">');

  if (!P.length) {
    o('<div class="vd crit">Нөөцийн өгөгдөл ирсэнгүй (stock_lifecycle). Хуучин <a href="/board/?view=ops' + tq + '"><b>Нөөц · PO</b></a> хуудсыг үзнэ үү.</div></div></div></body></html>');
    return out.join('');
  }

  // ── 1 · дүгнэлт
  const locked = n(d.locked_total), idle = P.filter((p) => p.stage === 'idle' || p.stage === 'falling');
  const worst = P.slice().sort((a, b) => n(b.locked_mnt) - n(a.locked_mnt))[0];
  const vcls = idle.length ? 'crit' : n(d.n_reorder) ? 'good' : '';
  o('<div class="vd ' + vcls + '"><div><b>' + bn(locked) + '₮ бараанд түгжигдсэн</b>' + (idle.length ? ' · ' + idle.length + ' бараа уналт/хөдлөхгүй шатанд' : '') + (worst ? ' · хамгийн их нь <b>' + esc(worst.name) + '</b> (' + bn(worst.locked_mnt) + ')' : '') + '.</div><small>өртгөөр · агуулах + замд</small></div>');

  // ── 2 · KPI
  const kpi = (lab, val, sub, cls) => '<div class="k ' + (cls || '') + '"><div class="kl">' + lab + '</div><div class="kv">' + val + '</div><div class="ks">' + sub + '</div></div>';
  const lp = has(WC.locked_pct) ? n(WC.locked_pct) : null;
  o('<div class="kpi nck">'
    + kpi('Түгжигдсэн', bn(locked), 'эргэлтийн ' + (lp === null ? '—' : lp + '%') + ' · төлөвлөгөө 45%', lp !== null && lp > 55 ? 'crit' : '')
    + kpi('Эргэлтийн шал', has(WC.ratio) ? n(WC.ratio).toFixed(2) : '—', 'хөрөнгө ' + bn(WC.wc) + ' / шал ' + bn(WC.floor), has(WC.ratio) && n(WC.ratio) < 1 ? 'crit' : 'good')
    + kpi('Дахин татах', String(n(d.n_reorder)), 'хурд хэвээр, нөөц дутах бараа', n(d.n_reorder) ? 'good' : '')
    + kpi('Уналт · дэмжлэг', String(idle.length), 'зар асаах / дэмжлэгийн шат', idle.length ? 'warn' : '')
    + '</div>');

  // ── 3 · бараа бүр
  const order = { idle: 0, falling: 1, reorder: 2, arrived: 3, transit: 4, selling: 5, closed: 6 };
  P.slice().sort((a, b) => (order[a.stage] ?? 9) - (order[b.stage] ?? 9)).forEach((p) => {
    const si = stIdx(p.stage), col = lvC[p.level] || 'var(--ink2)';
    const dl = A(p.daily), mx = Math.max(1, ...dl.map((x) => n(x.n)));
    o('<section class="lc" aria-label="' + esc(p.name) + '"><div class="lch"><span class="lcn">' + esc(p.name) + '</span><span class="lcs" style="color:' + col + '">' + esc(p.stage_label) + '</span>'
      + '<span class="sb" style="margin-left:auto">' + (p.ads_on ? 'зар асаалттай' : 'зар унтраалттай') + ' · хүргэлт ' + Math.round(n(p.deliver_ratio) * 100) + '%</span></div>');
    o('<div class="lsteps">' + STAGES.map((s, i) => '<span class="' + (i === si ? 'on' : i < si ? 'past' : '') + '">' + s[1] + '</span>').join('') + '</div>');
    o('<div class="nxt">→ ' + esc(p.action) + '</div>');
    o('<div class="fx">'
      + '<div><i>Агуулахад</i><b>' + n(p.avail) + 'ш</b></div>'
      + '<div><i>Замд</i><b>' + n(p.incoming) + 'ш' + (p.eta ? ' · ' + day(p.eta) : '') + '</b></div>'
      + '<div><i>Зарагдах/өдөр</i><b>' + n(p.sold_day).toFixed(1) + '</b></div>'
      + '<div><i>Нөөц хүрэх</i><b>' + (has(p.cover_days) ? n(p.cover_days) + ' хоног' : '—') + '</b></div>'
      + '<div><i>14 хоногт</i><b>~' + n(p.f14) + 'ш' + (has(p.f14_lo) ? ' <span style="font-weight:400;font-size:11px;color:var(--mut)">' + n(p.f14_lo) + '–' + n(p.f14_hi) + '</span>' : '') + '</b></div>'
      + '<div><i>Түгжигдсэн</i><b>' + bn(p.locked_mnt) + '</b></div>'
      + '</div>');
    o('<div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap"><div style="flex:1;min-width:200px"><div class="sb" style="margin-bottom:4px">14 хоногийн хаягтай захиалга (оргил ' + mx + ')</div><div class="spk">'
      + dl.map((x) => '<i title="' + esc(x.d) + ': ' + n(x.n) + '" style="height:' + Math.max(3, Math.round(100 * n(x.n) / mx)) + '%"></i>').join('') + '</div></div>'
      + '<div class="sb">Үнэ ' + mnt(p.price) + ' · өртөг ' + mnt(p.unit_cost) + ' · <b>доод үнэ ' + mnt(p.floor_price) + '</b></div></div>');
    o('</section>');
  });

  // ── 4 · график: нөөц хэдэн хоног хүрэх
  const cv = P.filter((p) => has(p.cover_days));
  const cmax = Math.max(60, ...cv.map((p) => Math.min(200, n(p.cover_days))));
  o('<div class="g2"><div class="cd"><h3>Нөөц хэдэн хоног хүрэх</h3>');
  cv.forEach((p) => {
    const c = Math.min(200, n(p.cover_days)), colr = c > 45 ? 'var(--crit)' : c > 21 ? 'var(--warn)' : 'var(--good)';
    o('<div class="br"><span>' + esc(p.name) + '</span><span class="bt"><i style="width:' + Math.round(100 * c / cmax) + '%;background:' + colr + '"></i><u style="left:' + Math.round(100 * 14 / cmax) + '%"></u><u style="left:' + Math.round(100 * 45 / cmax) + '%"></u></span><b class="nm">' + n(p.cover_days) + 'х</b></div>');
  });
  o('<div class="sb">Зураас: 14 хоног (1-р татан авалтын хэмжээ) · 45 хоног (дэмжлэгийн шат эхэлнэ). 200-аас дээш тасалсан.</div></div>');

  // ── 5 · график: түгжигдсэн мөнгө бараа бүрээр
  const lmax = Math.max(1, ...P.map((p) => n(p.locked_mnt)));
  o('<div class="cd"><h3>Түгжигдсэн мөнгө</h3>');
  P.slice().sort((a, b) => n(b.locked_mnt) - n(a.locked_mnt)).forEach((p) => {
    o('<div class="br"><span>' + esc(p.name) + '</span><span class="bt"><i style="width:' + Math.round(100 * n(p.locked_mnt) / lmax) + '%;background:' + (lvC[p.level] || 'var(--f3)') + '"></i></span><b class="nm">' + bn(p.locked_mnt) + '</b></div>');
  });
  o('<div class="sb">Нэг бараанд эргэлтийн хөрөнгийн 35%-иас (' + bn(n(WC.wc) * 0.35) + ') илүүг суулгахгүй.</div></div></div>');

  // ── 6 · дүрэм, дэлгэрэнгүй
  o('<details><summary>Дүрэм ба хэрхэн тооцдог</summary><ol>' + A(d.rules).map((r) => '<li>' + esc(r) + '</li>').join('') + '</ol>'
    + '<p class="sb">Хурд = хаягтай захиалга × хүргэгдсэн хувь (restock_plan). «14 хоногт» = SF v1 таамаг (Fable, 12/11): зарын ₮ × гарц × хүргэлтийн хувь, хүрээ p10–p90, тухайн барааны зар өдөрт ойролцоогоор 50,000₮ гэж (зар унтраалттай бол). Back-test: амьд бараа 14 хоног алдаа 10–22%, 12–24ц тест 47%. Хэмжээ, размерын задаргаа, PO-ийн жагсаалт хуучин <a href="/board/?view=ops' + tq + '"><b>Нөөц · PO</b></a> хуудсанд.</p></details>');

  o('</div></div></body></html>');
  return out.join('');
}
