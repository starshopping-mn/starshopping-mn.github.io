/* Нэгдсэн навигаци (C3, 2026-10-03). Хуудас бүр ssNav('<key>', themeQ) дуудна — цэс нэг газар.
   Нүүр (систем зураглал — бүх мэдээлэл нэг дор, 3D) / Тест / Захиалга / Мөнгө / Нөөц · PO / Судалгаа. Эзний шийдвэр 10-03: хуучин системийн нүүр = Нүүр. */
function ssNav(on, themeQ) {
  var tq = themeQ ? '&theme=' + themeQ : '';
  if (['tests', 'mine', 'dos', 'sysrev'].indexOf(on) >= 0) on = 'win';   /* WN: дэд табууд Win Product-ийг тодруулна */
  var items = [
    ['office', '/board/?view=office' + tq, '3D Оффис'],   /* OF1/OF2 (12-13): эзэн «бүх хуудаснаас хамгийн эхэнд» — 3D агент оффис, бодит төлөв 60 сек */
    ['home', '/board/' + (themeQ ? '?theme=' + themeQ : ''), 'Нүүр'],
    ['brief', '/board/?view=brief' + tq, '☀ Тайлан'],
    ['agents', '/board/?view=agents' + tq, 'Ажилтнууд'],
    ['reader', '/board/?view=reader' + tq, 'Уншигч'],   /* UN1 (12-20): текстийг эзний хоолойгоор уншуулах — хөдөлгүүр нь эзний Mac дээр */
    ['win', '/board/?view=win' + tq, 'Win Product'],   /* WN (12-11): Тест · Хайлт · Шууд захиалга · Систем дүгнэлт нэг хуудсанд (табаар) */
    ['orders', '/board/?view=orders' + tq, 'Захиалга'],
    ['money', '/board/?view=money' + tq, 'Мөнгө'],
    ['nooc', '/board/?view=nooc' + tq, 'Нөөц'],   /* NC (12-11): шинэ том Нөөц хуудас; хуучин «Нөөц · PO» (?view=ops) дотроос холбоостой */
    ['growth', '/board/?view=growth' + tq, 'Өсөлт'],
    ['reach', '/board/?view=reach' + tq, 'Хүрээ'],
    ['leak', '/board/?view=leak' + tq, 'Алдагдал'],
    ['lessons', '/board/?view=lessons' + tq, 'Туршлага'],
    ['chat', '/board/?view=chat' + tq, 'Чат'],
    ['research', '/board/?view=research&tab=rank' + tq, 'Судалгаа']
  ];
  return '<nav class="nav">' + items.map(function (it) {
    return '<a' + (it[0] === on ? ' class="on"' : '') + ' href="' + it[1].replace(/&/g, '&amp;') + '">' + it[2] + '</a>';
  }).join('') + '</nav>';
}
/* Самбарын ачаалагч (чиглүүлэгч). Хуудсыг энд зурна; өгөгдлийг Supabase RPC өгнө (унших = board_read, бичих = board_write; NE4-өөс n8n-гүй).
   Түлхүүр: анх удаа /board/#k=... холбоосоор орход энэ төхөөрөмжид хадгалагдана
   (hash сервер рүү явдаггүй). Дараа нь /board/ гэж л орно.

   Архитектур: нэг хуудас = нэг мөр (VIEWS). Шинэ хуудас нэмэх = мөр нэмэх, render функц бичих.
     data  — board_read view-ийн нэр (нэг үндсэн дуудлага)
     extra — нэмэлт view-үүд (унасан ч хуудас ачаална), үр дүн d[нэр] дээр очно
     render — window дээрх зурагч функцийн нэр */
