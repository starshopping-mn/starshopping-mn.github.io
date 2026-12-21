/* ГАР ЗАХИАЛГА (блок OR1, 2026-12-16) — ?view=new. Эзэн: «захиалга бүртгэхэд маш хялбар болгож өг: зарагдаж буй бүх бараа, үнэ нь өөрөө орж ирдэг,
   үнийг өөрөө шивж болдог, утас, хаяг». n8n-ий хуучин /form/order (өнгө/хэмжээ, дүүрэг асуудаггүй) маягтыг орлоно.
   Унших: board_order_form {do: init | phone | addr} · Бичих: board_order_add (SQL: 2026-12-16-OR1-gar-zahialga). Хоёул түлхүүрээ өөрөө шалгана.
     · Барааг дарахад зарах үнэ нь бэлэн орно; үнийн нүдэнд дарж өөр үнэ шивж болно (хүргэгч яг тэр үнийг авна).
     · 8 оронтой утас → өмнөх хаяг, нээлттэй захиалга. Хаягаас дүүрэг/хороог өөрөө танина, буруу бол гараар сонгоно.
     · Нэг маягт = нэг uid: сүлжээ тасарч дахин дарсан ч давхар бүртгэгдэхгүй.
   Утас/хаяг энэ төхөөрөмжид ХАДГАЛАГДАХГҮЙ (app.js: fresh — stash хийхгүй). Классууд no- угтвартай, өнгө = board.css токен (хуучин, шилэн загварт хоёуланд нь). */
