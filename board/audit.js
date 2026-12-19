/* Самбарын ӨӨРИЙН ШАЛГАЛТ — ?view=audit (блок BA, 2026-12-04; эзэн: «бүх хуудсыг нэг нэгэнгүй шалга, дахин эвдрэхээргүй болго»).
   app.js дуудна: window.ssAudit({ VIEWS, xget, scrub, q }). Хуудас бүрт: өгөгдлийн дуудлага бүрийг тусад нь татаж (хугацаа, хэмжээ, ирээгүй хэсэг),
   зурагчийг ажиллуулж, доторх скрипт бүрийг задлан шалгаж (синтаксийн алдаа = товчнууд ажиллахгүй), текстэд NaN / undefined үлдсэн эсэхийг хайна.
   Юу ч өөрчлөхгүй — зөвхөн уншина. Төгсгөлд дүнг board_audit_save-ээр system_health-д бичнэ (🩺 тэмдэг, өдрийн тайланд харагдана).
   Яагаад: 10/30-нд ops.js-ийн дотоод скриптэд түүхий мөр таслалт орж «Нөөц · PO» хуудасны бүх товч 5 долоо хоног чимээгүй ажиллахгүй байсан. */
window.ssAudit = function (ctx) {
  var VIEWS = ctx.VIEWS, xget = ctx.xget, scrub = ctx.scrub, q = ctx.q || {};
  var themeQ = q.theme === 'dark' || q.theme === 'light' ? q.theme : '';
  var names = Object.keys(VIEWS).filter(function (n) { return VIEWS[n].data !== null /* UN1: өгөгдөлгүй хуудас (Уншигч) шалгах зүйлгүй */ && (n !== 'board' || VIEWS.board.render !== VIEWS.home.render); });   // board = home-той ижил
  var LABEL = { home: 'Нүүр', board: 'Систем зураг', flow: 'Урсгал', win: 'Win Product', nooc: 'Нөөц', brief: '☀ Тайлан', agents: 'Ажилтнууд', office: '3D Оффис', tests: 'Тест', mine: 'Хайлт', orders: 'Захиалга', money: 'Мөнгө', ops: 'Нөөц · PO', growth: 'Өсөлт', reach: 'Хүрээ', leak: 'Алдагдал',
    lessons: 'Туршлага', chat: 'Чат', research: 'Судалгаа', mine_old: 'Хайлт (хуучин)', money_old: 'Мөнгө (хуучин)' };
  var SLOW = 15000, BIG = 3000, HUGE = 6000;   // мс · KB (өгөгдөл) · KB (HTML). Самбарын дуудлагын хязгаар 30 сек.
  var rows = [], t00 = Date.now(), health = null, saved = '', done = false;
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sec(ms) { return (ms / 1000).toFixed(1); }
  function worse(a, b) { var o = { ok: 0, warn: 1, fail: 2 }; return o[b] > o[a] ? b : a; }
  function note(r, level, text) { r.status = worse(r.status, level); r.notes.push({ l: level, t: text }); }

  function check(name) {
    var V = VIEWS[name], r = { view: name, status: 'ok', notes: [], ms: 0, kb: 0, html: 0 };
    var specs = [{ name: '', spec: V.data }].concat(Object.keys(V.extra || {}).map(function (k) { return { name: k, spec: V.extra[k] }; }));
    return Promise.all(specs.map(function (s) {
      var t = Date.now();
      return xget(s.spec).then(function (d) { return { s: s, d: d, ms: Date.now() - t }; }, function (e) { return { s: s, d: null, ms: Date.now() - t, err: String((e && e.message) || e) }; });
    })).then(function (res) {
      var main = null;
      res.forEach(function (x) {
        var label = x.s.name || (typeof x.s.spec === 'string' ? x.s.spec : x.s.spec.view), kb = 0;
        try { kb = Math.round(JSON.stringify(x.d === undefined ? null : x.d).length / 1024); } catch (e) { kb = 0; }
        r.ms = Math.max(r.ms, x.ms); r.kb += kb;
        var bad = x.d === null || x.d === undefined || (x.d && typeof x.d === 'object' && !Array.isArray(x.d) && x.d.code && x.d.message);
        if (bad) note(r, 'fail', 'өгөгдөл ирсэнгүй: ' + label + (x.err ? ' (' + x.err + ')' : x.d && x.d.message ? ' (' + String(x.d.message).slice(0, 120) + ')' : ''));
        else {
          if (x.ms >= SLOW) note(r, 'warn', 'удаан: ' + label + ' ' + sec(x.ms) + ' сек');
          if (kb >= BIG) note(r, 'warn', 'том өгөгдөл: ' + label + ' ' + (kb / 1024).toFixed(1) + ' MB');
        }
        if (!x.s.name) main = bad ? null : x.d;
      });
      if (main === null) return r;
      var d = scrub(main), html;
      res.forEach(function (x) { if (x.s.name && x.d !== null && x.d !== undefined) d[x.s.name] = scrub(x.d); });
      try { html = window[V.render](d, { view: name }); if (typeof html !== 'string' || !html) throw new Error('хоосон хуудас'); }
      catch (e) { note(r, 'fail', 'зурагч унасан: ' + String((e && e.message) || e).slice(0, 160)); return r; }
      r.html = Math.round(html.length / 1024);
      if (r.html >= HUGE) note(r, 'warn', 'хуудас хэт том: ' + (r.html / 1024).toFixed(1) + ' MB HTML');
      var doc = new DOMParser().parseFromString(html, 'text/html');
      Array.prototype.forEach.call(doc.querySelectorAll('script'), function (sc, i) {
        var ty = (sc.getAttribute('type') || '').toLowerCase();
        if (ty && ty !== 'text/javascript' && ty !== 'module') return;   // application/json гэх мэт өгөгдлийн блок
        try { new Function(sc.textContent); }
        catch (e) { note(r, 'fail', 'скрипт ' + (i + 1) + ' задрахгүй — энэ хуудасны товчнууд ажиллахгүй: ' + String(e.message).slice(0, 120)); }
      });
      Array.prototype.forEach.call(doc.querySelectorAll('script,style'), function (el) { el.remove(); });
      var txt = (doc.body ? doc.body.textContent : '').replace(/\s+/g, ' '), re = /undefined|NaN|\[object Object\]|Invalid Date|Infinity/g, m, hits = [];
      while ((m = re.exec(txt)) && hits.length < 3) { var hc = '…' + txt.slice(Math.max(0, m.index - 30), m.index + 20) + '…'; if (hits.indexOf(hc) < 0) hits.push(hc); re.lastIndex = m.index + 40; }
      if (hits.length) note(r, 'warn', 'текстэд тооцоолж чадаагүй утга: ' + hits.join('  '));
      var ba = doc.querySelectorAll('a[href*="undefined"],a[href*="NaN"],img[src*="undefined"]').length;
      if (ba) note(r, 'warn', 'эвдэрсэн холбоос/зураг: ' + ba);
      return r;
    }, function (e) { note(r, 'fail', 'шалгалт унасан: ' + String((e && e.message) || e)); return r; });
  }

  var CSS = '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600;text-decoration:none}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + 'body{background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,"Segoe UI",sans-serif}.au{padding-top:16px;padding-bottom:60px;display:flex;flex-direction:column;gap:14px}'
    + '.au-v{border:1px solid var(--ln);border-left:4px solid var(--good);border-radius:14px;background:var(--s1);padding:14px 16px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:baseline}'
    + '.au-v.warn{border-left-color:var(--warn)}.au-v.fail{border-left-color:var(--crit)}.au-v b{font-size:17px;font-weight:750;line-height:1.3}.au-v span{font-size:12px;color:var(--mut)}'
    + '.au-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}@media(max-width:720px){.au-k{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.au-c{border:1px solid var(--ln);border-radius:14px;background:var(--s1);padding:14px 16px;min-width:0}.au-c h2{margin:0 0 10px;font-size:14px;font-weight:700}.au-c h2 span{font-weight:500;color:var(--mut);font-size:12px;margin-left:8px}'
    + '.au-r{display:grid;grid-template-columns:128px 86px 62px 62px minmax(0,1fr);gap:10px;align-items:start;padding:9px 0;border-top:1px solid var(--ln);font-size:12.5px;line-height:1.45}.au-r:first-of-type{border-top:0}'
    + '.au-r.au-h{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);font-weight:700;padding:0 0 6px}.au-r a{color:var(--ink);font-weight:650;text-decoration:none}.au-r .nm{font-variant-numeric:tabular-nums;text-align:right;color:var(--ink2)}'
    + '@media(max-width:720px){.au-r{grid-template-columns:minmax(0,1fr) 86px}.au-r .nm,.au-r.au-h{display:none}.au-r .au-n{grid-column:1/-1}}'
    + '.au-p{display:inline-block;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap}.au-p.ok{background:var(--good-a);color:var(--good)}.au-p.warn{background:var(--warn-a);color:var(--warn)}.au-p.fail{background:var(--crit-a,rgba(200,40,40,.14));color:var(--crit)}.au-p.wait{background:var(--s2);color:var(--mut)}'
    + '.au-n{color:var(--ink2);overflow-wrap:anywhere}.au-n div{margin:0 0 3px}.au-n .au-f{color:var(--crit);font-weight:600}.au-n .au-w{color:var(--ink)}.au-n .au-o{color:var(--mut)}'
    + '.au-d{font-size:12px;color:var(--ink2);line-height:1.6}.au-d summary{cursor:pointer;font-weight:650;color:var(--ink)}.au-d p{margin:8px 0 0}';
  var PILL = { ok: 'Хэвийн', warn: 'Анхаар', fail: 'Эвдэрсэн', wait: 'шалгаж байна…' };

  function body() {
    var nFail = rows.filter(function (r) { return r.status === 'fail'; }).length, nWarn = rows.filter(function (r) { return r.status === 'warn'; }).length;
    var slow = rows.slice().sort(function (a, b) { return b.ms - a.ms; })[0];
    var lvl = nFail ? 'fail' : nWarn ? 'warn' : 'ok';
    var head = !done ? 'Шалгаж байна… ' + rows.length + ' / ' + names.length
      : nFail ? nFail + ' хуудас эвдэрсэн — доорх улаан мөрийг засах хэрэгтэй'
      : nWarn ? 'Эвдрэл алга · ' + nWarn + ' хуудсанд анхаарах зүйл байна' : 'Бүх ' + rows.length + ' хуудас хэвийн ажиллаж байна';
    var h = '<div class="au-v ' + (done ? lvl : '') + '"><b>' + esc(head) + '</b><span>' + (done ? 'нийт ' + sec(Date.now() - t00) + ' сек' + (saved ? ' · ' + esc(saved) : '') : 'хуудас бүрийн өгөгдөл, зурагдалт, скриптийг шалгана — юу ч өөрчлөхгүй') + '</span></div>';
    h += '<div class="au-k"><div class="k"><div class="kl">Шалгасан хуудас</div><div class="kv">' + rows.length + '<small style="font-size:13px;color:var(--mut)"> / ' + names.length + '</small></div><div class="ks">самбарын бүх хуудас</div></div>'
      + '<div class="k"><div class="kl">Эвдэрсэн</div><div class="kv" style="color:var(--' + (nFail ? 'crit' : 'good') + ')">' + nFail + '</div><div class="ks">өгөгдөл ирээгүй · зурагч унасан · товч ажиллахгүй</div></div>'
      + '<div class="k"><div class="kl">Анхаарах</div><div class="kv" style="color:var(--' + (nWarn ? 'warn' : 'good') + ')">' + nWarn + '</div><div class="ks">удаан (≥ 15 сек) · хэт том · тооцоогүй утга</div></div>'
      + '<div class="k"><div class="kl">Хамгийн удаан</div><div class="kv">' + (slow ? sec(slow.ms) + '<small style="font-size:13px;color:var(--mut)"> сек</small>' : '—') + '</div><div class="ks">' + (slow ? esc(LABEL[slow.view] || slow.view) + ' · хязгаар 30 сек' : '') + '</div></div></div>';
    h += '<div class="au-c"><h2>Хуудас бүрээр<span>нэр дээр дарж тухайн хуудсыг нээнэ</span></h2><div class="au-r au-h"><div>Хуудас</div><div>Төлөв</div><div style="text-align:right">Сек</div><div style="text-align:right">KB</div><div>Олдвор</div></div>';
    names.forEach(function (n) {
      var r = null; rows.forEach(function (x) { if (x.view === n) r = x; });
      var href = '/board/' + (n === 'home' ? (themeQ ? '?theme=' + themeQ : '') : '?view=' + n + (themeQ ? '&theme=' + themeQ : ''));
      h += '<div class="au-r"><div><a href="' + href + '">' + esc(LABEL[n] || n) + '</a></div><div><span class="au-p ' + (r ? r.status : 'wait') + '">' + PILL[r ? r.status : 'wait'] + '</span></div>'
        + '<div class="nm">' + (r ? sec(r.ms) : '') + '</div><div class="nm">' + (r ? r.kb.toLocaleString('en-US') : '') + '</div><div class="au-n">'
        + (r ? (r.notes.length ? r.notes.map(function (x) { return '<div class="' + (x.l === 'fail' ? 'au-f' : 'au-w') + '">' + esc(x.t) + '</div>'; }).join('') : '<div class="au-o">олдвор алга</div>') : '') + '</div></div>';
    });
    h += '</div>';
    if (health && health.checks) {
      var bad = health.checks.filter(function (c) { return c.status === 'fail' || c.status === 'warn'; });
      h += '<div class="au-c"><h2>Системийн бусад шалгалт<span>цаг тутам · ' + health.checks.length + ' шалгалтаас ' + bad.length + ' нь анхаарал татаж байна</span></h2>';
      if (!bad.length) h += '<div class="au-n"><div class="au-o">бүгд хэвийн</div></div>';
      bad.slice(0, 20).forEach(function (c) {
        var dt = ''; try { dt = JSON.stringify(c.detail || {}); } catch (e) { dt = ''; }
        h += '<div class="au-r" style="grid-template-columns:86px minmax(0,1fr)"><div><span class="au-p ' + c.status + '">' + PILL[c.status] + '</span></div><div class="au-n"><div class="au-w">' + esc(c.key) + '</div><div class="au-o">' + esc(dt.length > 220 ? dt.slice(0, 220) + '…' : dt) + '</div></div></div>';
      });
      h += '</div>';
    }
    h += '<details class="au-c au-d"><summary>Юуг, яаж шалгадаг вэ</summary>'
      + '<p><b>Өгөгдөл.</b> Хуудасны дуудлага бүрийг тусад нь татна. Нэг хэсэг ирээгүй бол хуудас «зүгээр» харагдсан ч тэр хэсэг чимээгүй алга болдог — энд улаанаар гарна. 15 секундээс удаан эсвэл 3 MB-аас том бол шар (хязгаар 30 сек).</p>'
      + '<p><b>Зурагдалт.</b> Зурагчийг тэр өгөгдлөөр ажиллуулна; унавал улаан. Текстэд NaN, undefined үлдсэн бол шар.</p>'
      + '<p><b>Товчнууд.</b> Хуудасны доторх скрипт бүрийг задлан шалгана. Задрахгүй бол тэр хуудасны БҮХ товч ажиллахгүй (2026-10-30 → 12-04 «Нөөц · PO» ингэж эвдэрсэн байсан).</p>'
      + '<p><b>Автомат.</b> Өдөр бүр 09:05-д сервер хуудас бүрийн өгөгдлийг өөрөө шалгаж (board_selfcheck), эвдэрвэл Telegram илгээнэ. Хуудас нээх бүрт скриптийн алдаа гарвал улаан тууз гарч, бүртгэгдэнэ. Энэ хуудсыг хүссэн үедээ нээж бүтэн шалгалт хийнэ.</p></details>';
    return h;
  }
  function draw() { var el = document.getElementById('auBody'); if (el) el.innerHTML = body(); }

  function start() {
  var GX = window.ssGlass && window.ssGlass.on(q) ? window.ssGlass : null;   /* GX (12-16) */
  var page = '<!doctype html><html lang="mn"' + (themeQ ? ' data-theme="' + themeQ + '"' : '') + '><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">'
    + '<title>Starshopping · Шалгалт</title><link rel="stylesheet" href="board.css?t=' + (Date.now() / 60000 | 0) + '"><style>' + CSS + '</style></head><body><div class="w au">'
    + (typeof window.ssNav === 'function' ? window.ssNav('audit', themeQ) : '') + '<div id="auBody" style="display:flex;flex-direction:column;gap:14px"></div></div></body></html>';
  if (GX) { try { page = GX.wrap(page, { view: 'audit', d: {} }); } catch (e) { GX = null; } }
  if (GX && ctx.put) ctx.put(page); else { document.open(); document.write(page); document.close(); }
  if (!GX) try { var tp = localStorage.getItem('ss_board_theme'); if (tp === 'dark' || tp === 'light') document.documentElement.setAttribute('data-theme', tp); } catch (e) { /* private window */ }
  draw();
  xget('health').then(function (h) { health = h; draw(); }, function () { /* заавал биш */ });

  // нэг нэгээр нь (зэрэг ажиллуулбал сервер ачаалалд орж хугацааны хэмжилт худал гарна)
  var i = 0;
  function next() {
    if (i >= names.length) return finish();
    check(names[i++]).then(function (r) { rows.push(r); draw(); next(); });
  }
  function finish() {
    done = true; draw();
    if (!window.ssRpc) return;
    window.ssRpc('board_audit_save', { rows: rows.map(function (r) { return { view: r.view, status: r.status, ms: r.ms, kb: r.kb, notes: r.notes.map(function (x) { return x.t; }).join(' · ').slice(0, 600) }; }) })
      .then(function (j) { saved = j && j.ok ? 'дүн бүртгэгдлээ' : 'дүн бүртгэгдсэнгүй'; draw(); }, function () { saved = 'дүн бүртгэгдсэнгүй'; draw(); });
  }
  next();
  }
  // app.js энэ функцийг хуудас задарч байх үед дууддаг: тэр үед document.open() үл тоогддог тул задарч дуустал хүлээнэ
  if (document.readyState === 'loading' && !ctx.put) document.addEventListener('DOMContentLoaded', start); else start();
  return true;
};
