/* ШИЛЭН ЗАГВАР (блок GX, 2026-12-16) — самбарын бүрхүүл: зүүн цэс, дээд мөр, хайлт (⌘K), мэдэгдэл, тохиргоо, шилэн дэвсгэр.
   Эзэн: «glassy dashboard шиг болгож, миний системд тохируул». Харагдацыг нь үлгэр болгож, кодыг бүхэлд нь өөрсдөө бичсэн
   (гадны код, зураг ороогүй; дэвсгэр өрөөг манай скрипт зурсан — img/room.jpg).

   Яаж ажилладаг: app.js хуудсыг зурсны ДАРАА ssGlass.wrap(html) дуудна → хуучин толгой + цэсийг авч, агуулгыг шилэн хуудсан дээр тавина.
   Хуудас бүрийн өгөгдөл, товч, скриптэд ХҮРЭХГҮЙ. Өнгө = board.css-ийн токенууд (glass.css дарж тодорхойлно).
     on(q)      — шил асаалттай эсэх (тохиргоо «Хуучин загвар» / ?skin=classic → унтраана)
     wrap(html) — мөр HTML → бүрхүүлтэй мөр HTML
     pre(view)  — өгөгдөл ирэхээс өмнөх араг яс (index.html шилэн горимд эхлүүлнэ)
     mount()    — зурсны дараа: товч, товчлол, WebGL шил (paint бүрийн дараа дахин дуудаж болно)
   WebGL2 байхгүй, эсвэл утас бол энгийн CSS шил (glass.css html.gxcss) — агуулга яг ижил. */
