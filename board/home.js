/* ШИНЭ НҮҮР (блок GX, 2026-12-16) — шилэн самбарын «Нүүр». Хуучин 3D нүүр → ?view=board («Систем зураг»), юу ч хасаагүй.
   Өгөгдөл: board + orders2, money_m, output, outlook, nx, needs, ai (бүгд өмнөх функцүүд; SQL өөрчлөөгүй).
   NX7 (2026-12-17): «Энэ 7 хоногт нийлэх» = nx_settle().due (хаагдсан үе) → expect (борлуулалт − хөлс − буцаалт); Систем зураг, Мөнгө хуудастай нэг тоо. Өмнө дөнгөж эхэлсэн үеийг харуулдаг байв.
   SD1 (2026-12-27): 2+ долоо хоногийн тооцоо зэрэг ороогүй үед хуучных нь л харагддаг байсан → үлдсэн хаагдсан үе бүр + нийт дүн (тайлан ирсэн бол тайлангийн дүнгээр).
   Дүрэм: тоо бүр бодит. Өдрийн борлуулалт = orders2-ийн сүүлийн 400 захиалгаас (цуцлагдсан, хаяггүй сонирхол ОРОХГҮЙ); хамгийн эхний өдөр дутуу тул хасна. */
(function () {
  var A = function (v) { return Array.isArray(v) ? v : []; }, n = function (v) { return Number(v) || 0; };
  var G = function () { return window.ssGlass; }, esc = function (s) { return G().esc(s); }, ico = function (a, b) { return G().ico(a, b); };
  function ub(s) { return new Date(new Date(s).getTime() + 8 * 3600000); }
  function iso(t) { return t.toISOString().slice(0, 10); }
  function md(s) { return n(s.slice(5, 7)) + '/' + n(s.slice(8, 10)); }
  function com(v) { return Math.round(n(v)).toLocaleString('en-US'); }
  function mm(v) { v = n(v); var a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2) + '<small>сая₮</small>' : a >= 1e4 ? Math.round(v / 1000) + '<small>мянга₮</small>' : com(v) + '<small>₮</small>'; }
  function ago(s) { var h = (Date.now() - new Date(s).getTime()) / 36e5; return h < 1 ? Math.max(1, Math.round(h * 60)) + ' мин' : h < 24 ? Math.round(h) + ' цаг' : Math.round(h / 24) + ' өдөр'; }
  function short(s) { return String(s || '').split(/ · | \(/)[0]; }
  function hue(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function av(s) { return '<span class="gxav" style="--h:' + hue(s) + '">' + esc((String(s || '?').trim()[0] || '?').toUpperCase()) + '</span>'; }
  function delta(a, b, t) { if (!(b > 0)) return ''; var p = Math.round((a - b) / b * 100); return '<span class="gxd1' + (p < 0 ? ' dn' : p === 0 ? ' nt' : '') + '" title="' + esc(t || '') + '">' + (p < 0 ? '↘ ' : p > 0 ? '↗ ' : '') + Math.abs(p) + '%</span>'; }
  function spark(v, color) {
    if (v.length < 2) return ''; var mx = Math.max.apply(0, v) || 1, W = 200, H = 34, p = v.map(function (y, i) { return [i / (v.length - 1) * W, H - 2 - y / mx * (H - 5)]; });
    var l = line(p), id = 'gs' + Math.random().toString(36).slice(2, 8);
    return '<svg class="gxspk" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".38"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs><path d="' + l + 'L' + W + ' ' + H + 'L0 ' + H + 'Z" fill="url(#' + id + ')"/><path d="' + l + '" fill="none" stroke="' + color + '" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>';
  }
  function line(p) {   /* зөөлөн муруй, цэгээс давж хэлбийхгүй (monotone) */
    var s = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1), k = p.length, m = [], i; if (k < 2) return s;
    var d = []; for (i = 0; i < k - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
    for (i = 0; i < k; i++) m.push(i === 0 ? d[0] : i === k - 1 ? d[k - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    for (i = 0; i < k - 1; i++) { var h = (p[i + 1][0] - p[i][0]) / 3; s += 'C' + (p[i][0] + h).toFixed(1) + ' ' + (p[i][1] + m[i] * h).toFixed(1) + ' ' + (p[i + 1][0] - h).toFixed(1) + ' ' + (p[i + 1][1] - m[i + 1] * h).toFixed(1) + ' ' + p[i + 1][0].toFixed(1) + ' ' + p[i + 1][1].toFixed(1); }
    return s;
  }
  function days(orders) {
    var by = {}, today = iso(ub(Date.now())), min = today, out = [];
    A(orders).forEach(function (o) { if (!o.placed_at || o.is_test) return; var k = iso(ub(o.placed_at)); if (k < min) min = k; var x = by[k] || (by[k] = { n: 0, v: 0 }); if (o.stage !== 'cancelled' && o.stage !== 'lead') { x.n++; x.v += n(o.amount_mnt); } });
    var t = new Date(min + 'T00:00:00Z'); if (A(orders).length >= 400) t = new Date(t.getTime() + 864e5);
    for (; iso(t) <= today; t = new Date(t.getTime() + 864e5)) { var k = iso(t), x = by[k] || { n: 0, v: 0 }; out.push({ d: k, n: x.n, v: x.v }); }
    return out;
  }
  function thumb(p, name) { var u = p && A(p.images)[0]; return '<span class="gxth">' + (u ? '<img loading="lazy" alt="" src="' + esc(u.replace(/-1200\.webp$/, '-400.webp')) + '" onerror="this.onerror=null;this.src=\'' + esc(u) + '\'">' : esc(String(name || '?')[0])) + '</span>'; }
  function page(title, inner, css) {
    return '<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>' + title + ' · Starshopping</title><style>' + (css || '') + '</style></head><body><div data-gx-bare>' + inner + '</div></body></html>';
  }
  window.ssGx = { A: A, n: n, ub: ub, iso: iso, md: md, com: com, mm: mm, ago: ago, short: short, av: av, page: page };

  function cut(t) { return G().cut(t); }
  window.renderHome = function (d) {
    var O2 = d.orders2 || {}, C = O2.counts || {}, M = d.money_m || {}, NO = (d.nx && d.nx.open) || null, ND = (d.nx && d.nx.due) || null, NX = ND || NO, DR = d.delivery_real || {}, P = d.pulse || {};
    var D = days(O2.orders), h = [], P_ = function (s) { h.push(s); };
    var sum = function (a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); };
    var full = D.slice(0, -1), l7 = full.slice(-7), p7 = full.slice(-14, -7);
    var ni = {}; A(d.products).forEach(function (p) { ni[p.slug] = p; });
    P_('<div class="gxgrid">');
    /* --- 4 үзүүлэлт --- */
    var rv = M.revenue || {}, net = M.net || {};
    P_('<section class="gxp c3 gxk"><div class="gxc">' + ico('money') + 'Энэ сарын орлого' + '</div><div class="gxn">' + mm(rv.paid) + '</div><div class="gxsu">' + com(rv.paid_n) + ' захиалгын мөнгө орсон' + (M.from ? ' · ' + md(String(M.from)) + '-ээс' : '') + '<br>замд яваа ' + G().money(O2.courier && O2.courier.on_road && O2.courier.on_road.gross) + '</div>' + spark(A(d.nx && d.nx.weeks).filter(function (w) { return w.state === 'settled' && n(w.n); }).map(function (w) { return n(w.paid_net); }).reverse(), 'var(--gxa2)') + '</section>');
    var ex = function (w) { return w.expect != null ? n(w.expect) : n(w.open_net) - n(w.ret_cost); }, amt = function (w) { return w.stmt_net != null ? n(w.stmt_net) : ex(w); }, DW = A(d.nx && d.nx.weeks).filter(function (w) { return w.state === 'due'; }).sort(function (a, b) { return String(a.from) < String(b.from) ? -1 : 1; }) /* SD1 */, late = ND && d.nx.today ? Math.round((new Date(d.nx.today) - new Date(ND.pay_day)) / 864e5) : 0;
    P_('<section class="gxp c3 gxk" id="gxnx"><div class="gxc">' + ico('truck') + '7 хоногт нийлэх' + (NX && NX.pay_day ? '<span class="gxd1 ' + (late > 0 ? 'dn">' + late + ' хоног хэтэрсэн' : 'nt">' + md(NX.pay_day) + '-нд') + '</span>' : '') + '</div><div class="gxn">' + (NX ? mm(ex(NX)) : '—') + '</div>' + (NX
      ? '<div class="gxsu">Nexpress · ' + md(NX.from) + '–' + md(NX.to) + ' · ' + com(NX.open_n) + ' хүргэлт' + (ND ? '' : ' · үргэлжилж байна') + '</div><div class="gxsu">' + com(NX.open_cod) + ' − хөлс ' + com(NX.open_fee) + (n(NX.ret_cost) ? ' − буцаалт ' + com(NX.ret_cost) : '') + ' = <b style="color:var(--ink)">' + com(ex(NX)) + '₮</b></div>'
        + (NX.stmt_net != null ? '<div class="gxsu">Nexpress-ийн тайлан ' + com(NX.stmt_net) + '₮' + (n(NX.stmt_net) === ex(NX) ? ' · таарсан' : ' · зөрүү ' + com(n(NX.stmt_net) - ex(NX)) + '₮') + '</div>' : '')
        + (DW.length > 1 ? DW.slice(1).map(function (w) { return '<div class="gxsu">' + md(w.from) + '–' + md(w.to) + ' мөн ороогүй: <b style="color:var(--ink)">' + com(amt(w)) + '₮</b></div>'; }).join('') + '<div class="gxsu">Нийт орох ёстой <b style="color:var(--ink)">' + com(sum(DW, amt)) + '₮</b></div>' : '') /* SD1 */
        + (ND && NO ? '<div class="gxsu">' + md(NO.from) + '–' + md(NO.to) + ' явж байна: ' + com(ex(NO)) + '₮ · ' + md(NO.pay_day) + '-нд</div>' : '')
      : '<div class="gxsu">өгөгдөл ирсэнгүй</div>') + '</section>');
    var pc = n(DR.pct), R = 38, L = 2 * Math.PI * R;
    P_('<section class="gxp c3 gxk"><div class="gxc">' + ico('check') + 'Хүргэлтийн хувь</div><div class="gxring"><svg viewBox="0 0 92 92" role="img" aria-label="' + pc + '%"><circle cx="46" cy="46" r="' + R + '" fill="none" stroke="rgba(255,246,236,.14)" stroke-width="9"/><circle cx="46" cy="46" r="' + R + '" fill="none" stroke="var(--gxa)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (L * pc / 100).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 46 46)"/><text x="46" y="52.500" text-anchor="middle" fill="var(--ink)" style="font:700 19px Manrope,system-ui">' + pc + '%</text></svg><p>Дууссан <b>' + com(DR.closed) + '</b> захиалгын <b>' + com(DR.delivered) + '</b> нь хүнд очсон</p></div></section>');
    P_('<section class="gxp c3 gxk"><div class="gxc">' + ico('bag') + 'Захиалга · 7 хоног' + delta(sum(l7, function (x) { return x.n; }), sum(p7, function (x) { return x.n; }), 'өмнөх 7 хоногтой харьцуулахад') + '</div><div class="gxn">' + sum(l7, function (x) { return x.n; }) + '<small>ш</small></div><div class="gxsu">цуцалсан, хаяггүйг хассан · өнөөдөр ' + com((D[D.length - 1] || {}).n) + '</div>' + spark(full.slice(-14).map(function (x) { return x.n; }), 'var(--good)') + '</section>');
    /* --- борлуулалтын зураг --- */
    P_('<section class="gxp c8 gxrev"><div class="gxc"><h2>Борлуулалт</h2><div class="gxseg perseg" style="margin-left:auto" id="gxseg"><button type="button" data-n="7">7 хоног</button><button type="button" data-n="14" class="on">14 хоног</button><button type="button" data-n="0">Бүгд</button></div></div><div class="top"><div class="gxn" id="gxrv"></div><span id="gxrd"></span><div class="gxlg"><span><i></i>Өдрийн дүн</span><span><i></i>7 өдрийн дундаж</span></div></div><div class="gxch" id="gxch"></div></section>');
    /* --- залгах ширээ --- */
    var TC = A(d.to_call).map(function (x) { return { id: x.order_id, p: x.phone, c: x.customer, g: short(x.product), v: x.variant, m: n(x.total_mnt), h: n(x.hours_since), t: x.note, s: x.state }; });
    P_('<div class="gxcol"><section class="gxp" id="gxcall" style="flex:1">' + (TC.length ? '' : '<div class="gxc"><h2>Залгах</h2></div><div class="gxempty">Залгах хүн алга. Сайн байна.</div>') + '</section>');
    P_('</div>');
    /* --- бараа --- */
    P_('<section class="gxp c6"><div class="gxc"><h2>Бараа · 7 хоног</h2><a class="r" href="/board/?view=nooc">Нөөц харах</a></div><div class="gxl">');
    var bs = {}, w7 = {}; l7.forEach(function (x) { w7[x.d] = 'last7'; }); p7.forEach(function (x) { w7[x.d] = 'prev7'; });   /* NX7: дээрх «Захиалга · 7 хоног»-той нэг тоолол (outlook нь цуцалсныг оруулдаг) */
    A(O2.orders).forEach(function (o) { var k = !o.is_test && o.placed_at && o.stage !== 'cancelled' && o.stage !== 'lead' && w7[iso(ub(o.placed_at))]; if (k && o.slug) { var z = bs[o.slug] || (bs[o.slug] = { slug: o.slug, name: o.product, last7: 0, prev7: 0, status: 'ads_off' }); z[k]++; } });
    A(d.outlook && d.outlook.products).forEach(function (p) { var z = bs[p.slug] || { last7: 0, prev7: 0 }; bs[p.slug] = Object.assign({}, p, { last7: z.last7, prev7: z.prev7 }); });
    var OP = Object.keys(bs).map(function (k) { return bs[k]; }).sort(function (a, b) { return b.last7 - a.last7 || b.prev7 - a.prev7; }), mx = Math.max.apply(0, OP.map(function (x) { return n(x.last7); }).concat([1]));
    OP.slice(0, 5).forEach(function (p) {
      var up = n(p.last7) - n(p.prev7), off = p.status === 'ads_off';
      P_('<a href="/board/?view=orders&amp;slug=' + encodeURIComponent(p.slug) + '">' + thumb(ni[p.slug], p.name) + '<span class="m"><b>' + esc(short(p.name)) + '</b><small><i class="gxdot" style="--c:' + (off ? 'var(--mut)' : 'var(--good)') + ';margin-right:6px"></i>' + (off ? 'зар унтраалттай' : 'зар ажиллаж байна' + (p.forecast7 ? ' · дараагийн 7 хоног ≈' + Math.round(p.forecast7) : '')) + '</small><span class="gxbar" style="margin-top:6px"><i style="width:' + Math.max(1.5, n(p.last7) / mx * 100) + '%"></i></span></span><span class="v">' + n(p.last7) + ' ш<small>' + (up > 0 ? '+' + up : up < 0 ? '−' + -up : '±0') + ' өмнөхөөс</small></span></a>');
    });
    if (!OP.length) P_('<div class="gxempty">Өгөгдөл ирсэнгүй</div>');
    P_('</div></section>');
    /* --- өнөөдөр --- */
    var TK = []; A(d.needs && d.needs.items).forEach(function (x) { TK.push({ p: n(x.pri) || 3, b: x.title, s: x.action, h: (x.page && x.page.url) || x.href, l: x.cta || 'Нээх' }); });
    A(d.next).forEach(function (x) { var f = x.action && x.action !== 'board' && !x.href; var c = cut(x.text); TK.push({ p: n(x.p) || 3, b: c[0] || x.label || 'Хийх', s: c[1], h: x.href || (x.action === 'order' ? '/board/?view=new' : f ? G().form + x.action : ''), l: 'Нээх', x: !!f && x.action !== 'order' }); });
    TK.sort(function (a, b) { return a.p - b.p; });
    P_('<section class="gxp c6" id="gxtasks"><div class="gxc"><h2>Өнөөдөр</h2><span class="r" id="gxtc"></span></div><div class="gxl" id="gxtl"></div><form class="gxadd" id="gxta"><input maxlength="120" placeholder="Өөрийн ажлаа нэмэх…" aria-label="Ажил нэмэх"><button aria-label="Нэмэх">' + ico('plus') + '</button></form></section>');
    /* --- AI лимит (ai.js) --- */
    if (typeof window.ssAiCard === 'function' && d.ai) P_(window.ssAiCard(d.ai));
    /* --- үйл явдал / шилдэг зар / шат --- */
    var EV = []; A(O2.orders).forEach(function (o) {
      if (o.is_test) return;
      [['placed_at', o.stage === 'lead' ? 'Сонирхол' : 'Захиалга', 'var(--gxa)'], ['shipped_at', 'Замд гарсан', 'var(--f3)'], ['delivered_at', 'Хүргэгдсэн', 'var(--good)'], ['cancelled_at', 'Цуцалсан', 'var(--crit)']].forEach(function (k) { if (o[k[0]]) EV.push({ t: o[k[0]], k: k[1], c: k[2], o: o }); });
    });
    EV.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    P_('<section class="gxp c4"><div class="gxc"><h2>Яг одоо</h2><a class="r" href="/board/?view=orders">Бүх захиалга</a></div><div class="gxl">');
    EV.slice(0, 6).forEach(function (e) { P_('<div><i class="gxdot" style="--c:' + e.c + '"></i><span class="m"><b>' + e.k + ' · ' + esc(short(e.o.product)) + '</b><small>' + esc([e.o.customer, e.o.district || ''].filter(Boolean).join(' · ') || e.o.variant || '') + '</small></span><span class="v" style="font-weight:600;color:var(--mut);font-size:12px">' + ago(e.t) + '</span></div>'); });
    if (!EV.length) P_('<div class="gxempty">Үйл явдал алга</div>');
    P_('</div></section>');
    var CR = A(d.creatives).filter(function (c) { return n(c.net_mnt) > 0; }).sort(function (a, b) { return n(b.net_mnt) - n(a.net_mnt); }).slice(0, 6), cm = CR.length ? n(CR[0].net_mnt) : 1;
    P_('<section class="gxp c4"><div class="gxc"><h2>Шилдэг зар · 30 хоног</h2><a class="r" href="/board/?view=lessons">Туршлага</a></div><div style="margin-top:8px">');
    CR.forEach(function (c, i) { P_('<div class="gxrk"><b>' + (i + 1) + '. ' + esc(c.creative_id) + ' <small>' + esc(short(c.product)) + '</small></b><span>' + G().money(c.net_mnt) + '</span><div class="gxbar"><i style="width:' + (n(c.net_mnt) / cm * 100).toFixed(1) + '%"></i></div></div>'); });
    if (!CR.length) P_('<div class="gxempty">Ашигтай зар бүртгэгдээгүй байна</div>');
    P_('</div></section>');
    var ST = [['Сонирхол', C.lead, 'rgba(255,246,236,.34)', '&stage=lead'], ['Хаягтай', C.order, 'var(--warn)', '&stage=order'], ['Баталгаатай', C.confirmed, 'var(--f3)', '&stage=confirmed'], ['Мөнгө хүлээж буй', C.delivered, 'var(--good)', '&stage=delivered'], ['Мөнгө орсон', C.paid, 'var(--gxa)', '&stage=paid']], sm = Math.max.apply(0, ST.map(function (s) { return n(s[1]); }).concat([1]));
    P_('<section class="gxp c4"><div class="gxc"><h2>Захиалгын шат · 60 хоног</h2><a class="r" href="/board/?view=flow">Урсгал нээх</a></div><div class="gxst">');
    ST.forEach(function (s) { P_('<a href="/board/?view=orders' + s[3].replace('&', '&amp;') + '"><span>' + s[0] + '</span><i style="--c:' + s[2] + ';width:' + Math.max(2, n(s[1]) / sm * 100).toFixed(1) + '%"></i><b>' + com(s[1]) + '</b></a>'); });
    P_('</div><div class="gxsu" style="margin-top:auto;padding-top:10px">Цуцлагдсан ' + com(C.cancelled) + ' — зурагт ороогүй</div></section>');
    /* --- шинэ сонирхол / удахгүй --- */
    var LD = A(O2.callbacks).map(function (c) { return { t: c.at, a: c.product, b: ['залгуулах хүсэлт', c.car].filter(Boolean).join(' · '), p: c.phone, hot: 1 }; }).concat(A(O2.orders).filter(function (o) { return o.stage === 'lead'; }).map(function (o) { return { t: o.placed_at, a: o.product, b: [o.variant || 'хэмжээ сонгоогүй', G().money(o.amount_mnt)].join(' · '), p: o.phone, who: o.customer }; })).sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    P_('<section class="gxp c6"><div class="gxc"><h2>Шинэ сонирхол</h2><a class="r" href="/board/?view=orders&amp;stage=lead">Бүгд · ' + com(C.lead) + '</a></div><div class="gxl">');
    LD.slice(0, 5).forEach(function (x) { P_('<div>' + av(x.who || x.a) + '<span class="m"><b>' + esc(short(x.a)) + '</b><small>' + esc(x.b) + ' · ' + ago(x.t) + '</small></span>' + (x.p ? '<a class="gxchip" style="text-decoration:none" href="tel:' + esc(String(x.p).replace(/[^\d+]/g, '')) + '">' + ico('phone') + esc(x.p) + '</a>' : '') + '</div>'); });
    if (!LD.length) P_('<div class="gxempty">Шинэ сонирхол алга</div>');
    P_('</div></section>');
    var UP = []; [ND, NO].forEach(function (w) { if (w && w.pay_day && n(w.open_n)) UP.push({ d: w.pay_day, b: 'Nexpress мөнгө шилжүүлнэ', s: com(w.open_n) + ' хүргэлт · ' + com(ex(w)) + '₮' + (w === ND ? '' : ' (хуримтлагдаж байна)'), h: '/board/?view=orders&tab=dsp' }); });
    A(d.waiting_goods).forEach(function (w) { if (w.eta) UP.push({ d: w.eta, b: 'PO' + w.po_id + ' · ' + short(w.product), s: (n(w.late_days) > 0 ? w.late_days + ' хоног хоцорсон' : 'ирэх ёстой') + ' · ' + w.orders + ' захиалга хүлээж байна', h: '/board/?view=ops', w: n(w.late_days) > 0 }); });
    A(d.seasons && d.seasons.list).forEach(function (s) { UP.push({ d: s.event_date, b: s.name, s: s.days_left + ' хоног үлдсэн · ' + (s.band_label || ''), h: '/board/?view=research&tab=rank' }); });
    UP.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    P_('<section class="gxp c6"><div class="gxc"><h2>Удахгүй</h2></div><div class="gxl">');
    UP.slice(0, 5).forEach(function (u) { P_('<a href="' + esc(u.h) + '"><span class="gxday"><b>' + n(u.d.slice(8, 10)) + '</b><small>' + n(u.d.slice(5, 7)) + ' сар</small></span><span class="m"><b>' + esc(u.b) + '</b><small' + (u.w ? ' style="color:var(--warn)"' : '') + '>' + esc(u.s) + '</small></span>' + ico('go') + '</a>'); });
    if (!UP.length) P_('<div class="gxempty">Товлосон зүйл алга</div>');
    P_('</div></section></div>');
    P_('<script type="application/json" id="gxhd">' + JSON.stringify({ D: D, TC: TC, TK: TK.slice(0, 6) }).replace(/</g, '\\u003c') + '</scr' + 'ipt>');
    return page('Нүүр', h.join(''));
  };

  /* ---------- зурсны дараах хөдөлгөөн ---------- */
  var SEG = 14, CI = 0;
  window.ssHomeBoot = function () {
    if (window.ssFlowBoot) window.ssFlowBoot();
    if (window.ssAiBoot) window.ssAiBoot();
    var j = document.getElementById('gxhd'); if (!j) return; var X; try { X = JSON.parse(j.textContent); } catch (e) { return; }
    chart(X.D); calls(X.TC); tasks(X.TK);
  };
  function chart(D) {
    var box = document.getElementById('gxch'), seg = document.getElementById('gxseg'); if (!box || !seg) return;
    function draw() {
      seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.n === SEG); });
      var V = SEG ? D.slice(-SEG) : D, k = V.length, tot = V.reduce(function (s, x) { return s + x.v; }, 0), pv = SEG && D.length >= SEG * 2 - 0 ? D.slice(-SEG * 2, -SEG) : null;
      document.getElementById('gxrv').innerHTML = mm(tot);
      document.getElementById('gxrd').innerHTML = pv ? delta(tot, pv.reduce(function (s, x) { return s + x.v; }, 0), 'өмнөх ' + SEG + ' хоногтой харьцуулахад') : '';
      var W = box.clientWidth, H = box.clientHeight, l = 44, r = 8, t = 12, b = 26; if (W < 60 || k < 2) { if (k < 2) box.innerHTML = '<div class="gxempty">Өгөгдөл хүрэлцэхгүй</div>'; return; }
      var mx = Math.max.apply(0, V.map(function (x) { return x.v; })) || 1, st = [1e5, 2e5, 2.5e5, 5e5, 1e6, 2e6, 5e6, 1e7].filter(function (z) { return mx / z <= 4; })[0] || 2e7, top = Math.ceil(mx / st) * st;
      var x = function (i) { return l + i / (k - 1) * (W - l - r); }, y = function (v) { return H - b - v / top * (H - t - b); }, s = '', i;
      for (i = 0; i <= top + 1; i += st) s += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(i) + '" y2="' + y(i) + '" stroke="rgba(255,246,236,' + (i ? '.07' : '.16') + ')"/><text x="' + (l - 8) + '" y="' + (y(i) + 4) + '" text-anchor="end">' + (i >= 1e6 ? (i / 1e6).toFixed(1).replace('.0', '') + 'с' : i / 1000 + (i ? 'м' : '')) + '</text>';
      var ev = Math.max(1, Math.ceil(k / Math.max(2, Math.floor((W - l) / 62)))); for (i = k - 1; i >= 0; i -= ev) s += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="' + (i === k - 1 ? 'end' : i === 0 ? 'start' : 'middle') + '">' + md(V[i].d) + '</text>';
      var p = V.map(function (q, z) { return [x(z), y(q.v)]; }), o = D.length - k, av7 = V.map(function (q, z) { var a = D.slice(Math.max(0, o + z - 6), o + z + 1); return [x(z), y(a.reduce(function (m, e) { return m + e.v; }, 0) / a.length)]; });
      var ln = line(p), q0 = p.slice(0, -1), solid = k > 2 ? line(q0) : ln, tail = k > 2 ? 'M' + p[k - 2].join(' ') + 'L' + p[k - 1].join(' ') : '', ax = k > 2 ? p[k - 2][0] : p[k - 1][0];   /* сүүлийн цэг = өнөөдөр (өдөр дуусаагүй) → тасархай */
      box.innerHTML = '<svg role="img" aria-label="Өдрийн борлуулалт"><defs><linearGradient id="gxar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--gxa)" stop-opacity=".45"/><stop offset="1" stop-color="var(--gxa)" stop-opacity="0"/></linearGradient></defs>' + s + '<path d="' + solid + 'L' + ax + ' ' + (H - b) + 'L' + p[0][0] + ' ' + (H - b) + 'Z" fill="url(#gxar)"/><path d="' + line(av7) + '" fill="none" stroke="var(--ink2)" stroke-opacity=".75" stroke-width="1.8" stroke-dasharray="2 6" stroke-linecap="round"/><path d="' + solid + '" fill="none" stroke="var(--gxa2)" stroke-width="2.6" stroke-linecap="round"/><path d="' + tail + '" fill="none" stroke="var(--gxa2)" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/><circle cx="' + p[k - 1][0] + '" cy="' + p[k - 1][1] + '" r="3.5" fill="var(--gxa2)"/><g id="gxhv" opacity="0"><line y1="' + t + '" y2="' + (H - b) + '" stroke="rgba(255,246,236,.35)"/><circle r="5.500" fill="var(--gxa)" stroke="#fff" stroke-width="2"/></g></svg><div class="gxtip"></div>';
      var hv = box.querySelector('#gxhv'), tip = box.querySelector('.gxtip');
      box.onpointermove = function (e) {
        var q = e.clientX - box.getBoundingClientRect().left, z = Math.max(0, Math.min(k - 1, Math.round((q - l) / (W - l - r) * (k - 1))));
        hv.setAttribute('opacity', 1); hv.children[0].setAttribute('x1', p[z][0]); hv.children[0].setAttribute('x2', p[z][0]); hv.children[1].setAttribute('cx', p[z][0]); hv.children[1].setAttribute('cy', p[z][1]);
        tip.innerHTML = '<b>' + com(V[z].v) + '₮</b>' + md(V[z].d) + ' · ' + V[z].n + ' захиалга' + (z === k - 1 ? ' · өнөөдөр' : ''); tip.style.opacity = 1; tip.style.left = Math.max(74, Math.min(W - 74, p[z][0])) + 'px'; tip.style.top = Math.max(58, p[z][1]) + 'px';
      };
      box.onpointerleave = function () { hv.setAttribute('opacity', 0); tip.style.opacity = 0; };
    }
    seg.onclick = function (e) { var b = e.target.closest('button'); if (b) { SEG = +b.dataset.n; draw(); } };
    draw(); if (window.ResizeObserver) new ResizeObserver(draw).observe(box);
  }
  function ss(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || '{}'); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return {}; } }
  function calls(T) {
    var el = document.getElementById('gxcall'); if (!el || !T || !T.length) return;
    function draw() {
      CI = (CI + T.length) % T.length; var x = T[CI], dn = ss('ss_gx_called'), k = T.filter(function (q) { return dn[q.id]; }).length, nm = x.c || 'Нэргүй захиалагч';
      el.innerHTML = '<div class="gxc"><h2>Залгах</h2><span class="r">' + (CI + 1) + ' / ' + T.length + '</span></div><div class="gxseg2">' + T.map(function (q, i) { return '<i class="' + (i === CI ? 'on' : dn[q.id] ? 'dn' : '') + '"></i>'; }).join('') + '</div>'
        + '<div class="gxper" style="margin-top:16px">' + (x.c ? av(x.c) : '<span class="gxav" style="--h:24">' + ico('user') + '</span>') + '<div><b>' + esc(nm) + '</b><small>' + esc(x.g) + (x.v ? ' · ' + esc(x.v) : '') + '</small></div></div>'
        + '<div class="gxchips"><span class="gxchip">' + G().money(x.m) + '</span><span class="gxchip">' + (x.h >= 48 ? Math.round(x.h / 24) + ' хоног' : Math.round(x.h) + ' цаг') + ' хүлээсэн</span>' + (x.s === 'no_answer' ? '<span class="gxchip" style="color:var(--warn)">утсаа аваагүй</span>' : '') + '</div><p class="gxnote">' + esc(x.t || '') + '</p>'
        + '<div class="gxphone">' + esc(x.p || '—') + '</div><div class="gxdial"><button type="button" data-d="-1" aria-label="Өмнөх">' + ico('prev') + '</button><a class="go1" href="tel:' + esc(String(x.p || '').replace(/[^\d+]/g, '')) + '" aria-label="Залгах">' + ico('phone') + '</a><button type="button" data-d="1" aria-label="Дараах">' + ico('next') + '</button></div><div class="gxsu" style="text-align:center;margin-top:12px">' + (k ? k + ' хүн рүү залгасан · ' : '') + '<a href="' + G().form + 'confirm" target="_blank" rel="noopener" style="color:var(--gxa2)">Хариуг бүртгэх</a></div>';
      if (G()) G().kick();
    }
    el.onclick = function (e) { var b = e.target.closest('[data-d]'), c = e.target.closest('.go1'); if (b) { CI += +b.dataset.d; draw(); } else if (c) { var dn = ss('ss_gx_called'); dn[T[CI % T.length].id] = 1; ss('ss_gx_called', dn); setTimeout(draw, 400); } };
    draw();
  }
  function tasks(T) {
    var el = document.getElementById('gxtl'), f = document.getElementById('gxta'); if (!el || !f) return;
    var KEY = 'ss_board_gxtasks', day = iso(ub(Date.now()));
    function st() { var s; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; } if (!s || typeof s !== 'object') s = {}; if (s.day !== day) s = { day: day, done: {}, mine: A(s.mine).filter(function (m) { return !m.ok; }) }; return s; }
    function put(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private */ } }
    function id(x) { var s = String(x.b + '|' + x.s), h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 't' + h.toString(36); }
    function draw() {
      var s = st(), L = T.map(function (x) { return { x: x, k: id(x), ok: !!s.done[id(x)] }; }).concat(A(s.mine).map(function (m, i) { return { x: { b: m.t, s: '' }, k: 'm' + i, ok: !!m.ok, me: 1 }; }));
      L.sort(function (a, b) { return a.ok - b.ok; });
      document.getElementById('gxtc').textContent = L.length ? L.filter(function (q) { return q.ok; }).length + ' / ' + L.length : '';
      el.innerHTML = L.map(function (q) { return '<label class="gxtask' + (q.ok ? ' dn' : '') + '"><input type="checkbox" data-k="' + q.k + '"' + (q.ok ? ' checked' : '') + '><span class="m"><b>' + (q.x.p === 1 && !q.ok ? '<i class="gxdot" style="--c:var(--gxa);margin-right:7px"></i>' : '') + esc(q.x.b) + '</b>' + (q.x.s ? '<small title="' + esc(q.x.s) + '">' + esc(q.x.s) + '</small>' : '') + '</span>' + (q.x.h && !q.ok ? '<a class="gxchip" href="' + esc(q.x.h) + '"' + (q.x.x ? ' target="_blank" rel="noopener"' : '') + '>' + esc(q.x.l) + '</a>' : '') + '</label>'; }).join('') || '<div class="gxempty">Яаралтай ажил алга</div>';
      if (G()) G().kick();
    }
    el.onchange = function (e) { var k = e.target.dataset.k, s = st(); if (!k) return; if (k[0] === 'm') { var m = s.mine[+k.slice(1)]; if (m) m.ok = e.target.checked; } else if (e.target.checked) s.done[k] = 1; else delete s.done[k]; put(s); draw(); };
    f.onsubmit = function (e) { e.preventDefault(); var i = f.querySelector('input'), v = i.value.trim(); if (!v) return; var s = st(); s.mine = A(s.mine); s.mine.push({ t: v }); put(s); i.value = ''; draw(); };
    draw();
  }
})();
