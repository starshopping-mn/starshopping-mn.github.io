/* УРСГАЛ (блок GX, 2026-12-16) — ?view=flow. Захиалга бүр ямар шатан дээр байгааг нэг дэлгэцэд. Зөвхөн уншина; карт дарвал «Захиалга» хуудас нээгдэнэ.
   Өгөгдөл: orders2 (сүүлийн 400 захиалга). Шат = order_stage(); «Замд» = баталгаажсан + shipped_at. Баганын толгойн тоо = бүх захиалгаар (counts), карт = сүүлийнх. */
(function () {
  window.renderFlow = function (d) {
    var X = window.ssGx, G = window.ssGlass, esc = G.esc, A = X.A, n = X.n, O = A(d.orders).filter(function (o) { return !o.is_test; }), C = d.counts || {};
    var road = function (o) { return o.stage === 'confirmed' && o.shipped_at; };
    var S = [['lead', 'Сонирхол', 'rgba(255,246,236,.5)', 'placed_at'], ['order', 'Хаягтай', 'var(--warn)', 'placed_at'], ['ready', 'Баталгаатай', 'var(--blue)', 'placed_at'], ['road', 'Замд', 'var(--f3)', 'shipped_at'], ['delivered', 'Хүргэгдсэн', 'var(--good)', 'delivered_at'], ['paid', 'Мөнгө орсон', 'var(--gxa)', 'paid_at']];
    var B = {}; S.forEach(function (s) { B[s[0]] = []; });
    O.forEach(function (o) { var k = o.stage === 'confirmed' ? (road(o) ? 'road' : 'ready') : o.stage; if (B[k]) B[k].push(o); });
    var val = function (a) { return a.reduce(function (s, o) { return s + n(o.amount_mnt); }, 0); };
    var act = B.order.concat(B.ready, B.road), done = B.delivered.length + B.paid.length, can = O.filter(function (o) { return o.stage === 'cancelled'; }).length;
    var late = B.order.filter(function (o) { return Date.now() - new Date(o.placed_at) > 864e5; }).length;
    var h = '<div class="gxfs">' + [['Явж буй захиалга', act.length + '<small>ш</small>', G.money(val(act))], ['Хүргэгдсэн, мөнгө хүлээж буй', X.mm(val(B.delivered)), B.delivered.length + ' захиалга'], ['Хүлээлгэсэн', late + '<small>ш</small>', '24+ цаг баталгаажаагүй'], ['Сүүлийн ' + O.length + '-аас цуцлагдсан', O.length ? Math.round(can / O.length * 100) + '<small>%</small>' : '—', can + ' захиалга']].map(function (k) { return '<section class="gxp"><div class="gxc">' + k[0] + '</div><div class="gxn">' + k[1] + '</div><div class="gxsu">' + k[2] + '</div></section>'; }).join('') + '</div>';
    h += '<div class="gxp gxfb"><input id="gxfq" type="search" placeholder="Нэр, утас, бараа, дүүргээр шүүх…" aria-label="Шүүх" autocomplete="off"><a class="gxchip" style="text-decoration:none;padding:11px 15px" href="/board/?view=orders">Бүх захиалга нээх</a></div><div class="gxkb">';
    S.forEach(function (s) {
      var L = B[s[0]].slice().sort(function (a, b) { return (a[s[3]] || '') < (b[s[3]] || '') ? 1 : -1; }), tot = s[0] === 'ready' || s[0] === 'road' ? L.length : C[s[0]] === undefined ? L.length : n(C[s[0]]), st = s[0] === 'ready' || s[0] === 'road' ? 'confirmed' : s[0];
      h += '<section class="gxp gxkc"><h3><i class="gxdot" style="--c:' + s[2] + '"></i>' + s[1] + '<em>' + tot + '</em></h3><p>' + (L.length < tot ? 'сүүлийн ' + L.length + ' · ' : '') + G.money(val(L)) + '</p><div class="gxkl">';
      L.slice(0, 40).forEach(function (o) {
        var t = o[s[3]] || o.placed_at, w = s[0] === 'order' && Date.now() - new Date(t) > 864e5;
        h += '<a class="gxcd" href="/board/?view=orders&amp;stage=' + st + '" data-s="' + esc([o.customer, o.phone, o.product, o.variant, o.district].join(' ').toLowerCase()) + '"><b>' + esc(X.short(o.product)) + '</b><small>' + esc([o.variant, n(o.qty) > 1 ? o.qty + ' ш' : ''].filter(Boolean).join(' · ') || '—') + '</small><small>' + esc([o.customer, o.district].filter(Boolean).join(' · ') || o.phone || '') + '</small><div>' + G.money(o.amount_mnt) + '<span' + (w ? ' class="gxal"' : '') + '>' + X.ago(t) + '</span></div></a>';
      });
      if (!L.length) h += '<div class="gxempty">Хоосон</div>';
      if (L.length > 40 || L.length < tot) h += '<a class="gxmore" href="/board/?view=orders&amp;stage=' + st + '">Бүгдийг харах</a>';
      h += '</div></section>';
    });
    return X.page('Урсгал', h + '</div>');
  };
  window.ssFlowBoot = function () {
    var q = document.getElementById('gxfq'); if (!q) return;
    q.oninput = function () { var v = q.value.trim().toLowerCase(); document.querySelectorAll('.gxcd').forEach(function (c) { c.style.display = !v || c.dataset.s.indexOf(v) >= 0 ? '' : 'none'; }); window.ssGlass.kick(); };
  };
})();
