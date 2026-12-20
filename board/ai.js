/* Самбар · «AI лимит» (блок AI1, 2026-12-16) — нүүр хуудасны хэсэг.
   Унших: board_read({view:'ai'}) → ai_limit_status(). Бичих: ssRpc('ai_usage_set') — эзэн Usage дэлгэцийн хувиа өөрөө оруулна.
   Босго (80/92) нь тухайн багцын БОДИТ хувьтай (таамаг байвал таамагтай) харьцуулагдана — Max-тэнцүү хувь бол зөвхөн мэдээлэл.
   Уншилт алга эсвэл 36 цагаас хуучин бол ai_budget_gate «мэдэхгүй» гэж үздэг тул энд ч шар мөр гарна. */
(function () {
  'use strict';
  function G() { return window.ssGlass; }
  function esc(s) { return G().esc(s); }
  function has(v) { return v !== null && v !== undefined && v !== '' && isFinite(+v); }
  function pc(v) { return has(v) ? String(Math.round(+v * 10) / 10) + '%' : '—'; }
  function at(t, h) { return t ? new Date(new Date(t).getTime() + (h === undefined ? 8 : h) * 3600000).toISOString() : ''; }   /* УБ цаг */
  function md(t, h) { var s = at(t, h); return s ? s.slice(5, 7) + '/' + s.slice(8, 10) : '—'; }
  function hm(t) { return at(t).slice(11, 16); }
  function clamp(v) { return Math.max(0, Math.min(100, +v || 0)); }
  function old(a) { return !a.last || a.state === 'unknown' || +a.last.age_h > 36; }
  var ST = { green: ['Ногоон', 'var(--good)'], yellow: ['Шар', 'var(--warn)'], red: ['Улаан', 'var(--crit)'] };
  var TIER = [['Хэзээ ч зогсохгүй', 'var(--good)'], ['p1_pct', 'var(--crit)'], ['p2_pct', 'var(--warn)']];

  function inner(a, msg, open) {
    var L = a.last || {}, u = old(a), s = u ? ['Шинэчлэх', 'var(--warn)'] : ST[a.state] || ST.green, ultra = a.plan === 'ultra', g = a.gate || {}, p2 = +g.p2_pct || 80, p1 = +g.p1_pct || 92, h = '';
    var day = Math.max(1, Math.min(7, Math.floor((+a.week_frac || 0) * 7) + 1));
    /* 1 · дүгнэлт */
    h += '<div class="gxc"><h2>AI лимит</h2><span class="gxd1 nt" style="margin-left:0;color:' + s[1] + '"><i class="gxdot" style="--c:' + s[1] + ';margin-right:3px"></i>' + s[0] + '</span><span class="r">' + md(a.week_start) + ' ' + hm(a.week_start) + ' → ' + md(a.week_end) + ' ' + hm(a.week_end) + ' · ' + day + '-р өдөр</span></div>';
    if (u) h += '<p class="gxaiv" style="--c:var(--warn)"><b>Usage-ийн хувиа оруулна уу</b> — ' + (a.last ? 'сүүлийн уншилт ' + Math.round(+L.age_h) + ' цагийн өмнөх (' + pc(L.week_pct) + ')' : 'энэ 7 хоногт уншилт алга') + '</p>';
    else h += '<p class="gxaiv" style="--c:' + s[1] + '"><b>7 хоногийн ' + pc(L.week_pct) + '</b>' + (ultra && has(a.max_equiv_pct) ? ' (Max-аар ' + pc(a.max_equiv_pct) + ')' : '') + (has(a.proj_end_pct) ? ' · 7 хоногийн эцэст ~' + pc(a.proj_end_pct) + (ultra && has(a.max_equiv_proj) ? ' (Max-аар ~' + pc(a.max_equiv_proj) + ')' : '') : ' · таамаг дараагийн уншилтаас хойш гарна') + '</p>';
    /* 2 · дөрвөн тоо */
    var T = [['Автоматжуулалт', pc(L.code_pct), 'Claude Code'], ['Чат', pc(L.cowork_pct), 'Cowork'], ['Fable', pc(L.fable_pct), 'лимитийн ≤50%'], ['Duet credit', has(L.duet_usd) ? '$' + (+L.duet_usd).toFixed(2) : '—', '$500-аас · ' + md(a.duet_credit_until, -8) + ' хүртэл']];   /* -8: хугацаа нь Калифорнийн шөнө дунд дуусдаг */
    h += '<div class="gxai4">' + T.map(function (t) { return '<div><span>' + t[0] + '</span><b>' + t[1] + '</b><small>' + t[2] + '</small></div>'; }).join('') + '</div>';
    /* 3 · зурвас */
    var w = clamp(L.week_pct), eq = ultra ? clamp(a.max_equiv_pct) : 0;
    h += '<div class="gxaib" role="img" aria-label="7 хоногийн ' + pc(L.week_pct) + ', босго ' + p2 + '% ба ' + p1 + '%">' + (eq > w ? '<i class="q" style="width:' + eq + '%"></i>' : '') + '<i style="width:' + (a.last ? Math.max(w, .8) : 0) + '%;background:' + s[1] + '"></i><u style="left:' + p2 + '%;--c:var(--warn)"><em>' + p2 + '</em></u><u style="left:' + p1 + '%;--c:var(--crit)"><em>' + p1 + '</em></u></div>';
    h += '<div class="gxsu">' + (eq > w ? '<i class="gxaiq"></i>Max багцад ийм харагдана · ' : '') + p2 + '% — менежер, PO алгасна · ' + p1 + '% — Win хайлт алгасна · <b>Nexpress хэзээ ч зогсохгүй</b></div>';
    /* 4 · дэлгэрэнгүй */
    var A = Array.isArray(a.agents) ? a.agents : [], mx = Math.max.apply(0, A.map(function (x) { return +x.opus_min_wk || 0; }).concat([1]));
    h += '<details class="gxaid" data-keep="gxai"' + (open || u ? ' open' : '') + '><summary>Агентууд · хувь оруулах' + (has(a.auto_pct_max) ? ' · автоматжуулалт Max-ийн ≈' + pc(a.auto_pct_max) : '') + '</summary><div class="gxaic"><div>';
    [0, 1, 2].forEach(function (p) {
      var R = A.filter(function (x) { return +x.prio === p; }); if (!R.length) return;
      h += '<h3><i class="gxdot" style="--c:' + TIER[p][1] + '"></i>' + (p ? (p === 1 ? p1 : p2) + '% хүрвэл алгасна' : TIER[0][0]) + '<span>' + R.reduce(function (z, x) { return z + (+x.opus_min_wk || 0); }, 0).toLocaleString('en-US') + ' мин' + (R.some(function (x) { return has(x.max_pct); }) ? ' · Max ' + pc(R.reduce(function (z, x) { return z + (+x.max_pct || 0); }, 0)) : '') + '</span></h3>'; /* AI2 */
      R.forEach(function (x) { var m = +x.opus_min_wk || 0; h += '<div class="gxair"><span>' + esc(x.name) + '</span><i><s style="width:' + (m / mx * 100).toFixed(1) + '%"></s></i><b>' + (x.model === 'duet' && !m ? 'credit-ээр 0' : m.toLocaleString('en-US') + (has(x.max_pct) ? ' · ' + pc(x.max_pct) : '')) + '</b></div>'; });
    });
    h += '<div class="gxsu">' + (has(a.auto_pct_max) ? 'Сүүлийн 7 хоногт ажилласан Opus-тэнцүү минут · хажууд нь Max багцын 7 хоногийн эрхийн хувь · нийт ≈' + (+a.auto_opus_min_wk || 0).toLocaleString('en-US') + ' мин = <b>Max-ийн ≈' + pc(a.auto_pct_max) + '</b>' + (has(a.auto_pct_max_lo) && has(a.auto_pct_max_hi) ? ' (' + pc(a.auto_pct_max_lo) + '–' + pc(a.auto_pct_max_hi) + ', уншилтаар тооцсон муж)' : '') + (has(a.auto_pct_ultra) ? ' · Ultra-ийн ≈' + pc(a.auto_pct_ultra) : '') : '7 хоногт зарцуулах Opus-тэнцүү минут (тооцоо) · нийт ≈' + (+a.auto_opus_min_wk || 0).toLocaleString('en-US')) + '</div></div><div>'; /* AI2 */
    h += '<h3>Багц: ' + (ultra ? 'Ultra' : 'Max') + '</h3><p class="gxaip">' + (ultra ? md(a.ultra_until) + '-нд сунгагдана. Max руу буцах бол <b>' + md(a.downgrade_by) + '</b>-ээс өмнө солино.' : 'Ultra-гийн яг хагас лимиттэй.') + '</p>';
    h += '<h3>Usage-ийн хувь оруулах</h3><form class="gxaif" id="gxaif">' + [['week_pct', '7 хоног %', 1, L.week_pct], ['code_pct', 'Code %', 0, L.code_pct], ['cowork_pct', 'Cowork %', 0, L.cowork_pct], ['fable_pct', 'Fable %', 0, L.fable_pct], ['duet_usd', 'Duet $', 0, L.duet_usd]].map(function (f) {
      return '<label>' + f[1] + '<input name="' + f[0] + '" type="number" inputmode="decimal" step="any" min="0"' + (f[0] === 'duet_usd' ? '' : ' max="100"') + (f[2] ? ' required' : '') + ' placeholder="' + (has(f[3]) ? esc(f[3]) : '') + '"></label>'; }).join('') + '<button type="submit">Хадгалах</button></form>';
    h += '<div class="gxsu" id="gxaim" role="status">' + (msg ? esc(msg) : a.last ? 'Сүүлд ' + md(L.at) + ' ' + hm(L.at) + '-д оруулсан. Claude → Settings → Usage-ээс харна.' : 'Claude → Settings → Usage-ээс харна.') + '</div></div></div></details>';
    return h;
  }
  window.ssAiOld = old;
  window.ssAiCard = function (a) { return a && typeof a === 'object' && a.gate ? '<section class="gxp c12 gxai" id="gxai">' + inner(a) + '</section>' : ''; };
  window.ssAiBoot = function () {
    var el = document.getElementById('gxai'); if (!el) return;
    el.addEventListener('toggle', function () { if (G()) G().kick(true); }, true);
    el.onsubmit = function (e) {
      e.preventDefault(); var f = e.target, b = f.querySelector('button'), m = document.getElementById('gxaim'), p = {};
      Array.prototype.forEach.call(f.elements, function (i) { if (i.name && i.value.trim() !== '') p[i.name] = +i.value; });
      if (!window.ssRpc || !window.ssGet) { m.textContent = 'Хуудсаа дахин ачаална уу'; return; }
      b.disabled = true; m.style.color = ''; m.textContent = 'Хадгалж байна…';
      window.ssRpc('ai_usage_set', p).then(function (r) {
        if (!r || r.ok === false) throw new Error((r && r.error) || 'хадгалагдсангүй');
        return window.ssGet('ai').then(function (a) { if (a && a.gate) { el.innerHTML = inner(a, 'Хадгаллаа ✓', true); if (G()) G().kick(true); } else m.textContent = 'Хадгаллаа ✓'; },
          function () { m.textContent = 'Хадгаллаа ✓ — шинэ тоог харах бол хуудсаа шинэчилнэ үү'; b.disabled = false; });
      }).catch(function (x) { b.disabled = false; m.style.color = 'var(--crit)'; m.textContent = 'Болсонгүй: ' + x.message; });
    };
  };
})();