(function () {
  'use strict';
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function com(v) { return (Number(v) || 0).toLocaleString('en-US'); }
  function short(s) { return String(s || '').split(/ · | \(/)[0]; }
  function dig(s) { return String(s || '').replace(/\D/g, ''); }
  function $(id) { return document.getElementById(id); }
  function img(u) { return u ? String(u).replace(/-1200\.webp$/, '-400.webp') : ''; }
  function newId() { var a = new Uint8Array(12); crypto.getRandomValues(a); return 'f' + Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  var UB = ['Баянзүрх', 'Баянгол', 'Сонгинохайрхан', 'Хан уул', 'Сүхбаатар', 'Чингэлтэй', 'Налайх', 'Багануур', 'Багахангай'];

  var CSS = '.no{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:14px;align-items:start}.no-p{padding:20px 22px;min-width:0}body:not([data-gxv]) .nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}body:not([data-gxv]) .nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600;text-decoration:none}body:not([data-gxv]) .nav a.on{background:var(--ink);color:var(--bg)}body:not([data-gxv]){font-family:system-ui,-apple-system,sans-serif}body:not([data-gxv]) .no-p{background:var(--s1);border:1px solid var(--ln);border-radius:var(--r)}'
    + '.no h2{margin:0;padding:0;border:0;font:700 16px/1.3 inherit;font-size:16px;font-weight:700;letter-spacing:-.01em;color:var(--ink);text-transform:none;display:flex;align-items:center;gap:9px}.no h2::before,.no h2::after{display:none!important}.no h2 i{flex:0 0 auto;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:700 12.5px/1 inherit;font-style:normal;font-size:12.5px;background:var(--s2);color:var(--ink2)}.no h2.ok i{background:var(--good-a);color:var(--good)}.no h2 small{margin-left:auto;font-size:12.5px;font-weight:500;color:var(--mut)}'
    + '.no button{font-family:inherit;cursor:pointer}.no-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:10px;margin-top:14px}'
    + '.no-t{position:relative;display:flex;flex-direction:column;text-align:left;padding:0;border:0;border-radius:18px;overflow:hidden;background:var(--s2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--ln);transition:transform .15s,box-shadow .15s}.no-t:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--ln2)}.no-t:active{transform:scale(.98)}.no-t.on{box-shadow:inset 0 0 0 2px var(--gold)}'
    + '.no-t img,.no-t .im{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--s2)}.no-t>span{padding:10px 12px 12px;display:block}.no-t b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13.5px;font-weight:600;line-height:1.35;min-height:36px}.no-t em{display:block;font-style:normal;font-size:16px;font-weight:700;margin-top:6px;font-variant-numeric:tabular-nums}.no-t small{display:block;font-size:12px;color:var(--mut);margin-top:2px}.no-t small.nw{color:var(--warn)}'
    + '.no-t u{position:absolute;right:8px;top:8px;min-width:26px;height:26px;box-sizing:border-box;padding:0 7px;border-radius:99px;display:grid;place-items:center;text-decoration:none;font-size:13px;font-weight:700;background:var(--gold);color:var(--on-bm)}'
    + '.no-s+.no-s{margin-top:22px;padding-top:20px;border-top:1px solid var(--ln)}.no-e{margin:12px 0 0;padding:18px;border-radius:16px;border:1.5px dashed var(--ln2);color:var(--mut);font-size:13.5px;text-align:center}'
    + '.no-i{margin-top:12px;padding:13px 14px;border-radius:18px;background:var(--s2);box-shadow:inset 0 0 0 1px var(--ln)}.no-i.bad{box-shadow:inset 0 0 0 1.5px var(--crit)}.no-ih{display:flex;align-items:center;gap:11px}.no-ih img{width:42px;height:42px;border-radius:12px;object-fit:cover;flex:0 0 auto}.no-ih b{flex:1;min-width:0;font-size:14px;font-weight:600;line-height:1.35}'
    + '.no-x{flex:0 0 auto;width:36px;height:36px;border:0;border-radius:12px;background:none;color:var(--mut);font-size:20px;line-height:1}.no-x:hover{background:var(--s2);color:var(--ink)}'
    + '.no-c{display:flex;flex-wrap:wrap;gap:7px;margin-top:11px}.no-c button{min-height:38px;padding:7px 13px;border-radius:99px;border:0;background:var(--s2);box-shadow:inset 0 0 0 1px var(--ln2);color:var(--ink);font-size:13px;font-weight:600}.no-c button small{font-weight:500;color:var(--mut);margin-left:5px;font-variant-numeric:tabular-nums}.no-c button:hover{box-shadow:inset 0 0 0 1px var(--gold)}.no-c button.on{background:var(--gold);color:var(--on-bm);box-shadow:none}.no-c button.on small{color:inherit;opacity:.75}.no-c button.z{opacity:.55}'
    + '.no-r{display:flex;align-items:flex-end;gap:12px;margin-top:12px;flex-wrap:wrap}.no-q{display:flex;align-items:center;border-radius:14px;box-shadow:inset 0 0 0 1px var(--ln2);height:46px}.no-q button{width:44px;height:46px;border:0;background:none;color:var(--ink);font-size:20px;border-radius:14px}.no-q button:hover{background:var(--s2)}.no-q b{min-width:26px;text-align:center;font-size:16px;font-variant-numeric:tabular-nums}'
    + '.no-m{position:relative;flex:1 1 130px;min-width:120px}.no-m input{padding-right:34px!important;font-weight:700!important;font-variant-numeric:tabular-nums}.no-m span{position:absolute;right:14px;bottom:13px;color:var(--mut);font-size:15px;pointer-events:none}.no-l{display:block;font-size:12px;font-weight:500;color:var(--mut);margin:0 0 5px 2px}'
    + '.no input,.no textarea{display:block;width:100%;box-sizing:border-box;height:46px;margin:0;padding:0 14px;border:0;border-radius:14px;background:var(--no-f);box-shadow:inset 0 0 0 1px var(--ln2);color:var(--ink);font:500 16px/1.4 inherit;font-family:inherit;font-size:16px;outline:0}.no{--no-f:var(--s2)}body[data-gxv] .no{--no-f:rgba(0,0,0,.22)}.no textarea{height:78px;padding:11px 14px;resize:vertical}.no input:focus,.no textarea:focus{box-shadow:inset 0 0 0 2px var(--gold)}.no .bad input,.no .bad textarea{box-shadow:inset 0 0 0 2px var(--crit)}.no ::placeholder{color:var(--mut);opacity:.75}'
    + '.no-h{margin-top:9px;font-size:13px;line-height:1.5;color:var(--ink2)}.no-h b{color:var(--ink)}.no-h button{border:0;border-radius:99px;padding:7px 13px;margin:4px 6px 0 0;background:var(--gold-a);color:var(--gold);font-size:12.5px;font-weight:700}.no-h.nw{color:var(--warn)}'
    + '.no-d{display:flex;align-items:center;gap:10px;margin-top:11px;padding:9px 9px 9px 14px;border-radius:14px;background:var(--good-a);color:var(--ink);font-size:14px;font-weight:600}.no-d span{flex:1;min-width:0}.no-d button{border:0;border-radius:99px;padding:8px 13px;background:var(--s2);color:var(--ink);font-size:12.5px;font-weight:600}'
    + '.no-k{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px;margin-top:10px;max-height:190px;overflow-y:auto}.no-k button{height:42px;border:0;border-radius:12px;background:var(--s2);box-shadow:inset 0 0 0 1px var(--ln);color:var(--ink);font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}.no-k button:hover{box-shadow:inset 0 0 0 1.5px var(--gold)}.no-k.nr{grid-template-columns:minmax(0,1fr)}.no-k.nr button{text-align:left;padding:0 13px}'
    + '.no-pay{display:flex;gap:8px;margin-top:12px}.no-pay button{flex:1;min-height:48px;border:0;border-radius:14px;background:var(--s2);box-shadow:inset 0 0 0 1px var(--ln2);color:var(--ink2);font-size:13.5px;font-weight:600;padding:6px 10px}.no-pay button.on{box-shadow:inset 0 0 0 2px var(--gold);color:var(--ink)}'
    + '.no-b{position:sticky;bottom:0;margin-top:18px}.no-go{width:100%;min-height:56px;border:0;border-radius:18px;background:var(--gold);color:var(--on-bm);font-size:17px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;box-shadow:0 10px 26px rgba(0,0,0,.28)}body[data-gxv] .no-go{background:linear-gradient(165deg,var(--gxa2),var(--gxa) 75%);box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 10px 26px rgba(0,0,0,.35)}.no-go:hover{filter:brightness(1.06)}.no-go:disabled{opacity:.6;cursor:default}'
    + '.no-er{margin:14px 0 0;padding:12px 14px;border-radius:14px;background:var(--crit-a);color:var(--ink);font-size:14px;line-height:1.5}.no-er button{display:block;width:100%;margin-top:10px;min-height:44px;border:0;border-radius:12px;background:var(--s2);box-shadow:inset 0 0 0 1px var(--ln2);color:var(--ink);font-size:13.5px;font-weight:700}'
    + '.no-ok{max-width:520px;margin:4vh auto 0;padding:34px 28px;text-align:center}.no-ok .nc{width:74px;height:74px;margin:0 auto 18px;border-radius:50%;display:grid;place-items:center;background:var(--good-a);color:var(--good)}.no-ok .nc svg{width:38px;height:38px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.no-ok h2{display:block;font-size:24px}.no-ok p{margin:10px 0 0;color:var(--ink2);font-size:14.5px;line-height:1.55}.no-ok ul{list-style:none;margin:18px 0 0;padding:0;text-align:left}.no-ok li{display:flex;gap:12px;justify-content:space-between;padding:11px 2px;border-top:1px solid var(--ln);font-size:14px}.no-ok li span{color:var(--mut);font-variant-numeric:tabular-nums;white-space:nowrap}.no-ok .nb{display:flex;gap:10px;margin-top:24px}.no-ok .nb>*{flex:1;min-height:50px;display:grid;place-items:center;border:0;border-radius:16px;font-size:14.5px;font-weight:700;text-decoration:none}.no-ok .nb a{background:var(--s2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--ln2)}.no-ok .nb button{background:var(--gold);color:var(--on-bm)}'
    + '@media(max-width:1080px){.no{grid-template-columns:minmax(0,1fr)}}@media(max-width:980px){.no-b{bottom:calc(88px + env(safe-area-inset-bottom,0px))}}@media(max-width:760px){.no{gap:10px}.no-p{padding:16px 14px}.no-g{grid-template-columns:repeat(2,minmax(0,1fr))}.no-ok{padding:26px 18px}}';

  window.renderNew = function (d, q) {
    var glass = !!(window.ssGlass && window.ssGlass.on({})), P = Array.isArray(d.products) ? d.products : [];
    window.__noD = { p: P, d: (d.districts && d.districts.districts) || [], s: (d.districts && d.districts.split) || {} };   /* NXS2 */
    var inner = '<div class="no" id="no"><section class="gxp no-p"><h2 id="noH1"><i>1</i>Бараа<small>дарж нэмнэ</small></h2><div class="no-g" id="noG"></div></section>'
      + '<section class="gxp no-p" id="noF"></section></div><scr' + 'ipt>window.ssNewBoot&&window.ssNewBoot()</scr' + 'ipt>';
    return '<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>Гар захиалга · Starshopping</title><style>' + CSS + '</style></head><body>'
      + (glass ? '<div data-gx-bare>' + inner + '</div>' : '<div class="w" style="padding-top:16px;padding-bottom:60px">' + (typeof window.ssNav === 'function' ? window.ssNav('new', (q && q.theme) || '') : '') + inner + '</div>') + '</body></html>';
  };

  window.ssNewBoot = function () {
    var D = window.__noD || { p: [], d: [], s: {} }, F = $('noF'), G = $('noG'), S, tP = 0, tA = 0, seqP = 0, seqA = 0;
    if (!F || !G) return;
    function fresh() { S = { uid: newId(), items: [], phone: '', name: '', addr: '', dist: '', man: false, pick: '', find: '', paid: false, who: null, zone: null, err: null, busy: false }; }
    fresh();
    function prod(id) { return D.p.filter(function (p) { return p.id === id; })[0]; }
    function lab(p, s) { var one = p.skus.every(function (x) { return x.color === p.skus[0].color; }); return (one && s.size ? s.size : [s.color, s.size].filter(Boolean).join(' · ')) || 'Энгийн'; }
    function total() { return S.items.reduce(function (a, i) { return a + (Number(i.price) || 0) * i.qty; }, 0); }
    function left(p) { return p.skus.reduce(function (a, s) { return a + Math.max(0, Number(s.free) || 0); }, 0); }

    function grid() {
      G.innerHTML = D.p.length ? D.p.map(function (p) {
        var n = S.items.filter(function (i) { return i.p === p.id; }).reduce(function (a, i) { return a + i.qty; }, 0), f = left(p);
        return '<button type="button" class="no-t' + (n ? ' on' : '') + '" data-add="' + esc(p.id) + '">' + (p.img ? '<img alt="" src="' + esc(img(p.img)) + '" data-full="' + esc(p.img) + '">' : '<i class="im"></i>') + (n ? '<u>' + n + '</u>' : '')
          + '<span><b>' + esc(short(p.name)) + '</b><em>' + com(p.price) + '₮</em>' + (p.mode === 'live' ? '<small' + (f < 1 ? ' class="nw">дууссан' : '>' + f + ' ш бэлэн') + '</small>' : '<small class="nw">захиалгаар · ~' + (Number(p.days) || 14) + ' хоног</small>') + '</span></button>';
      }).join('') : '<p class="no-e">Зарагдаж буй бараа алга.</p>';
      G.querySelectorAll('img').forEach(function (m) { m.onerror = function () { m.onerror = null; m.src = m.dataset.full; }; });
    }
    function itemsHTML() {
      if (!S.items.length) return '<p class="no-e">Бараагаа дарж сонгоно уу</p>';
      return S.items.map(function (i, k) {
        var p = prod(i.p), multi = p.skus.length > 1, ch = Number(i.price) !== Number(p.price);
        return '<div class="no-i' + (i.bad ? ' bad' : '') + '" data-k="' + k + '"><div class="no-ih">' + (p.img ? '<img alt="" src="' + esc(img(p.img)) + '">' : '') + '<b>' + esc(short(p.name)) + '</b><button type="button" class="no-x" data-del="' + k + '" aria-label="Хасах">×</button></div>'
          + (multi ? '<div class="no-c">' + p.skus.map(function (s) { var f = Number(s.free) || 0, lv = p.mode === 'live'; return '<button type="button" data-sku="' + esc(s.id) + '" data-k="' + k + '" class="' + (i.s === s.id ? 'on' : '') + (lv && f < 1 ? ' z' : '') + '">' + esc(lab(p, s)) + (lv ? '<small>' + (f > 0 ? f : 'дууссан') + '</small>' : '') + '</button>'; }).join('') + '</div>' : '')
          + '<div class="no-r"><div><span class="no-l">Тоо</span><div class="no-q"><button type="button" data-q="-1" data-k="' + k + '" aria-label="Хасах">−</button><b>' + i.qty + '</b><button type="button" data-q="1" data-k="' + k + '" aria-label="Нэмэх">+</button></div></div>'
          + '<label class="no-m"><span class="no-l" style="position:static;pointer-events:auto">Нэгж үнэ</span><input data-price="' + k + '" inputmode="numeric" autocomplete="off" value="' + com(i.price) + '"><span>₮</span></label></div>'
          + '<div class="no-h" data-ph="' + k + '"' + (ch ? '' : ' hidden') + '>' + priceNote(p) + '</div></div>';
      }).join('');
    }
    function priceNote(p) { return 'Ердийн үнэ ' + com(p.price) + '₮ <button type="button" data-std="1">Буцаах</button>'; }
    function phoneHTML() {
      var w = S.who; if (!w) return ''; if (!w.found) return '<div class="no-h">Шинэ хэрэглэгч</div>';
      var o = Array.isArray(w.open) ? w.open : [], h = '<div class="no-h"><b>' + esc(w.name || 'Хуучин хэрэглэгч') + '</b> · ' + (Number(w.orders) || 0) + ' захиалгатай';
      if (w.address && S.addr !== w.address) h += '<br><button type="button" data-old="1">Өмнөх хаягийг тавих: ' + esc(String(w.address).slice(0, 46)) + '</button>';
      h += '</div>'; if (o.length) h += '<div class="no-h nw">Явж буй захиалга: ' + o.slice(0, 3).map(function (x) { return esc(short(x.name)) + ' (' + esc(x.ref) + ')'; }).join(', ') + '</div>';
      return h;
    }
    function distHTML() {
      if (S.dist && !S.pick) return '<div class="no-d"><span>✓ ' + esc(S.dist.indexOf('|') > 0 ? S.dist.replace('|', ' · ') + ' тал' : S.dist) + '</span><button type="button" data-pick="?">Солих</button></div>' + (S.zone && S.zone.out ? '<div class="no-h nw">' + esc(S.zone.label || 'Хүргэлтийн бүсээс гадуур байж магадгүй') + '</div>' : '');
      var h = '<div class="no-c">' + UB.concat(['Орон нутаг']).map(function (x) { return '<button type="button" data-pick="' + x + '" class="' + (S.pick === x ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>';
      if (S.pick === 'Орон нутаг') h += '<input id="noR" style="margin-top:10px" autocomplete="off" placeholder="Аймаг эсвэл сумын нэр" value="' + esc(S.find) + '"><div class="no-k nr" id="noRl">' + ruralHTML() + '</div>';
      else if (S.pick && S.pick !== '?') h += '<div class="no-k">' + D.d.filter(function (x) { return x.indexOf(S.pick + ' ') === 0; }).map(function (x) { var k = esc(x.slice(S.pick.length + 1).replace('-р хороо', '')), sp = (D.s || {})[x]; if (sp && sp.length > 1) return sp.map(function (p) { return '<button type="button" data-dist="' + esc(x + '|' + p) + '">' + k + ' · ' + esc(p) + '</button>'; }).join(''); return '<button type="button" data-dist="' + esc(x) + '">' + k + '</button>'; }).join('') + '</div>';
      return h;
    }
    function ruralHTML() { var v = S.find.trim().toLowerCase(); return D.d.filter(function (x) { return x.indexOf('Орон нутаг') === 0 && (!v || x.toLowerCase().indexOf(v) >= 0); }).slice(0, 40).map(function (x) { return '<button type="button" data-dist="' + esc(x) + '">' + esc(x.replace(/^Орон нутаг ?/, '') || x) + '</button>'; }).join('') || '<span class="no-h">Олдсонгүй</span>'; }
    function label() { return S.busy ? 'Бүртгэж байна…' : S.items.length ? 'Бүртгэх · ' + com(total()) + '₮' : 'Бүртгэх'; }

    function draw() {
      F.innerHTML = '<div class="no-s"><h2>Сонгосон бараа</h2><div id="noI">' + itemsHTML() + '</div></div>'
        + '<div class="no-s"><h2 id="noH2"><i>2</i>Утас</h2><div style="margin-top:12px" id="noPw"><input id="noP" type="tel" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="8 оронтой дугаар" aria-label="Утас" value="' + esc(S.phone) + '"></div><div id="noW"></div></div>'
        + '<div class="no-s"><h2 id="noH3"><i>3</i>Хаяг<small>дүүрэг, хороог өөрөө танина</small></h2><div style="margin-top:12px" id="noAw"><textarea id="noA" autocomplete="off" placeholder="Ж: БЗД 14-р хороо, 45 байр, 2 орц, 3 тоот" aria-label="Хаяг">' + esc(S.addr) + '</textarea></div><div id="noDw"></div></div>'
        + '<div class="no-s"><h2 class="ok"><i>4</i>Төлбөр</h2><div class="no-pay" id="noPay"></div></div>'
        + '<div id="noE"></div><div class="no-b"><button type="button" class="no-go" id="noGo"></button></div>';
      upd();
    }
    function upd() {   /* бичиж буй талбарт хүрэхгүй хэсгүүд */
      $('noW').innerHTML = phoneHTML(); $('noDw').innerHTML = distHTML();
      $('noPay').innerHTML = '<button type="button" data-paid="0" class="' + (S.paid ? '' : 'on') + '">Хүргэхэд авна</button><button type="button" data-paid="1" class="' + (S.paid ? 'on' : '') + '">Урьдчилж төлсөн</button>';
      $('noH2').className = dig(S.phone).length === 8 ? 'ok' : ''; $('noH3').className = S.dist && S.addr.trim() ? 'ok' : '';
      var e = S.err; $('noE').innerHTML = e ? '<div class="no-er" role="alert">' + esc(e.t) + (e.b ? '<button type="button" data-again="' + e.k + '">' + esc(e.b) + '</button>' : '') + '</div>' : '';
      $('noPw').className = e && e.f === 'phone' ? 'bad' : ''; $('noAw').className = e && e.f === 'addr' ? 'bad' : '';
      var g = $('noGo'); g.textContent = label(); g.disabled = S.busy; if (window.ssGlass) window.ssGlass.kick();
    }
    function items() { $('noI').innerHTML = itemsHTML(); $('noH1').className = S.items.length ? 'ok' : ''; grid(); upd(); }
    function fail(t, f, k, b) { S.err = { t: t, f: f, k: k, b: b }; S.busy = false; upd(); var el = $(f === 'phone' ? 'noP' : f === 'addr' ? 'noA' : 'noE'); if (el.focus && f) el.focus(); $('noE').scrollIntoView({ block: 'center', behavior: 'smooth' }); }

    function lookPhone() {
      clearTimeout(tP); var ph = dig(S.phone), my = ++seqP; S.who = null; if (ph.length !== 8) return upd();
      tP = setTimeout(function () { window.ssRpc('board_order_form', { do: 'phone', phone: ph }).then(function (r) {
        if (my !== seqP) return; S.who = r && r.ok ? r : null;
        if (S.who && S.who.found && S.who.address && !S.addr.trim()) useOld(); upd();
      }, function () { /* заавал биш */ }); }, 200);
    }
    function useOld() { var w = S.who; S.addr = w.address || ''; $('noA').value = S.addr; if (w.district_full && D.d.indexOf(w.district_full) >= 0) { var sp = (D.s || {})[w.district_full], m = sp ? /^(.{1,40}?) тал · /.exec(S.addr) : null; if (!sp) { S.dist = w.district_full; S.man = true; S.pick = ''; } else if (m && sp.indexOf(m[1]) >= 0) { S.dist = w.district_full + '|' + m[1]; S.addr = S.addr.slice(m[0].length); $('noA').value = S.addr; S.man = true; S.pick = ''; } else { S.dist = ''; S.man = true; S.pick = w.district_full.replace(/ \d+-р хороо$/, ''); } } else { S.man = false; lookAddr(); } }
    function lookAddr() {
      clearTimeout(tA); var a = S.addr.trim(), my = ++seqA; if (S.man || a.length < 5) return;
      tA = setTimeout(function () { window.ssRpc('board_order_form', { do: 'addr', address: a }).then(function (r) {
        if (my !== seqA || S.man || !r || !r.ok) return; var x = r.addr || {}, f = x.district_full; S.zone = r.zone;
        var sp2 = f ? (D.s || {})[f] : null, hit = sp2 ? sp2.filter(function (p) { return String(S.addr || '').toLowerCase().indexOf(p.toLowerCase()) >= 0; }) : [];   /* NXS2: хуваагдсан хороо → талаа сонгуулна */
        if (f && D.d.indexOf(f) >= 0 && x.need !== 'soum' && (!sp2 || hit.length === 1)) { S.dist = sp2 ? f + '|' + hit[0] : f; S.pick = ''; }
        else { S.dist = ''; if (x.district) S.pick = x.district; else if (x.rural) { S.pick = 'Орон нутаг'; S.find = f ? String(f).replace(/^Орон нутаг ?/, '') : ''; } }
        upd();
      }, function () { /* гараар сонгоно */ }); }, 450);
    }

    function send(opt) {
      if (S.busy) return; opt = opt || {}; S.err = null; S.items.forEach(function (i) { i.bad = false; });
      if (!S.items.length) return fail('Эхлээд бараагаа сонгоно уу.', '');
      var miss = S.items.filter(function (i) { return !i.s; }); if (miss.length) { miss.forEach(function (i) { i.bad = true; }); items(); fail('«' + short(prod(miss[0].p).name) + '» — өнгө эсвэл хэмжээгээ сонгоно уу.', ''); return; }
      if (dig(S.phone).length !== 8) return fail('Утасны дугаар 8 оронтой байх ёстой.', 'phone');
      if (!S.addr.trim()) return fail('Хаягаа бичнэ үү: байр, орц, тоот.', 'addr');
      if (!S.dist) return fail('Дүүрэг, хороогоо сонгоно уу.', '');
      S.busy = true; upd();
      var sum = {}; S.items.forEach(function (i) { var k = i.s + '|' + i.price; if (sum[k]) sum[k].qty += i.qty; else sum[k] = { product_id: i.p, sku_id: i.s, qty: i.qty, price: Number(i.price) }; });
      window.ssRpc('board_order_add', { uid: S.uid, phone: dig(S.phone), district_full: S.dist.split('|')[0], address: (S.dist.indexOf('|') > 0 ? S.dist.split('|')[1] + ' тал · ' + S.addr.trim().replace(/^[^·]{1,40} тал *· */, '') : S.addr.trim()), prepaid: S.paid, force: !!opt.force, backorder: !!opt.back, items: Object.keys(sum).map(function (k) { return sum[k]; }) })
        .then(function (r) {
          if (r && r.ok) return done(r);
          var e = (r && r.error) || '', t = (r && r.message) || 'Бүртгэж чадсангүй.';
          if (e === 'dup') return fail(t, '', 'force', 'Тийм, дахин нэг захиалга бүртгэ');
          if (e === 'sku_out_of_stock') { S.items.forEach(function (i) { i.bad = i.s === r.sku_id; }); items(); return fail(t, '', 'back', 'Нөөц захиалгаар бүртгэ (~10–14 хоног)'); }
          fail(t, e === 'phone' ? 'phone' : e === 'address' ? 'addr' : '');
        }, function (er) { fail('Сүлжээний алдаа (' + er.message + '). Дахин дарна уу — давхар бүртгэгдэхгүй.', ''); });
    }
    function done(r) {
      var L = S.items.map(function (i) { var p = prod(i.p), s = p.skus.filter(function (x) { return x.id === i.s; })[0]; return '<li><b>' + esc(short(p.name)) + (p.skus.length > 1 ? ' · ' + esc(lab(p, s)) : '') + '</b><span>' + i.qty + ' × ' + com(i.price) + '₮</span></li>'; }).join('');
      var refs = (r.orders || []).map(function (o) { return o.ref; }).join(', '), wait = S.items.some(function (i) { return prod(i.p).mode !== 'live'; });
      $('no').innerHTML = '<section class="gxp no-p no-ok" style="grid-column:1/-1;width:100%;box-sizing:border-box"><div class="nc"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></div><h2>Бүртгэгдлээ · ' + com(r.total === undefined || r.total === null ? total() : r.total) + '₮</h2><p>' + esc(dig(S.phone)) + ' · ' + esc(S.dist) + '<br>' + esc(refs) + '</p><ul>' + L + '</ul>'
        + '<p>' + (wait ? 'Захиалгаар ирэх бараа ирмэгцээ хүргэлтэд автоматаар орно.' : 'Бараа хүрэлцээтэй бол Nexpress-ийн дараалалд автоматаар орно.') + (S.paid ? ' Төлсөн тул хүргэгч мөнгө авахгүй.' : '') + '</p><div class="nb"><a href="/board/?view=orders&amp;q=' + esc(dig(S.phone)) + '">Захиалгыг харах</a><button type="button" id="noN">Дараагийн захиалга</button></div></section>';
      window.scrollTo({ top: 0 }); $('noN').onclick = function () { location.href = '/board/?view=new'; };
      if (window.ssGlass) window.ssGlass.mount();
    }

    G.onclick = function (e) {
      var b = e.target.closest('[data-add]'); if (!b) return; var p = prod(b.dataset.add); S.err = null;
      var same = S.items.filter(function (i) { return i.p === p.id; })[0];
      if (same && p.skus.length === 1) same.qty++; else S.items.push({ p: p.id, s: p.skus.length === 1 ? p.skus[0].id : '', qty: 1, price: p.price });
      items(); if (window.matchMedia('(max-width:1080px)').matches) { var L = F.querySelectorAll('.no-i'); if (L.length) L[L.length - 1].scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    };
    F.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var t = b.dataset;
      if (b.id === 'noGo') return send();
      if (t.again) return send(t.again === 'force' ? { force: true } : { back: true });
      if (t.del !== undefined) { S.items.splice(+t.del, 1); S.err = null; return items(); }
      if (t.sku) { var i = S.items[+t.k]; i.s = t.sku; i.bad = false; S.err = null; return items(); }
      if (t.q) { var j = S.items[+t.k]; j.qty = Math.max(1, Math.min(50, j.qty + Number(t.q))); return items(); }
      if (t.std) { var k = +b.closest('[data-ph]').dataset.ph; S.items[k].price = prod(S.items[k].p).price; return items(); }
      if (t.old) { useOld(); return upd(); }
      if (t.paid) { S.paid = t.paid === '1'; return upd(); }
      if (t.pick) { S.pick = t.pick; S.find = ''; return upd(); }
      if (t.dist) { S.dist = t.dist; S.pick = ''; S.man = true; S.zone = null; S.err = null; return upd(); }
    };
    F.oninput = function (e) {
      var x = e.target, t = x.dataset;
      if (x.id === 'noP') { S.phone = x.value; if (S.err && S.err.f === 'phone') S.err = null; return lookPhone(); }
      if (x.id === 'noA') { S.addr = x.value; if (S.err && S.err.f === 'addr') S.err = null; if (!S.addr.trim()) { S.man = false; S.dist = ''; S.pick = ''; } upd(); return lookAddr(); }
      if (x.id === 'noR') { S.find = x.value; $('noRl').innerHTML = ruralHTML(); return; }
      if (t.price !== undefined) {
        var i = S.items[+t.price], p = prod(i.p), v = Math.min(20000000, Number(dig(x.value)) || 0); i.price = v; x.value = dig(x.value) === '' ? '' : com(v);
        F.querySelector('[data-ph="' + t.price + '"]').hidden = v === Number(p.price); $('noGo').textContent = label(); if (window.ssGlass) window.ssGlass.kick();
      }
    };
    F.addEventListener('focusin', function (e) { if (e.target.dataset && e.target.dataset.price !== undefined) setTimeout(function () { e.target.select(); }, 0); });
    F.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'noP') { e.preventDefault(); $('noA').focus(); } });
    grid(); draw();
  };
})();
