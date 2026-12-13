/* 3D Агент Оффис (блок OF1, 2026-12-13) — /board/?view=office
   Хууль 12 (судалгаа RS-AG): зөвхөн DB-ийн үнэн төлөвийг зурна (office_state → office_live RPC, 60 сек, n8n 0).
   ≤100 draw call (≈27), нийт файл ≤3 MB, 3D хөдөлгүүр зөвхөн энэ хуудсанд татагдана (бусад хуудсыг удаашруулахгүй).
   Ажилтан бүр өөрийн дүртэй (Higgsfield → Meshy, эрэгтэй/эмэгтэй); дүрийн файл байхгүй бол нийтлэг дүрээр орлоно.
   Мэдэгдэл: хуудсан дээр тууз + гарчигт тоо; хүсвэл хөтчийн мэдэгдэл (таб нуугдсан үед). */
function renderOffice(DATA, QUERY) {
  const Q = QUERY || {};
  const dark = Q.theme === 'dark' || (Q.theme !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const t = window.__bt || (Date.now() / 60000 | 0);
  const KEYS = ['manager', 'win_stock', 'researcher', 'product_hunter', 'morning_brief', 'watchman', 'heartbeat', 'nexpress', 'chatbot', 'claude_chat', 'system', 'chat_manager', 'nx_statement'];
  const models = {}; KEYS.forEach((k) => { models[k] = 'agents/' + k + '.glb?v=' + OFFICE_MODEL_V; });
  const nav = typeof ssNav === 'function' ? ssNav('office', Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '') : '';
  const cfg = JSON.stringify({ base: '/board/vendor/', models: models, dark: !!dark }).replace(/</g, '\\u003c');
  return '<!doctype html><html lang="mn"' + (dark ? ' data-theme="dark"' : '') + '><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<meta name="robots" content="noindex,nofollow"><title>3D Оффис · Starshopping</title>'
    + '<link rel="stylesheet" href="/board/board.css?t=' + t + '">'
    + '<style>'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 14px 4px;max-width:1280px}.nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600;text-decoration:none}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.o3w{max-width:1280px;margin:0 auto;padding:12px 14px 40px}'
    + '.o3h{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:6px 0 10px}.o3h h1{font-size:18px;margin:0;font-weight:750}'
    + '.o3h .o3when{font-size:11.5px;color:var(--mut)}.o3h button{margin-left:auto;font:600 12px system-ui,sans-serif;padding:7px 12px;border-radius:10px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);cursor:pointer}'
    + '#o3chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.o3c{display:inline-flex;align-items:center;gap:6px;font:600 12px system-ui,sans-serif;padding:5px 10px;border-radius:999px;background:var(--s1);border:1px solid var(--ln2)}'
    + '.o3c::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--c,#999)}.o3c b{font-variant-numeric:tabular-nums}'
    + '.o3c.o3all{background:#2fb344;color:#fff;border-color:#2fb344}.o3c.o3all::before{background:#fff}.o3c.o3none{color:var(--mut)}.o3c.o3none::before{display:none}'
    + '#o3d{position:relative;height:min(74vh,720px);min-height:420px;border-radius:16px;overflow:hidden;background:' + (dark ? 'radial-gradient(ellipse at 50% 30%,#2a3140,#151a22)' : 'radial-gradient(ellipse at 50% 30%,#fbf8f3,#ece6dc)') + ';border:1px solid var(--ln2)}'
    + '@media (max-width:700px){#o3d{height:72vh}}'
    + '.o3l{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:2px;white-space:nowrap;font:650 11px system-ui,sans-serif;color:' + (dark ? '#e9eef5' : '#1d232b') + ';text-shadow:0 1px 2px ' + (dark ? '#000' : '#fff') + ';will-change:transform}'
    + '.o3l i{font-style:normal;font-size:10px;color:#fff;padding:1px 7px;border-radius:9px;text-shadow:none}.o3l small{font-weight:500;font-size:10px;max-width:180px;overflow:hidden;text-overflow:ellipsis;background:' + (dark ? '#1f2630' : '#fff') + ';border-radius:6px;padding:1px 6px;box-shadow:0 1px 3px rgba(0,0,0,.18)}'
    + '.o3l[data-anim="offline"]{opacity:.55}@media (max-width:700px){.o3l{font-size:9.5px}.o3l i{font-size:9px;padding:0 5px}.o3l small{display:none}}'
    + '.o3err{position:absolute;left:12px;bottom:12px;right:12px;font:600 12px system-ui,sans-serif;background:var(--s1);border:1px solid var(--ln2);border-radius:10px;padding:10px 12px}'
    + '#o3toasts{position:fixed;right:14px;bottom:14px;display:flex;flex-direction:column;gap:8px;z-index:50;max-width:min(360px,calc(100vw - 28px))}'
    + '.o3t{background:var(--s1);color:var(--ink);border:1px solid var(--ln2);border-left:4px solid #999;border-radius:12px;padding:10px 12px;font:600 12.5px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.16);transform:translateY(12px);opacity:0;transition:all .35s}.o3t.on{transform:none;opacity:1}'
    + '#o3panel{position:fixed;left:50%;bottom:16px;transform:translate(-50%,140%);width:min(440px,calc(100vw - 24px));background:var(--s1);color:var(--ink);border:1px solid var(--ln2);border-radius:16px;padding:14px 16px;box-shadow:0 12px 40px rgba(0,0,0,.22);transition:transform .3s,visibility .3s;visibility:hidden;z-index:60;font:13px/1.45 system-ui,sans-serif}'
    + '#o3panel.on{transform:translate(-50%,0);visibility:visible}#o3panel .o3x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:22px;color:var(--mut);cursor:pointer}'
    + '.o3ph{display:flex;align-items:center;gap:8px}.o3ph i{width:12px;height:12px;border-radius:4px}.o3ph b{font-size:15px}.o3ph em{font-style:normal;font-size:11px;color:#fff;padding:2px 8px;border-radius:9px}'
    + '#o3panel dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:8px 0}#o3panel dt{color:var(--mut);font-size:12px}#o3panel dd{margin:0}#o3panel a{font-weight:650;color:var(--ink)}'
    + '.o3sec{display:flex;align-items:baseline;gap:8px;margin:18px 0 8px}.o3sec b{font-size:14px}.o3sec span{font-size:11.5px;color:var(--mut)}'
    + '#o3list{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px}'
    + '.o3r{display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:10px;align-items:center;text-align:left;padding:10px 12px;border-radius:12px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);cursor:pointer;font:inherit}'
    + '.o3r i{width:12px;height:12px;border-radius:50%}.o3r b{display:block;font-size:13px}.o3r small{display:block;font-size:11px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.o3r em{font-style:normal;font-size:11.5px;font-weight:700;white-space:nowrap}'
    + '</style></head><body>' + nav
    + '<div class="o3w"><div class="o3h"><h1>3D Оффис</h1><span class="o3when" id="o3when">ачааллаж байна…</span><button id="o3bell" type="button">🔕 Мэдэгдэл асаах</button></div>'
    + '<div id="o3chips"></div><div id="o3d"></div>'
    + '<div class="o3sec"><b>Ажилтнууд</b><span>ажиллаж буй нь эхэндээ · товшвол дэлгэрэнгүй · өрөөн дээр товшсон ч болно</span></div><div id="o3list"></div></div>'
    + '<div id="o3toasts"></div><div id="o3panel"></div>'
    + '<script src="/board/vendor/office3d.js?t=' + t + '"></script>'
    + '<script>(function(){var c=' + cfg + ';if(!window.ssOffice3D){document.getElementById("o3when").textContent="3D хөдөлгүүр ачаалагдсангүй";return;}window.ssOffice3D.boot(c);})();</script>'
    + '</body></html>';
}
var OFFICE_MODEL_V = 1;
window.renderOffice = renderOffice;
