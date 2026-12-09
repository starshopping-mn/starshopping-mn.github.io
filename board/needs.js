/* NY (2026-12-09, эзний баталсан mockup): Нүүр — «Таны оролцоо хэрэгтэй».
   Өгөгдөл: owner_needs() (board_read view "needs"), гэрээ = main/plans/2026-12-09-wp-v7-design.md §3.6.
   Нүүрний бүтцийг хөндөхгүй: 3D-ийн дээр нэг нимгэн мөр (хамгийн яаралтай ажил + товч), «Бүгд» дарвал жагсаалт
   зураглалын ДЭЭГҮҮР нээгдэнэ (доорх хэсгүүд хөдлөхгүй). Жагсаалт хоосон бол мөр огт гарахгүй.
   Ангиуд бүгд ny4 угтвартай (board.css-ийн .go/.k/.t зэрэгтэй давхцахгүй). */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* Түвшний анги ny4l* — board.css-ийн глобал .w/.b/.c-тэй ДАВХЦУУЛАХГҮЙ (11/11-ний «.w» алдаа 12/09-нд дахин гарсан). */
  var URG = { now: ['Одоо', 'ny4lc', 1], today: ['Өнөөдөр', 'ny4lw', 2], week: ['7 хоногт', '', 3] };
  var LV = function (l) { return /^[gwcb]$/.test(l || '') ? 'ny4l' + l : ''; };
  var WIN = { wp_test_ready: 1, wp_proof_wait: 1, wp_price_wait: 1, wp_peek_wait: 1, t24_verdict: 1, win: 1, find: 1 };
  function ago(iso) {
    if (!iso) return '';
    var h = (Date.now() - new Date(iso).getTime()) / 3600000;
    if (h < 1) return Math.max(1, Math.round(h * 60)) + ' мин';
    if (h < 48) return Math.round(h) + ' цаг';
    return Math.round(h / 24) + ' хоног';
  }
  function left(iso) {
    if (!iso) return '';
    var h = (new Date(iso).getTime() - Date.now()) / 3600000;
    if (h <= 0) return 'хугацаа өнгөрсөн';
    return h < 48 ? Math.round(h) + ' цаг' : Math.round(h / 24) + ' хоног';
  }
  function norm(it, tq) {
    var u = it.urgency || (it.pri === 1 ? 'now' : it.pri === 2 ? 'today' : 'week');
    var pg = it.page || {};
    var href = pg.url || it.href || '/board/';
    if (tq) href += (href.indexOf('?') >= 0 ? '&' : '?') + 'theme=' + tq;
    return { key: it.key || '', u: URG[u] ? u : 'week', kind: it.kind || it.grp || '', img: it.img || '', ico: it.ico || '•',
      title: it.title || '', action: it.action || '', why: it.why || '', tags: Array.isArray(it.tags) ? it.tags : [],
      since: it.since, due: it.due_at, blocking: it.blocking || '', href: href,
      cta: it.cta || pg.label || 'Нээх', sub: pg.label || it.cta_sub || '' };
  }
  function thumb(x) {
    return x.img && /^data:image\/|^https:\/\//.test(x.img)
      ? '<span class="ny4th"><img src="' + esc(x.img) + '" alt="" loading="lazy"></span>'
      : '<span class="ny4th">' + esc(x.ico) + '</span>';
  }
  function row(x) {
    var tags = x.tags.map(function (t) { var a = Array.isArray(t) ? t : [t, '']; return '<span class="ny4tg ' + LV(a[1]) + '">' + esc(a[0]) + '</span>'; }).join('');
    var when = x.due
      ? '<span class="ny4wl">' + (x.u === 'now' ? 'Цонх хаагдах' : 'Хугацаа') + '</span><b class="' + URG[x.u][1] + '">' + esc(left(x.due)) + '</b>'
      : '<span class="ny4wl">Хүлээж буй</span><b>' + esc(ago(x.since)) + '</b>';
    return '<li class="ny4it" data-k="' + esc(x.key) + '"><i class="ny4pr ' + URG[x.u][1] + '"></i>' + thumb(x)
      + '<div class="ny4tx"><div class="ny4tt">' + esc(x.title) + '</div>'
      + (x.action ? '<div class="ny4ac">' + esc(x.action) + '</div>' : '')
      + (x.why ? '<div class="ny4wy" title="' + esc(x.why) + '">' + esc(x.why) + '</div>' : '')
      + (x.blocking ? '<div class="ny4bl">⏳ ' + esc(x.blocking) + '</div>' : '')
      + (tags ? '<div class="ny4tgs">' + tags + '</div>' : '') + '</div>'
      + '<div class="ny4wh">' + when + (x.due && x.since ? '<small>илэрсэн ' + esc(ago(x.since)) + 'ийн өмнө</small>' : '') + '</div>'
      + '<a class="ny4go' + (x.u === 'now' ? ' p' : '') + '" href="' + esc(x.href) + '">' + esc(x.cta) + (x.sub && x.sub !== x.cta ? '<small>' + esc(x.sub) + '</small>' : '') + '</a></li>';
  }
  window.ssNeedsHTML = function (N, tq) {
    if (!N || !Array.isArray(N.items) || !N.items.length) return '';
    var xs = N.items.map(function (it) { return norm(it, tq); });
    xs.sort(function (a, b) { return URG[a.u][2] - URG[b.u][2] || (b.blocking ? 1 : 0) - (a.blocking ? 1 : 0) || new Date(a.since || 0) - new Date(b.since || 0); });
    var top = xs[0], win = xs.filter(function (x) { return WIN[x.kind]; }), sys = xs.filter(function (x) { return !WIN[x.kind]; });
    var nNow = xs.filter(function (x) { return x.u === 'now'; }).length;
    var R = N.runs || {};
    var foot = [];
    if (R.search) foot.push('Бараа хайгч: ' + ago(R.search) + 'ийн өмнө');
    if (R.deep) foot.push('Судлаач: ' + ago(R.deep) + 'ийн өмнө');
    return '<section class="ny4" id="ny4">'
      + '<div class="ny4bar"><b class="ny4h">Таны оролцоо хэрэгтэй</b><span class="ny4n' + (nNow ? ' ny4lc' : '') + '">' + xs.length + '</span>'
      + '<span class="ny4top">' + thumb(top) + '<span class="ny4tt1"><b>' + esc(top.title) + '</b><span>' + esc(top.action || top.why) + '</span></span></span>'
      + '<a class="ny4go p" href="' + esc(top.href) + '">' + esc(top.cta) + '</a>'
      + '<button type="button" class="ny4tog" aria-expanded="false" aria-controls="ny4p">Бүгд <span>▾</span></button></div>'
      + '<div class="ny4p" id="ny4p" hidden>'
      + (win.length ? '<div class="ny4g">🏆 Win бараа</div><ol class="ny4l">' + win.map(row).join('') + '</ol>' : '')
      + (sys.length ? '<div class="ny4g">⚙ Систем</div><ol class="ny4l">' + sys.map(row).join('') + '</ol>' : '')
      + '<div class="ny4f">' + (foot.length ? '<span>✓ ' + esc(foot.join(' · ')) + '</span>' : '') + '<span>Яаралтай нь дээрээ · бусад ажил автоматаар явж байна</span></div></div>'
      + '<script>(function(){var s=document.getElementById("ny4");if(!s)return;var b=s.querySelector(".ny4tog"),p=document.getElementById("ny4p");'
      + 'function set(o){p.hidden=!o;b.setAttribute("aria-expanded",o?"true":"false");s.classList.toggle("on",o)}'
      + 'b.addEventListener("click",function(e){e.stopPropagation();set(p.hidden)});'
      + 'document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!p.hidden)set(false)});'
      + 'document.addEventListener("click",function(e){if(!p.hidden&&!s.contains(e.target))set(false)})})();</script>'
      + '</section>';
  };
})();
