/* 3D Агент Оффис (блок OF1 → OF4, 2026-12-16) — /board/?view=office
   OF4: хуудасны яс энд, дүр зураг = office3d.js, дэлгэцийн зураг + логик = office3d-ui.js, хөдөлгүүр = vendor/three-ss.js (бүтээх алхамгүй).
   Хууль 12 (судалгаа RS-AG): зөвхөн DB-ийн үнэн төлөвийг зурна (office_state → office_live RPC, 60 сек, n8n 0).
   ≤100 draw call (v4: ≈100), нийт файл ≈4 MB, 3D хөдөлгүүр зөвхөн энэ хуудсанд татагдана (бусад хуудсыг удаашруулахгүй).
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
    + 'html,body{margin:0;height:100%;background:' + (dark ? '#0d1117' : '#f4f1ec') + '}'
    + '.nav{display:flex;gap:4px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0;padding:8px 12px;border-bottom:1px solid var(--ln)}.nav::-webkit-scrollbar{display:none}'
    + '.nav a{flex:0 0 auto;padding:6px 12px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600;text-decoration:none}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.o3app{display:grid;grid-template-columns:minmax(0,1fr) 350px;height:calc(100vh - 47px);height:calc(100dvh - 47px)}'
    + '#o3d{position:relative;min-height:0;min-width:0;overflow:hidden;background:#0b0d14}'
    + '.o3top{position:absolute;left:14px;top:14px;right:14px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;z-index:5;pointer-events:none}.o3top>*{pointer-events:auto}.o3sp{flex:1}'
    + '.o3c,.o3btn{display:inline-flex;align-items:center;gap:7px;height:36px;box-sizing:border-box;padding:0 14px;border-radius:999px;border:0;background:rgba(20,15,13,.74);box-shadow:inset 0 0 0 1px rgba(255,246,236,.14);color:#fff6ec;font:650 12.5px inherit;font-family:inherit}.o3btn{cursor:pointer;transition:background .2s}.o3btn:hover{background:rgba(54,40,33,.9)}.o3btn[data-on="1"]{color:#7ee2a0}'
    + '.o3c b{font-variant-numeric:tabular-nums;font-weight:800}.o3c i{width:8px;height:8px;border-radius:50%;background:var(--c,#999)}.o3c u{width:1px;height:14px;background:rgba(255,246,236,.18);margin:0 3px}'
    + '#o3load{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);width:230px;padding:13px 18px 15px;border-radius:18px;background:rgba(20,15,13,.82);box-shadow:inset 0 0 0 1px rgba(255,246,236,.14);color:#fff6ec;font-size:12.5px;font-weight:600;text-align:center;z-index:5;transition:opacity .5s}#o3load.off{opacity:0}#o3load s{display:block;height:5px;margin-top:9px;border-radius:9px;background:rgba(255,246,236,.16);overflow:hidden}#o3load i{display:block;height:100%;width:4%;border-radius:9px;background:#ff9d66;transition:width .3s}'
    + '.o3l{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:3px;white-space:nowrap;pointer-events:none;will-change:transform;font-family:inherit}'
    + '.o3l .o3n{display:inline-flex;align-items:center;gap:5px;font-weight:700;font-size:11.5px;color:#fff6ec;background:rgba(20,15,13,.84);padding:3px 9px;border-radius:999px;box-shadow:0 2px 6px rgba(0,0,0,.3)}'
    + '.o3l .o3n i{width:7px;height:7px;border-radius:50%}.o3l .o3s{font-weight:650;font-size:10.5px;color:#fff;background:var(--c);padding:2px 8px;border-radius:999px;max-width:190px;overflow:hidden;text-overflow:ellipsis}'
    + '.o3l[data-m="mini"] .o3s{display:none}.o3l[data-m="mini"] .o3n{font-size:10px;padding:2px 7px;opacity:.92}' + '@media (max-width:700px){.o3l .o3n{font-size:10px;padding:2px 7px}.o3l .o3s{display:none}}'
    + '.o3side{border-left:1px solid var(--ln);background:var(--s1);color:var(--ink);display:flex;flex-direction:column;min-height:0}'
    + '.o3h{padding:12px 14px 8px;border-bottom:1px solid var(--ln)}.o3h b{font-size:15px}.o3h .o3when{display:block;font-size:11px;color:var(--mut);margin-top:2px}'
    + '.o3sec{font:800 10.5px system-ui,sans-serif;letter-spacing:.06em;color:var(--mut);padding:10px 14px 6px;text-transform:uppercase}'
    + '#o3list{display:flex;flex-direction:column;gap:4px;padding:0 10px;overflow:auto;max-height:46%}'
    + '.o3r{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:9px;align-items:center;text-align:left;padding:8px 10px;border-radius:10px;border:1px solid var(--ln);background:var(--bg);color:var(--ink);cursor:pointer;font:inherit}'
    + '.o3r:hover{border-color:var(--ln2)}.o3r i{width:10px;height:10px;border-radius:50%}.o3r b{display:block;font-size:12.5px}.o3r small{display:block;font-size:10.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.o3r em{font-style:normal;font-size:10.5px;font-weight:750;white-space:nowrap}'
    + '#o3feed{flex:1;min-height:0;overflow:auto;padding:0 12px 12px;display:flex;flex-direction:column;gap:2px}'
    + '.o3e{display:grid;grid-template-columns:40px auto;gap:2px 8px;font-size:11.5px;line-height:1.35;padding:6px 4px;border-bottom:1px dashed var(--ln)}.o3e time{color:var(--mut);font-variant-numeric:tabular-nums;grid-row:span 2}'
    + '.o3e b{font-size:11px;color:var(--c);filter:saturate(1.2)}.o3e span{grid-column:2;color:var(--ink2)}.o3e-warn span{color:#e03131}.o3e-ok span{color:var(--ink)}'
    + '.o3err{position:absolute;left:12px;bottom:12px;right:12px;font:600 12px system-ui,sans-serif;background:var(--s1);border:1px solid var(--ln2);border-radius:10px;padding:10px 12px;z-index:6}'
    + '#o3toasts{position:fixed;left:14px;bottom:14px;display:flex;flex-direction:column;gap:8px;z-index:50;max-width:min(360px,calc(100vw - 28px))}'
    + '.o3t{background:rgba(13,17,23,.9);color:#f1f5f9;border-left:4px solid #999;border-radius:12px;padding:10px 12px;font:600 12.5px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);transform:translateY(12px);opacity:0;transition:all .35s}.o3t.on{transform:none;opacity:1}'
    + '#o3panel{position:absolute;right:12px;bottom:12px;width:min(380px,calc(100% - 24px));background:var(--s1);color:var(--ink);border:1px solid var(--ln2);border-radius:16px;padding:14px 16px;box-shadow:0 12px 40px rgba(0,0,0,.3);transform:translateY(130%);visibility:hidden;transition:transform .3s,visibility .3s;z-index:7;font:13px/1.45 system-ui,sans-serif}'
    + '#o3panel.on{transform:none;visibility:visible}#o3panel .o3x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:22px;color:var(--mut);cursor:pointer}'
    + '.o3ph{display:flex;align-items:center;gap:8px}.o3ph i{width:12px;height:12px;border-radius:4px}.o3ph b{font-size:15px}.o3ph em{font-style:normal;font-size:11px;color:#fff;padding:2px 8px;border-radius:9px}'
    + '#o3panel dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:8px 0}#o3panel dt{color:var(--mut);font-size:12px}#o3panel dd{margin:0}#o3panel a{font-weight:650;color:var(--ink)}'
    + '@media (max-width:900px){.o3app{grid-template-columns:1fr;height:auto}#o3d{height:68vh;height:68dvh}.o3side{border-left:0;border-top:1px solid var(--ln)}#o3list{max-height:none}#o3feed{max-height:340px}}'
    + '@media (max-width:700px){#o3full,#o3bell,.o3sp{display:none}.o3top{left:10px;top:10px;right:10px;gap:6px}.o3c,.o3btn{height:34px;padding:0 11px;font-size:12px;gap:5px}#o3d{height:min(68vh,122vw)}}'
    + '</style></head><body>' + nav
    + '<div class="o3app"><div id="o3d"><div class="o3top"><div id="o3chips"></div><span class="o3sp"></span><button class="o3btn" id="o3kpi" type="button">Үзүүлэлт</button><button class="o3btn" id="o3home" type="button">Бүх оффис</button><button class="o3btn" id="o3full" type="button">Дэлгэц дүүрэн</button><button class="o3btn" id="o3bell" type="button">Мэдэгдэл</button></div><div id="o3load">Оффис ачаалж байна<s><i></i></s></div><div id="o3panel"></div></div>'
    + '<aside class="o3side"><div class="o3h"><b>Агент оффис</b><span class="o3when" id="o3when">ачааллаж байна…</span></div>'
    + '<div class="o3sec">Ажилтнууд</div><div id="o3list"></div><div class="o3sec">Үйл явдал · 24 цаг</div><div id="o3feed"></div></aside></div>'
    + '<div id="o3toasts"></div>'
    + '<script src="/board/vendor/three-ss.js?v=170a"></script><script src="/board/office3d.js?t=' + t + '"></script><script src="/board/office3d-ui.js?t=' + t + '"></script>'
    + '<script>(function(){var c=' + cfg + ';if(!window.ssOffice3D||!window.ssOffice3D.boot){document.getElementById("o3when").textContent="3D хөдөлгүүр ачаалагдсангүй";return;}window.ssOffice3D.boot(c);})();</script>'
    + '</body></html>';
}
var OFFICE_MODEL_V = 1;
window.renderOffice = renderOffice;
