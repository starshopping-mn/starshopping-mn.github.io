/* SIM · 1000 хиймэл монгол хэрэглэгчийн самбар (блок SIM, 2026-12-08).
   Карт бүрт: (1) систем барааг ЯАЖ ойлгосон (эзэн «Зөв / Буруу»), (2) 1000 хүний дүгнэлт (оноо, бүс, сегмент, хүмүүсийн үг).
   Өгөгдөл: wp_page() → finals[].sim (wp_card.sim). Товч: ssRpc('sim_wp_act', {wp_id, do:'ok'|'fix'|'run', note}).
   Төлөв: understanding → (need_owner | understood) → running → done · error.
   Бүс (түр, pilot60 back-test): win = дундаж ≥8 ба «маш их хүссэн» ≥2% · weak = дундаж <5 ба <0.5% · бусад саарал. */
(function () {
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var has = function (v) { return v !== null && v !== undefined && v !== ''; };
  var nn = function (v) { var x = Number(v); return isNaN(x) ? 0 : x; };
  var num = function (v) { return Math.round(nn(v)).toLocaleString('en-US'); };
  var A = function (v) { return Array.isArray(v) ? v : []; };

  /* «Тестэд авах» нээгдэх эсэх: SIM дууссан эсвэл алдаа (эзэн алдааг харж шийднэ). */
  window.ssSimReady = function (c) { return true; };   /* 12/08 Fable: SIM зөвлөх — «Тестэд авах»-ыг түгжихгүй */
  window.ssSimWhy = function (c) {
    var s = (c && c.sim) || {};
    if (!s.state) return 'Хиймэл хэрэглэгчийн самбар хараахан ажиллаагүй — доорх «Самбараар шалгах»-ыг дар';
    if (s.state === 'need_owner') return 'Барааны ойлголтыг шалгах хэрэгтэй — доор «Зөв» эсвэл «Буруу» дар';
    if (s.state === 'understanding') return 'Систем барааг ойлгож байна (~1 мин)';
    if (s.state === 'understood' || s.state === 'running') return '150 хүн үнэлж байна (~3 мин)';
    return '';
  };

  window.ssSimCss = function () {
    return '<style>.sm8{border:1px solid var(--ln2);border-radius:12px;padding:11px 13px;background:var(--s2);display:flex;flex-direction:column;gap:8px;margin-top:10px;min-width:0}'
      + '.sm8 .m8sh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}.sm8 .m8sh b{font-size:13px}.sm8 .m8sh span{font-size:11.5px;color:var(--mut)}'
      + '.sm8 .m8su{font-size:12.5px;line-height:1.5;color:var(--ink2);overflow-wrap:anywhere}.sm8 .m8su b{color:var(--ink)}'
      + '.sm8 .m8sw{border-left:3px solid var(--warn);background:var(--warn-a);border-radius:0 8px 8px 0;padding:7px 10px;font-size:12.5px;line-height:1.5}'
      + '.sm8 .m8sk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.sm8 .m8sk div{background:var(--s1);border:1px solid var(--ln);border-radius:10px;padding:7px 9px;min-width:0}'
      + '.sm8 .m8sk em{display:block;font-style:normal;font-size:10.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sm8 .m8sk strong{font-size:18px;font-variant-numeric:tabular-nums}'
      + '.sm8 .m8bd{display:inline-block;font-size:12px;font-weight:700;padding:3px 10px;border-radius:99px}.sm8 .m8bd.win{background:var(--good-a);color:var(--good)}.sm8 .m8bd.grey{background:var(--warn-a);color:var(--warn)}.sm8 .m8bd.weak{background:var(--crit-a);color:var(--crit)}'
      + '.sm8 .m8sg{display:flex;flex-wrap:wrap;gap:5px}.sm8 .m8sg i{font-style:normal;font-size:11px;padding:2px 8px;border-radius:99px;background:var(--s1);border:1px solid var(--ln);color:var(--ink2)}'
      + '.sm8 .m8sq{font-size:12px;line-height:1.5;color:var(--ink2);margin:0;padding-left:16px}.sm8 .m8sq li{margin:2px 0}'
      + '.sm8 .m8sa{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.sm8 .m8sa button{font:650 12.5px system-ui,sans-serif;padding:7px 12px;border-radius:9px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);cursor:pointer}'
      + '.sm8 .m8sa button.y{background:var(--good);border-color:var(--good);color:#fff}.sm8 .m8sa button:disabled{opacity:.5;cursor:default}'
      + '.sm8 .m8sf{display:none;gap:6px;flex-wrap:wrap;align-items:center}.sm8 .m8sf.on{display:flex}.sm8 .m8sf input{flex:1 1 220px;min-width:0;font:inherit;font-size:13px;padding:7px 9px;border:1px solid var(--ln2);border-radius:9px;background:var(--bg);color:var(--ink)}'
      + '.sm8 .m8so{display:none;font-size:12px;padding:6px 10px;border-radius:8px;background:var(--s1)}.sm8 .m8so.on{display:block}'
      + '.sm8 details summary{cursor:pointer;font-size:12px;font-weight:650;color:var(--ink2)}'
      + '@media(max-width:520px){.sm8 .m8sk{grid-template-columns:repeat(2,minmax(0,1fr))}.sm8 .m8sa button{flex:1 1 auto}}</style>';
  };

  var und = function (s, small) {
    var u = s.und || {};
    if (!has(u.what)) return '';
    return '<div class="m8su">🧠 Систем ингэж ойлгосон: <b>' + esc(u.what) + '</b>'
      + (small ? '' : (has(u.how) ? '<br>' + esc(u.how) : '') + (has(u.not_this) ? '<br><span style="color:var(--mut)">Андуурахгүйн тулд: ' + esc(u.not_this) + '</span>' : ''))
      + (s.understand_ok === true ? ' <span style="color:var(--good)">· чи баталсан ✓</span>' : '') + '</div>';
  };
  var fixForm = function (id) {
    return '<div class="m8sf"><input class="sm-note" maxlength="300" placeholder="Юу буруу вэ? Жишээ: энэ бол хутга биш, хутганы хэлбэртэй утасны гэр"><button class="sm-fixok" data-w="' + id + '">Илгээх</button></div>';
  };

  /* 12/08 (эзэн): ойлголтыг БАТЛАХ товч үргэлж харагдана — баталсны дараа зөвхөн «Ойлголт буруу?» үлдэнэ */
  var okBtns = function (s, id) {
    return s.understand_ok === true
      ? '<div class="m8sa"><button class="sm-fix" data-w="' + id + '">Ойлголт буруу?</button></div>'
      : '<div class="m8sa"><button class="y sm-ok" data-w="' + id + '">✓ Ойлголт зөв</button><button class="sm-fix" data-w="' + id + '">✗ Буруу — засна</button></div>';
  };

  window.ssSimBlock = function (c) {
    if (!c || c.status !== 'owner_ok') return '';
    var s = c.sim || {}, id = esc(c.id), st = s.state || '', h = '<div class="sm8" data-sw="' + id + '"><div class="m8sh"><b>🧑‍🤝‍🧑 Хиймэл хэрэглэгчид · зөвлөх</b><span>';
    if (!st) {
      h += 'хараахан ажиллаагүй</span></div><div class="m8su">Систем барааг ойлгоод, 150 хиймэл монгол хэрэглэгчээр үнэлүүлнэ (~3 мин).</div>'
        + '<div class="m8sa"><button class="y sm-run" data-w="' + id + '">Самбараар шалгах</button></div>';
    } else if (st === 'understanding') {
      h += 'ойлгож байна…</span></div><div class="m8su">⏳ Систем зураг, нэр, 1688-ийн мэдээллээс барааг ойлгож байна (~1 мин). Хуудсаа дараа нь сэргээнэ үү.</div>';
    } else if (st === 'need_owner') {
      var g = s.guess || {}, j = s.judge || {};
      h += 'таны шалгалт хэрэгтэй</span></div>' + und(s, false)
        + '<div class="m8sw">' + (s.need_why === 'name' ? '⚠️ <b>Картын нэр ба зураг/1688 зөрж байна</b> — нэр: «' + esc(c.product) + '»' + (has((s.judge_name || {}).why) ? '<br>' + esc(s.judge_name.why) : '') + '<br>Хуучин зураг эсвэл өөр 1688 бараа холилдсон байж магадгүй.'
          : s.need_why === 'conf' ? '⚠️ Систем барааг бүрэн итгэлтэй ойлгосонгүй (итгэл ' + esc((s.und || {}).confidence) + '%)'
          : '⚠️ Энгийн хэрэглэгч зарыг уншаад «<b>' + esc(g.what) + '</b>» гэж ойлгосон' + (has(j.why) ? ' — ' + esc(j.why) : ''))
        + (has((s.und || {}).doubts) ? '<br>Эргэлзээ: ' + esc(s.und.doubts) : '') + '<br>Барааг зөв ойлгосон уу? Зөв бол самбар шууд эхэлнэ.</div>'
        + '<div class="m8sa"><button class="y sm-ok" data-w="' + id + '">✓ Зөв</button><button class="sm-fix" data-w="' + id + '">✗ Буруу — засна</button></div>' + fixForm(id);
    } else if (st === 'understood' || st === 'running') {
      h += 'үнэлж байна…</span></div>' + und(s, true) + '<div class="m8su">⏳ 150 хүн үнэлж байна (~3 мин' + (has(s.price) ? ', үнэ ' + num(s.price) + '₮' : '') + ').</div>'
        + okBtns(s, id) + fixForm(id);
    } else if (st === 'error') {
      h += 'алдаа</span></div><div class="m8sw">⚠️ Самбар ажиллаж чадсангүй: ' + esc(String(s.error || '').slice(0, 160)) + '</div>'
        + '<div class="m8sa"><button class="y sm-run" data-w="' + id + '">Дахин оролдох</button></div>';
    } else if (st === 'done') {
      var r = s.result || {}, band = r.band || 'grey', seg = r.seg || {};
      var BL = { win: '🟢 Win бүс', grey: '🟡 Саарал бүс — жижиг тест', weak: '🔴 Сул — авахгүй' };
      var segs = Object.keys(seg).filter(function (k) { return has(seg[k]); }).sort(function (a, b) { return nn(seg[b]) - nn(seg[a]); });
      h += num(r.n) + ' хүн · ' + (has(s.price) ? num(s.price) + '₮ үнээр' : 'үнэгүй') + '</span></div>'
        + (r.advisory ? '<div><span class="m8bd grey">ℹ️ Зөвлөх дүн — бараа сонгох/хасахад ашиглахгүй</span></div>' : '<div><span class="m8bd ' + esc(band) + '">' + (BL[band] || esc(band)) + '</span></div>')
        + '<div class="m8sk"><div><em>Дундаж оноо (0–100)</em><strong>' + esc(r.mean) + '</strong></div><div><em>Маш их хүссэн (≥15)</em><strong>' + esc(r.strong_pct) + '%</strong></div><div><em>Хамгийн их хүссэн 10%</em><strong>' + esc(r.top10) + '</strong></div></div>'
        + (segs.length ? '<div class="m8sg">' + segs.slice(0, 10).map(function (k) { return '<i>' + esc(k) + ' ' + esc(seg[k]) + '</i>'; }).join('') + '</div>' : '')
        + (!r.advisory && has(r.max_price_med_strong) ? '<div class="m8su">Их хүссэн хүмүүсийн «төлөх дээд үнэ»-ийн медиан: <b>' + num(r.max_price_med_strong) + '₮</b> <span style="color:var(--mut)">(хүмүүс үнийг ихэвчлэн доогуур хэлдэг — зөвхөн харьцуулалтад)</span></div>' : '')
        + '<details' + (r.advisory ? ' open' : '') + '><summary>Хүмүүсийн үг · яагаад авах / авахгүй (зар, чатботод ашиглана)</summary><div class="m8su" style="margin-top:6px"><b>Хамгийн их хүссэн:</b></div><ul class="m8sq">' + A(r.pro).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('')
        + '</ul><div class="m8su"><b>Сонирхоогүй:</b></div><ul class="m8sq">' + A(r.con).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>'
        + und(s, true) + okBtns(s, id) + fixForm(id)
        + '<div class="m8su" style="font-size:11px;color:var(--mut)">' + esc(r.bands_note || '') + (r.advisory ? '' : ' Самбар бол тестийг ОРЛОХГҮЙ шүүлтүүр.') + '</div>';
    }
    return h + '<div class="m8so"></div></div>';
  };

  /* done(ms) — хуудсыг сэргээх функц (wp.js: fresh, tests: reload) */
  window.ssSimBind = function (root, done) {
    if (!root) return;
    var say = function (box, msg, bad) { var o = box && box.querySelector('.m8so'); if (!o) return; o.className = 'm8so on'; o.style.color = bad ? 'var(--crit)' : ''; o.textContent = (bad ? '⚠️ ' : '✓ ') + msg; };
    var act = function (btn, body, okMsg) {
      var box = btn.closest('.sm8');
      if (typeof window.ssRpc !== 'function') { say(box, 'Хуудсаа дахин ачаална уу', true); return; }
      var bs = box.querySelectorAll('button'); bs.forEach(function (x) { x.disabled = true; });
      window.ssRpc('sim_wp_act', body).then(function (j) { if (!j || j.ok === false) throw new Error((j && j.error) || 'алдаа'); say(box, okMsg); if (typeof done === 'function') done(1500); })
        .catch(function (x) { bs.forEach(function (y) { y.disabled = false; }); say(box, String(x.message || x).replace(/[<>&]/g, ''), true); });
    };
    root.querySelectorAll('.sm8 .sm-run').forEach(function (b) { b.addEventListener('click', function () { act(b, { wp_id: +b.dataset.w, do: 'run' }, 'Эхэллээ — ~1 минутын дараа ойлголт, ~10 минутын дараа дүн гарна'); }); });
    root.querySelectorAll('.sm8 .sm-ok').forEach(function (b) { b.addEventListener('click', function () { act(b, { wp_id: +b.dataset.w, do: 'ok' }, b.closest('.sm8').querySelector('.m8bd') ? 'Ойлголтыг баталлаа ✓' : 'Баталлаа — 1000 хүн үнэлж байна'); }); });
    root.querySelectorAll('.sm8 .sm-fix').forEach(function (b) { b.addEventListener('click', function () { var f = b.closest('.sm8').querySelector('.m8sf'); if (f) { f.classList.toggle('on'); var i = f.querySelector('input'); if (i) i.focus(); } }); });
    root.querySelectorAll('.sm8 .sm-fixok').forEach(function (b) { b.addEventListener('click', function () {
      var box = b.closest('.sm8'), v = ((box.querySelector('.sm-note') || {}).value || '').trim();
      if (v.length < 5) { say(box, 'Юу буруу байгааг нэг өгүүлбэрээр бичнэ үү', true); return; }
      act(b, { wp_id: +b.dataset.w, do: 'fix', note: v }, 'Хүлээн авлаа — таны тайлбараар дахин ойлгоод самбарыг дахин ажиллуулна');
    }); });
  };
})();
