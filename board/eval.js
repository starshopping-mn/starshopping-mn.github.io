/* Winning Product Hunter v7 (блок MV, 2026-12-01). Хайлт ба Тест хоёр хуудасны НЭГ урсгал, НЭГ карт.
   ssFlow(P, finals, here, themeQ)  — 7 алхмын тууз: 1–3 «Хайлт» (олох → чиний нүд → эцсийн шалгалт), 4–7 «Тест» (үнэлгээ → шийдвэр → тест → дүн).
   ssEvalCard(c, o)                 — барааны үнэлгээний карт: 3 мэргэжилтэн · ялах магадлал (хүрээтэй) · хүчин зүйлсийн задаргаа · гол асуулт · товч.
   ssEvalCal(cal)                   — «Систем хэр зөв вэ»: ретро (хойноос) ба урагшаа (тестээс өмнө хадгалсан таамаг).
   Магадлалыг DB (wp_eval_calc) тооцно; энд зөвхөн харуулна. */
(function () {
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var has = function (v) { return v !== null && v !== undefined && v !== ''; };
  var nn = function (v) { var x = Number(v); return isNaN(x) ? 0 : x; };
  var num = function (v) { return Math.round(nn(v)).toLocaleString('en-US'); };
  var A = function (v) { return Array.isArray(v) ? v : []; };
  var http = function (u) { return /^https?:\/\//i.test(String(u || '')) ? esc(u) : ''; };

  /* карт бүрийн шат: check (эцсийн шалгалт) · evalwait (үнэлгээ хүлээж буй) · decide (шийдвэр) · test (тестэд орсон) */
  window.ssStage = function (c) {
    var f = (c && c.fin) || {}, e = (c && c.eval) || {};
    if (f.test_id) return 'test';
    if (!f.ready) return 'check';
    if (!has(e.p) && !has(e.gate)) return 'evalwait';
    return 'decide';
  };

  window.ssFlow = function (P, finals, here, themeQ) {
    P = P || {}; finals = A(finals);
    var tq = themeQ ? '&theme=' + themeQ : '', M = '/board/?view=mine' + tq, T = '/board/?view=tests' + tq;
    var cnt = function (s) { return finals.filter(function (c) { return ssStage(c) === s; }).length; };
    var S = [
      ['1 · Олох', P.backlog, 'цөөрөм + чиний оруулсан', 'mine', M],
      ['2 · Чиний нүд', nn(P.owner_wait) + nn(P.peek_wait), 'түргэн харц + карт хүлээж буй', 'mine', M],   /* MZ */
      ['3 · Эцсийн шалгалт', cnt('check'), 'судлаач · үнэ · Мөн/Биш', 'mine', M],
      ['4 · Үнэлгээ', cnt('evalwait'), 'ялах магадлал', 'tests', T],
      ['5 · Шийдвэр', cnt('decide'), 'тестэд авах эсэх', 'tests', T],
      ['6 · Тест', P.testing, 'явж байгаа', 'tests', T],
      ['7 · Дүн', num(P.won) + ' / ' + num(P.tested), 'ялсан / туршсан', 'tests', T]];
    return '<style>.ss-fl{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:0 0 6px}'
      + '.ss-fs{background:var(--s1);border:1px solid var(--ln);border-radius:11px;padding:9px 10px 8px;min-width:0;opacity:.5;display:block;color:inherit;text-decoration:none}'
      + '.ss-fs.on{opacity:1}.ss-fs.hot{border-color:var(--gold-ln);background:var(--gold-a);opacity:1}'
      + '.ss-fs u{text-decoration:none;display:block;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ss-fs b{display:block;font-size:19px;font-weight:700;margin-top:3px;font-variant-numeric:tabular-nums;line-height:1.1}'
      + '.ss-fs i{font-style:normal;display:block;font-size:10.5px;color:var(--ink2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ss-fp{display:flex;gap:6px;margin:0 0 14px;font-size:11px;color:var(--mut)}.ss-fp span{flex:3;border-top:2px solid var(--ln2);padding-top:3px}.ss-fp span+span{flex:4}.ss-fp span.on{border-top-color:var(--gold);color:var(--ink);font-weight:600}'
      + '@media(max-width:900px){.ss-fl{grid-template-columns:repeat(4,minmax(0,1fr))}.ss-fp{display:none}}@media(max-width:520px){.ss-fl{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>'
      + '<div class="ss-fl">' + S.map(function (s) {
        var on = s[3] === here, hot = on && typeof s[1] === 'number' ? nn(s[1]) > 0 && (s[0].indexOf('Олох') < 0) : false;
        return '<a href="' + s[4] + '" class="ss-fs' + (on ? ' on' : '') + (hot ? ' hot' : '') + '"><u>' + s[0] + '</u><b>' + (typeof s[1] === 'string' ? s[1] : num(s[1])) + '</b><i>' + s[2] + '</i></a>';
      }).join('') + '</div>'
      + '<div class="ss-fp"><span class="' + (here === 'mine' ? 'on' : '') + '">← «Хайлт» хуудас: олох ба шалгах</span><span class="' + (here === 'tests' ? 'on' : '') + '">«Тест» хуудас: үнэлэх, шийдэх, турших, дүгнэх →</span></div>';
  };

  window.ssEvalCss = function () {
    return (typeof ssSimCss === 'function' ? ssSimCss() : '') + '<style>.ev7{background:var(--s1);border:1px solid var(--ln);border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:var(--sh)}'
      + '.ev7 .et{display:grid;grid-template-columns:110px minmax(0,1fr) 240px;gap:16px;align-items:center}'
      + '.ev7 .ei{width:110px;height:110px;border-radius:12px;object-fit:cover;background:var(--s2);border:1px solid var(--ln)}.ev7 .ein{width:110px;height:110px;border-radius:12px;background:var(--s2);border:1px dashed var(--ln2);display:flex;align-items:center;justify-content:center;font-size:11.5px;color:var(--mut);text-align:center}'
      + '.ev7 h3{margin:0 0 4px;font-size:17px;line-height:1.3}.ev7 .es{font-size:12px;color:var(--mut)}'
      + '.ev7 .ec{display:inline-block;font-size:11.5px;padding:3px 9px;border-radius:99px;border:1px solid var(--ln2);margin:6px 6px 0 0}.ev7 .ec.g{color:var(--good);border-color:var(--good)}.ev7 .ec.w{color:var(--warn);border-color:var(--warn)}.ev7 .ec.c{color:var(--crit);border-color:var(--crit)}'
      + '.ev7 .ep{border:2px solid var(--gold-ln);border-radius:14px;padding:11px 13px;background:var(--gold-a)}.ev7 .ep.x{border-color:var(--ln2);background:var(--s2)}'
      + '.ev7 .ep .l{font-size:12px;color:var(--ink2)}.ev7 .ep .v{font-size:32px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}.ev7 .ep .v small{font-size:13px;font-weight:600;color:var(--ink2)}.ev7 .ep .r{font-size:11.5px;color:var(--ink2)}'
      + '.ev7 .eb{position:relative;height:9px;border-radius:6px;background:var(--s2);margin:7px 0 4px;border:1px solid var(--ln)}.ev7 .eb i{position:absolute;top:0;bottom:0;border-radius:6px;background:var(--gold)}.ev7 .eb em{position:absolute;top:-5px;width:3px;height:17px;background:var(--ink)}'
      + '.ev7 .e3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}'
      + '.ev7 .sp{border:1px solid var(--ln);border-radius:12px;padding:10px 12px;min-width:0}.ev7 .sp h4{margin:0;font-size:13px}.ev7 .sp .vd{font-size:12px;font-weight:600;margin:2px 0 6px}.ev7 .sp .vd.g{color:var(--good)}.ev7 .sp .vd.w{color:var(--warn)}.ev7 .sp .vd.c{color:var(--crit)}'
      + '.ev7 .sp ul{margin:0;padding-left:16px;font-size:12.3px;line-height:1.5;color:var(--ink2)}'
      + '.ev7 details.ef{margin-top:12px}.ev7 details.ef summary{cursor:pointer;font-size:13px;font-weight:600}'
      + '.ev7 .fr{display:grid;grid-template-columns:minmax(0,1.7fr) 56px minmax(0,1fr);gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--ln3);font-size:12.3px}'
      + '.ev7 .fr small{display:block;color:var(--mut);font-size:11px}.ev7 .fr .m{font-variant-numeric:tabular-nums;font-weight:700}.ev7 .fr .m.g{color:var(--good)}.ev7 .fr .m.c{color:var(--crit)}'
      + '.ev7 .fr .bar{height:8px;border-radius:5px;background:var(--s2);position:relative}.ev7 .fr .bar i{position:absolute;top:0;bottom:0;border-radius:5px}'
      + '.ev7 .eq{margin-top:12px;border-left:4px solid var(--warn);background:var(--s2);border-radius:0 10px 10px 0;padding:9px 13px;font-size:13px}'
      + '.ev7 .ew{margin-top:10px;border-left:3px solid var(--crit);background:var(--crit-a);border-radius:0 8px 8px 0;padding:8px 12px;font-size:12.3px}'
      + '.ev7 .eh{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.ev7 .eh.el{margin-top:8px}.ev7 .eh.el .bt{font-size:12.3px;padding:6px 11px}.ev7 .bt{font:inherit;font-size:13px;font-weight:600;padding:8px 14px;border-radius:10px;border:1px solid var(--ln2);background:var(--bg);color:var(--ink);cursor:pointer;text-decoration:none;display:inline-block}'
      + '.ev7 .bt.p{background:var(--ink);color:var(--bg);border-color:var(--ink)}.ev7 .bt.r{color:var(--crit)}.ev7 .bt[disabled]{opacity:.45;cursor:not-allowed}'
      + '.ev7 .fm{display:none;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;padding:10px 12px;border:1px dashed var(--ln2);border-radius:10px}.ev7 .fm.on{display:flex}.ev7 .fm input{font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--ln2);border-radius:8px;background:var(--bg);color:var(--ink);min-width:200px;flex:1}'
      + '.ev7 .eo{display:none;font-size:12.5px;margin-top:8px;padding:8px 12px;border-radius:9px;background:var(--s2)}.ev7 .eo.on{display:block}'
      + '@media(max-width:860px){.ev7 .et{grid-template-columns:84px minmax(0,1fr)}.ev7 .ei,.ev7 .ein{width:84px;height:84px}.ev7 .ep{grid-column:1/-1}.ev7 .e3{grid-template-columns:1fr}.ev7 .fr{grid-template-columns:minmax(0,1fr) 48px}.ev7 .fr .bar{display:none}}</style>';
  };

  var spec = function (icon, title, s, fallback) {
    s = s || {}; var lines = A(s.lines);
    var v = has(s.v) ? s.v : fallback, cl = s.tone === 'bad' ? 'c' : s.tone === 'warn' ? 'w' : has(s.v) ? 'g' : 'w';
    return '<div class="sp"><h4>' + icon + ' ' + title + '</h4><div class="vd ' + cl + '">' + esc(v) + '</div>'
      + (lines.length ? '<ul>' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  };

  /* c = wp_page-ийн finals мөр · o = {slots_full:bool, actions:bool} */
  window.ssEvalCard = function (c, o) {
    o = o || {}; var f = c.fin || {}, e = c.eval || {}, id = esc(c.id), st = ssStage(c);
    var img = http((c.val || {}).img), mn = c.mn || {}, sameN = nn(mn.same), p = has(e.p) ? nn(e.p) : null;
    var h = '<div class="ev7" data-w="' + id + '"><div class="et">'
      + (img ? '<img class="ei" src="' + img + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : nn((c.val || {}).peek_id) ? '<img class="ei" alt="" data-kimg="' + nn(c.val.peek_id) + '">' /* 12/08: «түргэн харц»-ын зураг (Хайлт дээр харагддаг байсан ч Тест дээр алга) */ : '<div class="ein">зураг алга</div>')
      + '<div style="min-width:0"><h3>' + esc(c.product) + '</h3><div class="es">'
      + (c.lane === 'owner' ? '<b>чиний олсон бараа</b>' : 'хайгч олсон') + (has(c.owner_pct) ? ' · чиний нүд ' + num(c.owner_pct) + '%' : '')
      + (has(e.at) ? ' · үнэлсэн ' + esc(String(e.at).slice(5, 16).replace('T', ' ')) : '') + '</div>'
      + (has(f.profit_mnt) ? '<span class="ec ' + (f.profit_ok ? 'g' : 'c') + '">ашиг ' + num(f.profit_mnt) + '₮ · ' + num(f.sell_mnt) + '₮-өөр</span>' : '')
      + '<span class="ec ' + (sameN > 5 ? 'c' : 'g') + '">Монголд «Мөн» ' + sameN + ' зарагч</span>'
      + (has(f.landed_mnt) ? '<span class="ec">буух ' + num(f.landed_mnt) + '₮</span>' : '') + '';
    /* NI 12/02 (эзэн): эх сурвалж руу орох холбоос ҮРГЭЛЖ харагдана — TikTok / EchoTik / Facebook / Instagram + бичлэг + 1688 */
    var dom = function (u) { var m = String(u || '').match(/^https?:\/\/(?:www\.|m\.)?([^\/]+)/i); var d = m ? m[1].toLowerCase() : '';
      return /tiktok/.test(d) ? 'TikTok' : /echotik/.test(d) ? 'EchoTik' : /facebook|fb\.watch/.test(d) ? 'Facebook' : /instagram/.test(d) ? 'Instagram' : /amazon/.test(d) ? 'Amazon' : /1688/.test(d) ? '1688' : d; };
    var vurl = http(c.video) || http((e.video || {}).url), surl = http(c.src);
    var lk = (surl ? '<a class="bt" href="' + surl + '" target="_blank" rel="noopener">🔗 Эх сурвалж · ' + esc(dom(surl)) + '</a>' : '')
      + (vurl && vurl !== surl ? '<a class="bt" href="' + vurl + '" target="_blank" rel="noopener">▶ Бичлэг · ' + esc(dom(vurl)) + '</a>' : '')
      + (http(f.offer_url) ? '<a class="bt" href="' + http(f.offer_url) + '" target="_blank" rel="noopener">🛒 1688' + (has(f.cny) ? ' · ¥' + esc(f.cny) : '') + '</a>' : '')
      /* T24 (12/08): бэлэн багцын бичлэгүүд — эзэн нээгээд татна */
      + A((f.pack || {}).videos).slice(0, 8).map(function (v, i) { return http(v && v.url) ? '<a class="bt" href="' + http(v.url) + '" target="_blank" rel="noopener" title="' + esc((v && v.what) || '') + '">🎬 Бичлэг ' + (i + 1) + ' · ' + esc((v && v.src) || dom(v.url)) + '</a>' : ''; }).join('')
      + (f.pack_ok ? '<span class="bt" style="opacity:1;color:var(--good);border-color:var(--good)">✅ Бэлэн багц</span>' : '')
      + (f.propose_close ? '<span class="bt" style="opacity:1;color:var(--warn);border-color:var(--warn)" title="' + esc(f.propose_close.why || '') + '">⚠ Судлаач хасахыг санал болгосон: ' + esc(String(f.propose_close.why || '').slice(0, 90)) + '</span>' : '');
    h += (lk ? '<div class="eh el">' + lk + '</div>' : '') + '</div>';
    if (p !== null) {
      var lo = nn(e.lo), hi = nn(e.hi);
      h += '<div class="ep"><div class="l">Тестэд ялах магадлал</div><div class="v">' + p + '%</div>'
        + '<div class="eb"><i style="left:' + lo + '%;width:' + Math.max(2, hi - lo) + '%"></i><em style="left:' + p + '%"></em></div>'
        + '<div class="r">хүрээ ' + lo + '–' + hi + '% · эхлэл ' + Math.round(nn(e.prior) * 100) + '% · <span title="12/08 Fable: урагш шалгагдаагүй — бодит тестийн дүнтэй хараахан тулгагдаагүй">урагш шалгагдаагүй</span></div></div>';
    } else if (has(e.gate)) h += '<div class="ep x"><div class="l">Магадлал тооцохгүй</div><div class="v"><small>' + esc(e.gate) + '</small></div></div>';
    else h += '<div class="ep x"><div class="l">Тестэд ялах магадлал</div><div class="v"><small>үнэлгээ хийгдэж байна</small></div><div class="r">хайгч эсвэл Claude бөглөнө</div></div>';
    h += '</div>';
    if (p !== null || has(e.gate)) {
      h += '<div class="e3">' + spec('🔎', 'Product Hunter', e.hunter, 'дүгнэлт алга') + spec('📦', 'Sourcing Specialist', e.sourcing, 'дүгнэлт алга') + spec('🛍', 'Merchandiser', e.merch, 'дүгнэлт алга') + '</div>';
      var stp = A(e.steps), ev = e.ev || {};
      if (stp.length) {
        h += '<details class="ef"' + (o.open ? ' open' : '') + '><summary>Магадлал хэрхэн гарсан бэ · эхлэл ' + Math.round(nn(e.prior) * 100) + '% → ' + (p === null ? '—' : p + '%') + '</summary>';
        stp.forEach(function (s) {
          var up = s.dir === 'up', m = nn(s.mult), w = up ? Math.min(100, (m - 1) / 2 * 100) : Math.min(100, (1 - m) * 100);
          h += '<div class="fr"><span>' + esc(s.label) + (ev[s.code] ? '<small>нотолгоо: ' + esc(ev[s.code]) + '</small>' : '') + '<small>' + esc(s.grade || '') + ' · ' + esc(s.src || '') + '</small></span>'
            + '<span class="m ' + (up ? 'g' : 'c') + '">×' + m + '</span><div class="bar"><i style="left:0;width:' + Math.max(4, Math.round(w)) + '%;background:var(--' + (up ? 'good' : 'crit') + ')"></i></div></div>';
        });
        h += '</details>';
      }
      if (has(e.question)) h += '<div class="eq"><b>Магадлалыг хамгийн их өөрчлөх асуулт:</b> ' + esc(e.question) + (has(e.asked_at) ? ' <span class="es">· Claude-д даалгасан</span>' : '') + '</div>';
    }
    if (typeof ssSimBlock === 'function') h += ssSimBlock(c);   /* SIM 12/08 */
    if (has(f.cost_note)) h += '<div class="ew"><b>1688 · анхаарах:</b> ' + esc(String(f.cost_note).slice(0, 240)) + (String(f.cost_note).length > 240 ? '…' : '') + '</div>';
    if (o.actions !== false && st === 'decide' || o.actions !== false && st === 'evalwait') {
      h += '<div class="eh">'
        + (function () { var sr = typeof ssSimReady !== 'function' || ssSimReady(c), why = o.slots_full ? 'зэрэг тестийн хязгаар дүүрсэн' : !sr ? ssSimWhy(c) : '';   /* SIM 12/08: самбар дуусаагүй бол «Тестэд авах» хаалттай */
            return '<button class="bt p ev-sel" data-w="' + id + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>Тестэд авах</button>'; })()
        + (has(e.question) && !has(e.asked_at) ? '<button class="bt ev-ask" data-w="' + id + '">Асуултыг судлуулах</button>' : '')
        + '<button class="bt r ev-drop" data-w="' + id + '">Хасах</button></div>'
        + (typeof ssSimReady === 'function' && !ssSimReady(c) && !o.slots_full ? '<div class="es" style="margin-top:6px">⏳ «Тестэд авах» нээгдэхийн өмнө: ' + esc(ssSimWhy(c)) + '</div>' : '')
        + '<div class="fm"><span style="font-size:12.5px">Хасах шалтгаан:</span><input class="ev-why" placeholder="яагаад — систем үүнээс суралцана"><button class="bt r ev-dropok" data-w="' + id + '">Тийм, хасах</button></div>';
    }
    return h + '<div class="eo" id="evo' + id + '"></div></div>';
  };

  window.ssEvalCal = function (cal) {
    cal = cal || {}; var R = A(cal.retro), F = A(cal.fwd);
    var done = F.filter(function (x) { return x.result === 'win' || x.result === 'loss'; });
    var hit = done.filter(function (x) { return (nn(x.p) >= 40) === (x.result === 'win'); }).length;
    var row = function (name, p, lo, hi, out) {
      var col = out === 'win' ? 'good' : out === 'loss' || out === 'stop' ? 'crit' : 'f3';
      return '<div class="cr"><span>' + esc(name) + '</span><div class="cb"><i style="left:' + nn(lo) + '%;width:' + Math.max(2, nn(hi) - nn(lo)) + '%"></i><em style="left:' + nn(p) + '%;background:var(--' + col + ')"></em></div><b>' + (has(p) ? nn(p) + '%' : '—') + '</b><span class="co" style="color:var(--' + col + ')">' + (out === 'win' ? 'ялсан' : out === 'loss' ? 'ялагдсан' : out === 'stop' ? 'зогсоосон' : 'явж байна') + '</span></div>';
    };
    return '<style>.ev7c{background:var(--s1);border:1px solid var(--ln);border-radius:16px;padding:16px 18px;margin-bottom:14px}.ev7c h4{margin:12px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)}'
      + '.ev7c .cr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,2fr) 44px 74px;gap:10px;align-items:center;font-size:12.5px;padding:4px 0}'
      + '.ev7c .cb{position:relative;height:10px;border-radius:6px;background:var(--s2)}.ev7c .cb i{position:absolute;top:0;bottom:0;border-radius:6px;background:var(--gold-a);border:1px solid var(--gold-ln)}.ev7c .cb em{position:absolute;top:-3px;width:4px;height:16px;border-radius:2px}'
      + '.ev7c .co{font-size:11.5px;font-weight:600}.ev7c p{font-size:12px;color:var(--mut);margin:8px 0 0}'
      + '@media(max-width:600px){.ev7c .cr{grid-template-columns:minmax(0,1fr) 40px 64px}.ev7c .cb{display:none}}</style>'
      + '<div class="ev7c"><div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:16px">Систем хэр зөв вэ</b><span style="font-size:12px;color:var(--mut)">'
      + (done.length ? 'урагшаа ' + hit + '/' + done.length + ' зөв (≥40% = «ялна» гэж үзвэл)' : 'урагшаа таамаг хараахан дүгнэгдээгүй — тест бүрээр нэмэгдэнэ') + '</span></div>'
      + '<h4>Урагшаа · тестээс ӨМНӨ хадгалсан таамаг</h4>' + (F.length ? F.map(function (x) { return row(x.name, x.p, x.p, x.p, x.result || (x.status === 'dropped' ? 'stop' : '')); }).join('') : '<p style="margin:0">Одоогоор алга — эхний үнэлгээтэй бараа тестэд ормогц энд гарна.</p>')
      + '<h4>Ретро · хойноос (үр дүнг мэдэж тохируулсан, баталгаа БИШ)</h4>' + R.map(function (x) { return row(x.name, x.p, x.lo, x.hi, x.out); }).join('')
      + '<p>Үржүүлэгчдийг 10 урагшаа тестийн дараа дахин тохируулна (эзний зөвшөөрлөөр). Магадлалыг DB тооцдог — хүн, AI тоо зохиодоггүй.</p></div>';
  };

  /* Тест хуудасны товчнууд (testsV6Client дотроос дуудагдана) */
  window.ssEvalBind = function (root, show, reload) {
    if (typeof ssSimBind === 'function') ssSimBind(root, reload);   /* SIM 12/08 */
    if (window.ssRpc) root.querySelectorAll('img.ei[data-kimg]').forEach(function (im) { window.ssRpc('wp_peek_img', { id: im.getAttribute('data-kimg') }).then(function (j) { if (j && typeof j.img === 'string' && /^(data:image\/|https:\/\/)/.test(j.img)) im.src = j.img; else im.outerHTML = '<div class="ein">зураг алга</div>'; }).catch(function () { im.outerHTML = '<div class="ein">зураг алга</div>'; }); });
    var rpc = function (body, btn, out) {
      if (typeof window.ssRpc !== 'function') { show(out, '⚠️ Хуудсаа дахин ачаална уу'); return Promise.reject(new Error('rpc')); }
      if (btn) { btn.disabled = true; btn.dataset.tx = btn.textContent; btn.textContent = '…'; }
      return window.ssRpc('test_ws_act', body).then(function (j) { if (!j || j.ok === false) throw new Error((j && j.error) || 'алдаа'); return j; })
        .catch(function (x) { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.tx; } show(out, '⚠️ ' + String(x.message || x).replace(/[<>&]/g, '')); throw x; });
    };
    var out = function (w) { return root.querySelector('#evo' + w); };
    root.querySelectorAll('.ev-sel').forEach(function (b) { b.addEventListener('click', function () {
      rpc({ do: 'wp_select', wp_id: +b.dataset.w }, b, out(b.dataset.w)).then(function () { show(out(b.dataset.w), '✓ Тестэд авлаа — «Тест явж байна» хэсэгт нээгдэнэ, Claude-д Telegram явлаа'); reload(800); }).catch(function () {}); }); });
    root.querySelectorAll('.ev-ask').forEach(function (b) { b.addEventListener('click', function () {
      rpc({ do: 'wp_ask', wp_id: +b.dataset.w }, b, out(b.dataset.w)).then(function () { show(out(b.dataset.w), '✓ Claude-д даалгалаа — хариу энэ карт дээр шинэчлэгдэнэ'); reload(900); }).catch(function () {}); }); });
    root.querySelectorAll('.ev-drop').forEach(function (b) { b.addEventListener('click', function () { var f = b.closest('.ev7').querySelector('.fm'); if (f) f.classList.toggle('on'); }); });
    root.querySelectorAll('.ev-dropok').forEach(function (b) { b.addEventListener('click', function () {
      var c = b.closest('.ev7'); rpc({ do: 'wp_drop', wp_id: +b.dataset.w, why: (c.querySelector('.ev-why') || {}).value || '' }, b, out(b.dataset.w)).then(function () { show(out(b.dataset.w), '✓ Хасагдлаа — шалтгаан хадгалагдсан'); reload(700); }).catch(function () {}); }); });
  };
})();
