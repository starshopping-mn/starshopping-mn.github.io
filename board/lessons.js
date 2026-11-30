/* Самбар · ЗАРЫН ТУРШЛАГА (блок MQ, 2026-11-30 — эзэн: «AD явуулж сургаж байгаа зүйлийг туршлага гэдэг зүйл бидэнд хэрэгтэй»)
   Өгөгдөл: ?view=lessons → ad_lessons(p) (funnel_by_ad 90 хоног + ad_concept + ad_lesson + product_econ). Зөвхөн УНШИНА, n8n нэмэхгүй.
   Бүтэц: 1 мөр дүгнэлт → 4 KPI → 3 график (хэлбэр бүр · хаалганы гэрэл · хантааз) → туршлагын карт → дэлгэрэнгүй (нээгддэг). */
function renderLessons(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const A = (v) => (Array.isArray(v) ? v : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ub = (iso) => (iso ? new Date(new Date(iso).getTime() + 8 * 3600000).toISOString() : '');
  const md = (s) => (s ? String(s).slice(5, 10).replace('-', '/') : '—');
  const mdhm = (iso) => (iso ? md(ub(iso)) + ' ' + ub(iso).slice(11, 16) : '—');
  const num = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') : '—');
  const mnt = (v) => (has(v) ? num(v) + '₮' : '—');
  const mln = (v) => (has(v) ? (n(v) / 1e6).toFixed(2) + ' сая₮' : '—');
  const kk = (v) => (has(v) ? (n(v) >= 1000 ? Math.round(n(v) / 1000) + 'k' : num(v)) : '—');

  const out = [];
  const o = (s) => out.push(s);

  const CSS = '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.ls{display:flex;flex-direction:column;gap:14px}'
    + '.ls .hero{display:flex;gap:14px;align-items:center;flex-wrap:wrap;background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--good);border-radius:14px;padding:16px 18px}'
    + '.ls .hero .ic{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:var(--good-a);color:var(--good);font-size:19px;font-weight:800;flex:none}'
    + '.ls .hero .tx{flex:1 1 320px;min-width:0}.ls .hero .t1{font-size:17px;font-weight:700;line-height:1.35}.ls .hero .t2{font-size:12.5px;color:var(--ink2);margin-top:3px;line-height:1.5}'
    + '.ls .hero .win{font-size:11px;color:var(--mut);text-align:right;line-height:1.5}'
    + '.ls .krow{margin:0}'
    + '.ls .g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}@media(max-width:980px){.ls .g2{grid-template-columns:minmax(0,1fr)}}'
    + '.ls .cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:15px 16px 12px;min-width:0;display:flex;flex-direction:column;gap:8px}'
    + '.ls .ch{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.ls .ch b{font-size:13.5px;font-weight:700}.ls .ch span{font-size:11.5px;color:var(--mut)}'
    + '.ls .lgd{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:11px;color:var(--mut)}.ls .lgd i{display:inline-block;width:10px;height:10px;border-radius:3px;vertical-align:-1px;margin-right:5px}'
    + '.ls .cb{display:flex;flex-direction:column;gap:7px;margin-top:2px}'
    + '.ls .cr{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr) 128px;gap:10px;align-items:center;font-size:12.5px}'
    + '.ls .cr .nm1{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink);font-weight:600}.ls .cr .nm1 small{display:block;font-weight:400;font-size:10.5px;color:var(--mut)}'
    + '.ls .tr{height:10px;background:var(--s2);border-radius:999px;overflow:hidden;display:flex}.ls .tr i{display:block;height:100%;border-radius:999px}'
    + '.ls .cr em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums;color:var(--ink);font-weight:650}.ls .cr em small{display:block;font-weight:400;font-size:10.5px;color:var(--mut)}'
    + '.ls .pr2{display:grid;grid-template-columns:minmax(0,118px) minmax(0,1fr) 104px;gap:10px;align-items:center;font-size:12px}'
    + '.ls .pr2 .nm1{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink2)}.ls .pr2 .nm1 b{color:var(--ink)}'
    + '.ls .pb{display:flex;flex-direction:column;gap:3px}.ls .pb i{display:block;height:7px;border-radius:99px}'
    + '.ls .pr2 em{font-style:normal;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--ink)}'
    + '.ls .st{display:inline-block;font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:99px;margin-left:4px;vertical-align:1px}.ls .st.on{background:var(--good-a);color:var(--good)}.ls .st.off{background:var(--s2);color:var(--mut)}'
    + '.ls .lsn{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}@media(max-width:1100px){.ls .lsn{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:640px){.ls .lsn{grid-template-columns:minmax(0,1fr)}}'
    + '.ls .le{background:var(--bg);border:1px solid var(--ln);border-radius:12px;padding:11px 13px;display:flex;flex-direction:column;gap:5px;min-width:0}'
    + '.ls .le b{font-size:13px;line-height:1.35}.ls .le b i{font-style:normal;color:var(--gold);margin-right:6px;font-variant-numeric:tabular-nums}.ls .le p{margin:0;font-size:12px;color:var(--ink2);line-height:1.5}.ls .le small{font-size:11px;color:var(--mut);line-height:1.45;border-top:1px solid var(--ln3);padding-top:5px}'
    + '.ls details.more{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:12px 16px}.ls details.more>summary{cursor:pointer;font-weight:650;font-size:13px;color:var(--ink2)}.ls details.more[open]>summary{margin-bottom:10px}'
    + '.ls .sc{border-radius:10px;margin-top:8px}.ls .sc td.r,.ls .sc th.r{text-align:right}.ls .note{font-size:11.5px;color:var(--mut);line-height:1.5;margin:6px 0 0}.ls h3{font-size:12.5px;margin:14px 0 2px;color:var(--ink2)}'
    + '@media(max-width:560px){.ls .cr{grid-template-columns:minmax(0,104px) minmax(0,1fr) 86px;gap:8px}.ls .pr2{grid-template-columns:minmax(0,84px) minmax(0,1fr) 92px;gap:8px}}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Туршлага</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Зарын туршлага</div><div class="bs">ямар бичлэг зардаг, юу мөнгө үрдэг · ' + esc(mdhm(d.generated_at)) + ' УБ</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('lessons', themeQ) : '');

  if (!d.ok) {
    o('<div class="al crit"><span class="tag">алдаа</span><span>Туршлагын өгөгдөл ирсэнгүй (ad_lessons).</span></div></div></body></html>');
    return out.join('');
  }

  const K = d.kpi || {};
  const CN = A(d.concepts).filter((c) => n(c.a) > 0);
  const CN0 = A(d.concepts).filter((c) => n(c.a) === 0);
  const P = A(d.products);
  const live = P.filter((p) => p.mode === 'live');
  const tests = P.filter((p) => p.mode !== 'live');
  const best = CN.filter((c) => n(c.a) >= 5).sort((a, b) => n(a.cpa) - n(b.cpa))[0] || CN[0];
  const worst = CN.filter((c) => n(c.a) >= 2).sort((a, b) => n(b.cpa) - n(a.cpa))[0];
  const ratio = best && worst && n(best.cpa) > 0 ? n(worst.cpa) / n(best.cpa) : null;
  const lbl = (code) => String(code || '').replace(/^mashiny-haalganii-gerel-/, 'хаалга ').replace(/^hantaaz-/, 'хантааз ');

  o('<div class="ls">');

  // ── 1 · ДҮГНЭЛТ
  o('<section class="hero"><div class="ic">★</div><div class="tx">');
  if (best) o('<div class="t1">Хамгийн сайн хэлбэр: «' + esc(best.concept) + '» — ' + esc(mnt(best.cpa)) + ' / төлсөн худалдан авагч</div>'
    + '<div class="t2">' + esc(num(best.a)) + ' худалдан авагч, ' + esc(num(best.n_ads)) + ' бичлэг (' + esc(A(best.codes).map(lbl).join(', ')) + ')'
    + (worst ? ' · хамгийн муу «' + esc(worst.concept) + '» ' + esc(mnt(worst.cpa)) + (ratio ? ' — <b>' + ratio.toFixed(1) + '× үнэтэй</b>' : '') : '') + '.</div>');
  else o('<div class="t1">Хангалттай өгөгдөл алга</div>');
  o('</div><div class="win">сүүлийн ' + esc(num(d.days)) + ' хоног<br>зөвхөн зарагдаж буй бараа</div></section>');

  // ── 2 · KPI
  o('<div class="krow krow4">'
    + '<div class="k"><div class="kl">Зарын зардал</div><div class="kv">' + esc(mln(K.ads)) + '</div><div class="ks">' + esc(md(d.econ_from)) + '-аас хойш, бүх бараа</div></div>'
    + '<div class="k good"><div class="kl">Зар хассаны дараах ашиг</div><div class="kv">' + esc(mln(K.contrib)) + '</div><div class="ks">зарагдсан бараа · ' + (n(K.ads) > 0 ? '<b>' + (n(K.contrib) / n(K.ads)).toFixed(1) + '×</b> зарын зардал' : '') + '</div></div>'
    + '<div class="k ' + (n(K.waste) > 0 ? 'warn' : '') + '"><div class="kl">Туршилтад үрсэн</div><div class="kv">' + esc(mnt(K.waste)) + '</div><div class="ks">' + esc(num(K.waste_n)) + ' бараа · 0 борлуулалт</div></div>'
    + '<div class="k ' + (n(K.refusal_loss) > 0 ? 'crit' : '') + '"><div class="kl">Буцаалтын алдагдал</div><div class="kv">' + esc(mnt(K.refusal_loss)) + '</div><div class="ks">хаалган дээр татгалзсан (зар + хөлс)</div></div>'
    + '</div>');

  // ── 3 · ГРАФИК 1: хэлбэр бүр (₮ / A)
  {
    const mx = Math.max(1, ...CN.map((c) => n(c.cpa)));
    const med = best ? n(best.cpa) : 0;
    const col = (c) => (n(c.cpa) <= med * 1.25 ? 'var(--good)' : n(c.cpa) <= med * 2 ? 'var(--warn)' : 'var(--crit)');
    let s = '<div class="cb">';
    CN.forEach((c) => {
      s += '<div class="cr"><div class="nm1">' + esc(c.concept) + '<small>' + esc(num(c.n_ads)) + ' бичлэг · ' + esc(kk(c.spend)) + '₮</small></div>'
        + '<div class="tr"><i style="width:' + Math.max(3, Math.round(100 * n(c.cpa) / mx)) + '%;background:' + col(c) + '"></i></div>'
        + '<em>' + esc(mnt(c.cpa)) + '<small>' + esc(num(c.a)) + ' худалдан авагч</small></em></div>';
    });
    s += '</div>';
    if (CN0.length) s += '<div class="note">Нэг ч худалдан авагч авчраагүй: ' + CN0.map((c) => '«' + esc(c.concept) + '» ' + esc(kk(c.spend)) + '₮').join(' · ') + '.</div>';
    o('<section class="cd" aria-label="Хэлбэр бүр"><div class="ch"><b>Бичлэгийн хэлбэр — 1 худалдан авагчид ногдох зардал</b><span>богино = сайн</span></div>' + s
      + '<div class="lgd"><span><i style="background:var(--good)"></i>хамгийн сайнтай ойролцоо</span><span><i style="background:var(--warn)"></i>2 дахин хүртэл үнэтэй</span><span><i style="background:var(--crit)"></i>2 дахинаас үнэтэй</span></div></section>');
  }

  // ── 4 · ГРАФИК 2–3: бараа бүрт Meta-гийн мөнгө vs худалдан авагч
  o('<div class="g2">');
  live.slice(0, 2).forEach((p) => {
    const ads = A(p.ads).filter((a) => n(a.spend) > 0).slice(0, 7);
    const mx = Math.max(0.01, ...ads.map((a) => Math.max(n(a.spend_share), n(a.a_share))));
    let s = '<div class="cb">';
    ads.forEach((a) => {
      const over = n(a.spend_share) > n(a.a_share) * 1.3 && n(a.spend_share) >= 0.1;
      s += '<div class="pr2"><div class="nm1"><b>' + esc(a.short) + '</b> ' + esc(a.note || a.angle || '') + '</div>'
        + '<div class="pb"><i style="width:' + Math.max(2, Math.round(100 * n(a.spend_share) / mx)) + '%;background:var(--ln2)"></i>'
        + '<i style="width:' + Math.max(n(a.a_share) > 0 ? 2 : 0, Math.round(100 * n(a.a_share) / mx)) + '%;background:' + (over ? 'var(--crit)' : 'var(--good)') + '"></i></div>'
        + '<em>' + esc(has(a.cpa) ? kk(a.cpa) + '₮' : '0 A') + '<span class="st ' + (a.active ? 'on' : 'off') + '">' + (a.active ? 'асаалт' : 'зогс') + '</span></em></div>';
    });
    s += '</div>';
    const name = /хантааз/i.test(p.name || '') ? 'Хантааз' : /хаалга/i.test(p.name || '') ? 'Хаалганы гэрэл' : p.name;
    o('<section class="cd" aria-label="' + esc(name) + '"><div class="ch"><b>' + esc(name) + ' — мөнгө хаашаа, худалдан авагч хаанаас</b><span>' + esc(mnt(p.cpa)) + ' / A</span></div>' + s
      + '<div class="lgd"><span><i style="background:var(--ln2)"></i>Meta-гийн зардлын хувь</span><span><i style="background:var(--good)"></i>худалдан авагчийн хувь</span><span><i style="background:var(--crit)"></i>мөнгө их, худалдан авагч бага</span></div></section>');
  });
  o('</div>');

  // ── 5 · ТУРШЛАГА (карт)
  const LS = A(d.lessons);
  if (LS.length) {
    o('<section class="cd" aria-label="Туршлага"><div class="ch"><b>Батлагдсан туршлага</b><span>' + LS.length + ' дүрэм · шинэ бичлэг, тест бүрт мөрдөнө</span></div><div class="lsn">');
    LS.forEach((l, i) => o('<div class="le"><b><i>' + (i + 1) + '</i>' + esc(l.title) + '</b><p>' + esc(l.body) + '</p>' + (l.evidence ? '<small>Нотолгоо: ' + esc(l.evidence) + '</small>' : '') + '</div>'));
    o('</div></section>');
  }

  // ── 6 · ДЭЛГЭРЭНГҮЙ
  o('<details class="more"><summary>Дэлгэрэнгүй — бичлэг бүр, туршилтын бараа</summary>');
  P.forEach((p) => {
    o('<h3>' + esc(p.name) + (p.mode !== 'live' ? ' · <span style="color:var(--mut)">' + esc(p.mode) + '</span>' : '') + ' — ' + esc(mnt(p.spend)) + ', ' + esc(num(p.a)) + ' A</h3>');
    o('<div class="sc"><table><thead><tr><th>Бичлэг</th><th>Хэлбэр</th><th>Төлөв</th><th class="r">Зардал</th><th class="r">Захиалга</th><th class="r">A</th><th class="r">B</th><th class="r">C</th><th class="r">₮ / A</th><th class="r">CTR</th></tr></thead><tbody>');
    A(p.ads).forEach((a) => o('<tr><td><b>' + esc(a.short) + '</b> ' + esc(a.angle || '') + '</td><td>' + esc(a.concept) + '</td><td>' + (a.active ? '<span class="st on">асаалт</span>' : '<span class="st off">зогс</span>') + '</td>'
      + '<td class="r nm">' + esc(num(a.spend)) + '</td><td class="r nm">' + esc(num(a.orders)) + '</td><td class="r nm"><b>' + esc(num(a.a)) + '</b></td><td class="r nm">' + esc(num(a.b)) + '</td><td class="r nm">' + esc(num(a.c)) + '</td>'
      + '<td class="r nm"><b>' + esc(mnt(a.cpa)) + '</b></td><td class="r nm">' + (has(a.ctr) ? n(a.ctr).toFixed(2) + '%' : '—') + '</td></tr>'));
    o('</tbody></table></div>');
  });
  o('<p class="note">A = мөнгөө төлсөн худалдан авагч, B = хаалган дээр татгалзсан, C = хаяггүй цуцлагдсан. Тоо нь зарын ?ref= холбоосоор орсон захиалга — чатаар ref-гүй орсон захиалга (≈⅓) зар тус бүрд хуваагдаагүй тул бодит үр дүн эндээс арай сайн. Хэлбэрийн ангилал: ad_concept хүснэгт; туршлага: ad_lesson хүснэгт (Claude шинэ сургамж бүрийг нэмнэ).</p>');
  o('</details>');

  o('</div><footer><span>ad_lessons</span><span>' + esc(num(d.days)) + ' хоног</span><span>зөвхөн уншина</span></footer></div></body></html>');
  return out.join('');
}
