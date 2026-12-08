/* Тест хуудас · 24 ЦАГИЙН ТЕСТ (блок T24, 2026-12-08 — эзэн 16:45: «яг 24 цагт тест … 2 асуултанд хариулагддаг байх», «миний ба чиний хийх ажлыг маш тодорхой»).
   Өгөгдөл: d.t24 = test24_board() (board_read "test24"). Зөвхөн уншина. tests_v6.js-ийн дүгнэлтийн мөрийн доор гарна.
   Анги бүр .t24 дотор t24- угтвартай (board.css-ийн ерөнхий ангитай мөргөлдөхгүй). */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var has = function (v) { return v !== null && v !== undefined && v !== '' && !isNaN(Number(v)); };
  var num = function (v) { return has(v) ? Math.round(Number(v)).toLocaleString('en-US') : '—'; };
  var A = function (v) { return Array.isArray(v) ? v : []; };
  var WHO = { owner: ['Та', 't24-o'], claude: ['Claude', 't24-c'], system: ['Систем', 't24-s'] };
  var CSS = '<style>'
    + '.t24{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:15px 16px;margin:0 0 14px;display:flex;flex-direction:column;gap:12px;min-width:0}'
    + '.t24 .t24-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.t24 .t24-h b{font-size:15px}.t24 .t24-h span{font-size:12px;color:var(--mut)}'
    + '.t24 .t24-t{border:1px solid var(--ln);border-left:4px solid var(--t24c);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;min-width:0}'
    + '.t24 .t24-n{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline}.t24 .t24-n b{font-size:14px;overflow-wrap:anywhere}'
    + '.t24 .t24-v{font-size:13px;font-weight:800;letter-spacing:.03em;padding:3px 10px;border-radius:999px;white-space:nowrap;background:var(--s2);color:var(--ink2)}'
    + '.t24 .t24-v.win{background:var(--good-a);color:var(--good)}.t24 .t24-v.not{background:var(--crit-a);color:var(--crit)}.t24 .t24-v.inv{background:var(--warn-a);color:var(--warn)}'
    + '.t24 .t24-q{display:grid;grid-template-columns:22px minmax(0,1fr);gap:4px 8px;font-size:13px;line-height:1.45;align-items:start}.t24 .t24-q i{font-style:normal}'
    + '.t24 .t24-x{font-size:12.5px;color:var(--ink2);line-height:1.5;overflow-wrap:anywhere}.t24 .t24-x b{color:var(--ink)}'
    + '.t24 .t24-r{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}@media(max-width:900px){.t24 .t24-r{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.t24 .t24-st{border:1px solid var(--ln3);border-radius:10px;padding:8px 10px;font-size:11.5px;line-height:1.4;color:var(--ink2);min-width:0;overflow-wrap:anywhere}'
    + '.t24 .t24-st em{display:inline-block;font-style:normal;font-weight:800;font-size:10.5px;padding:1px 7px;border-radius:99px;margin-bottom:4px}'
    + '.t24 .t24-o em{background:var(--gold-a);color:var(--gold)}.t24 .t24-c em{background:var(--blue-a);color:var(--blue)}.t24 .t24-s em{background:var(--s2);color:var(--mut)}'
    + '.t24 .t24-o{border-color:var(--gold-ln)}.t24 .t24-e{font-size:12.5px;color:var(--mut)}'
    + '</style>';

  window.ssT24Block = function (T) {
    if (!T || !T.tests) return '';
    var h = CSS + '<div class="t24"><div class="t24-h"><b>🧪 24 цагийн тест · 2 асуулт</b><span>' + esc(T.rule || '') + ' Төсөв ' + num(T.budget) + '₮.</span></div>';
    var tests = A(T.tests);
    var live = tests.filter(function (v) { return v.verdict === 'running' || v.verdict === 'addr_wait'; });
    if (!tests.length) h += '<div class="t24-e">Одоогоор тест алга. Бэлэн бараа «Тестэд авах» дарагдмагц энд 24 цагийн тоолуур гарна.</div>';
    tests.forEach(function (v) {
      var vd = v.verdict, col = vd === 'win' ? 'var(--good)' : vd === 'not' ? 'var(--crit)' : vd === 'invalid' ? 'var(--warn)' : vd === 'owner' ? 'var(--gold)' : 'var(--blue)';
      var lab = vd === 'win' ? '🏆 WIN' : vd === 'not' ? '✖ БИШ' : vd === 'invalid' ? '⚠ ДАХИН' : vd === 'owner' ? '👤 Эзний шийдвэр' : vd === 'addr_wait' ? '⏳ Хаяг хүлээж — ' + Math.max(0, 36 - Number(v.age_h || 0)).toFixed(1) + ' цаг' : '⏳ Зар явж — ' + Math.max(0, 24 - Number(v.age_h || 0)).toFixed(1) + ' цаг';
      var cls = vd === 'win' ? 'win' : vd === 'not' ? 'not' : vd === 'invalid' ? 'inv' : '';
      var tag = v.frozen ? ' <small style="color:var(--mut);font-weight:500">· 🔒 хөлдөөсөн</small>' : v.history ? ' <small style="color:var(--mut);font-weight:500">· түүхэн дахин уншилт</small>' : '';
      var closed = v.status === 'won' || v.status === 'lost' || v.status === 'dropped';
      var q1 = v.q1 || {}, q2 = v.q2 || {}, O = closed ? null : (v.order || null);
      var mark = function (q) { return vd === 'running' || vd === 'addr_wait' ? '…' : q.ok ? '✅' : '❌'; };
      h += '<div class="t24-t" style="--t24c:' + col + '"><div class="t24-n"><b>' + esc(v.name) + (v.status && v.status !== 'testing' ? ' <small style="color:var(--mut);font-weight:500">· ' + esc({ won: 'хаагдсан', lost: 'хаагдсан', dropped: 'зогсоосон', evaluating: 'дүгнэж байна' }[v.status] || v.status) + '</small>' : '') + tag + '</b><span class="t24-v ' + cls + '">' + esc(lab) + '</span></div>'
        + '<div class="t24-q"><i>' + mark(q1) + '</i><span>1) ' + esc(q1.text || '') + (has(q1.phone_only) && Number(q1.phone_only) > 0 ? ' · утастай ' + num(q1.phone_only) + ' (тоологдохгүй)' : '') + '</span>'
        + '<i>' + mark(q2) + '</i><span>2) ' + esc(q2.text || '') + ' · зар ' + num(q2.spend) + '₮</span></div>'
        + (O ? '<div class="t24-x"><b>Захиалах тоо:</b> ' + num(O.qty) + ' ш' + (has(O.cost) && Number(O.cost) > 0 ? ' ≈ ' + num(O.cost) + '₮' : '') + ' · дүрмээр ' + num(O.qty_rule) + ' ш (FC p10 ' + num(O.fc_p10) + ' · 24ц хурдаар ' + num(O.by_rate) + ' · сангаар ' + num(O.by_pool) + ')</div>' : '')
        + '<div class="t24-x">➡️ ' + esc(vd === 'owner' ? (v.next || '') : closed ? 'Хаагдсан тест (' + (v.status === 'won' ? 'захиалсан' : 'хассан') + ')' + (v.history ? ' — хожмын мэдээлэлтэй дахин уншсан тул бодит 24ц-ийнхээс өндөр байж болно.' : '.') : (v.next || '')) + '</div></div>';
    });
    h += '<div class="t24-r">' + A(T.roles).map(function (r, i) {
      var w = WHO[r.who] || [r.who, 't24-s'];
      return '<div class="t24-st ' + w[1] + '"><em>' + (i + 1) + ' · ' + esc(w[0]) + '</em><br>' + esc(r.step) + '</div>';
    }).join('') + '</div>';
    if (!live.length && tests.length) h += '<div class="t24-e">Явж буй тест алга — дараагийн бэлэн барааг «Тестэд авах» дарвал 24 цаг эхэлнэ.</div>';
    return h + '</div>';
  };
})();