(function () {
  var KEY_NAME = 'ss_board_key';
  var q = {};
  new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; });

  var GLASS = !!(window.ssGlass && window.ssGlass.on(q));   /* GX (12-16): шилэн загвар (glass.js); «Хуучин загвар» сонгосон эсвэл glass.js ачаалагдаагүй бол хуучнаараа */
  var VIEWS = {
    home:     GLASS /* GX (12-16): шилэн нүүр; хуучин 3D нүүр = ?view=board */
      ? { data: 'board', extra: { orders2: 'orders2', money_m: { view: 'money', range: 'month' }, outlook: 'outlook', nx: 'nxsettle', needs: 'needs', ai: 'ai' /* AI1 */ }, age: 120 /* HW1 */, render: 'renderHome' }
      : { data: 'board',    extra: { funnel_ads: 'funnel', meta: 'meta', adsctl: 'adsctl', budget: 'budget', money_m: { view: 'money', range: 'month' }, money_a: { view: 'money', range: 'all', lite: 1 }, rep_m: { view: 'report', range: 'month' }, sat: 'sat', output: 'output', outlook: 'outlook', nx: 'nxsettle', needs: 'needs' /* NY */ }, render: 'renderBoard' },  // НҮҮР: системийн зураглал (3D, бүх мэдээлэл нэг дор) — эзний шийдвэр 10-03
    research: { data: 'research', extra: {}, render: 'renderResearch' },
    board:    { data: 'board',    extra: { funnel_ads: 'funnel', meta: 'meta', adsctl: 'adsctl', budget: 'budget', money_m: { view: 'money', range: 'month' }, money_a: { view: 'money', range: 'all', lite: 1 }, rep_m: { view: 'report', range: 'month' }, sat: 'sat', output: 'output', outlook: 'outlook', nx: 'nxsettle', needs: 'needs' /* NY */ }, render: 'renderBoard' },  // блок BC: бараа × зар маягт
    win:      { data: 'win',      extra: {}, render: 'renderWin' },    // блок WN (12-11): Win Product — win_hub (Claude-ийн шийдвэр, батлах/хасах, санах ой, сайжруулалт)
    agents:   { data: 'agents',   extra: {}, render: 'renderAgents' }, // блок AO3 (12-13): Ажилтнууд — agents_board (agent_office + al_board)
    office:   { data: 'agents',   extra: {}, render: 'renderOffice', passQuery: true }, // блок OF1 (12-13): 3D Оффис — office_live (Supabase шууд, 60 сек)
    nooc:     { data: 'nooc',     extra: {}, render: 'renderNooc' },   // блок NC (12-11): бараа бүрийн амьдралын мөчлөг — stock_lifecycle
    ops:      { data: 'stock',    extra: { waitlist: 'waitlist', reorder: 'reorder' }, render: 'renderOps' }, // блок BF→C3: зөвхөн нөөц · PO (захиалга→orders, мөнгө→money)
    orders:   { data: 'orders2',  extra: { districts: 'districts', chat: 'chat', cguard: 'cguard' /* NE */ }, soft: { chat: 1 }, fresh: true /* OG1 */, render: 'renderOrders', passQuery: true }, // блок C1: захиалга (хаягтай / сонирхол), шүүлт = URL query
    money:    { data: 'money2',   extra: {} /* NK: wc нь money_page2 дотор ирнэ */, render: 'renderMoney2', passQuery: true, keep: true }, // блок DB (10-31): мөнгө v2 — money_summary нэг дуудлага
    growth:   { data: 'growth',   extra: {}, render: 'renderGrowth', keep: true },   // блок EK (11-03): өсөлтийн шат — growth_plan, дохио
    reach:    { data: 'reach',    extra: { outlook: 'outlook' }, render: 'renderReach' },    // блок FL (11-07): хүрээний хамгаалалт — reach_board, засварын бүртгэл
    leak:     { data: 'leak',     extra: { crm: 'crm' }, render: 'renderLeak' },  // блок GG (11-11): алдагдлын газрын зураг — leak_map; машин эзэмшигчдийн сан — car_owner_book
    lessons:  { data: 'lessons',  extra: {}, render: 'renderLessons' },  // блок MQ (11-30): зарын туршлага — ad_lessons (хэлбэр бүрийн ₮/A, батлагдсан дүрэм)
    brief:    { data: 'brief',    extra: {}, render: 'renderBrief', keep: true },   // блок GM (11-11): өглөөний тайлан — morning_brief, «Сонсох»
    chat:     { data: 'chat',     extra: {}, render: 'renderChat' },   // блок ID (11-16): чатботын менежер — cm_board (олдвор, хариуны хурд, юүлүүр)
    reader:   { data: null,       extra: {}, render: 'renderReader', fresh: true },   // блок UN1 (12-20): Уншигч — өгөгдөл татахгүй (data null), эзний Mac дээрх локал програмтай (127.0.0.1:8765) ярина
    flow:     { data: 'orders2',  extra: {}, render: 'renderFlow' },   // блок GX (12-16): Урсгал — захиалгын шатны самбар (зөвхөн унших)
    'new':    { data: { rpc: 'board_order_form' }, extra: { districts: 'districts' }, render: 'renderNew', file: 'neworder', fresh: true },   // блок OR1 (12-16): Гар захиалга — маягт (утас, хаяг хадгалахгүй)
    mine:     { data: 'wf2',      extra: {}, render: 'renderWf' },     // блок WP4 (12-29): Хайлт — wf_search (юүлүүр, унасан шалтгаан, ангиллын газрын зураг, сүүлд үзсэн бараа)
    money_old: { data: 'money',   extra: {}, render: 'renderMoney', passQuery: true }  // блок C2: хуучин мөнгө — ангилал, дэвтэр, сан (v2-ийн «Дэлгэрэнгүй»)
  };
  // C3: хуучин хаягууд → шинэ хуудас (хуучин холбоос, Telegram мессеж ажилласаар)
  var tqq = q.theme ? '&theme=' + q.theme : '';
  if (q.view === 'mission' || q.view === 'category') { location.replace('/board/' + (q.theme ? '?theme=' + q.theme : '')); return; }
  if (q.view === 'ops' && q.tab === 'orders') { location.replace('/board/?view=orders' + tqq); return; }
  if (q.view === 'ops' && q.tab === 'cash') { location.replace('/board/?view=money' + tqq); return; }
  if (['tests', 'dos', 'sysrev', 'mine_old'].indexOf(q.view) >= 0) { location.replace('/board/?view=win' + tqq); return; }   /* WR1 (12-14): хасагдсан табууд → Шийдвэр */
  if (!GLASS) { delete VIEWS.flow; ['data-gx', 'data-acc', 'data-theme'].forEach(function (a) { document.documentElement.removeAttribute(a); }); document.documentElement.classList.remove('gxpre'); }
  var view = VIEWS[q.view] ? q.view : 'home';
  var V = VIEWS[view];
  // passQuery: хуудасны шүүлт (URL query) өгөгдлийн дуудлагад бүхэлдээ дамжина (view/theme/k-гүй)
  var PQ = '';
  if (V.passQuery) { var ps = new URLSearchParams(); Object.keys(q).forEach(function (k) { if (k !== 'view' && k !== 'theme' && k !== 'k' && k !== 'tab' && q[k] !== '') ps.append(k, q[k]); }); PQ = ps.toString() ? '&' + ps.toString() : ''; }

  function store(k) { try { if (k) localStorage.setItem(KEY_NAME, k); else localStorage.removeItem(KEY_NAME); } catch (e) { /* private window */ } }
  function load() { try { return localStorage.getItem(KEY_NAME) || ''; } catch (e) { return ''; } }

  var m = location.hash.match(/(?:^#|&)k=([^&]+)/);
  if (m) { store(decodeURIComponent(m[1])); history.replaceState(null, '', location.pathname + location.search); }
  var key = load();

  /* THEME (2026-10-05): нэг газар — бүх хуудас. Сонголт localStorage ss_board_theme (dark|light);
     байхгүй бол хуучин ?theme= холбоос, тэгэхгүй бол төхөөрөмжийн горим. */
  var TKEY = 'ss_board_theme';
  function themePref() {
    try { var t = localStorage.getItem(TKEY); if (t === 'dark' || t === 'light') return t; } catch (e) { /* private window */ }
    return q.theme === 'dark' || q.theme === 'light' ? q.theme : '';
  }
  function themeNow() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  /* WN (2026-12-11): Win Product-ийн табын мөр — ?view=win, tests, mine, dos, sysrev хуудсуудын навигацын доор нэг ижил мөр. */
  var WIN_TABS = [['win', '', 'Шийдвэр'], ['mine', '', 'Хайлт'], ['win', 'improve', 'Сайжруулалт']];   /* WR1 (12-14): эзэн — 6 табаас 3 */
  function winTabs(html) {
    if (['win', 'mine'].indexOf(view) < 0) return html;
    var cur = view === 'win' && q.tab === 'improve' ? 'improve' : view;
    var tq2 = q.theme ? '&theme=' + q.theme : '';
    var strip = '<nav class="wtabs" aria-label="Win Product" style="display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 12px;padding:8px;border:1px solid var(--gold-ln);border-radius:14px;background:var(--gold-a)">'
      + '<span style="font:800 11px/2.2 system-ui,sans-serif;letter-spacing:.12em;color:var(--gold);padding:0 6px">WIN PRODUCT</span>'
      + WIN_TABS.map(function (t) {
          var on = (t[1] ? t[1] : t[0]) === cur || (t[0] === 'win' && !t[1] && cur === 'win');
          return '<a href="/board/?view=' + t[0] + (t[1] ? '&amp;tab=' + t[1] : '') + tq2 + '" style="padding:6px 12px;border-radius:999px;font:600 13px/1.4 system-ui,sans-serif;text-decoration:none;'
            + (on ? 'background:var(--ink);color:var(--bg)' : 'color:var(--ink2);border:1px solid var(--ln2);background:var(--s1)') + '">' + t[2] + '</a>';
        }).join('') + '</nav>';
    var k = html.indexOf('</nav>');
    return k > 0 ? html.slice(0, k + 6) + strip + html.slice(k + 6) : html;
  }
  function stamp(html) {
    var t = themePref();
    html = html.replace(/(<html[^>]*?) data-theme="[^"]*"/, '$1');
    return t ? html.replace('<html lang="mn"', '<html lang="mn" data-theme="' + t + '"') : html;
  }
  function themeBtn() {
    var hd = document.querySelector('header .hd');
    if (!hd) return;
    var b = document.getElementById('tb');
    if (!b) {
      b = document.createElement('button'); b.id = 'tb'; b.type = 'button'; b.className = 'tb';
      var rf = hd.querySelector('a.rf'); if (rf) hd.insertBefore(b, rf); else hd.appendChild(b);
    }
    var t = themeNow();
    b.textContent = t === 'dark' ? '☾ Харанхуй' : '☀ Цайвар';
    if (window.ssGlass && !GLASS && !document.getElementById('gxgo')) { var g = document.createElement('button'); g.id = 'gxgo'; g.type = 'button'; g.textContent = '✦ Шинэ загвар'; g.onclick = window.ssGlass.back; g.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9997;padding:9px 14px;border:0;border-radius:999px;background:#2a1f19;color:#f6a37f;font:700 12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.3)'; document.body.appendChild(g); }
    b.setAttribute('aria-label', 'Горим: ' + (t === 'dark' ? 'харанхуй' : 'цайвар') + ' — солих');
  }
  if (themePref() && !GLASS) document.documentElement.setAttribute('data-theme', themePref());

  if (GLASS) window.ssGlass.pre(view);   /* GX2: араг яс аль хэдийн зурагдсан бол юу ч хийхгүй */
  var gate = document.getElementById('gate');
  function say(html) { gate.innerHTML = html; gate.hidden = false; var sk = document.getElementById('gxb'); if (sk) sk.classList.add('off'); }
  function ask(msg) {
    say( '<h1>Starshopping · Самбар</h1><p>Түлхүүрээ оруулна уу. Нэг удаа оруулахад энэ төхөөрөмж санана.</p>'
      + '<form id="kf"><input id="ki" type="password" autocomplete="current-password" placeholder="түлхүүр"><button>Нээх</button></form>'
      + (msg ? '<div class="err">' + msg + '</div>' : ''));
    document.getElementById('kf').addEventListener('submit', function (e) {
      e.preventDefault(); store(document.getElementById('ki').value.trim()); location.reload();
    });
  }
  if (!key) return ask('');

  /* S2 (2026-10-04): УНШИХ дуудлага n8n-ээр БИШ, Supabase RPC board_read-ээр (n8n ажиллагаа зарцуулахгүй).
     Түлхүүр DB талд sha256 hash-аар шалгагдана. NE4 (2026-12-28): n8n-ийн нөөц зам хасагдсан — самбар n8n-ийг огт дууддаггүй. */
  var SB_RPC = 'https://tdnjnqftxschbliumwwm.supabase.co/rest/v1/rpc/board_read';
  var SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkbmpucWZ0eHNjaGJsaXVtd3dtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzNzExNTgsImV4cCI6MjEwNDk0NzE1OH0.lND_YBbjyCNT-yIa27OZ3V-1_fn76i9JUYrOfrXbC1w';
  /* SP1 (2026-12-16) · mode: 'swr' = серверийн бэлэн хуулбарыг шууд ав (цагтай нь; дараа нь өөрөө шинэчилнэ) · 'bg' = саяхан бодсон
     эсвэл яг одоо бодогдож буйг нь хуваалц · хоосон = ЗААВАЛ шинээр бод (товч дарсны дараа). Бичилт хийсэн бол түүнээс хойшхыг л «шинэ» гэж тооцно. */
  var WKEY = 'ss_board_wrote';
  function wrote() { try { localStorage.setItem(WKEY, String(Date.now())); } catch (e) { /* private */ } }
  function okAge() { var w = 0; try { w = +localStorage.getItem(WKEY) || 0; } catch (e) { w = Date.now(); } return Math.max(0, Math.min(V.age || 45, Math.floor((Date.now() - w) / 1000) - 2)); }
  (function () {   /* самбараас хийсэн бичилт бүрийг тэмдэглэнэ: эхлэх, дуусах үед */
    var f = window.fetch, READ = /\/rpc\/(board_read|board_err|board_audit_save|board_order_form|office_live|office_kpi)$/;
    window.fetch = function (u, o) {
      var url = String((u && u.url) || u), w = o && /^post$/i.test(o.method || '') && /supabase\.co\/rest|n8n\.cloud/.test(url) && !READ.test(url.split('?')[0]);
      var r = f.apply(this, arguments); if (w) { wrote(); r.then(wrote, wrote); } return r;
    };
  })();
  function get(v, extra, mode) {
    var p = { view: v, k: key };
    if (mode === 'swr') p.swr = '1'; else if (mode === 'bg') { var ag = okAge(); if (ag > 0) p.bg = String(ag); }
    new URLSearchParams((extra || '').replace(/^&/, '')).forEach(function (val, name) { if (name !== 'k' && name !== 'view') p[name] = val; });
    /* NE4 (2026-12-28): n8n-ийн нөөц зам (viaN8n) хасагдсан. Сүлжээ тасарвал board_read-ийг 1 удаа дахин оролдоно; цаашдын дахин оролдлогыг boot / warmRefresh өөрсдөө хийдэг.
       NX8 (2026-12-17): сан завгүй (хугацаа хэтэрсэн, холболт дүүрсэн) бол 'busy' — дэлгэцийн хуулбар үлдэж, самбар удаан зайтай дахин оролдоно. */
    function call(left) {
      return fetch(SB_RPC, { method: 'POST', cache: 'no-store',
        headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p: p }) })
        .then(function (r) {
          if (r.status === 401 || r.status === 403) { store(''); throw new Error('key'); }
          if (r.ok) return r.json();
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (r.status > 500 || /^(57014|53300|PGRST00[0-3])$/.test(String(j && j.code))) throw new Error('busy');
            throw new Error('http ' + r.status);
          });
        }, function (e) {
          if (left > 0) return new Promise(function (res) { setTimeout(res, 900); }).then(function () { return call(left - 1); });
          throw e;
        });
    }
    return call(1);
  }
  // extra: 'view' эсвэл { view, range:'month'|'all' } (мөнгөний хугацаа УБ цагаар)
  function ubToday() { var t = new Date(Date.now() + 8 * 3600000); return t.toISOString().slice(0, 10); }
  function xget(spec, mode) {
    if (typeof spec === 'string') return get(spec, '', mode);
    if (spec.rpc) return window.ssRpc(spec.rpc, spec.body);
    var to = ubToday(), from = spec.range === 'month' ? to.slice(0, 8) + '01' : '2026-01-01';
    // HD (11-13): lite — нүүр «нийт» дуудлагаас мөнгөний хөдөлгүүрийг (engine) уншдаггүй (зөвхөн «сар»-аас) → сервер давхар бодохгүй.
    //   Серверт HD суугаагүй үед параметрийг зүгээр л үл тооно (хуучин шигээ ажиллана).
    return get(spec.view, '&from=' + from + '&to=' + to + (spec.lite ? '&noengine=1' : ''), mode);
  }
  window.ssGet = function (v, extra) { return get(v, extra); }; window.ssToday = ubToday;   // самбарын жижиг хэсгүүд (Эцсийн тайлан) өөрсдөө өгөгдөл татна
  /* HG (11-13): самбарын жижиг БИЧИХ дуудлага шууд Supabase RPC-ээр (n8n ажиллагаа зарцуулахгүй). Функц нь түлхүүрийг өөрөө
     шалгадаг байх ёстой (board_read шиг). Одоогоор: web_callback_mark — сайтын «залгуулах хүсэлт»-ийг хаах. */
  /* NE4 (2026-12-28): самбарын БИЧИХ үйлдэл (захиалга, мөнгө, нөөц, PO, ажил, горим) n8n-ээр БИШ — Supabase RPC board_write.
     body = урьд нь n8n руу явуулдаг байсан объект (action-тай), өөрчлөлтгүй зорилтот функцэд очно. Түлхүүрийг сан шалгана (буруу бол 403).
     Хариу нь fetch-ийн Response хэвээр: дуудагч бүр r.ok / r.json()-оо урьдын адил өөрөө шалгана. Зорилтот функц алдаа шидвэл HTTP 400 {ok:false,error}. */
  window.ssWrite = function (body) {
    return fetch(SB_RPC.replace(/board_read$/, 'board_write'), { method: 'POST', cache: 'no-store',
      headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: { k: key, b: body } }) })
      .then(function (r) {
        if (r.status >= 500) report('write', 'board_write ' + ((body && body.action) || '') + ' HTTP ' + r.status);
        return r;
      });
  };
  window.ssRpc = function (fn, body) {
    if (!/^[a-z_]{3,40}$/.test(fn)) return Promise.reject(new Error('rpc'));
    var p = { k: key };
    Object.keys(body || {}).forEach(function (name) { if (name !== 'k') p[name] = body[name]; });
    return fetch(SB_RPC.replace(/board_read$/, fn), { method: 'POST', cache: 'no-store',
      headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: p }) })
      .then(function (r) {
        if (r.status === 401 || r.status === 403) throw new Error('түлхүүр таарсангүй — хуудсаа дахин ачаална уу');
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
  };
  /* ---- Алдаа нуугдахгүй (блок BA, 2026-12-04) ----
     «Нөөц · PO» хуудасны дотоод скрипт 10/30-наас задрахгүй болж бүх товч 5 долоо хоног чимээгүй ажиллаагүй. Одоо:
       1) хуудас бүрийн <head>-д жижиг сонсогч орж скриптийн алдааг барина (document.open() сонсогчдыг арилгадаг тул хуудастай хамт бичигдэнэ);
       2) алдаа гармагц зүүн доор улаан тууз гарч, board_err-ээр бүртгэгдэнэ (🩺 тэмдэг, эрүүл мэндийн шалгалтад орно);
       3) нэмэлт хэсгийн өгөгдөл ирээгүй бол (өмнө нь чимээгүй алгасдаг байсан) мөн бүртгэнэ. Бүтэн шалгалт: ?view=audit (audit.js). */
  var EH = '<script>(function(){window.__ssE=window.__ssE||[];function p(m,s){m=String(m||"");if(!m||/ResizeObserver|^Script error\\.?$/.test(m))return;if(window.__ssE.length<8)window.__ssE.push({msg:m.slice(0,300),src:String(s||"").slice(0,120)});if(window.ssErrFlush)window.ssErrFlush()}'
    + 'window.addEventListener("error",function(e){p(e.message,((e.filename||"").split("/").pop()||"")+":"+(e.lineno||0))});window.addEventListener("unhandledrejection",function(e){var r=e.reason;p("promise: "+((r&&r.message)||r),"")})})();</scr' + 'ipt>';
  if (GLASS) {   /* GX2: document.write хийхгүй тул сонсогчийг эндээс тавина */
    var catchE = function (m, s) { m = String(m || ''); if (!m || /ResizeObserver|^Script error\.?$/.test(m)) return; report('js', m.slice(0, 300), String(s || '').slice(0, 120)); };
    window.addEventListener('error', function (e) { catchE(e.message, ((e.filename || '').split('/').pop() || '') + ':' + (e.lineno || 0)); });
    window.addEventListener('unhandledrejection', function (e) { var r = e.reason; catchE('promise: ' + ((r && r.message) || r), ''); });
  }
  var sentErr = {}, hadJsErr = false;
  function errChip() {
    if (!hadJsErr || !document.body || document.getElementById('ssErr')) return;
    var el = document.createElement('a'); el.id = 'ssErr'; el.href = '/board/?view=audit';
    el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;max-width:min(420px,calc(100vw - 24px));font:600 12px/1.4 system-ui,sans-serif;padding:9px 13px;border-radius:12px;background:#b42318;color:#fff;text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.25)';
    el.textContent = '⚠ Энэ хуудасны скрипт алдаатай — зарим товч ажиллахгүй байж магадгүй. Бүртгэгдлээ · шалгалт нээх';
    document.body.appendChild(el);
  }
  function report(kind, msg, src) {
    try {
      if (kind === 'js') { hadJsErr = true; errChip(); }
      var id = kind + '|' + msg;
      if (sentErr[id]) return;
      sentErr[id] = 1;
      window.ssRpc('board_err', { view: view, kind: kind, msg: String(msg).slice(0, 400), src: src || '', ua: navigator.userAgent.slice(0, 150) }).catch(function () { /* сүлжээ */ });
    } catch (e) { /* алдаа бүртгэгч хэзээ ч хуудсыг унагахгүй */ }
  }
  window.ssErrFlush = function () {
    var list = window.__ssE || [];
    while (list.length) { var e = list.shift(); report('js', e.msg, e.src); }
  };
  /* ---- Унахгүй ачаалалт (блок GZ, 2026-11-13) ----
     Эзэн: «?view=money — Cannot read properties of null (reading 'out_business')». Нэг жагсаалтад ганц хоосон
     мөр ирэхэд зурагч унаж, хуудас бүхэлдээ алдааны дэлгэц болдог байв. Гурван давхар хамгаалалт:
       1) scrub — өгөгдөл зурагчид очихоос өмнө мөрүүдийн жагсаалтаас null-ыг авна (бүх хуудас);
       2) boot — сүлжээний түр алдаанд 2 удаа өөрөө дахин оролдоно;
       3) keep — амжилттай зурсан сүүлийн хуудсыг энэ төхөөрөмжид хадгалж, ачаалж чадахгүй бол түүнийг
          «хадгалсан хуулбар» гэсэн туузтай харуулаад цаанаа дахин оролдоно. Харилцагчийн утас/хаяг
          гардаг хуудсыг (захиалга, алдагдал, тест, нөөц, нүүр) ХАДГАЛАХГҮЙ — зөвхөн keep:true. */
  function scrub(v) {
    if (Array.isArray(v)) {
      var rows = v.some(function (x) { return x && typeof x === 'object'; });
      var empty = v.length > 0 && v.every(function (x) { return x === null || x === undefined; });
      var out = rows || empty ? v.filter(function (x) { return x !== null && x !== undefined; }) : v;   // тоон цуваан дахь null (хоосон өдөр) хэвээр
      for (var i = 0; i < out.length; i++) out[i] = scrub(out[i]);
      return out;
    }
    if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { v[k] = scrub(v[k]); });
    return v;
  }
  var KEEP = 'ss_board_last:' + view, GV = GLASS ? window.ssGlass.ver : '';
  function remember(html) {
    if (!V.keep) return;
    try { if (html.length < 1500000) localStorage.setItem(KEEP, JSON.stringify({ t: gotAt || Date.now(), pq: PQ, g: GV, html: html })); } catch (e) { /* зай дүүрсэн / private window */ }
  }
  function recall() {
    if (!V.keep) return null;
    try { var c = JSON.parse(localStorage.getItem(KEEP) || 'null'); return c && c.html && c.pq === PQ && (c.g || '') === GV ? c : null; } catch (e) { return null; }
  }
  /* ---- Дахин ачаалахад хүлээлгэхгүй (блок HC, 2026-11-13) ----
     Эзэн: «refresh хийхэд удаад байдаг болсон». Хэмжсэн: нүүрний dashboard() 8.6–13.9 сек (category_report нэг ачаалалд
     2 удаа ≈5.8 сек, next_actions 1.3 сек), money_page 5 сек × 2, money_summary 3.1 сек. Сервер талыг хурдлуулах нь тусдаа ажил;
     энд: амжилттай зурсан хуудсыг ЭНЭ ТАБ-ын sessionStorage-д үлдээж (таб хаагдахад арилна, төхөөрөмжид үлдэхгүй), дахин
     ачаалахад түүнийг шууд зураад цаанаа шинэ өгөгдлөөр солино. Хуучин өгөгдөл дээр үйлдэл хийлгэхгүй: шинэчлэгдтэл
     товчнууд түгжээтэй (хугацаа/горим солих, цэс, дэлгэх нь чөлөөтэй), зүүн доод буланд «Шинэчилж байна…» гэж харуулна. */
  var WARM = 'ss_board_view:' + view + (q.tab ? '.' + q.tab : '') + ':' + PQ, stale = false;   /* WP4 (12-29): таб бүр өөрийн хуулбартай — «Сайжруулалт» дарахад «Шийдвэр»-ийн хуулбар 15–20 сек гардаг байсан */
  function stash(html) { if (V.fresh) return; try { if (html.length < 2500000) sessionStorage.setItem(WARM, JSON.stringify({ t: gotAt || Date.now(), g: GV, html: html })); } catch (e) { /* зай дүүрсэн */ } }
  /* HW1 (2027-01-02): эзэн «нүүр 12/30-аас хойш шинэчлэгдэхгүй». Энэ табын хуулбар хэдэн өдөр хуучин байсан ч эхэлж гардаг, шинэ тооцоо дуусахаас өмнө дахин
     ачаалбал тооцоо эхнээсээ эхэлж, давхардан 30 сек хязгаарт тасардаг байв. Одоо 20 минутаас хуучин бол серверийн бэлэн хуулбараас (цаг тутам, board_warm) эхэлнэ;
     хуучныг нь зөвхөн шинэ өгөгдөл огт ирэхгүй үед огноотой туузтай харуулна (any). */
  function unstash(any) { if (V.fresh) return null; try { var c = JSON.parse(sessionStorage.getItem(WARM) || 'null'); return c && c.html && (c.g || '') === GV && (any || Date.now() - (+c.t || 0) < 12e5) ? c : null; } catch (e) { return null; } }   /* GX2: өөр загвар/хувилбараар зурсан хуулбарыг хэзээ ч харуулахгүй */
  function hhmm(t) { var d = new Date(t), h = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? h : (d.getMonth() + 1) + '/' + d.getDate() + ' ' + h; }
  function warmChip(text, bad) {
    var el = document.getElementById('ssWarm');
    if (!el) { el = document.createElement('div'); el.id = 'ssWarm'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:calc(100vw - 24px);padding:8px 12px;border-radius:999px;color:#fff;font:600 12px/1.3 system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.25);background:' + (bad ? '#b45309' : '#1f1a14');
    el.textContent = text;
  }
  function warmGuard() {   // document.write-ийн ДАРАА бүртгэнэ (өмнөх listener-үүд арилдаг)
    var block = function (e) {
      if (!stale) return;
      var b = e.type === 'submit' ? e.target : (e.target.closest && e.target.closest('button, input[type="submit"], input[type="button"]'));
      if (!b || (b.closest && b.closest('.perseg')) || b.id === 'tb' || (b.closest && b.closest('[data-gx],#gxo,#gxcall,#gxta,#gxai')) || (b.hasAttribute && b.hasAttribute('data-say'))) return;
      e.preventDefault(); e.stopPropagation();
      var el = document.getElementById('ssWarm'); if (el) { el.style.outline = '2px solid #fff'; setTimeout(function () { el.style.outline = ''; }, 500); }
    };
    document.addEventListener('click', block, true);
    document.addEventListener('submit', block, true);
  }
  var shown = '';
  function same(h) { return h.replace(/<span class="gxupd">[^<]*<\/span>/, '').replace(/\?t=\d+/g, ''); }
  function refreshing(at) {   /* SP1: хуулбар дэлгэцэнд гарсны дараа — товч түгжээ, цагийн тэмдэг, цаанаа шинэчлэх */
    stale = true;
    var rest = function () { warmGuard(); warmChip('⟳ Шинэчилж байна… · ' + hhmm(at) + '-ийн өгөгдөл', false); whenSeen(function () { warmRefresh(at, 0); }); };
    if (document.body) rest(); else document.addEventListener('DOMContentLoaded', rest, { once: true });   /* GX: загвар/скрипт ачаалж байхад <body> хараахан үгүй */
  }
  /* SP1: хулгана очиход Chrome дараагийн хуудсыг далд бэлддэг (Speculation Rules). Хүнд бодолт, амьд шинэчлэлийг ЖИНХЭНЭ нээгдсэн үед л эхлүүлнэ. */
  function whenSeen(f) { if (document.prerendering) document.addEventListener('prerenderingchange', f, { once: true }); else f(); }
  /* OG1: гол өгөгдөл шинэ, туслах хэсэг (чатын мөр) л хуучин → товч түгжихгүй, тэмдэг гаргахгүй; зөвхөн тэр хэсгийг татаж, өөрчлөгдсөн бол л зурна */
  function softRefresh(names, attempt) {
    var p = fetchAll('bg', names), g = gen;
    p.then(function (html) {
      if (g !== gen || painting) return;   /* энэ хооронд шинэ таталт эхэлсэн — тэр нь илүү шинэ */
      if (shown && same(html) === same(shown)) { shown = html; return; }
      shown = html; calm(function () { if (g === gen && !painting) paint(html); });
    }, function () { if (attempt < 2) setTimeout(function () { softRefresh(names, attempt + 1); }, 6000); });
  }
  function warmRefresh(at, attempt) {
    fetchAll('bg').then(function (html) {
      stale = false;
      if (shown && same(html) === same(shown)) { shown = html; var w = document.getElementById('ssWarm'); if (w) w.remove(); return; }   /* SP1: юу ч өөрчлөгдөөгүй бол дахин зурж хөдөлгөхгүй */
      paint(html);
    }, function (e) {
      if (e && e.message === 'key') { stale = false; try { sessionStorage.removeItem(WARM); } catch (er) { /* private */ } return location.reload(); }
      warmChip('Шинэ өгөгдөл ирсэнгүй — ' + hhmm(at) + '-ийн хуулбар. Дахин оролдож байна…', true);
      setTimeout(function () { warmRefresh(at, attempt + 1); }, e && e.message === 'busy' ? 15000 : attempt < 2 ? 2500 : 20000);
    });
  }

  /* ---- Амьд шинэчлэл (2026-09-29, v2) ----
     v1 хуудсыг бүхэлд нь location.reload() хийдэг байсан: сайтын үзэгч бүр
     checkout_events-д мөр нэмж 20 сек тутам самбарыг дахин ачаалж, эзний нээсэн
     карт «анивчаад алга» болдог байв. Одоо:
       · өгөгдөл өөрчлөгдвөл зөвхөн өгөгдлийг татаж, <body>-г байранд нь солино
         (хуудас цагаан болохгүй, гүйлгэсэн байрлал + нээсэн карт хадгалагдана);
       · хүн хөдөлж байх үед (сүүлийн 15 сек дарсан/бичсэн, талбар фокустай,
         хариуны самбар нээлттэй) хүлээж, чөлөөтэй болмогц шинэчилнэ;
       · version өөрчлөгдөөгүй ч 10 минут тутам нэг удаа шинэчилнэ (судалгааны
         хүснэгтүүд version-д ороогүй). */
  var lastAct = Date.now(), pending = false, painting = false;
  function busy() {
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    if (Date.now() - lastAct < 15000) return true;
    if (document.querySelector('.out.on')) return true;           // үйлдлийн хариу уншиж байна
    return false;
  }
  var gotAt = 0, gotOld = false;   /* SP1: сүүлд ирсэн өгөгдлийн цаг; хуулбар хуучин эсэх */
  /* OG1 (2026-12-20): gotSoft = гол өгөгдөл шинэ, зөвхөн V.soft-д заасан туслах хэсэг (захиалга хуудасны чатын мөр) хуучин → түгжихгүй, тэр хэсгийг л цаанаа татна.
     lastRes = сүүлд ирсэн түүхий өгөгдөл (only-д ороогүй хэсгийг эндээс авна) · gen = таталтын дугаар (хуучин таталт шинийг дарж зурахгүй). */
  var gotSoft = [], lastRes = null, gen = 0;
  function fetchAll(mode, only) {
    var lost = [], lim = okAge(), keep = only && lastRes ? lastRes : null, soft = V.soft || {};
    gen++;
    var ex = Object.keys(V.extra).map(function (name, i) { return { name: name, p: keep && only.indexOf(name) < 0 ? Promise.resolve(keep[i + 1]) : xget(V.extra[name], mode).catch(function () { lost.push(name); return null; }) }; });
    if (view === 'research' && q.tab === 'pack' && q.c) ex.push({ name: 'pack', p: get('pack', '&c=' + encodeURIComponent(q.c)) });
    /* OF1: index.html 10 минут кэшлэгддэг тул шинэ хуудасны зурагч (жишээ office.js) хуучин index-д байхгүй байж болно → хэрэгтэй үед өөрөө татна */
    var needR = typeof window[V.render] === 'function' ? Promise.resolve() : new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = (V.file || view) + '.js?t=' + (Date.now() / 60000 | 0);
      sc.onload = res; sc.onerror = function () { rej(new Error((V.file || view) + '.js ачаалагдсангүй')); }; document.head.appendChild(sc);
    });
    return needR.then(function () { return Promise.all([keep ? Promise.resolve(keep[0]) : V.data === null ? Promise.resolve({}) /* UN1: өгөгдөлгүй хуудас */ : typeof V.data === 'string' ? get(V.data, PQ, mode) : xget(V.data, mode)].concat(ex.map(function (x) { return x.p; }))); }).then(function (res) {
      var old = 0, sf = [];
      res.forEach(function (r, i) {
        if (!r || !r._cache) return;
        var a = +r._cache.age || 0, nm = i > 0 && ex[i - 1] ? ex[i - 1].name : '';
        delete r._cache;
        if (nm && soft[nm]) { if (a > lim) sf.push(nm); } else old = Math.max(old, a);
      });
      gotAt = Date.now() - old * 1000; gotOld = mode === 'swr' && old > lim; gotSoft = mode === 'swr' && !gotOld ? sf : [];
      if (!lost.length) lastRes = res;
      var d = scrub(res[0] || {});
      ex.forEach(function (x, i) { if (res[i + 1]) d[x.name] = scrub(res[i + 1]); });
      var html;
      try { html = window[V.render](d, GLASS && view === 'office' ? Object.assign({}, q, { theme: 'dark' }) : q); if (typeof html !== 'string' || !html) throw new Error('хоосон хуудас'); }
      catch (er) { er.render = true; throw er; }   // өгөгдөл ирсэн ч зурж чадаагүй — дахин татаад нэмэргүй
      html = stamp(html.replace('<style>', EH + '<meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="board.css?t=' + (Date.now() / 60000 | 0) + '"><style>'));
      html = winTabs(html);   /* WN */
      if (GLASS) { try { html = window.ssGlass.wrap(html, { view: view, d: d }); } catch (er) { report('js', 'glass.wrap: ' + (er && er.message)); } }   /* GX: бүрхүүл унавал хуучин загвараар гарна */
      remember(html); stash(html);
      if (lost.length) report('data', 'хэсгийн өгөгдөл ирсэнгүй: ' + lost.join(', '));
      return html;
    });
  }
  // Дараагийн зурагт нээлттэй байсныг сэргээх түлхүүрүүд (data-keep="..." бүхий элементүүд)
  /* OG1 (2026-12-20): дахин зурахад хэрэглэгчийн хийж буй зүйл алга болдоггүй — нээлттэй маягт (.frm.on), бичсэн/сонгосон утга, тэмдэглэсэн
     нүд, фокус ба курсор, мөн харж байсан мөр (дээр нь мөр нэмэгдэж хасагдсан ч байрандаа). Утгыг зөвхөн тавина — change/input үйл явдал
     ҮҮСГЭХГҮЙ (зарим талбар change дээр шууд хадгалдаг); хуудас «ss:restored»-ыг сонсож тооцоогоо шинэчилнэ. */
  function cssq(k) { return window.CSS && CSS.escape ? CSS.escape(k) : String(k).replace(/["\\]/g, '\\$&'); }
  function keyOf(el) { if (el.id) return '#' + cssq(el.id); var d = el.getAttribute('data-id'), c = (el.className || '').split(' ')[0]; return d && c ? el.tagName.toLowerCase() + '.' + cssq(c) + '[data-id="' + cssq(d) + '"]' : ''; }
  function snapshot() {
    var st = {
      y: window.scrollY,
      open: Array.prototype.map.call(document.querySelectorAll('[data-keep].open, details[data-keep][open]'), function (el) { return el.getAttribute('data-keep'); }),
      frm: Array.prototype.map.call(document.querySelectorAll('.frm.on[id]'), function (el) { return el.id; }),
      val: [], foc: null, at: null
    };
    try {
      Array.prototype.forEach.call(document.querySelectorAll('input, select, textarea'), function (el) {
        var k = keyOf(el), t = el.type; if (!k || t === 'file' || t === 'password' || t === 'hidden' || t === 'submit' || t === 'button') return;
        if (t === 'checkbox' || t === 'radio') { if (el.checked !== el.defaultChecked) st.val.push([k, 'c', el.checked]); return; }
        if (el.tagName === 'SELECT') {
          var o = el.options[el.selectedIndex], def = Array.prototype.some.call(el.options, function (x) { return x.defaultSelected; });
          if (o && !o.defaultSelected && (def || el.selectedIndex > 0)) st.val.push([k, 's', el.value, o.text]);
          return;
        }
        if (el.value !== el.defaultValue) st.val.push([k, 'v', el.value]);
      });
      var a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && keyOf(a)) { st.foc = { k: keyOf(a) }; try { st.foc.s = a.selectionStart; st.foc.e = a.selectionEnd; } catch (e) { /* огноо, сонголт */ } }
      var W = window.innerWidth, H = window.innerHeight;
      [[0.5, 0.3], [0.3, 0.3], [0.5, 0.5], [0.7, 0.4]].some(function (p) {
        var el = document.elementFromPoint(W * p[0], H * p[1]), r = el && el.closest && el.closest('tr[data-keep]');
        if (!r) return false;
        st.at = { k: r.getAttribute('data-keep'), top: r.getBoundingClientRect().top }; return true;
      });
    } catch (e) { /* хадгалж чадаагүй ч зурна */ }
    return st;
  }
  function restore(st) {
    (st.open || []).forEach(function (k) {
      var el = document.querySelector('[data-keep="' + cssq(k) + '"]');
      if (!el) return;
      if (el.tagName === 'DETAILS') el.open = true;
      else el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    try {
      (st.frm || []).forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.add('on'); });
      (st.val || []).forEach(function (v) {
        var el = document.querySelector(v[0]); if (!el) return;
        if (v[1] === 'c') el.checked = v[2];
        else if (v[1] === 's') { if (!Array.prototype.some.call(el.options, function (o) { return o.value === v[2]; })) el.add(new Option(v[3], v[2])); el.value = v[2]; }
        else el.value = v[2];
      });
    } catch (e) { /* утга сэргээгдээгүй ч хуудас гарна */ }
    window.scrollTo(0, st.y);
    try {
      var r = st.at && document.querySelector('tr[data-keep="' + cssq(st.at.k) + '"]');
      if (r && r.offsetParent) { var dy = r.getBoundingClientRect().top - st.at.top; if (Math.abs(dy) > 1) window.scrollBy(0, dy); }
      var f = st.foc && document.querySelector(st.foc.k);
      if (f && f.offsetParent) { f.focus({ preventScroll: true }); if (st.foc.s != null && f.setSelectionRange) { try { f.setSelectionRange(st.foc.s, st.foc.e); } catch (e) { /* огноо */ } } }
      if (st.val.length || st.frm.length) document.body.dispatchEvent(new Event('ss:restored', { bubbles: true }));
    } catch (e) { /* байрлал сэргээгдээгүй */ }
  }
  /* OG1: хуудасны скрипт document/window дээр сонсогч бүртгэдэг (хаяг дэлгэх, «залгасан» тэмдэг, хугацааны товч…). <body> солигдоход тэд үлддэг тул
     зураг бүрд нэгээр нэмэгдэж, нэг товшилт 2, 3, 6 удаа ажилладаг байв (тэгш тоонд хаяг огт дэлгэгдэхгүй). Одоо хуудасны скрипт ажиллах үед
     бүртгэгдсэнийг тэмдэглэж, дараагийн зургийн өмнө авч хаяна. */
  var pageL = [], tracking = false;
  [document, window].forEach(function (t) {
    var add = t.addEventListener;
    t.addEventListener = function (ty, f, o) { if (tracking && ty !== 'error' && ty !== 'unhandledrejection') pageL.push([t, ty, f, o]); return add.call(t, ty, f, o); };
  });
  function dropPageL() { pageL.forEach(function (l) { try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (e) { /* аль хэдийн алга */ } }); pageL = []; }
  /* DOMParser-ийн <script> идэвхгүй — шинээр үүсгэж, ДАРААЛЛААР нь ажиллуулна (гадны файлтай бол ачаалж дуустал дараагийнх нь хүлээнэ: 3D Оффис) */
  function runScripts(list, i, end) {
    for (; i < list.length; i++) {
      var sc = list[i], n = document.createElement('script');
      for (var k = 0; k < sc.attributes.length; k++) n.setAttribute(sc.attributes[k].name, sc.attributes[k].value);
      n.textContent = sc.textContent;
      if (n.src) { n.onload = n.onerror = function () { runScripts(list, i + 1, end); }; sc.replaceWith(n); return; }
      tracking = true; try { sc.replaceWith(n); } finally { tracking = false; }
    }
    if (end) end();
  }
  function paint(html, first) {
    var st = first === true ? null : snapshot();
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var old = document.getElementById('ssHealth');
    if (GLASS) headTo(doc);
    dropPageL();
    document.body.replaceWith(document.adoptNode(doc.body));
    if (GLASS) document.head.querySelectorAll('style[data-pg="old"],#gst').forEach(function (e) { e.remove(); });
    runScripts(Array.prototype.slice.call(document.body.querySelectorAll('script')), 0);
    if (old) ((GLASS && document.querySelector('.gxh p')) || document.body).appendChild(old);
    if (!GLASS) { var hs = doc.head.querySelectorAll('style'), cur = document.head.querySelectorAll('style');
      if (hs.length && cur.length && hs[hs.length - 1].textContent !== cur[cur.length - 1].textContent) cur[cur.length - 1].textContent = hs[hs.length - 1].textContent; }
    ['data-theme', 'data-gx', 'data-acc'].forEach(function (a) { if (GLASS && doc.documentElement.hasAttribute(a)) document.documentElement.setAttribute(a, doc.documentElement.getAttribute(a)); });
    if (GLASS) window.ssGlass.mount();
    if (st) restore(st);
    themeBtn();
    errChip();
  }
  /* GX2: хуудасны өөрийн <style>-ыг glass.css-ийн ӨМНӨ тавина (дараалал солигдвол шилэн өнгө дарагдана); хуучныг нь бие солигдсоны дараа авна → нэг ч кадр загваргүй үлдэхгүй */
  function headTo(doc) {
    var H = document.head, gl = H.querySelector('link[href*="glass.css"]');
    H.querySelectorAll('style[data-pg]').forEach(function (e) { e.setAttribute('data-pg', 'old'); });
    doc.head.querySelectorAll('style').forEach(function (e) { var n = document.createElement('style'); n.setAttribute('data-pg', '1'); n.textContent = e.textContent; H.insertBefore(n, gl); });
    if (doc.title) document.title = doc.title;
  }
  /* OG1: сонголтын жагсаалт / огноо сонгогч нээлттэй үед дахин зурвал тэр нь хаагддаг → фокус гартал (дээд тал нь 8 сек) хүлээнэ */
  function calm(fn, t0) {
    var a = document.activeElement, t = t0 || Date.now();
    if (a && (a.tagName === 'SELECT' || (a.tagName === 'INPUT' && /^(date|time|month|datetime-local)$/.test(a.type))) && Date.now() - t < 8000) return setTimeout(function () { calm(fn, t); }, 250);
    fn();
  }
  var again = false;
  function refresh(force) {
    if (painting) { if (force) again = true; else pending = true; return; }   /* OG1: өмнө нь шинэчлэл явж байхад хийсэн үйлдлийн шинэчлэл хаягдаж, хуудас 2 минут хуучнаараа үлддэг байв */
    if (view === 'office') { pending = false; if (window.ssOfficePoll) window.ssOfficePoll(); return; }   /* GX2: 3D оффис өөрөө 60 сек тутам шинэчлэгддэг — дахин зурвал дүр зураг бүхэлдээ шинээр эхэлж гацдаг байсан */
    if (view === 'new' || view === 'reader') { pending = false; return; }   /* OR1: бөглөж буй маягтыг хэзээ ч дарж зурахгүй · UN1: Уншигчийн текст, үр дүнг дарахгүй */
    if (!force && busy()) { pending = true; return; }
    painting = true; pending = false;
    fetchAll().then(function (html) { return new Promise(function (ok) { calm(function () { try { paint(html); } finally { ok(); } }); }); })
      .catch(function () { /* дараагийн удаа */ }).then(function () { painting = false; if (again) { again = false; refresh(true); } });
  }
  function live() {
    var ver = null, T = 120000, IDLE = 600000, lastPaint = Date.now();   // n8n квот: 20с→120с, 10 мин идэвхгүй бол зогсоно
    // document.open() нь window-ийн listener-үүдийг арилгадаг тул зурсны ДАРАА бүртгэнэ
    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (ev) {
      window.addEventListener(ev, function () {
        var wasIdle = Date.now() - lastAct > IDLE; lastAct = Date.now();
        if (wasIdle) tick();   // удаан зогссоны дараа буцаж ирвэл шууд шалгана
      }, { passive: true, capture: true });
    });
    function tick() {
      if (view === 'reader') return;   /* UN1: Уншигч серверээс юу ч уншдаггүй — хувилбар шалгах дуудлага хэрэггүй (урт хугацаанд нээлттэй байдаг хуудас) */
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastAct > IDLE) return;   // 10 мин хөдлөөгүй бол n8n дуудахгүй
      if (pending && !busy()) { refresh(); lastPaint = Date.now(); return; }
      get('version').then(function (r) {
        var v = r && r.v; if (!v) return;
        if (ver === null) { ver = v; return; }
        if (v !== ver) { ver = v; refresh(); lastPaint = Date.now(); }
        else if (Date.now() - lastPaint > 600000) { refresh(); lastPaint = Date.now(); }
      }).catch(function () { /* сүлжээ түр тасарвал дараагийн удаа */ });
    }
    function health() {
      if (view === 'reader') return;   /* UN1: Уншигч дээр серверийн дуудлага 0 */
      if (document.visibilityState !== 'visible' || Date.now() - lastAct > IDLE) return;
      get('health').then(function (h) {
        if (!h || !h.overall || h.overall === 'none') return;
        var el = document.getElementById('ssHealth');
        if (!el) {
          el = document.createElement('a'); el.id = 'ssHealth'; el.href = '/board/?view=audit';
          el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:9999;font:12px/1 system-ui,sans-serif;padding:8px 12px;border-radius:999px;color:#fff;text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.25)';
          ((GLASS && document.querySelector('.gxh p')) || document.body).appendChild(el);
        }
        var n = (h.checks || []).filter(function (c) { return c.status !== 'ok'; }).length;
        el.style.background = h.overall === 'fail' ? '#c62828' : h.overall === 'warn' ? '#ef6c00' : '#2e7d32';
        el.textContent = '🩺 ' + (h.overall === 'ok' ? 'бүгд хэвийн' : n + ' асуудал') + ' · ' + new Date(h.checked_at).toLocaleTimeString('mn', { hour: '2-digit', minute: '2-digit' });
        el.title = (h.checks || []).filter(function (c) { return c.status !== 'ok'; }).map(function (c) { return c.status + ' ' + c.key; }).join('\n') || 'Бүх шалгалт OK';
      }).catch(function () {});
    }
    // «Шинэчлэх» товч: хуудас дахин ачаалахгүйгээр
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.rf[href=""]');   // зөвхөн «Шинэчлэх»; бусад .rf холбоос навигац хэвээр
      if (!a) return;
      e.preventDefault(); pending = false; refresh(true);
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#tb');
      if (!b) return;
      var next = themeNow() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(TKEY, next); } catch (er) { /* private window */ }
      document.documentElement.setAttribute('data-theme', next);
      themeBtn();
    });
    /* блок GN (11-11): 🎤 «Тайлан» — өглөөний тайланг монгол хоолойгоор уншина (Edge function brief-voice → Чимэгэ TTS, өдөрт 1 удаа үүсгэнэ).
       Аль ч хуудсын [data-say] товч; хуудас солихгүй. Дахин дарвал зогсоно. */
    var SAY = { a: null, busy: false };
    function sayLabel(t) { document.querySelectorAll('[data-say]').forEach(function (b) { b.textContent = t; }); }
    function sayNote(t) {
      var el = document.getElementById('ssSay');
      if (!t) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'ssSay';
        el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9998;max-width:min(560px,calc(100vw - 32px));padding:12px 16px;border-radius:14px;background:#1f1a14;color:#fff;font:600 14px/1.45 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3)';
        document.body.appendChild(el); }
      el.textContent = t;
    }
    function sayStop() { if (SAY.a) { SAY.a.pause(); SAY.a = null; } sayLabel('🎤 Тайлан'); sayNote(''); }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-say]');
      if (!b) return;
      e.preventDefault();
      if (SAY.a) return sayStop();
      if (SAY.busy) return;
      SAY.busy = true; sayLabel('⏳ Бэлдэж байна…');
      // iPhone/Safari: дууг ДАРСАН агшинд нээж өгөхгүй бол дараа нь play() хориглогдоно → чимээгүй богино дуугаар «түгжээ тайлна»
      var au = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=');
      au.play().catch(function () { /* зүгээр */ });
      var voice = ''; try { voice = localStorage.getItem('ss_voice') || ''; } catch (er) { /* private */ }
      fetch(SB_RPC.replace('/rest/v1/rpc/board_read', '/functions/v1/brief-voice'), { method: 'POST',
        headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify({ k: key, voice: voice }) })
        .then(function (r) {
          if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.err || ('http ' + r.status)); });
          var h = ''; try { h = decodeURIComponent(r.headers.get('X-Headline') || ''); } catch (er) { h = ''; }
          return r.blob().then(function (bl) {
            var a = au; a.src = URL.createObjectURL(bl); SAY.a = a;
            a.onended = sayStop; a.onerror = sayStop;
            sayLabel('■ Зогсоох'); sayNote(h);
            return a.play();
          });
        })
        .catch(function (er) {
          SAY.a = null; sayLabel('🎤 Тайлан');
          var m = { no_voice_key: 'Дуу хоолойн токен тохируулаагүй байна.', month_cap: 'Энэ сарын дуудалтын хязгаарт хүрсэн — дараа сар хүртэл уншихгүй.', key: 'Самбарын түлхүүр буруу.' }[er.message] || ('Дуу гарсангүй (' + er.message + ').');
          sayNote(m); setTimeout(function () { if (!SAY.a) sayNote(''); }, 6000);
        })
        .then(function () { SAY.busy = false; });
    });
    window.ssRefresh = function () { refresh(true); };
    whenSeen(function () { tick(); health(); });
    setInterval(tick, T); setInterval(health, 600000);
  }

  var begun = false;
  function show(html) {
    if (GLASS) { paint(html, true); if (!begun) { begun = true; live(); } window.ssErrFlush(); return; }   /* GX2: document.write-гүй — дэвсгэр, шил, цэс хэвээр үлдэж зөвхөн агуулга орж ирнэ */
    document.open(); document.write(html); document.close(); live(); themeBtn(); window.ssErrFlush(); errChip(); }
  function boot(attempt) {
    var warm = attempt === 0 ? unstash() : null;
    if (warm) {   // энэ табд өмнө нь зурсан хуудас: шууд харуулаад цаанаа шинэчилнэ
      shown = warm.html; show(warm.html); refreshing(warm.t);
      return;
    }
    fetchAll('swr').then(function (html) { var at = gotAt, old = gotOld, sf = gotSoft; shown = html; show(html); if (old) refreshing(at); else if (sf.length) whenSeen(function () { softRefresh(sf, 0); });
      else if (document.prerendering) whenSeen(function () { if (Date.now() - at > okAge() * 1000) refreshing(at); });   /* далд бэлдсэн хуудсыг хэсэг хугацааны дараа нээвэл */
    }, function (e) {
      var why = e && e.message ? String(e.message) : 'тодорхойгүй';
      if (why === 'key') return ask('Түлхүүр буруу байна.');
      // сүлжээ/серверийн түр алдаа: 2 удаа өөрөө дахин оролдоно (зурагчийн алдаанд дахин татахгүй)
      if (!(e && e.render) && attempt < 2) {
        say('<h1>Starshopping · Самбар</h1><p>Ачааллаж байна… (дахин оролдож байна ' + (attempt + 1) + '/2)</p>');
        return setTimeout(function () { boot(attempt + 1); }, why === 'busy' ? 8000 : 1500 * (attempt + 1));
      }
      report(e && e.render ? 'render' : 'data', why);
      var c = recall() || unstash(true);   /* HW1 */
      if (c) {
        // сүүлд амжилттай зурсан хуудас + тууз; цаанаа 20 сек тутам дахин оролдож, амжмагц тууз өөрөө алга болно
        var at = new Date(c.t).toLocaleString('mn', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
        var bar = '<div id="ssStale" role="status" style="position:fixed;left:0;right:0;top:0;z-index:9999;padding:8px 12px;background:#b45309;color:#fff;font:600 13px/1.4 system-ui,sans-serif;text-align:center">Шинэ өгөгдөл ачаалж чадсангүй — ' + at + '-д хадгалсан хуулбар. Өөрөө дахин оролдож байна…</div>';
        show(c.html.replace(/<\/body>(?![\s\S]*<\/body>)/, bar + '</body>'));
        var again = setInterval(function () {
          if (!document.getElementById('ssStale')) return clearInterval(again);
          if (window.ssRefresh) window.ssRefresh();
        }, 20000);
        return;
      }
      say('<h1>Starshopping · Самбар</h1><p>Өгөгдөл ачаалж чадсангүй. 20 секундын дараа өөрөө дахин оролдоно.</p>'
        + '<form id="rf"><button>Одоо дахин оролдох</button></form><div class="err" style="font-size:12px">' + (why === 'busy' ? 'сан завгүй байна (олон хүсэлт зэрэг ирсэн)' : why.replace(/</g, '&lt;')) + '</div>');
      var t = setTimeout(function () { boot(0); }, 20000);
      document.getElementById('rf').addEventListener('submit', function (ev) {
        ev.preventDefault(); clearTimeout(t);
        say('<h1>Starshopping · Самбар</h1><p>Ачааллаж байна…</p>'); boot(0);
      });
    });
  }
  /* SP1: файлын сан (sw.js) шинэ хувилбар татсан → бичиж/дарж байгаагүй бол өөрөө, эс бол товчоор шинэчилнэ */
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function (e) {
    if (e.data !== 'ssb-new' || document.getElementById('ssNew')) return;
    var ua = navigator.userActivation, t0 = 0; try { t0 = +sessionStorage.getItem('ss_newver') || 0; } catch (er) { t0 = Date.now(); }
    if (view !== 'new' && ua && !ua.hasBeenActive && performance.now() < 20000 && Date.now() - t0 > 60000) { try { sessionStorage.setItem('ss_newver', String(Date.now())); } catch (er) { /* private */ } location.reload(); return; }   /* дөнгөж нээсэн, юу ч дараагүй */
    var b = document.createElement('button'); b.id = 'ssNew'; b.type = 'button'; b.textContent = '✦ Самбарын шинэ хувилбар бэлэн — дарж шинэчил';
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(12px + env(safe-area-inset-top,0px));z-index:9999;padding:10px 16px;border:0;border-radius:999px;background:#1f1a14;color:#f6a37f;font:700 13px/1.3 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.35)';
    b.onclick = function () { location.reload(); }; document.documentElement.appendChild(b);
  });
  if (q.view === 'audit' && typeof window.ssAudit === 'function') { window.ssAudit({ VIEWS: VIEWS, xget: xget, scrub: scrub, q: q, put: GLASS ? show : null }); return; }   // блок BA: самбарын өөрийн шалгалт
  boot(0);
})();