(function () {
  'use strict';
  var SKEY = 'ss_board_gx', SUM = 'ss_board_gxsum', FORM = 'https://starshopping.app.n8n.cloud/form/';
  var T = window.__bt || (Date.now() / 60000 | 0);
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function read(st, k) { try { return JSON.parse(st.getItem(k) || 'null'); } catch (e) { return null; } }
  function cfg() { return Object.assign({}, CC || (CC = cfg0())); }
  function cfg0() {
    var c = {}; try { c = read(localStorage, SKEY) || {}; } catch (e) { /* private */ }
    return { skin: c.skin === 'classic' ? 'classic' : 'glass', mat: ['frost', 'bal', 'clear'].indexOf(c.mat) >= 0 ? c.mat : 'bal', acc: ACC[c.acc] ? c.acc : 'coral',
      bri: c.bri >= 40 && c.bri <= 130 ? +c.bri : 85, rim: c.rim >= 0 && c.rim <= 150 ? +c.rim : 100 };
  }
  var CC = null;
  function save(c) { CC = null; try { localStorage.setItem(SKEY, JSON.stringify(c)); } catch (e) { /* private */ } }
  /* өнгө: [гол, цайвар, текст дээр нь, rgb] */
  var ACC = { coral: ['#e9714a', '#f6a37f', '#2a0f05', '233,113,74', 'Шаргал улаан'], blue: ['#5b9fe8', '#9ac6f7', '#06182c', '91,159,232', 'Цэнхэр'],
    lilac: ['#a892ee', '#cbbcf9', '#180d38', '168,146,238', 'Ягаан'], cream: ['#e6c9a0', '#f2dfc3', '#2c1d08', '230,201,160', 'Цөцгий'] };

  /* ---------- дүрс (24×24, зураас) ---------- */
  var I = {
    cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', home: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z', sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    users: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5M16 3.5a4 4 0 010 7.2M18 14.8c2.600.8 4 3 4 6.2', map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    bag: 'M5 8h14l1 13H4zM8.500 8V6.500a3.500 3.500 0 017 0V8', flow: 'M4 4h4v16H4zM10 4h4v11h-4zM16 4h4v7h-4z', chat: 'M4 5h16v12H9l-5 4z', trophy: 'M7 4h10v5a5 5 0 01-10 0zM7 6H3.500c0 3 1.500 5 4 5M17 6h3.500c0 3-1.500 5-4 5M12 14v4M8 21h8M9.500 18h5', box: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8M7.500 5.500l9 5',
    money: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM6 9v.1M18 15v.1', up: 'M3 17l6-6 4 4 8-8M15 7h6v6', target: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8zM12 12v.01', drop: 'M12 3s7 7 7 11.500a7 7 0 01-14 0C5 10 12 3 12 3z', book: 'M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6v14',
    search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', bell: 'M6 10a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20.500a2.200 2.200 0 004 0', plus: 'M12 5v14M5 12h14', gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2.500l1 3 3-.8 1.700 3 2.300 1.500-1.200 2.800 1.200 2.800-2.300 1.500-1.700 3-3-.8-1 3-1-3-3 .8-1.700-3L4 14.800 5.200 12 4 9.200l2.300-1.500 1.700-3 3 .8z', more: 'M5 12v.01M12 12v.01M19 12v.01',
    ref: 'M20 11a8 8 0 10-2 6.500M20 5v6h-6', x: 'M6 6l12 12M18 6L6 18', go: 'M9 6l6 6-6 6', phone: 'M6 3h4l1.500 5-2.500 1.500a12 12 0 005.500 5.500L16 12.500l5 1.500v4a2 2 0 01-2 2C10.500 20 4 13.500 4 5a2 2 0 012-2z', prev: 'M19 6l-8 6 8 6zM10 6l-8 6 8 6z', next: 'M5 6l8 6-8 6zM14 6l8 6-8 6z',
    check: 'M5 12.500l4.500 4.500L19 7.500', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.500 2', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', truck: 'M2 6h12v10H2zM14 10h4l4 3v3h-8zM6.500 19a2 2 0 100-4 2 2 0 000 4zM17.500 19a2 2 0 100-4 2 2 0 000 4z', mic: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5.500 11a6.500 6.500 0 0013 0M12 17.500V21', heart: 'M3 12h4l2.500-6 4.500 12 2.500-6H21', spark: 'M12 3l2 6.500L20.500 12 14 14.500 12 21l-2-6.500L3.500 12 10 9.500z', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 21c0-4 3.200-6.500 7.500-6.500s7.500 2.500 7.500 6.500', fire: 'M12 3c1 4 5 5.500 5 11a5 5 0 01-10 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1.500-2 1-6 1-9.500z', list: 'M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M4 20l1.500 1.500L8 19M11 6.500h9M11 13.500h9M11 20.500h9' };
  function ico(n, c) { return '<svg class="gxi' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (I[n] || I.more) + '"/></svg>'; }

  /* ---------- цэс: нэг газар ---------- [түлхүүр, дүрс, нэр, хаяг, хуудасны тайлбар] */
  var MENU = [
    ['Ажлын талбар', [
      ['office', 'cube', '3D Оффис', '/board/?view=office', 'Агентууд яг одоо юу хийж байна'],   /* эзэн 12-13: «бүх хуудаснаас хамгийн эхэнд» */
      ['home', 'home', 'Нүүр', '/board/', ''],
      ['brief', 'sun', 'Өглөөний тайлан', '/board/?view=brief', 'Бүх системийн өдрийн дүгнэлт'],
      ['agents', 'users', 'Ажилтнууд', '/board/?view=agents', 'Агент бүрийн ажил, сурсан зүйл'],
      ['reader', 'mic', 'Уншигч', '/board/?view=reader', 'Текстийг миний хоолойгоор уншуулах'],   /* UN1 (12-20) */
      ['board', 'map', 'Систем зураг', '/board/?view=board', 'Бүх мэдээлэл нэг дор · зар удирдах']]],
    ['Борлуулалт', [
      ['orders', 'bag', 'Захиалга', '/board/?view=orders', 'Баталгаажуулах, хүргэлт, мөнгө'],
      ['flow', 'flow', 'Урсгал', '/board/?view=flow', 'Захиалга ямар шатан дээр явна'],
      ['chat', 'chat', 'Чат', '/board/?view=chat', 'Чатбот юуг алдаж байна'],
      ['win', 'trophy', 'Win Product', '/board/?view=win', 'Систем шийднэ, та батална'],
      ['nooc', 'box', 'Нөөц', '/board/?view=nooc', 'Бараа бүрийн амьдралын мөчлөг']]],
    ['Шинжилгээ', [
      ['money', 'money', 'Мөнгө', '/board/?view=money', 'Орлого, зардал, бэлэн мөнгө'],
      ['growth', 'up', 'Өсөлт', '/board/?view=growth', 'Дараагийн шатанд бэлэн үү'],
      ['reach', 'target', 'Хүрээ', '/board/?view=reach', 'Зарын хүрээний хамгаалалт'],
      ['leak', 'drop', 'Алдагдал', '/board/?view=leak', 'Захиалга хаана алдагдаж байна'],
      ['lessons', 'book', 'Туршлага', '/board/?view=lessons', 'Ямар бичлэг зардаг вэ'],
      ['research', 'search', 'Судалгаа', '/board/?view=research&tab=rank', 'Зах зээл, hook, зохиомж']]]
  ];
  var EXTRA = { 'new': ['Гар захиалга', 'Утсаар ирсэн захиалга бүртгэх', 'orders'], ops: ['Нөөц · PO', 'Татан авалт, үлдэгдэл', 'nooc'], mine: ['Хайлт', 'Хайгч → Судлаач-МН → Судлаач-Гүн', 'win'], money_old: ['Мөнгө · дэлгэрэнгүй', 'Ангилал, дэвтэр, сан', 'money'], audit: ['Самбарын шалгалт', 'Хуудас бүрийн эрүүл мэнд', 'audit'] };
  var ACTS = [['Бараа бүртгэх', 'box', 'product'], ['Креатив бүртгэх', 'spark', 'creative'], ['Хүргэлтийн статус', 'truck', 'delivery'], ['Утсаар баталгаажуулах', 'phone', 'confirm'], ['Зарын зардал', 'money', 'spend'], ['Зардлын тохиргоо', 'gear', 'costs'], ['Reel / зар бүртгэх', 'book', 'reel']];
  function find(v) { for (var g = 0; g < MENU.length; g++) for (var i = 0; i < MENU[g][1].length; i++) if (MENU[g][1][i][0] === v) return MENU[g][1][i]; return null; }
  function ubNow() { return new Date(Date.now() + 8 * 3600000); }
  function hm() { return ubNow().toISOString().slice(11, 16); }
  var WD = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
  function hello() { var h = ubNow().getUTCHours(); return h < 5 ? 'Шөнийн мэнд' : h < 12 ? 'Өглөөний мэнд' : h < 18 ? 'Өдрийн мэнд' : 'Оройн мэнд'; }
  function dateLine() { var d = ubNow(); return WD[d.getUTCDay()] + ' · ' + (d.getUTCMonth() + 1) + '-р сарын ' + d.getUTCDate(); }

  var LG = 0;
  /* «Гарчиг: тайлбар» / «Гарчиг (тайлбар» / «Гарчиг — тайлбар» → [гарчиг, тайлбар] */
  function cut(t) { t = String(t || ''); var m = t.match(/^(.{6,90}?)(?::\s+|\s+—\s+|\s+\()([\s\S]+)$/); return m ? [m[1], t.charAt(m[1].length + 1) === '(' ? m[2].replace(')', '') : m[2]] : [t, '']; }
  /* Нүүрнээс авсан тоон хураангуй (хувийн мэдээлэлгүй) — бусад хуудсанд цэсний тэмдэг, мэдэгдэлд хэрэглэнэ. Таб хаагдахад арилна. */
  function summary(d) {
    var C = d.counts || {}, O2 = d.orders2 || {}, oc = O2.counts || {}, n = function (v) { return Number(v) || 0; };
    var rs = d.money_m && d.money_m.engine && d.money_m.engine.reserve;
    var notes = [];
    ((d.needs && d.needs.items) || []).slice(0, 6).forEach(function (x) { notes.push({ p: x.pri || 3, t: x.title || '', s: x.action || '', h: (x.page && x.page.url) || x.href || '/board/' }); });
    if (d.ai && d.ai.gate && window.ssAiOld) {   /* AI лимит: зөвхөн анхаарах үед */
      if (window.ssAiOld(d.ai)) notes.push({ p: 2, t: 'AI лимит', s: 'Usage-ийн хувиа оруулна уу', h: '/board/#gxai' });
      else if (d.ai.state !== 'green') notes.push({ p: d.ai.state === 'red' ? 1 : 2, t: 'AI лимит ' + (d.ai.state === 'red' ? 'дүүрэх гэж байна' : 'өндөр байна'), s: '7 хоногийн ' + d.ai.last.week_pct + '%' + (d.ai.proj_end_pct ? ' · эцэст ~' + d.ai.proj_end_pct + '%' : ''), h: '/board/#gxai' });
    }
    (Array.isArray(d.next) ? d.next : []).forEach(function (x) { var c = cut(x.text); if (notes.length < 14) notes.push({ p: x.p || 3, t: c[0] || x.label || 'Анхаар', s: c[1], h: x.href || '' }); });
    notes.sort(function (a, b) { return a.p - b.p; });
    return { t: Date.now(), badge: { orders: n(oc.order) + (Array.isArray(O2.callbacks) ? O2.callbacks.length : 0), chat: n(C.operator_queue), win: ((d.needs && d.needs.items) || []).length },
      notes: notes, res: rs ? { pct: n(rs.pct), now: n(rs.now), target: n(rs.target) } : null,
      prods: (Array.isArray(d.products) ? d.products : []).map(function (p) { return { n: p.name, s: p.slug }; }).slice(0, 20) };
  }
  function sum() { try { return read(sessionStorage, SUM) || {}; } catch (e) { return {}; } }
  function money(v) { v = Number(v) || 0; var a = Math.abs(v), s = v < 0 ? '−' : ''; return a >= 1e6 ? s + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' сая₮' : a >= 1e4 ? s + Math.round(a / 1000) + ' мянга₮' : s + Math.round(a).toLocaleString('en-US') + '₮'; }

  function sideHTML(view, S) {
    var act = find(view) ? view : (EXTRA[view] || [])[2], b = S.badge || {};
    var gid = 'gxlg' + (++LG);   /* утасны цэсэнд хоёр дахь лого зурагдана — id давхцвал далд үлдсэн нь өнгийг алга болгоно */
    var h = '<a class="gxlogo" href="/board/"><svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="var(--gxa2)"/><stop offset="1" stop-color="var(--gxa)"/></linearGradient></defs><path d="M16 2.500l3.700 9.300 9.800 4.200-9.800 4.200L16 29.500l-3.700-9.300L2.500 16l9.800-4.200z" fill="url(#' + gid + ')"/></svg><b>Starshopping</b><i>Самбар</i></a><div class="gxmenu">';
    MENU.forEach(function (g) {
      h += '<div class="gxg">' + g[0] + '</div>';
      g[1].forEach(function (m) {
        h += '<a href="' + esc(m[3]) + '"' + (m[0] === act ? ' class="on" aria-current="page"' : '') + '>' + ico(m[1]) + '<span>' + m[2] + '</span>' + (b[m[0]] ? '<em class="' + (m[0] === 'orders' || m[0] === 'chat' ? 'hot' : '') + '">' + b[m[0]] + '</em>' : '') + '</a>';
      });
    });
    h += '</div>';
    if (S.res && S.res.target) h += '<a class="gxq" href="/board/?view=money"><span class="gxq1">' + ico('target') + 'Нөөц сан<b>' + S.res.pct + '%</b></span><span class="gxbar"><i style="width:' + Math.max(2, Math.min(100, S.res.pct)) + '%"></i></span><small>' + money(S.res.now) + ' / ' + money(S.res.target) + '</small></a>';
    h += '<div class="gxme"><span class="gxav" style="--h:24">★</span><div><b>Эзэн</b><small>Starshopping</small></div><button type="button" data-gx="set" aria-label="Тохиргоо">' + ico('gear') + '</button></div>';
    return h;
  }
  function names(view) { var m = find(view), x = EXTRA[view]; return view === 'home' ? [hello(), dateLine()] : m ? [m[2], m[4]] : x ? [x[0], x[1]] : ['Самбар', '']; }
  function topHTML(ttl, sub, S) {
    var nn = (S.notes || []).filter(function (q) { return q.p === 1; }).length;
    return '<div class="gxh"><h1>' + ttl + '</h1><p>' + sub + '</p></div>'
      + '<button type="button" class="gxsearch" data-gx="find">' + ico('search') + '<span>Хайх, шилжих…</span><kbd>⌘K</kbd></button>'
      + '<button type="button" class="gxsay" data-say>🎤 Тайлан</button>'
      + '<a class="rf gxib" href="" title="Шинэчлэх" aria-label="Шинэчлэх">' + ico('ref') + '</a>'
      + '<button type="button" class="gxib" data-gx="bell" aria-label="Мэдэгдэл">' + ico('bell') + (nn ? '<i>' + nn + '</i>' : '') + '</button>'
      + '<a class="gxcta" href="/board/?view=new">' + ico('plus') + '<span>Гар захиалга</span></a>';
  }
  function tabHTML(view, S) {
    var act = find(view) ? view : (EXTRA[view] || [])[2], bd = S.badge || {};
    return [['home', 'Нүүр'], ['orders', 'Захиалга'], ['flow', 'Урсгал'], ['money', 'Мөнгө']].map(function (k) { var q = find(k[0]); return '<a href="' + esc(q[3]) + '"' + (k[0] === act ? ' class="on"' : '') + '>' + ico(q[1]) + '<span>' + k[1] + '</span>' + (bd[k[0]] ? '<em>' + bd[k[0]] + '</em>' : '') + '</a>'; }).join('')
      + '<button type="button" data-gx="menu">' + ico('more') + '<span>Бусад</span></button>';
  }
  /* GX2 · эхний зураглал: өгөгдөл ирэхээс өмнө цэс, дээд мөр, хоосон самбарууд шилэн загвараараа бэлэн байна. #gate = түлхүүр асуух / алдааны мэдээ. */
  function pre(view) {
    var b = document.body, r = document.documentElement; if (!b || b.hasAttribute('data-gxv')) return;
    var S = sum(), N = names(view), sk = function (c, h) { return '<section class="gxp gxsk ' + c + '" style="min-height:' + h + 'px"><i></i><i></i></section>'; };
    b.setAttribute('data-gxv', view); b.setAttribute('data-gxpre', '');
    b.innerHTML = '<aside id="gxs" class="gxp" aria-label="Цэс">' + sideHTML(view, S) + '</aside><main id="gxm"><div id="gxt" class="gxp">' + topHTML(N[0], esc(N[1]), S) + '</div>'
      + '<div class="gxp gxgate" id="gate" hidden></div>'
      + '<div id="gxb" aria-busy="true">' + (view === 'office' ? '<div class="gxgrid">' + sk('c12', 620) + '</div>'
        : '<div class="gxgrid">' + sk('c3 gxk', 118) + sk('c3 gxk', 118) + sk('c3 gxk', 118) + sk('c3 gxk', 118) + sk('c8', 320) + sk('c4', 320) + sk('c12', 220) + '</div>') + '</div></main><nav id="gxn" aria-label="Доод цэс">' + tabHTML(view, S) + '</nav>';
    r.classList.remove('gxpre'); mount();
  }
  function wrap(html, o) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), b = doc.body, view = o.view, d = o.d || {}, c = cfg();
    if (!b || b.hasAttribute('data-gxv')) return html;
    if (view === 'home') { try { sessionStorage.setItem(SUM, JSON.stringify(summary(d))); } catch (e) { /* зай */ } }
    var S = sum(), root = doc.documentElement, m = find(view), x = EXTRA[view];
    root.setAttribute('data-theme', 'dark'); root.setAttribute('data-gx', c.mat); root.setAttribute('data-acc', c.acc);
    b.setAttribute('data-gxv', view);
    var meta = doc.querySelector('meta[name="color-scheme"]'); if (meta) meta.setAttribute('content', 'dark');
    var vp = doc.querySelector('meta[name="viewport"]'); if (vp) vp.setAttribute('content', 'width=device-width,initial-scale=1,viewport-fit=cover');
    [['stylesheet', 'glass.css?t=' + T]].forEach(function (l) { var e = doc.createElement('link'); e.rel = l[0]; e.href = '/board/' + l[1]; doc.head.appendChild(e); });
    if (!doc.querySelector('link[href*="Manrope"]')) { var f = doc.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap'; doc.head.insertBefore(f, doc.head.firstChild); }
    /* хуучин толгой → дээд мөр; зүүн талын цэс болсон .nav-ыг авна. Толгойн бусад товч/чип хэвээр «хэрэгслийн мөр»-т орно. */
    var tools = [], hd = doc.querySelector('header .hd'), hdr = hd && hd.closest('header');
    if (hd) {
      Array.prototype.slice.call(hd.children).forEach(function (e) {
        if (e.matches('.bm,.sp,nav,a.rf[href=""],[data-say]') || e.querySelector('.bt')) return;
        tools.push(e);
      });
      hdr.remove();
    }
    var nv = b.querySelector('nav.nav'); if (nv) nv.remove();
    var bare = !!b.querySelector('[data-gx-bare]');
    var main = doc.createElement('main'); main.id = 'gxm';
    var ttl = names(view)[0], sub = names(view)[1];
    var top = doc.createElement('div'); top.id = 'gxt'; top.className = 'gxp'; top.innerHTML = topHTML(ttl, esc(sub) + '<span class="gxupd"> · ' + hm() + '</span>', S);
    var body = doc.createElement('div'); body.id = 'gxb'; if (!bare) body.className = 'gxp gxsheet';
    var scripts = [];
    Array.prototype.slice.call(b.childNodes).forEach(function (e) { body.appendChild(e); });
    main.appendChild(top);
    if (tools.length) { var tr = doc.createElement('div'); tr.className = 'gxtools'; tools.forEach(function (e) { tr.appendChild(e); }); body.insertBefore(tr, body.firstChild); }
    main.appendChild(body);
    var side = doc.createElement('aside'); side.id = 'gxs'; side.className = 'gxp'; side.setAttribute('aria-label', 'Цэс'); side.innerHTML = sideHTML(view, S);
    var tab = doc.createElement('nav'); tab.id = 'gxn'; tab.setAttribute('aria-label', 'Доод цэс');
    tab.innerHTML = tabHTML(view, S);
    b.appendChild(side); b.appendChild(main); b.appendChild(tab);
    return '<!doctype html>' + root.outerHTML;
  }

  /* ---------- WebGL шил ----------
     Дэвсгэр өрөө = тогтмол (fixed) зураг. Шилэн самбар бүр (.gxp) дээр тэр зургийг хугалж, бүдгэрүүлж, ирмэгт гэрэл өгч зурна.
     Зургийн талбай агуулгатай ХАМТ гүйлгэгдэнэ (absolute), тиймээс ирмэг хэзээ ч хоцрохгүй; зөвхөн доторх хугарал кадр бүрд шинэчлэгдэнэ. */
  var VS = '#version 300 es\nin vec2 a;uniform vec4 r;uniform vec2 v;out vec2 p;void main(){vec2 q=r.xy+a*r.zw;p=q-(r.xy+r.zw*.5);gl_Position=vec4(q.x/v.x*2.-1.,1.-q.y/v.y*2.,0,1);}';
  var FS = '#version 300 es\nprecision highp float;in vec2 p;out vec4 o;uniform vec4 r;uniform float rad,dpr,bri,rim,frost,sink;uniform vec2 scr,off;uniform sampler2D A,B;'
    + 'float sd(vec2 q,vec2 b,float c){vec2 d=abs(q)-b+c;return length(max(d,0.))+min(max(d.x,d.y),0.)-c;}'
    + 'vec2 uv(vec2 s){float k=max(scr.x/16.,scr.y/9.);vec2 m=vec2(16.,9.)*k;return (s-scr*.5)/m+.5;}'
    + 'vec3 smp(vec2 s,float sharp){vec2 u=clamp(uv(s),.001,.999);return mix(texture(B,u).rgb,texture(A,u).rgb,sharp);}'
    + 'void main(){vec2 h=r.zw*.5;float d=sd(p,h,rad);float al=clamp(.5-d*dpr,0.,1.);if(al<=0.)discard;'
    + 'vec2 e=vec2(.6,0);vec2 n=vec2(sd(p+e.xy,h,rad)-sd(p-e.xy,h,rad),sd(p+e.yx,h,rad)-sd(p-e.yx,h,rad));n=length(n)>1e-4?normalize(n):vec2(0);'
    + 'float bw=min(30.,min(h.x,h.y)*.55);float t=clamp(-d/bw,0.,1.);float l=1.-t;float lens=l*l*l;'
    + 'vec2 s=p+h+r.xy+off;float am=58.*lens;float ca=.22*rim;float sh=clamp(l*1.25-.12,0.,1.)*(1.-frost*.55);'
    + 'vec3 c=vec3(smp(s-n*am*(1.-ca),sh).r,smp(s-n*am,sh).g,smp(s-n*am*(1.+ca),sh).b);'
    + 'c*=bri;float lum=dot(c,vec3(.3,.59,.11));vec3 base=vec3(.092,.080,.073);'
    + 'float ti=mix(.80,.50,smoothstep(.25,1.,l))*sink;c=mix(c,base+c*.16,ti);'
    + 'float an=atan(n.y,n.x);vec3 hue=.5+.5*cos(an*2.+vec3(0.,2.1,4.2)+(p.x+p.y)*.006);'
    + 'float g=exp(-pow((-d-9.)/7.,2.))*.17*rim;c+=hue*g*(.45+lum*1.6);'
    + 'float li=.30+.70*pow(abs(dot(n,normalize(vec2(-.55,-.84)))),1.6);float ed=smoothstep(0.,.8,-d)*(1.-smoothstep(1.1,2.5,-d));c+=vec3(1.,.95,.89)*ed*li*.58;'
    + 'c+=vec3(1.,.93,.86)*exp(-(-d)/5.)*.10*li;'
    + 'float z=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);c+=(z-.5)*.012;o=vec4(c*al,al);}';
  var G = null, OV = 220, raf = 0, ro = null;
  function dead() { document.documentElement.classList.add('gxcss'); if (G) { [G.wrap, G.fix].forEach(function (e) { if (e && e.parentNode) e.remove(); }); } G = null; }
  function glInit() {
    var small = window.matchMedia('(max-width:980px)').matches || window.matchMedia('(pointer:coarse)').matches;
    var cv = document.createElement('canvas'), gl = null;
    if (!small) { try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); } catch (e) { gl = null; } }
    if (!gl) return dead();
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; }
    var a = sh(gl.VERTEX_SHADER, VS), b = sh(gl.FRAGMENT_SHADER, FS); if (!a || !b) return dead();
    var P = gl.createProgram(); gl.attachShader(P, a); gl.attachShader(P, b); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return dead();
    var bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(P); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var U = {}; ['r', 'v', 'rad', 'dpr', 'bri', 'rim', 'frost', 'sink', 'scr', 'off', 'A', 'B'].forEach(function (k) { U[k] = gl.getUniformLocation(P, k); });
    var w = document.createElement('div'); w.id = 'gxw'; cv.id = 'gxc'; w.appendChild(cv);
    var fx = document.createElement('canvas'); fx.id = 'gxf';
    G = { gl: gl, cv: cv, U: U, wrap: w, fix: fx, ok: 0 };
    document.documentElement.appendChild(w); document.documentElement.appendChild(fx);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dead(); });
    [['room.jpg', 0, 'A'], ['room-blur.jpg', 1, 'B']].forEach(function (q) {
      var im = new Image(); im.onload = function () {
        if (!G) return; gl.activeTexture(gl.TEXTURE0 + q[1]); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (z) { gl.texParameteri(gl.TEXTURE_2D, z[0], z[1]); });
        gl.uniform1i(U[q[2]], q[1]); if (++G.ok === 2) { document.documentElement.classList.add('gxgl'); draw(true); }
      };
      im.onerror = dead; im.src = '/board/img/' + q[0];
    });
  }
  function rad(el) { if (!el._gxr) { var v = parseFloat(getComputedStyle(el).borderTopLeftRadius); el._gxr = v > 0 ? v : 24; } return el._gxr; }
  function pass(list, W, H, ox, oy, D, c) {   /* ox,oy: канвасын (0,0) цэг дэлгэцийн хаана байна */
    var gl = G.gl, U = G.U; gl.viewport(0, 0, G.cv.width, G.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.v, W, H); gl.uniform1f(U.dpr, D); gl.uniform1f(U.bri, c.bri / 100); gl.uniform1f(U.rim, c.rim / 100); gl.uniform1f(U.frost, c.mat === 'frost' ? 1 : c.mat === 'clear' ? 0 : .5); gl.uniform1f(U.sink, c.mat === 'frost' ? 1.1 : c.mat === 'clear' ? .84 : 1);
    gl.uniform2f(U.scr, document.documentElement.clientWidth, window.innerHeight); gl.uniform2f(U.off, ox, oy);
    list.forEach(function (q) {
      var R = q.getBoundingClientRect(); if (R.width < 4 || R.height < 4) return;
      var x = R.left - ox, y = R.top - oy; if (y > H || y + R.height < 0) return;
      gl.uniform4f(U.r, x, y, R.width, R.height); gl.uniform1f(U.rad, rad(q)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
  function draw(full) {
    raf = 0; if (!G || G.ok < 2 || !document.body) return;
    var c = cfg(), W = document.documentElement.clientWidth, vh = window.innerHeight, H = vh + OV * 2, sy = window.scrollY;
    var D = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(9e6 / (W * H)));   /* том дэлгэцэд ч хөнгөн байлгана */
    if (G.cv.width !== Math.round(W * D) || G.cv.height !== Math.round(H * D)) { G.cv.width = Math.round(W * D); G.cv.height = Math.round(H * D); G.cv.style.width = W + 'px'; G.cv.style.height = H + 'px'; full = true; }
    if (full) {   /* зүүн цэс: байрандаа тогтсон → нэг л удаа зураад хуулна */
      var s = document.getElementById('gxs'), R = s && s.getBoundingClientRect();
      if (R && R.width > 4) { pass([s], W, H, 0, 0, D, c); var fw = Math.ceil(R.right + 8); G.fix.width = Math.round(fw * D); G.fix.height = Math.round(vh * D); G.fix.style.width = fw + 'px'; G.fix.style.height = vh + 'px'; G.fix.getContext('2d').drawImage(G.cv, 0, 0, G.fix.width, G.fix.height, 0, 0, G.fix.width, G.fix.height); }
    }
    pass(Array.prototype.filter.call(document.querySelectorAll('#gxm .gxp'), function (q) { return true; }), W, H, 0, -OV, D, c);
    G.cv.style.transform = 'translateY(' + (sy - OV) + 'px)';
  }
  function kick(full) { if (full) G && (G.full = true); if (!raf) raf = requestAnimationFrame(function () { var f = G && G.full; if (G) G.full = false; draw(f); }); }

  /* ---------- давхар цонхнууд: хайлт, мэдэгдэл, тохиргоо, утасны цэс ---------- */
  function close() { var e = document.getElementById('gxo'); if (e) { var r = e._r; e.remove(); if (r && r.focus && document.contains(r)) r.focus(); } }
  function open(cls, html, from) {
    close(); var e = document.createElement('div'); e.id = 'gxo'; e.className = cls; e._r = from || document.activeElement;
    e.innerHTML = '<div class="gxov" data-gx="close"></div><div class="gxd" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(e); return e;
  }
  function palette(from) {
    var P = []; MENU.forEach(function (g) { g[1].forEach(function (m) { P.push(['Хуудас', m[1], m[2], m[4], m[3], 0]); }); });
    P.push(['Хуудас', 'truck', 'Нөөц · PO', 'Татан авалт, үлдэгдэл', '/board/?view=ops', 0], ['Хуудас', 'search', 'Хайлт — Win Product', 'Хайгчийн олсон бараа', '/board/?view=mine', 0], ['Хуудас', 'money', 'Мөнгө · дэлгэрэнгүй', 'Данс ба гүйлгээ', '/board/?view=money_old', 0], ['Хуудас', 'heart', 'Самбарын шалгалт', 'Хуудас бүрийн эрүүл мэнд', '/board/?view=audit', 0]);
    P.push(['Үйлдэл', 'plus', 'Гар захиалга', 'Утсаар ирсэн захиалга бүртгэх', '/board/?view=new', 0]);
    ACTS.forEach(function (a) { P.push(['Үйлдэл', a[1], a[0], 'Маягт нээнэ', FORM + a[2], 1]); });
    (sum().prods || []).forEach(function (p) { P.push(['Бараа', 'box', p.n, 'Захиалгыг нь харах', '/board/?view=orders&slug=' + encodeURIComponent(p.s), 0]); });
    var e = open('gxpal', '<div class="gxpi">' + ico('search') + '<input type="text" placeholder="Хуудас, үйлдэл, утас, хүний нэр…" aria-label="Хайх" autocomplete="off" spellcheck="false"><kbd>esc</kbd></div><div class="gxpl" role="listbox"></div>', from);
    var inp = e.querySelector('input'), box = e.querySelector('.gxpl'), cur = 0, R = [];
    function show() {
      var v = inp.value.trim(), q = v.toLowerCase();
      R = P.filter(function (x) { return !q ? x[0] === 'Хуудас' : (x[2] + ' ' + x[3]).toLowerCase().indexOf(q) >= 0; }).slice(0, q ? 12 : 40);
      if (q) R.push(['Захиалга хайх', 'bag', '«' + v + '»', 'Захиалгаас утас, нэр, хаягаар хайх', '/board/?view=orders&q=' + encodeURIComponent(v), 0]);
      if (/^\d{4,}$/.test(q.replace(/[\s-]/g, ''))) R.unshift(R.pop());
      cur = 0; var g = '', h = '';
      R.forEach(function (x, i) { if (x[0] !== g) { g = x[0]; h += '<div class="gxg">' + esc(g) + '</div>'; } h += '<a role="option" data-i="' + i + '" href="' + esc(x[4]) + '"' + (x[5] ? ' target="_blank" rel="noopener"' : '') + '><span class="gxic">' + ico(x[1]) + '</span><b>' + esc(x[2]) + '</b><small>' + esc(x[3]) + '</small>' + ico('go') + '</a>'; });
      box.innerHTML = h; mark();
    }
    function mark() { box.querySelectorAll('a').forEach(function (a, i) { a.classList.toggle('on', i === cur); a.setAttribute('aria-selected', i === cur); if (i === cur) a.scrollIntoView({ block: 'nearest' }); }); }
    inp.addEventListener('input', show);
    inp.addEventListener('keydown', function (k) { if (k.isComposing) return; if (k.key === 'ArrowDown' || k.key === 'ArrowUp') { k.preventDefault(); cur = (cur + (k.key === 'ArrowDown' ? 1 : R.length - 1)) % Math.max(1, R.length); mark(); } else if (k.key === 'Enter') { var a = box.querySelectorAll('a')[cur]; if (a) { k.preventDefault(); a.click(); } } });
    box.addEventListener('mousemove', function (k) { var a = k.target.closest('a'); if (a && +a.dataset.i !== cur) { cur = +a.dataset.i; mark(); } });
    show(); inp.focus();
  }
  function bell(from) {
    var N = sum().notes || [], h = '<div class="gxdh"><b>Мэдэгдэл</b><small>' + (N.length ? N.length + ' зүйл анхаарал хүсэж байна' : 'одоогоор алга') + '</small><button type="button" class="gxib" data-gx="close" aria-label="Хаах">' + ico('x') + '</button></div><div class="gxnl">';
    N.forEach(function (x) { var t = x.h ? 'a' : 'div'; h += '<' + t + (x.h ? ' href="' + esc(x.h) + '"' : '') + ' class="gxnt p' + x.p + '"><i></i><span><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></span></' + t + '>'; });
    if (!N.length) h += '<p class="gxem">' + (sum().t ? 'Яаралтай зүйл алга.' : 'Нүүр хуудсыг нэг нээхэд энд шинэчлэгдэнэ.') + '</p>';
    open('gxdrop', h + '</div>', from);
  }
  function settings(from) {
    var c = cfg();
    var e = open('gxdrop gxset', '<div class="gxdh"><b>Харагдац</b><small>Зөвхөн энэ төхөөрөмжид</small><button type="button" class="gxib" data-gx="close" aria-label="Хаах">' + ico('x') + '</button></div>'
      + '<div class="gxs1"><span>Шил</span><div class="gxseg">' + [['frost', 'Бүдэг'], ['bal', 'Дунд'], ['clear', 'Тунгалаг']].map(function (m) { return '<button type="button" data-mat="' + m[0] + '"' + (c.mat === m[0] ? ' class="on"' : '') + '>' + m[1] + '</button>'; }).join('') + '</div></div>'
      + '<div class="gxs1"><span>Гол өнгө</span><div class="gxacc">' + Object.keys(ACC).map(function (k) { return '<button type="button" data-ac="' + k + '" title="' + ACC[k][4] + '" aria-label="' + ACC[k][4] + '"' + (c.acc === k ? ' class="on"' : '') + '><i style="background:linear-gradient(160deg,' + ACC[k][1] + ',' + ACC[k][0] + ')"></i></button>'; }).join('') + '</div></div>'
      + '<label class="gxs1"><span>Өрөөний гэрэл</span><input type="range" min="40" max="130" value="' + c.bri + '" data-r="bri"></label>'
      + '<label class="gxs1 gxglonly"><span>Ирмэгийн солонго</span><input type="range" min="0" max="150" value="' + c.rim + '" data-r="rim"></label>'
      + '<button type="button" class="gxold" data-old>Хуучин загвар руу буцах</button>', from);
    function put() { save(c); var r = document.documentElement; r.setAttribute('data-gx', c.mat); r.setAttribute('data-acc', c.acc); look(); kick(true); }
    e.addEventListener('click', function (k) {
      var b = k.target.closest('button'); if (!b) return;
      if (b.dataset.mat) c.mat = b.dataset.mat; else if (b.dataset.ac) c.acc = b.dataset.ac; else if (b.hasAttribute('data-old')) { c.skin = 'classic'; save(c); again(); return; } else return;
      e.querySelectorAll('[data-mat]').forEach(function (z) { z.classList.toggle('on', z.dataset.mat === c.mat); }); e.querySelectorAll('[data-ac]').forEach(function (z) { z.classList.toggle('on', z.dataset.ac === c.acc); }); put();
    });
    e.addEventListener('input', function (k) { if (k.target.dataset.r) { c[k.target.dataset.r] = +k.target.value; put(); } });
  }
  function look() { document.documentElement.style.setProperty('--gxbri', cfg().bri / 100); }
  function act(e) {
    var b = e.target.closest && e.target.closest('[data-gx]'); if (!b || b === document.documentElement) return;
    var k = b.getAttribute('data-gx');
    if (k === 'find') palette(b); else if (k === 'bell') bell(b); else if (k === 'set') settings(b); else if (k === 'close') close();
    else if (k === 'menu') open('gxsheetm', sideHTML(document.body.getAttribute('data-gxv'), sum()), b); else return;
    e.preventDefault();
  }
  var bound = null;
  function mount() {
    if (!document.body || !document.body.hasAttribute('data-gxv')) return;
    var r = document.documentElement; look();
    if (!document.head.querySelector('link[href*="glass.css"]')) { var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = '/board/glass.css?t=' + T; document.head.appendChild(lk); }
    if (!document.getElementById('gxbg')) {
      var bg = document.createElement('div'); bg.id = 'gxbg'; r.appendChild(bg); G = null; r.classList.remove('gxcss', 'gxgl'); glInit();
      window.addEventListener('scroll', function () { kick(); }, { passive: true }); window.addEventListener('resize', function () { kick(true); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(true); });
      document.addEventListener('click', act);
      document.addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) { e.preventDefault(); palette(); } else if (e.key === 'Escape') close(); });
      document.addEventListener('toggle', function () { kick(); }, true);
    }
    if (bound !== document.body) {   /* paint бүрд <body> солигддог */
      bound = document.body; if (ro) ro.disconnect();
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { kick(); }); document.querySelectorAll('#gxm,#gxm .gxp').forEach(function (p) { ro.observe(p); }); }
      var on = document.querySelector('#gxs .on'); if (on && on.scrollIntoView) { var mn = on.closest('.gxmenu'); if (mn && on.offsetTop > mn.clientHeight - 60) mn.scrollTop = on.offsetTop - mn.clientHeight / 2; }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { kick(true); });
      if (window.ssHomeBoot && document.querySelector('[data-gx-bare]')) window.ssHomeBoot();
    }
    kick(true);
  }
  /* ?skin=… хаяг дээр үлдвэл товчийг дардаг ч буцаад хуучнаар нээгдэнэ → авч хаяна */
  function again() { var u = new URL(location.href); u.searchParams.delete('skin'); if (u.href === location.href) location.reload(); else location.replace(u.href); }
  window.ssGlass = {
    on: function (q) {
      if (q && (q.skin === 'glass' || q.skin === 'classic')) { var c = cfg(); c.skin = q.skin; save(c); }
      return cfg().skin === 'glass' && !!window.DOMParser;
    },
    ver: 'gx2', pre: pre, wrap: wrap, mount: mount, kick: kick, cut: cut, ico: ico, esc: esc, money: money, form: FORM, open: open, close: close,
    back: function () { var c = cfg(); c.skin = 'glass'; save(c); again(); }
  };
  if (document.documentElement.classList.contains('gxpre')) pre((location.search.match(/[?&]view=([a-z_]+)/) || [])[1] || 'home');
})();
