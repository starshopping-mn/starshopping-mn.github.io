/* Самбар · МӨНГӨ v2 (блок DB, 2026-10-31 — эзэн «За ок хий», canvas «Мөнгө хуудас v2»)
   Өгөгдөл: ?view=money → board_read view 'money2' → money_summary(p{from,to,days}) — НЭГ дуудлага.
   Дараалал: дүгнэлт → 1 мөнгө хаана → 2 ашиг (зарагдсан бараагаар) + нэгж эдийн засаг → 3 ирэх 8 долоо хоног
             → 4 бараа бүрээр → 5 зарлага хэнд (бизнес / хувийн / бусад ажил) + данс хоорондын урсгал → 6 энэ долоо хоногт.
   Ангилал, дэвтэр, сан, бодлого = хуучин хуудас (?view=money_old) — «Дэлгэрэнгүй» холбоосоор.
   NK (2026-12-16, эзэн 17:00): данс бүр = нэг карт, гүйлгээг эндээс шууд ангилна, зарцуулж болох мөнгөний задаргаа.
     Өгөгдөл: board_read 'money2' → money_page2() = money_summary + cards (money_cards) + wc. d.cards ирээгүй бол хуучнаараа зурна.
     Хуучин хэсгүүд доор хураалттай (data-keep — шинэчлэгдэхэд нээлттэй хэвээр). */
function renderMoney2(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const tq = themeQ ? '&theme=' + themeQ : '';
  /* GZ (2026-11-13): жагсаалтын хоосон (null) мөрийг алгасна. money_summary-ийн spend.accounts нь
     `to_jsonb(acc)`-аас болж мөр биш дансны НЭР буцаадаг (багана нь CTE-тэйгээ ижил нэртэй); данс нь
     тодорхойгүй гүйлгээ орж ирэхэд нэр нь null болж, `a['out_business']` дээр хуудас бүхэлдээ унаж байв.
     Өгөгдөл, SQL хөндөөгүй — зөвхөн зурагч хоосон мөрөнд унахгүй болсон. */
  const A = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = (v) => Math.round(n(v)).toLocaleString('en-US');
  const mnt = (v) => (has(v) ? (n(v) < 0 ? '−' : '') + Math.abs(Math.round(n(v))).toLocaleString('en-US') + '₮' : '—');
  const sg = (v) => (n(v) > 0 ? '+' : n(v) < 0 ? '−' : '') + Math.abs(Math.round(n(v))).toLocaleString('en-US');
  // богино: 1.69 сая · 503 мянга
  const bn = (v) => { if (!has(v)) return '—'; const x = Math.abs(n(v)); const s = x >= 1e6 ? (x / 1e6).toFixed(2).replace(/\.?0+$/, '') + ' сая' : x >= 1e3 ? Math.round(x / 1e3) + ' мянга' : String(Math.round(x)); return (n(v) < 0 ? '−' : '') + s; };
  const bs = (v) => { const x = Math.abs(n(v)); const s = x >= 1e6 ? (x / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'с' : x >= 1e3 ? Math.round(x / 1e3) + 'м' : String(Math.round(x)); return (n(v) < 0 ? '−' : '') + s; };
  const day = (s) => (s ? String(s).slice(5, 10).replace('-', '/') : '—');
  const pct = (a, b) => (n(b) ? Math.round((n(a) / n(b)) * 100) : 0);
  const short = (s) => String(s || '').split(' · ')[0];

  const out = [];
  const o = (s) => out.push(s);

  const CSS = '.w{max-width:1200px;margin:0 auto;padding:14px 16px 60px}'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.m2{display:flex;flex-direction:column;gap:22px;margin-top:10px}'
    + '.m2 .nm{font-variant-numeric:tabular-nums;font-feature-settings:"tnum"}'
    + '.m2 .cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:18px 20px;min-width:0}'
    + '.m2 .lb{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)}'
    + '.m2 .sb{font-size:12.5px;color:var(--ink2);line-height:1.45}'
    + '.m2 .mu{color:var(--mut)}'
    + '.m2 .h{margin:0;font-size:18px;font-weight:700;color:var(--ink);letter-spacing:0;text-transform:none}.m2 .h:after{display:none}'
    + '.m2 .hr{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px}'
    + '.m2 .g4{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px}'
    + '.m2 .g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:12px}'
    + '.m2 .big{font-size:28px;font-weight:650;line-height:1.15;margin:6px 0 4px}'
    + '.m2 .col{display:flex;flex-direction:column;gap:8px}'
    + '.m2 .ln{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:9px 0;border-bottom:1px solid var(--ln3);font-size:14px}.m2 .ln:last-child{border-bottom:0}'
    + '.m2 .ln.hl{background:var(--good-a);margin:0 -10px;padding:9px 10px;border-radius:8px;border-bottom:0}'
    + '.m2 .ln.tot{font-size:16px;border-bottom:0}'
    + '.m2 .pl{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}'
    + '.m2 .pl.ok{background:var(--good-a);color:var(--good)}.m2 .pl.wr{background:var(--warn-a);color:var(--warn)}.m2 .pl.cr{background:var(--crit-a);color:var(--crit)}.m2 .pl.bl{background:var(--blue-a);color:var(--f3)}.m2 .pl.nt{background:var(--s2);color:var(--ink2)}'
    + '.m2 .pos{color:var(--good)}.m2 .neg{color:var(--crit)}'
    + '.m2 .ban{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:var(--warn-a);border:1px solid var(--ln2)}.m2 .ban.ok{background:var(--good-a)}.m2 .ban.cr{background:var(--crit-a)}'
    + '.m2 .ban .tx{flex:1 1 380px;font-size:14.5px;line-height:1.5;color:var(--ink)}'
    + '.m2 .per{display:flex;gap:6px;flex-wrap:wrap}.m2 .per a{padding:8px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:13px;font-weight:600;text-decoration:none}.m2 .per a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.m2 .hb{display:flex;align-items:center;gap:10px;font-size:13px}.m2 .hb .hk{width:150px;flex:none}.m2 .hb .ht{flex:1;height:22px;background:var(--s2);border-radius:6px;overflow:hidden}.m2 .hb .ht i{display:block;height:100%;border-radius:0 4px 4px 0}.m2 .hb .hv{width:76px;text-align:right;flex:none}'
    + '.m2 .vb{display:grid;gap:10px;align-items:end;height:170px;padding:0 2px;border-bottom:1px solid var(--ln)}.m2 .vb>div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;height:100%;min-width:0}.m2 .vb>div>i{display:block;width:100%;border-radius:4px 4px 0 0;min-height:2px}'
    + '.m2 .vx{display:grid;gap:10px;font-size:11.5px;color:var(--mut);text-align:center}'
    + '.m2 .stk{display:flex;flex-direction:column-reverse;justify-content:flex-start;height:100%;width:100%}.m2 .stk i{display:block;width:100%;border-top:2px solid var(--s1)}.m2 .stk i:last-child{border-radius:4px 4px 0 0}'
    + '.m2 .share{display:flex;height:34px;border-radius:8px;overflow:hidden;gap:2px;background:var(--s1)}.m2 .share i{display:block;height:100%}'
    + '.m2 .swc{width:10px;height:10px;border-radius:3px;display:inline-block;flex:none}'
    + '.m2 .tr{padding:12px 14px;border-radius:10px;border:1px solid var(--ln);display:flex;flex-direction:column;gap:3px;min-width:0}'
    + '.m2 .tbl{overflow-x:auto}.m2 table{width:100%;border-collapse:collapse;font-size:13.5px;min-width:640px}.m2 th{padding:8px 6px;font-weight:600;font-size:12px;color:var(--mut);text-transform:none;letter-spacing:0;text-align:left;border-bottom:1px solid var(--ln)}.m2 td{padding:10px 6px;border-bottom:1px solid var(--ln3);white-space:nowrap}.m2 tr:last-child td{border-bottom:0}.m2 .r{text-align:right}'
    + '.m2 .lk{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:10px}.m2 .lk a{text-decoration:none;color:var(--ink);display:flex;flex-direction:column;gap:4px}.m2 .lk a:hover{border-color:var(--gold)}'
    + '.m2 a.go2{font-size:13px;font-weight:600;color:var(--f3);white-space:nowrap}'
    + '.m2 .c-biz{background:var(--f3)}.m2 .c-per{background:#d9822b}.m2 .c-oth{background:#8a5cc7}.m2 .c-unk{background:var(--ln2)}.m2 .c-stk{background:var(--mut)}'
    + ':root[data-theme="dark"] .m2 .c-per{background:#e0a060}:root[data-theme="dark"] .m2 .c-oth{background:#b39ae6}'
    + '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .m2 .c-per{background:#e0a060}:root:not([data-theme="light"]) .m2 .c-oth{background:#b39ae6}}'
    + '@media(max-width:620px){.m2 .big{font-size:24px}.m2 .hb .hk{width:110px}.m2 .vb{gap:5px}.m2 .vx{gap:5px;font-size:10.5px}.m2 .cd{padding:15px 14px}}'
    // NK: данс бүрийн карт, ангилал
    + '.m2 .mq-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.m2 .mq-k .cd{padding:15px 17px}.m2 .mq-k .big{font-size:25px;white-space:nowrap}'
    + '.m2 .mq-as{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:14px}'
    + '.m2 .mq-a{background:var(--s1);border:1px solid var(--ln);border-radius:18px;padding:10px;display:flex;flex-direction:column;gap:12px;min-width:0}'
    + '.m2 .mq-p{border-radius:12px;padding:15px 16px 13px;color:#fff;display:flex;flex-direction:column;gap:3px;min-height:142px;background:linear-gradient(135deg,#3b4654,#232b36)}'
    + '.m2 .mq-p.b-khan{background:linear-gradient(135deg,#17774f,#0a4630)}.m2 .mq-p.b-khan.usd{background:linear-gradient(135deg,#17717c,#0b4049)}.m2 .mq-p.b-tdb{background:linear-gradient(135deg,#2a5fa8,#163866)}.m2 .mq-p.b-tdb.usd{background:linear-gradient(135deg,#4d4a9c,#2a2863)}.m2 .mq-p.b-khas{background:linear-gradient(135deg,#a3532a,#662f14)}'
    + '.m2 .mq-p .mq-t{display:flex;justify-content:space-between;gap:10px;font-size:14px;font-weight:700}.m2 .mq-p .mq-t span{font-variant-numeric:tabular-nums;font-weight:600;opacity:.92}'
    + '.m2 .mq-p .mq-r{font-size:12px;opacity:.88}.m2 .mq-p .mq-b{font-size:29px;font-weight:700;line-height:1.15;margin-top:auto;font-variant-numeric:tabular-nums;letter-spacing:-.01em}'
    + '.m2 .mq-p .mq-f{font-size:12px;opacity:.9;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}'
    + '.m2 .mq-c{padding:0 8px 6px;display:flex;flex-direction:column;gap:10px;flex:1}'
    + '.m2 .mq-io{display:grid;grid-template-columns:1fr 1fr;gap:10px}.m2 .mq-io b{display:block;font-size:16px;font-variant-numeric:tabular-nums}.m2 .mq-io span{font-size:12px;color:var(--mut)}'
    + '.m2 .mq-s{display:block;width:100%;height:40px}.m2 .mq-s path{fill:none;stroke:var(--f3);stroke-width:2;vector-effect:non-scaling-stroke}'
    + '.m2 .mq-g{display:flex;flex-direction:column;gap:2px}.m2 .mq-g button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:minmax(104px,38%) minmax(0,1fr) 98px;align-items:center;gap:9px;font-size:13px;color:var(--ink);padding:6px 4px;border-radius:7px;width:100%}.m2 .mq-g button:hover{background:var(--s2)}.m2 .mq-g button:focus-visible{outline:2px solid var(--f3)}'
    + '.m2 .mq-g .mq-bar{height:7px;border-radius:4px;background:var(--s2);overflow:hidden}.m2 .mq-g .mq-bar i{display:block;height:100%;border-radius:4px;min-width:2px}.m2 .mq-g em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}'
    + '.m2 .mq-m{margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}'
    + '.m2 .mq-bt{font:600 13px/1.2 inherit;font-family:inherit;padding:9px 13px;border-radius:9px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);cursor:pointer;white-space:nowrap}.m2 .mq-bt:hover{border-color:var(--gold)}.m2 .mq-bt.mq-go{background:var(--ink);color:var(--bg);border-color:var(--ink)}.m2 .mq-bt:disabled{opacity:.5;cursor:default}'
    + '.m2 details.mq-d{background:var(--s1);border:1px solid var(--ln);border-radius:14px;min-width:0}.m2 details.mq-d>summary{cursor:pointer;padding:14px 18px;font-size:15px;font-weight:650;color:var(--ink);display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;list-style:none}.m2 details.mq-d>summary::-webkit-details-marker{display:none}.m2 details.mq-d>summary:before{content:"›";color:var(--mut);display:inline-block;width:10px;transition:transform .15s}.m2 details.mq-d[open]>summary:before{transform:rotate(90deg)}.m2 details.mq-d>summary .sb{font-weight:500}'
    + '.m2 .mq-in{padding:0 18px 16px;display:flex;flex-direction:column;gap:14px;min-width:0}.m2 .mq-in>.cd,.m2 .mq-in>.g2>.cd{background:none;border:0;border-top:1px solid var(--ln3);border-radius:0;padding:14px 0 0}'
    + '.m2 .mq-st{display:flex;flex-direction:column;gap:8px}'
    + '.m2 .mq-fl{display:flex;gap:6px;flex-wrap:wrap}.m2 .mq-fl button{font:600 12.5px/1 inherit;font-family:inherit;padding:8px 11px;border-radius:999px;border:1px solid var(--ln);background:none;color:var(--ink2);cursor:pointer}.m2 .mq-fl button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.m2 .mq-x{display:grid;grid-template-columns:86px minmax(0,1fr) auto auto;gap:4px 12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--ln3);font-size:13.5px}.m2 .mq-x:last-child{border-bottom:0}.m2 .mq-x .mq-u{min-width:0;overflow-wrap:anywhere}.m2 .mq-x .mq-v{text-align:right;font-variant-numeric:tabular-nums;font-weight:650;white-space:nowrap}.m2 .mq-x .mq-v small{display:block;font-weight:500;font-size:11.5px;color:var(--mut)}'
    + '.m2 .mq-e{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px;background:var(--s2);border-radius:10px}.m2 .mq-e select,.m2 .mq-e input[type=text]{font:500 16px/1.2 inherit;font-family:inherit;padding:9px 10px;border-radius:8px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);min-width:0;max-width:100%}.m2 .mq-e select{flex:1 1 230px}.m2 .mq-e input[type=text]{flex:1 1 200px}.m2 .mq-e label{font-size:12.5px;color:var(--ink2);display:flex;gap:6px;align-items:center;flex-basis:100%}.m2 .mq-e .mq-bt{flex:none}.m2 .mq-e .mq-o{flex-basis:100%;font-size:13px;color:var(--crit)}.m2 .mq-e .mq-o.ok{color:var(--good)}'
    + '.m2 .mq-x[hidden]{display:none}'
    + '@media(max-width:900px){.m2 .mq-k{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '@media(max-width:620px){.m2 .mq-k{gap:9px}.m2 .mq-k .cd{padding:13px 12px}.m2 .mq-k .big{font-size:19px}.m2 .mq-x{grid-template-columns:minmax(0,1fr) auto}.m2 .mq-x .mq-w{grid-column:1/-1;font-size:12px}.m2 .mq-x .mq-bt{grid-column:1/-1;justify-self:start}.m2 .mq-in{padding:0 14px 14px}}'
    + 'footer{margin:26px 0 10px;font-size:12px;color:var(--mut)}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Мөнгө</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Starshopping</div>');
  o('<div class="bs">мөнгө · ' + esc(String(d.generated_at || '').replace('T', ' ').slice(0, 16)) + ' UTC' + (has(d.ms) ? ' · ' + (n(d.ms) / 1000).toFixed(1) + 'с' : '') + '</div></div>');
  o('<div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('money', themeQ) : '');

  // DB SQL ажиллаагүй үед board_read 'money2'-ыг dashboard руу унагадаг → хуучин хуудас руу
  if (!d.position || !d.pnl) {
    o('<div class="m2"><div class="ban cr"><div class="tx"><b>Шинэ мөнгөний хуудасны өгөгдөл ирсэнгүй.</b> Supabase-д <code>2026-10-31-DB-money-summary-PASTE.sql</code>-ийг ажиллуулаагүй байж магадгүй. Тэр хүртэл хуучин хуудсыг ашиглана уу.</div><a class="go2" href="/board/?view=money_old' + tq + '">Хуучин мөнгө хуудас →</a></div></div>');
    o('<script>setTimeout(function(){location.replace("/board/?view=money_old' + tq + '")},1500)</script>');
    o('</div></body></html>');
    return out.join('');
  }

  const P = d.position || {}, PL = d.pnl || {}, RS = d.reserve || {}, FL = d.flow || {}, SP = d.spend || {}, TR = d.transfers || {};
  const ACC = A(P.accounts), PR = A(d.products), TODO = A(d.todo), ST = SP.totals || {};
  const SACC = A(SP.accounts).filter((a) => typeof a === 'object');   // зөвхөн бодит мөр (нэр/тоо биш)

  // ── хугацаа
  const ub = new Date(Date.now() + 8 * 3600e3), iso = (t) => t.toISOString().slice(0, 10);
  const today = iso(ub), m1 = today.slice(0, 8) + '01', dAgo = (k) => iso(new Date(ub.getTime() - k * 864e5));
  const dom = Number(today.slice(8, 10));
  const presets = [['Энэ сар', m1, today, Math.max(dom, 7)], ['30 хоног', dAgo(29), today, 30], ['90 хоног', dAgo(89), today, 90], ['Бүгд', '2026-09-01', today, 370]];
  const pf = d.period && d.period.from ? String(d.period.from) : '', pt = d.period && d.period.to ? String(d.period.to) : '';
  const perHtml = '<nav class="per" aria-label="Хугацаа">' + presets.map((x) => '<a' + (pf === x[1] && pt === x[2] ? ' class="on"' : '') + ' href="/board/?view=money&amp;from=' + x[1] + '&amp;to=' + x[2] + '&amp;days=' + x[3] + tq.replace(/&/g, '&amp;') + '">' + x[0] + '</a>').join('') + '</nav>';

  o('<div class="m2">');
  o('<div class="hr"><div class="sb">Тайлант үе ' + day(pf) + '–' + day(pt) + (d.cards && d.cards.ok ? '' : ' · зарлага сүүлийн ' + n(SP.days) + ' хоног') + ' · ханш ' + num(d.fx) + '₮/$</div>' + perHtml + '</div>');

  // ── NK (12-16): данс бүрийн карт. C = null бол хуучин дарааллаараа.
  const C = d.cards && d.cards.ok && A(d.cards.accounts).length ? d.cards : null;
  const GL = { sales: 'Борлуулалтын орлого', refund: 'Буцаан авсан', goods: 'Бараа', cargo: 'Карго', ads: 'Зар', tools: 'Хэрэгсэл', delivery: 'Хүргэлт', fee: 'Банкны хураамж', biz_other: 'Бусад бизнес', personal: 'Хувийн', loan: 'Зээлийн төлбөр', other_work: 'Бусад ажил', owner: 'Таны мөнгө', transfer: 'Данс хооронд', unknown: 'Ангилаагүй', nosms: 'Мессежгүй' };
  const GC = { personal: 'c-per', loan: 'c-per', owner: 'c-per', other_work: 'c-oth', transfer: 'c-stk', fee: 'c-stk', unknown: 'mq-bad', nosms: 'mq-bad' };
  const gbar = (g, w) => '<span class="mq-bar"><i class="' + (GC[g] || 'c-biz') + '" style="width:' + Math.max(1, Math.round(w)) + '%' + (GC[g] === 'mq-bad' ? ';background:var(--crit)' : g === 'sales' || g === 'refund' ? ';background:var(--good)' : '') + '"></i></span>';
  const ubt = (v) => { if (!v) return ''; const t = new Date(new Date(v).getTime() + 8 * 3600e3).toISOString(); return t.slice(5, 7) + '/' + t.slice(8, 10) + ' ' + t.slice(11, 16); };
  const cur = (v, c, sign) => { const x = n(v), a = Math.abs(x), pre = x < 0 ? '−' : sign ? '+' : ''; return c === 'USD' ? pre + '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : pre + Math.round(a).toLocaleString('en-US') + '₮'; };
  const dOpen = (key, title, sub, open) => C ? '<details class="mq-d" data-keep="mq-' + key + '"' + (open ? ' open' : '') + '><summary>' + title + (sub ? ' <span class="sb">' + sub + '</span>' : '') + '</summary><div class="mq-in">' : '';
  const dEnd = () => (C ? '</div></details>' : '');
  const ROLE = { 4: 'Үндсэн данс: орлого, зарлага', 1: 'Зөвхөн зар, хэрэгсэл', 79: '1688-аас бараа татах карт', 3: 'Зээлийн төлбөр (бэлэнд тооцохгүй)', 27: 'Ашгийн данс (бэлэнд тооцохгүй)' };
  const BK = { khan: 'Хаан банк', tdb: 'ХХБ', khas: 'Хас банк', cash: 'Бэлэн' };
  if (C) {
    const CA = A(C.accounts), CG = A(C.groups), S = C.spendable || {}, rs = n(PL.result);
    const gs = (g, dir) => CG.filter((x) => x.g === g && x.dir === dir).reduce((t, x) => t + n(x.mnt), 0);
    const per = gs('personal', 'out') + gs('owner', 'out'), loan = gs('loan', 'out'), own = gs('owner', 'in');
    const days = Math.round((new Date(C.to) - new Date(C.from)) / 864e5) + 1;

    // дүгнэлт: нэг өгүүлбэр
    o('<section class="ban ' + (rs >= 0 ? 'ok' : 'cr') + '" aria-label="Дүгнэлт"><span class="pl ' + (rs >= 0 ? 'ok' : 'cr') + '">' + (rs >= 0 ? 'Ашигтай' : 'Ашиггүй') + '</span><div class="tx">Бизнес ' + days + ' хоногт <b>' + (rs >= 0 ? '+' : '−') + bn(Math.abs(rs)) + '₮ ' + (rs >= 0 ? 'ашиг' : 'алдагдал') + '</b>-тай ажилласан (' + n(PL.sold_n) + ' захиалга).'
      + (per || loan ? '<br><span class="sb">Тусад нь: хувийн хэрэгцээнд ' + bn(per) + '₮' + (loan ? ', хувийн зээлд ' + bn(loan) + '₮' : '') + ' гарсан' + (own ? ', та ' + bn(own) + '₮ нэмж оруулсан' : '') + '. Эдгээр нь бизнесийн ашигт орохгүй.</span>' : '') + '</div></section>');

    // 4 үзүүлэлт
    const ic = CA.filter((a) => a.in_cash);
    o('<section class="mq-k" aria-label="Гол тоо">'
      + '<div class="cd"><div class="lb">Бараанд зарцуулж болно</div><div class="big nm">' + mnt(C.spendable_mnt) + '</div><div class="sb">' + (has(S.after_nx) ? 'Nexpress орж ирвэл ≈' + bn(S.after_nx) : 'доор задаргаатай') + '</div></div>'
      + '<div class="cd"><div class="lb">Бэлэн мөнгө</div><div class="big nm">' + mnt(ic.reduce((t, a) => t + n(a.mnt), 0)) + '</div><div class="sb">' + ic.map((a) => '••' + esc(a.last4) + ' ' + (a.currency === 'USD' ? '$' + n(a.balance).toFixed(0) : bn(a.balance))).join(' · ') + '</div></div>'
      + '<div class="cd"><div class="lb">Nexpress-ээс орно</div><div class="big nm">' + mnt(P.receivable) + '</div><div class="sb">' + (S.recv_pay_day ? '≈' + day(S.recv_pay_day) + '-нд ' + (n(S.recv) && Math.abs(n(S.recv) - n(P.receivable)) > 1 ? mnt(S.recv) + ', үлдсэн нь дараагийн 7 хоногт' /* NX7 */ : '(таамаг)') : 'хүргэгдсэн, хөлс хассан') + '</div></div>'
      + '<div class="cd"><div class="lb">Ашиг · ' + days + ' хоног</div><div class="big nm ' + (rs >= 0 ? 'pos' : 'neg') + '">' + sg(rs) + '₮</div><div class="sb">борлуулалт ' + bn(PL.revenue) + '</div></div></section>');

    // «Данс хооронд»-ыг хаашаа явснаар нь салгана (гүйлгээ бүгд ирсэн үед л); шилжүүлэг, хураамжийг доор нь
    const TL = { goods_topup: ['Барааны карт руу', 'Бараанд цэнэглэсэн'], card_topup: ['USD карт руу', 'Цэнэглэсэн'], debt_take: ['Түр зээл', 'Түр зээл'], debt_repay: ['Түр зээл буцаасан', 'Түр зээл буцаасан'], profit_save: ['Ашгийн данс руу', 'Ашиг хадгалсан'] };
    const split = (a) => {
      const T = A(a.tx).filter((t) => t.g === 'transfer'), G = A(a.groups), m = {};
      if (A(a.tx).length < n(a.tx_n)) return G;
      T.forEach((t) => { const dir = n(t.amt) > 0 ? 'in' : 'out', l = (TL[t.c] || ['Данс хооронд', 'Данс хооронд'])[dir === 'in' ? 1 : 0], k = dir + l; (m[k] = m[k] || { g: 'transfer', dir: dir, l: l, v: 0 }).v += Math.abs(n(t.amt)); });
      const L = Object.keys(m).map((k) => m[k]), sum = (z, dir) => z.filter((x) => x.g === 'transfer' && x.dir === dir).reduce((t, x) => t + n(x.v), 0);
      if (['in', 'out'].some((x) => Math.abs(sum(L, x) - sum(G, x)) > 1)) return G;   // тэнцэхгүй бол ерөнхийгөөр нь
      const rk = (x) => (x.g === 'fee' || x.g === 'nosms' ? 2 : x.dir === 'in' ? 0 : 1);
      return G.filter((x) => x.g !== 'transfer').concat(L).sort((x, y) => rk(x) - rk(y) || n(y.v) - n(x.v));
    };

    // дансууд
    o('<section class="col" aria-label="Дансууд" style="gap:12px"><div class="hr"><h2 class="h">Дансууд</h2><span class="sb">Сүүлийн банкны мессеж ' + ubt(C.last_sms_at) + ' · шинэ мессеж ирэхэд 2 минутын дотор өөрөө шинэчлэгдэнэ</span></div><div class="mq-as">');
    CA.forEach((a) => {
      const u = a.currency === 'USD', G = split(a), mxg = Math.max(1, ...G.map((x) => n(x.v))), gaps = A(a.gaps), gsum = gaps.reduce((t, x) => t + Math.abs(n(x.diff)), 0);
      const old = a.at ? Math.floor((Date.now() - new Date(a.at).getTime()) / 864e5) : null, D = A(a.days).filter((x) => has(x[1]));
      let sp = '';
      if (D.length > 2) {
        const t0 = new Date(D[0][0]).getTime(), t1 = Math.max(new Date(D[D.length - 1][0]).getTime(), t0 + 1), hi = Math.max(...D.map((x) => n(x[1])), 1), px = (x) => ((new Date(x[0]).getTime() - t0) / (t1 - t0) * 300).toFixed(1), py = (x) => (37 - n(x[1]) / hi * 33).toFixed(1);
        sp = '<svg class="mq-s" viewBox="0 0 300 40" preserveAspectRatio="none" role="img" aria-label="Үлдэгдлийн явц, хамгийн их ' + cur(hi, a.currency) + '"><title>' + esc(day(D[0][0]) + '–' + day(D[D.length - 1][0]) + ' · хамгийн их ' + cur(hi, a.currency)) + '</title><path d="M' + px(D[0]) + ' ' + py(D[0]) + D.slice(1).map((x) => 'H' + px(x) + 'V' + py(x)).join('') + '"/></svg>';
      }
      o('<article class="mq-a" aria-label="' + esc(a.name) + '"><div class="mq-p b-' + esc(a.bank || '') + (u ? ' usd' : '') + '"><div class="mq-t">' + esc(BK[a.bank] || a.bank || a.name) + (u ? ' · USD' : '') + '<span>•• ' + esc(a.last4 || '') + '</span></div><div class="mq-r">' + esc(ROLE[a.id] || a.name) + '</div>'
        + '<div class="mq-b">' + cur(a.balance, a.currency) + '</div><div class="mq-f"><span>' + (u ? '≈ ' + mnt(a.mnt) : '') + (n(a.pend) ? (u ? ' · ' : '') + 'хүлээгдэж буй ' + cur(a.pend, a.currency) : '') + '</span><span>' + ubt(a.at) + (old !== null && old >= 3 ? ' · ' + old + ' хоног гүйлгээгүй' : '') + '</span></div></div>');
      o('<div class="mq-c"><div class="mq-io"><div><span>Орсон</span><b class="pos">' + cur(a['in'], a.currency, true) + '</b></div><div><span>Гарсан</span><b>' + cur(-n(a.out), a.currency) + '</b></div></div>' + sp
        + '<div class="mq-g">' + G.map((x) => '<button type="button" data-acc="' + n(a.id) + '" data-g="' + esc(x.g) + '"><span>' + (x.l || GL[x.g] || esc(x.g)) + '</span>' + gbar(x.g, n(x.v) / mxg * 100) + '<em class="' + (x.dir === 'in' ? 'pos' : '') + '">' + cur(x.dir === 'in' ? x.v : -n(x.v), a.currency, x.dir === 'in') + '</em></button>').join('') + (G.length ? '' : '<div class="sb mu">Энэ хугацаанд гүйлгээгүй.</div>') + '</div>'
        + '<div class="mq-m">' + (gaps.length ? '<span class="pl wr">Мессежгүй ' + gaps.length + ' · ' + cur(gsum, a.currency) + '</span>' : '<span class="pl ok">Гүйлгээ бүрэн таарсан</span>') + '<button type="button" class="mq-bt" data-acc="' + n(a.id) + '" data-g="">' + n(a.tx_n) + ' гүйлгээ</button></div></div></article>');
    });
    o('</div></section>');

    // нэг мөр гүйлгээ
    const row = (t, a, extra) => '<div class="mq-x" data-g="' + esc(t.g || '') + '" data-id="' + n(t.id) + '" data-amt="' + n(t.amt) + '" data-c="' + esc(t.c || '') + '" data-u="' + esc(t.u || '') + '" data-nt="' + esc(t.nt || '') + '"' + '><span class="mq-w mu nm">' + ubt(t.at) + '</span><span class="mq-u"><b>' + esc(extra || t.l || 'Ангилаагүй') + '</b>' + (t.u || t.nt ? ' <span class="sb">' + esc(t.u ? '«' + t.u + '»' : '') + (t.nt ? ' ' + esc(String(t.nt).replace(/\s*\[хос #[^\]]*\]/g, '').replace(/^NK: /, '')) : '') + '</span>' : '') + '</span><span class="mq-v ' + (n(t.amt) > 0 ? 'pos' : '') + '">' + cur(t.amt, a.currency, true) + (has(t.b) ? '<small>' + cur(t.b, a.currency) + '</small>' : a.last4 && extra ? '<small>••' + esc(a.last4) + '</small>' : '') + '</span><button type="button" class="mq-bt" data-ed="1">' + (extra ? 'Ангилах' : 'Засах') + '</button></div>';

    // ангилах хэрэгтэй: ангилаагүй + мессежгүй + том «хувийн»
    const RV = A((C.review || {}).items), GP = [], BIG = [];
    CA.forEach((a) => { A(a.gaps).forEach((x) => GP.push([x, a])); A(a.tx).filter((t) => t.chk).forEach((t) => BIG.push([t, a])); });
    GP.sort((x, y) => (x[0].to < y[0].to ? 1 : -1));
    const UP = A(C.unparsed), cnt = RV.length + GP.length + BIG.length;
    if (cnt || UP.length) {
      o('<details class="mq-d" data-keep="mq-todo"><summary>Та шалгах ' + (cnt + UP.length) + ' гүйлгээ <span class="sb">' + [RV.length ? 'ангилаагүй ' + RV.length : '', GP.length ? 'мессеж ирээгүй ' + GP.length : '', BIG.length ? 'хувийн гэж орсон том дүн ' + BIG.length : '', UP.length ? 'уншигдаагүй мессеж ' + UP.length : ''].filter(Boolean).join(' · ') + '</span></summary><div class="mq-in"><div>');
      RV.forEach((t) => o(row(t, { currency: t.cur, last4: String(t.acc || '').replace(/•/g, '') }, 'Юуных вэ?')));
      GP.forEach(([x, a]) => {
        const f = new Date(x.from).getTime(), t = new Date(x.to).getTime(), at = new Date(t - f > 18e5 ? t - 3e5 : f + 1000).toISOString();
        o('<div class="mq-x" data-gap="1" data-acc="' + n(a.id) + '" data-amt="' + n(x.diff) + '" data-at="' + at + '" data-c="" data-u="" data-nt=""><span class="mq-w mu nm">' + ubt(x.from).slice(0, 5) + '–' + ubt(x.to).slice(0, 5) + '</span><span class="mq-u"><b>Мессеж ирээгүй ' + (n(x.diff) < 0 ? 'зарлага' : 'орлого') + '</b> <span class="sb">үлдэгдлийн зөрүүгээр илэрсэн' + (x.hint ? ' · ' + esc(x.hint) : '') + '</span></span><span class="mq-v ' + (n(x.diff) > 0 ? 'pos' : '') + '">' + cur(x.diff, a.currency, true) + '<small>••' + esc(a.last4) + '</small></span><button type="button" class="mq-bt" data-ed="1">Ангилах</button></div>');
      });
      BIG.forEach(([t, a]) => o(row(Object.assign({}, t, { b: null }), a, 'Хувийн мөн үү?')));
      UP.forEach((t) => o('<div class="mq-x"><span class="mq-w mu nm">' + ubt(t.at) + '</span><span class="mq-u"><b>Уншигдаагүй мессеж</b> <span class="sb">' + esc(t.raw) + '</span></span></div>'));
      o('</div><div class="sb">Банкны утгад <b>cargo</b> эсвэл <b>4</b> гэж бичвэл карго руу, <b>1</b> бол хувийн, <b>2</b> бол USD карт, <b>3</b> бол барааны карт руу өөрөө орно.</div></div></details>');
    }

    // данс бүрийн гүйлгээ
    o('<section class="mq-st" aria-label="Гүйлгээ">');
    CA.filter((a) => A(a.tx).length).forEach((a) => {
      const T = A(a.tx), gset = T.map((t) => t.g).filter((g, i, z) => z.indexOf(g) === i);
      o('<details class="mq-d" id="mq-tx-' + n(a.id) + '" data-keep="mq-tx-' + n(a.id) + '"><summary>' + esc(BK[a.bank] || a.name) + ' ••' + esc(a.last4 || '') + ' <span class="sb">' + n(a.tx_n) + ' гүйлгээ' + (n(a.tx_n) > T.length ? ' (сүүлийн ' + T.length + ')' : '') + '</span></summary><div class="mq-in"><div class="mq-fl"><button type="button" class="on" data-f="">Бүгд</button>' + gset.map((g) => '<button type="button" data-f="' + esc(g) + '">' + (GL[g] || esc(g)) + '</button>').join('') + '</div><div>' + T.map((t) => row(t, a)).join('') + '</div></div></details>');
    });
    o('</section>');

    // зарцуулж болох мөнгөний задаргаа + мөнгө хаашаа явсан
    o('<section class="g2" aria-label="Задаргаа"><div class="cd col" style="gap:2px"><h2 class="h" style="margin-bottom:6px">Бараанд зарцуулж болох мөнгө</h2>');
    const free = S.bind === 'free_nx', lines = [];
    if (has(S.hand)) {
      lines.push([esc(S.hand_label || 'Хаан ₮') + ' үлдэгдэл', n(S.hand)]);
      if (free) lines.push(['+ Nexpress-ээс орох (' + day(S.recv_pay_day) + ')', n(S.recv)]);
      A(S.out).filter((x) => n(x.mnt)).forEach((x) => lines.push(['− ' + esc(x.label) + (x.k === 'cargo' ? ' ' + A(x.detail).filter((c) => n(c.mnt)).map((c) => 'PO' + n(c.po)).join(', ') : ''), -n(x.mnt)]));
      if (n(S.goods_card_mnt)) lines.push(['+ Барааны USD карт ($' + n(S.goods_card_usd).toFixed(0) + ' × ' + num(S.fx) + ')', n(S.goods_card_mnt)]);
      const rest = n(S.now) - lines.reduce((t, x) => t + x[1], 0);
      if (Math.abs(rest) > 2) lines.push([rest > 0 ? 'Тэгээс доош бууруулахгүй' : 'Nexpress орох хүртэл барих', rest]);
    }
    lines.forEach((x) => o('<div class="ln"><span class="' + (x[1] < 0 ? 'mu' : '') + '">' + x[0] + '</span><span class="nm">' + (x[1] < 0 ? '−' : '') + num(Math.abs(x[1])) + '</span></div>'));
    o('<div class="ln hl"><b>Одоо зарцуулж болно</b><b class="nm pos">' + mnt(C.spendable_mnt) + '</b></div><div class="sb" style="margin-top:6px">' + (S.out_to ? day(S.out_to) + ' хүртэлх зайлшгүй төлбөрийг хассан. ' : '') + 'Win, Нөөц, Тест хуудас бүгд яг энэ тоог уншина.</div></div>');
    const FO = CG.filter((x) => x.dir === 'out' && n(x.mnt) > 0).sort((x, y) => n(y.mnt) - n(x.mnt)), FI = CG.filter((x) => x.dir === 'in' && n(x.mnt) > 0);
    const so = FO.reduce((t, x) => t + n(x.mnt), 0), si = FI.reduce((t, x) => t + n(x.mnt), 0), mo = Math.max(1, ...FO.map((x) => n(x.mnt)));
    const paid = gs('goods', 'out') + gs('cargo', 'out'), grown = paid - n(PL.cogs);
    o('<div class="cd col" style="gap:8px"><div class="hr"><h2 class="h">Мөнгө хаашаа явсан</h2><span class="sb">бүх данс · ' + days + ' хоног</span></div><div class="mq-io"><div><span>Орсон' + (own ? ' (таны ' + bn(own) + ' орсон)' : '') + '</span><b class="pos">+' + num(si) + '₮</b></div><div><span>Гарсан</span><b>−' + num(so) + '₮</b></div></div><div class="col" style="gap:5px">'
      + FO.map((x) => '<div class="hb"><span class="hk" style="width:118px">' + (GL[x.g] || esc(x.g)) + '</span>' + gbar(x.g, n(x.mnt) / mo * 100).replace('mq-bar"', 'ht" style="height:14px"') + '<span class="nm" style="width:126px;text-align:right">' + num(x.mnt) + ' <span class="mu">' + pct(x.mnt, so) + '%</span></span></div>').join('') + '</div>'
      + (rs > 0 && grown > 0 ? '<div class="sb">Ашигтай ч данс өсөхгүй байгаагийн шалтгаан: бараа, каргонд ' + bn(paid) + ' төлсөн, үүнээс зарагдсан барааных ' + bn(PL.cogs) + '. Үлдсэн ≈' + bn(grown) + ' нь агуулах, замд яваа бараа болсон.</div>' : '') + '</div></section>');
  }

  // ── Дүгнэлт
  const rTarget = n(RS.target), rPct = n(RS.pct), cash = n(P.cash), recv = n(P.receivable), goods = n(P.goods);
  const after = rTarget ? Math.round(((cash + recv) / rTarget) * 100) : 0;
  const bcls = rPct >= 100 ? 'ok' : rPct < 25 ? 'cr' : '';
  const verdict = d.verdict ? String(d.verdict) : '';
  o(dOpen('pos', 'Нийт хөрөнгө, нөөц сан', mnt(P.total) + ' · нөөц сан ' + rPct + '%'));
  o('<section class="ban ' + bcls + '" aria-label="Дүгнэлт"><span class="pl ' + (bcls === 'ok' ? 'ok' : bcls === 'cr' ? 'cr' : 'wr') + '">Нөөц сан ' + rPct + '%</span>'
    + '<div class="tx">Бэлэн мөнгө <b>' + bn(cash) + '</b>, нөөц сангийн зорилт ' + bn(rTarget) + '. '
    + (goods > cash ? 'Мөнгө <b>бараанд</b> (' + bn(goods) + ') суусан. ' : '')
    + (recv > 0 ? 'Хүргэгдсэн захиалгын ' + bn(recv) + ' ирвэл нөөц ' + after + '% болно.' : '')
    + (verdict ? '<br><span class="sb">' + esc(verdict) + '</span>' : '') + '</div></section>');

  // ── 1 · Мөнгө хаана байна
  const inCash = ACC.filter((a) => a.in_cash);
  const lastBal = inCash.map((a) => (a.balance_at ? new Date(a.balance_at).getTime() : 0)).reduce((m, x) => (x > m ? x : m), 0);
  const staleDays = lastBal ? Math.floor((Date.now() - lastBal) / 864e5) : null;
  const accTxt = inCash.map((a) => esc(short(a.name).replace(/ банк| данс/g, '')) + ' ' + (a.balance === null || a.balance === undefined ? '<span class="mu">[оруулаагүй]</span>' : a.currency === 'USD' ? '$' + n(a.balance).toFixed(0) : num(a.mnt))).join(' · ');
  const other = ACC.filter((a) => !a.in_cash && has(a.balance));
  const G = P.gyals || {};
  o('<section class="col" aria-label="Санхүүгийн байдал" style="gap:12px"><div class="hr"><h2 class="h">1 · Мөнгө хаана байна</h2><span class="sb">Нийт хөрөнгө <b class="nm" style="color:var(--ink)">' + mnt(P.total) + '</b> · төлөх зүйлсийг хассанаар <b class="nm" style="color:var(--ink)">' + mnt(P.net) + '</b></span></div><div class="g4">');
  o('<div class="cd col"><div class="lb">Бэлэн мөнгө</div><div class="big nm">' + mnt(cash) + '</div><div class="sb">' + accTxt + '</div>'
    + (other.length ? '<div class="sb mu">Бэлэнд тооцоогүй: ' + other.map((a) => esc(short(a.name)) + ' ' + bn(a.mnt)).join(' · ') + '</div>' : '')
    + (staleDays !== null && staleDays >= 2 ? '<span class="pl cr" style="align-self:flex-start">Баланс ' + staleDays + ' хоногийн өмнөх</span>' : '') + '</div>');
  o('<div class="cd col"><div class="lb">Авлага</div><div class="big nm">' + mnt(recv) + '</div><div class="sb">Хүргэгдсэн, мөнгө нь ирээгүй (хүргэлтийн хөлс хассан)</div>'
    + (n(P.on_road) ? '<div class="sb mu">+ замд яваа захиалга ' + bn(P.on_road) + ' (хүлээгдэж буй — нийтэд ороогүй)</div>' : '') + '</div>');
  o('<div class="cd col"><div class="lb">Бараа</div><div class="big nm">' + mnt(goods) + '</div><div class="sb">Агуулахад ' + mnt(P.stock) + '</div><div class="sb">Хятадаас замд ' + mnt(P.transit) + '</div></div>');
  o('<div class="cd col"><div class="lb">30 хоногт төлөх</div><div class="big nm neg">' + (n(P.payables_30d) ? '−' : '') + mnt(P.payables_30d) + '</div><div class="sb">Хэрэгслийн захиалга (Claude, n8n, Higgsfield…)' + (n(P.loan_30d) || A((P.loan || {}).due).length ? ' ' + mnt(P.payables_subs) : '') + '</div>'
    /* LL (11-22): эзний зээлийн төлбөр — 30 хоногт; зээлийн дансанд байгаа мөнгө хүрэхгүй хэсэг л бэлнээс гарна (loan_plan) */
    + (function () { const L = P.loan || {}, lim = new Date(new Date(L.today || Date.now()).getTime() + 30 * 86400000).toISOString().slice(0, 10);
        const du = A(L.due).filter((x) => x && String(x.d) <= lim); if (!du.length) return '';
        return '<div class="sb">Зээлийн төлбөр (хувийн): ' + du.map((x) => day(x.d) + (n(x.from_cash) ? ' бэлнээс ' + mnt(x.from_cash) : ' зээлийн данснаас')).join(' · ') + '</div>'; })()
    + '<div class="sb">Өр ' + mnt(P.debts) + '</div></div>');
  o('</div></section>');
  // ── 2 · Ашиг
  const contrib = n(PL.contrib), fixed = n(PL.fixed), result = n(PL.result), sold = n(PL.sold_n);
  const perOrder = sold ? contrib / sold : 0;
  const need = perOrder > 0 && result < 0 ? Math.ceil(-result / perOrder) : 0;
  const tools = A(PL.tools), toolsSum = tools.reduce((s, t) => s + n(t.mnt), 0), otherFixed = Math.max(fixed - toolsSum, 0);
  /* WF (2026-12-11): эргэлтийн шал ба Байрны сан — wc_floor() (Байр 2027 төлөвлөгөө, эзэн OK 12/10) */
  const WC = d.wc || null;
  if (WC && has(WC.floor)) {
    const mx = Math.max(n(WC.wc), n(WC.floor), 1), okF = n(WC.wc) >= n(WC.floor);
    const PP = WC.parts || {}, PL = WC.plan_parts || {};
    const over = n(WC.locked) - n(PL.stock_transit);
    o('<section class="cd col" aria-label="Эргэлтийн шал" style="gap:10px"><div class="hr"><h2 class="h">Эргэлтийн шал · Байрны сан</h2><span class="sb">шал = дараа сарын борлуулалт × 0.8 · борлуулалт ' + bn(WC.target) + (WC.target_src === 'owner' ? ' (таны зорилт)' : ' (сүүлийн 30 хоног)') + '</span></div>');
    o('<div class="sb" style="font-size:14px;color:var(--ink)">' + esc(WC.line) + '</div>');
    o('<div style="position:relative;height:14px;border-radius:7px;background:var(--s2);overflow:hidden"><div style="height:100%;width:' + Math.round(100 * n(WC.wc) / mx) + '%;background:' + (okF ? 'var(--good)' : 'var(--crit)') + '"></div><div title="шал" style="position:absolute;top:-2px;bottom:-2px;left:' + Math.round(100 * n(WC.floor) / mx) + '%;width:2px;background:var(--ink)"></div></div>');
    o('<div class="sb nm">Эргэлтийн хөрөнгө <b>' + bn(WC.wc) + '</b> · шал <b>' + bn(WC.floor) + '</b> · харьцаа ' + (has(WC.ratio) ? n(WC.ratio).toFixed(2) : '—') + ' · байрны санд боломжтой <b>' + mnt(WC.apartment_ok) + '</b></div>');
    o('<div class="sb nm mu">Бүрэлдэхүүн: бэлэн ' + bn(PP.cash) + ' · авлага ' + bn(PP.receivable) + ' · агуулах ' + bn(PP.stock) + ' · замд ' + bn(PP.transit) + ' — бараанд ' + n(WC.locked_pct) + '%' + (over > 0 ? ' <b class="neg">(төлөвлөгөөний 45%-иас ' + bn(over) + ' илүү түгжигдсэн)</b>' : '') + '</div>');
    o('</section>');
  }
  o(dEnd());
  o(dOpen('pnl', 'Ашгийн тооцоо', sg(result) + '₮ · нэг захиалгын бохир ашиг ≈' + num(perOrder) + '₮'));
  o('<section class="g2" aria-label="Ашиг"><div class="cd col" style="gap:2px"><div class="hr" style="margin-bottom:6px"><h2 class="h">2 · Бизнес ашигтай юу</h2><span class="sb">зарагдсан бараагаар тооцсон</span></div>');
  o('<div class="ln"><span>Борлуулалт (мөнгө орсон · ' + sold + ' захиалга)</span><b class="nm">' + num(PL.revenue) + '</b></div>');
  o('<div class="ln"><span class="mu">− Зарагдсан барааны өртөг</span><span class="nm">' + num(PL.cogs) + '</span></div>');
  o('<div class="ln"><span class="mu">− Хүргэлтийн хөлс</span><span class="nm">' + num(PL.fees) + '</span></div>');
  // DU (2026-11-02): хүргэгчийн алдагдал (Gyals хураасан мөнгөө дутуу шилжүүлсэн) — хөлснөөс тусдаа, нэг удаагийн
  if (n(PL.loss)) o('<div class="ln"><span class="mu">− Хүргэгчийн алдагдал <span class="sb">(Gyals дутуу тооцоо · нэг удаа)</span></span><span class="nm neg">' + num(PL.loss) + '</span></div>');
  o('<div class="ln"><span class="mu">− Зар</span><span class="nm">' + num(PL.ads) + '</span></div>');
  o('<div class="ln hl"><span><b>Бохир ашиг</b> · захиалга бүрээс</span><b class="nm ' + (contrib >= 0 ? 'pos' : 'neg') + '">' + sg(contrib) + '</b></div>');
  o('<div class="ln"><span class="mu">− Тогтмол зардал (хэрэгсэл ' + num(toolsSum) + (otherFixed ? ' · бусад ' + num(otherFixed) : '') + ')</span><span class="nm">' + num(fixed) + '</span></div>');
  o('<div class="ln tot"><span><b>Үйл ажиллагааны ашиг</b></span><b class="nm ' + (result >= 0 ? 'pos' : 'neg') + '">' + sg(result) + '</b></div>');
  o('<div class="sb" style="margin-top:6px">' + (need ? 'Тогтмол зардлыг нөхөхөд дахиад ≈' + need + ' захиалга хэрэгтэй (нэг захиалгын бохир ашиг ≈' + num(perOrder) + '₮).' : result >= 0 ? 'Тогтмол зардлаа нөхөж байна.' : 'Захиалга бүр алдагдалтай — нэгж эдийн засгийг харна уу.')
    + (n(PL.on_road_contrib) ? ' Замд яваа захиалгаас ≈' + bn(PL.on_road_contrib) + ' бохир ашиг хүлээгдэж байна.' : '') + '</div></div>');

  // нэгж эдийн засаг — хамгийн их зарагдсан бараа, БОДИТ дундаж үнээр
  const top = PR.filter((p) => n(p.sold_n) > 0).sort((a, b) => n(b.sold_n) - n(a.sold_n))[0];
  if (top) {
    const s = n(top.sold_n), price = n(top.revenue) / s, cu = n(top.cogs) / s, fe = n(top.fees) / s, ad = n(top.ads) / s, pr = price - cu - fe - ad;
    const w = (v) => Math.max(0, Math.min(100, (v / price) * 100)).toFixed(1);
    const bar = (k, v, c, b) => '<div class="hb"><span class="hk"' + (b ? ' style="font-weight:600"' : '') + '>' + k + '</span><div class="ht" title="' + esc(k) + ': ' + num(v) + '₮ (' + pct(v, price) + '%)"><i style="width:' + w(Math.abs(v)) + '%;background:' + c + '"></i></div><span class="v nm"' + (b ? ' style="font-weight:600"' : '') + '>' + sg(v).replace('+', '') + '</span></div>';
    o('<div class="cd col" style="gap:12px"><div class="hr"><h2 class="h">Нэг ' + esc(short(top.name).toLowerCase()) + 'ны эдийн засаг</h2><span class="sb">бодит дундаж ' + num(price) + '₮' + (n(top.price) && Math.abs(n(top.price) - price) > 500 ? ' · жагсаалт ' + num(top.price) + '₮' : '') + '</span></div><div class="col">');
    o(bar('Бараа + карго', cu, 'var(--mut)') + bar('Хүргэлтийн хөлс', fe, 'var(--mut)') + bar('Зар (захиалга бүрд)', ad, 'var(--warn)') + bar('Үлдэх ашиг', pr, pr >= 0 ? 'var(--good)' : 'var(--crit)', true));
    const adTarget = 15000;
    o('</div><div class="sb">' + (ad > adTarget ? 'Зарын зардал захиалга бүрд ' + num(ad) + '₮ — ' + num(adTarget) + '₮ болговол ашиг ' + ((pr + ad - adTarget) / Math.max(pr, 1)).toFixed(1) + ' дахин өснө. Энэ бол хамгийн том хөшүүрэг.' : 'Зарын зардал захиалга бүрд ' + num(ad) + '₮ — зорилтод багтаж байна.')
      + (has(top.cancel_pct) ? ' Цуцлалт ' + n(top.cancel_pct) + '%.' : '') + ' ' + s + ' захиалгаар тооцов.</div></div>');
  } else {
    o('<div class="cd col"><h2 class="h">Нэгж эдийн засаг</h2><div class="sb">Энэ хугацаанд мөнгө нь орсон захиалга алга.</div></div>');
  }
  o('</section>');
  o(dEnd());

  // ── 3 · Ирэх 8 долоо хоног
  const W = A(FL.weeks), floor = n(FL.floor);
  if (W.length) {
    const mx = Math.max(1, ...W.map((x) => Math.abs(n(x.balance))), floor);
    const cols = 'grid-template-columns:repeat(' + W.length + ',minmax(0,1fr))';
    o(dOpen('wk', 'Ирэх ' + W.length + ' долоо хоног', 'таамаг · доод үлдэгдэл ' + bn(floor)));
    o('<section class="cd col" aria-label="Мөнгөний урсгал" style="gap:14px"><div class="hr"><h2 class="h">3 · Ирэх ' + W.length + ' долоо хоног</h2><span class="sb">долоо хоногийн эцсийн бэлэн мөнгө (таамаг) · доод хязгаар ' + bn(floor) + '</span></div>');
    o('<div class="vb" style="' + cols + '">' + W.map((x) => {
      const b = n(x.balance), low = b < floor, inn = n(x.in_gyals), outt = n(x.out_po) + n(x.out_ads) + n(x.out_subs) + n(x.out_debt) + n(x.out_loan);
      const tip = day(x.from) + '–' + day(x.to) + ': орох ' + num(inn) + ' · гарах ' + num(outt) + ' (PO ' + num(x.out_po) + ', зар ' + num(x.out_ads) + ', хэрэгсэл ' + num(x.out_subs) + (n(x.out_debt) ? ', өр ' + num(x.out_debt) : '') + (n(x.out_loan) ? ', зээл ' + num(x.out_loan) : '') + ') · үлдэгдэл ' + num(b);
      return '<div title="' + esc(tip) + '"><span class="nm" style="font-size:11px' + (low ? ';color:var(--crit);font-weight:700' : '') + '">' + bs(b) + '</span><i style="height:' + Math.max(2, Math.round((Math.abs(b) / mx) * 130)) + 'px;background:' + (low ? 'var(--crit)' : 'var(--good)') + '"></i></div>';
    }).join('') + '</div>');
    o('<div class="vx" style="' + cols + '">' + W.map((x) => '<span>' + day(x.from) + '</span>').join('') + '</div>');
    const tIn = W.reduce((s, x) => s + n(x.in_gyals), 0), tPo = W.reduce((s, x) => s + n(x.out_po), 0), tAd = W.reduce((s, x) => s + n(x.out_ads), 0), tSub = W.reduce((s, x) => s + n(x.out_subs), 0), tLoan = W.reduce((s, x) => s + n(x.out_loan), 0);
    const lowW = W.filter((x) => n(x.balance) < floor);
    o('<div class="g4" style="gap:10px"><div class="sb"><b class="pos">Орох:</b> хүргэлтийн тооцоо ≈' + bn(tIn) + ' (' + W.length + ' долоо хоногт)</div>'
      + '<div class="sb"><b class="neg">Гарах:</b> бараа ' + bn(tPo) + ' · зар ' + bn(tAd) + ' · хэрэгсэл ' + bn(tSub) + (tLoan ? ' · зээлийн төлбөр ' + bn(tLoan) : '') + '</div>'
      + '<div class="sb"><b>Дүрэм:</b> үлдэгдэл ' + bn(floor) + '-аас доош орох долоо хоног улаанаар — тэр долоо хоногт PO, зар нэмэхгүй.' + (lowW.length ? ' <b class="neg">' + lowW.map((x) => day(x.from)).join(', ') + '</b>' : '') + '</div></div>');
    o('</section>' + dEnd());
  }

  // ── 4 · Бараа бүрээр
  const MODE = { live: ['Зарж байна', 'ok'], test: ['Тест', 'bl'], preorder: ['Урьдчилсан', 'nt'], paused: ['Зогссон', 'nt'], off: ['Зогссон', 'nt'] };
  const PRV = PR.filter((p) => n(p.revenue) || n(p.spent) || n(p.stock_units) || n(p.on_road_n) || n(p.incoming_units));
  if (PRV.length) {
    o(dOpen('pr', 'Бараа бүрээр', PRV.length + ' бараа · бохир ашиг, нөөц'));
    o('<section class="cd col" aria-label="Бараа бүрээр" style="gap:10px"><div class="hr"><h2 class="h">4 · Бараа бүрээр</h2><span class="sb">бохир ашиг = борлуулалт − өртөг − хөлс − зар</span></div><div class="tbl"><table><thead><tr><th>Бараа</th><th class="r">Мөнгө орсон</th><th class="r">Авлага · замд</th><th class="r">Нөөц</th><th class="r">Бохир ашиг</th><th class="r">Нэг захиалгад</th><th>Төлөв</th></tr></thead><tbody>');
    PRV.forEach((p) => {
      const s = n(p.sold_n), m = MODE[p.mode] || [p.mode || '—', 'nt'];
      const pend = has(p.expected_total) ? n(p.expected_total) - n(p.contrib) : 0;   // EN: хүргэгдсэн + замд (мөнгө ирээгүй)
      const stk = n(p.stock_units) ? num(p.stock_units) + ' ш' + (has(p.stock_free) && n(p.stock_free) !== n(p.stock_units) ? ' (чөлөөт ' + num(p.stock_free) + ')' : '') : '0';
      o('<tr><td style="font-weight:600;white-space:normal;min-width:160px">' + esc(short(p.name)) + '</td>'
        + '<td class="r nm">' + num(p.revenue) + (s ? '<div class="sb mu">' + s + ' захиалга</div>' : '') + '</td>'
        + '<td class="r nm">' + (n(p.unpaid_gross) ? num(p.unpaid_gross) : '0') + '<div class="sb mu">' + (n(p.unpaid_n) ? n(p.unpaid_n) + ' хүргэгдсэн' : '') + (n(p.on_road_n) ? (n(p.unpaid_n) ? ' · ' : '') + n(p.on_road_n) + ' замд' : '') + '</div></td>'
        + '<td class="r nm">' + stk + (n(p.incoming_units) ? '<div class="sb mu">+ ' + num(p.incoming_units) + ' ш ирж яваа</div>' : '') + '</td>'
        + '<td class="r nm ' + (n(p.contrib) >= 0 ? 'pos' : 'neg') + '">' + sg(p.contrib) + (pend > 0 ? '<div class="sb pos" title="Хүргэгдсэн ба замд яваа захиалгын мөнгө орж ирэхэд нэмэгдэх бохир ашиг (бүсийн бодит хөлсөөр)">+' + bn(pend) + ' хүлээгдэж</div>' : '') + '</td>'
        + '<td class="r nm"' + (n(p.loss) ? ' title="Нэг удаагийн хүргэгчийн алдагдал (' + num(p.loss) + '₮) хасаагүй"' : '') + '>' + (s ? sg((n(p.contrib) + n(p.loss)) / s) : '—') + '</td>'
        + '<td><span class="pl ' + m[1] + '">' + esc(m[0]) + '</span>' + (has(p.recovery_pct) && n(p.spent) ? '<div class="sb mu">' + (n(p.revenue) || n(p.recovery_pct) ? 'зарцуулснаа ' + n(p.recovery_pct) + '% буцаасан' : 'зарцуулсан ' + bn(p.spent) + ' · буцаагүй') + '</div>' : '') + '</td></tr>');
    });
    o('</tbody></table></div></section>' + dEnd());
  }

  // ── 5 · Зарлага хэнд + данс хоорондын урсгал
  const KS = [['business', 'Starshopping', 'c-biz'], ['personal', 'Хувийн', 'c-per'], ['other_work', 'Бусад ажил', 'c-oth'], ['unknown', 'Ангилаагүй', 'c-unk']];
  const tsum = KS.reduce((s, k) => s + n(ST[k[0]]), 0);
  const TOP = A(SP.top), SWK = A(SP.weeks);
  const topTxt = (kind) => TOP.filter((t) => t.kind === kind).slice(0, 3).map((t) => esc(String(t.label || t.category || '—').split(' (')[0]) + ' ' + bs(t.mnt)).join(' · ');
  const accTop = (kind) => SACC.filter((a) => n(a['out_' + kind])).sort((a, b) => n(b['out_' + kind]) - n(a['out_' + kind])).map((a) => esc(short(a.acc).replace(/ банк| данс/g, '').replace(/ \(.*\)/, '') || 'тодорхойгүй данс') + ' ' + bs(a['out_' + kind])).join(' · ');
  o(dOpen('sp', 'Зарлага хэнд, данс хоорондын урсгал', 'сүүлийн ' + n(SP.days) + ' хоног'));
  o('<section class="g2" aria-label="Зарлага хэнд"><div class="cd col" style="gap:14px"><div class="hr"><h2 class="h">5 · Зарлага хэнд явж байна</h2><span class="sb">сүүлийн ' + n(SP.days) + ' хоног · банкны SMS</span></div>');
  if (tsum > 0) {
    o('<div class="share" role="img" aria-label="' + esc(KS.filter((k) => n(ST[k[0]])).map((k) => k[1] + ' ' + pct(ST[k[0]], tsum) + ' хувь').join(', ')) + '">' + KS.filter((k) => n(ST[k[0]])).map((k) => '<i class="' + k[2] + '" style="width:' + (n(ST[k[0]]) / tsum * 100).toFixed(2) + '%" title="' + esc(k[1]) + ': ' + num(ST[k[0]]) + '₮ (' + pct(ST[k[0]], tsum) + '%)"></i>').join('') + '</div>');
  }
  o('<div class="g4" style="grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px">' + KS.filter((k) => k[0] !== 'unknown' || n(ST.unknown)).map((k) => '<div class="col" style="gap:4px"><span style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600"><span class="swc ' + k[2] + '"></span>' + k[1] + (tsum ? ' <span class="mu" style="font-weight:500">' + pct(ST[k[0]], tsum) + '%</span>' : '') + '</span><span class="nm" style="font-size:20px;font-weight:650">' + mnt(ST[k[0]]) + '</span><span class="sb">' + (k[0] === 'other_work' && !n(ST.other_work) ? 'шинэ ангилал — гүйлгээн дээр «Бусад ажил» сонгоно' : k[0] === 'unknown' ? 'хуучин хуудсанд ангилна' : (topTxt(k[0]) || '—') + (accTop(k[0]) ? '<br><span class="mu">' + accTop(k[0]) + '</span>' : '')) + '</span></div>').join('') + '</div>');
  if (SWK.length) {
    const wmax = Math.max(1, ...SWK.map((w) => KS.reduce((s, k) => s + n(w[k[0]]), 0)));
    const cols = 'grid-template-columns:repeat(' + SWK.length + ',minmax(0,1fr))';
    o('<div class="col" style="gap:6px"><div class="lb">Долоо хоногоор</div><div class="vb" style="' + cols + ';height:130px;gap:12px">' + SWK.map((w) => {
      const tot = KS.reduce((s, k) => s + n(w[k[0]]), 0);
      return '<div title="' + esc(day(w.w) + ' долоо хоног: ' + KS.filter((k) => n(w[k[0]])).map((k) => k[1] + ' ' + num(w[k[0]])).join(', ') + (n(w.stock) ? ' · бараа (хөрөнгө) ' + num(w.stock) : '')) + '"><span class="nm" style="font-size:10.5px;color:var(--mut)">' + (tot ? bs(tot) : '') + '</span><div class="stk" style="height:' + Math.max(2, Math.round((tot / wmax) * 100)) + 'px">' + KS.filter((k) => n(w[k[0]])).map((k) => '<i class="' + k[2] + '" style="height:' + (n(w[k[0]]) / Math.max(tot, 1) * 100).toFixed(2) + '%"></i>').join('') + '</div></div>';
    }).join('') + '</div><div class="vx" style="' + cols + ';gap:12px">' + SWK.map((w) => '<span>' + day(w.w) + '</span>').join('') + '</div></div>');
  }
  o('<div class="sb">Бараа, карго худалдан авалт (' + bn(ST.stock) + ') энд орохгүй — энэ зардал биш, хөрөнгө; 1-р хэсгийн «Бараа»-д харагдана. Данс хоорондын шилжүүлэг, ₮→USD цэнэглэлт мөн орохгүй.</div></div>');

  // данс хоорондын урсгал
  const RT = A(TR.routes), OI = A(TR.owner_in);
  const byFrom = {};
  RT.forEach((r) => { const k = r.from_name || '?'; (byFrom[k] = byFrom[k] || []).push(r); });
  const accIn = (name) => SACC.find((a) => a.acc === name) || {};
  o('<div class="cd col" style="gap:12px"><div class="hr"><h2 class="h">Данс хоорондын урсгал</h2><span class="sb">зардал биш — шилжүүлэг · ' + n(SP.days) + ' хоног</span></div>');
  if (!RT.length && !OI.length) o('<div class="sb mu">Энэ хугацаанд шилжүүлэг алга.</div>');
  Object.keys(byFrom).sort((a, b) => byFrom[b].reduce((s, r) => s + n(r.mnt), 0) - byFrom[a].reduce((s, r) => s + n(r.mnt), 0)).forEach((from) => {
    const rs = byFrom[from], ai = accIn(from), oi = OI.filter((x) => x.to_name === from);
    const ins = [];
    if (n(ai.in_other)) ins.push('орлого ' + bs(ai.in_other));
    oi.forEach((x) => ins.push('таны оруулсан ' + bs(x.mnt)));
    RT.filter((r) => r.to_name === from).forEach((r) => ins.push(esc(short(r.from_name).replace(/ \(.*\)/, '')) + '-аас ' + bs(r.mnt)));
    o('<div class="tr" style="background:var(--s2)"><b style="font-size:14px">' + esc(from) + '</b>' + (ins.length ? '<span class="sb">Орсон: ' + ins.join(' · ') + '</span>' : '') + '</div>');
    o('<div class="g4" style="grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));gap:8px">' + rs.map((r) => '<div class="tr" title="' + esc(A(r.cats).join(', ')) + '"><span class="nm" style="font-weight:650">→ ' + bs(r.mnt) + '</span><b style="font-size:13px">' + esc(r.to_name) + '</b><span class="sb">' + n(r.n) + ' гүйлгээ</span></div>').join('') + '</div>');
  });
  o('<div class="sb">Шилжүүлгийг 2 талаас нь хос болгож тулгадаг (гарсан ≈ орсон, 3 хоногийн дотор). Хосгүй үлдвэл «Тодорхойгүй» гэж гарна.</div></div></section>' + dEnd());

  // ── 6 · Энэ долоо хоногт
  if (TODO.length) {
    o(dOpen('do', 'Энэ долоо хоногт', TODO.length + ' зүйл'));
    o('<section class="cd col" aria-label="Хийх зүйлс" style="gap:4px"><h2 class="h" style="margin-bottom:6px">6 · Энэ долоо хоногт</h2>');
    TODO.forEach((t) => {
      const href = t.link === 'money_old' ? '/board/?view=money_old' + tq : t.slug ? '/board/?view=ops' + tq : '/board/?view=money_old' + tq;
      o('<div class="ln"><span>' + esc(t.text) + (has(t.mnt) && n(t.mnt) ? ' <span class="mu nm">· ' + bn(t.mnt) + '</span>' : '') + '</span><a class="go2" href="' + href.replace(/&/g, '&amp;') + '">' + (t.k === 'tag' ? 'Ангилах' : 'Харах') + '</a></div>');
    });
    o('</section>' + dEnd());
  }

  // ── дэлгэрэнгүй (хуучин хуудас)
  const old = '/board/?view=money_old' + tq.replace(/&/g, '&amp;');
  o('<section class="lk" aria-label="Дэлгэрэнгүй">'
    + '<a class="cd" href="' + old + '"><b>Данс ба гүйлгээ</b><span class="sb">банкны SMS · ангилах (Бизнес / Хувийн / Бусад ажил)</span></a>'
    + '<a class="cd" href="' + old + '"><b>Зардал бүртгэх · дэвтэр</b><span class="sb">хэрэгсэл, бараа, карго</span></a>'
    + '<a class="cd" href="' + old + '"><b>Сангууд ба хөрөнгө оруулалт</b><span class="sb">нөөц сан · зорилго · хуваарилалт ' + esc(d.split ? n(d.split.reinvest) + '/' + n(d.split.reserve) + '/' + n(d.split.invest) : '') + '</span></a>'
    + '<a class="cd" href="' + old + '"><b>Дүрэм ба тохиргоо</b><span class="sb">нөөц сан ' + n(RS.months || 3) + ' сар · доод бэлэн ' + bn(floor) + '</span></a></section>');

  o('</div>');
  if (C) o('<script>(' + money2Client.toString() + ')(' + JSON.stringify({ cats: A(C.cats), pos: A(C.pos) }).replace(/</g, '\\u003c') + ')</script>');
  o('<footer>Блок DB · NK · Нийт хөрөнгө = бэлэн + авлага + бараа (агуулах + замд); замд яваа захиалга ороогүй. Ашиг = зарагдсан бараагаар (pnl.econ); 8 долоо хоног = cash_plan таамаг; зарлага = банкны SMS (bank_tx, «үл тоох»-оос бусад), USD × ' + num(d.fx) + '.</footer></div></body></html>');
  return out.join('');
}

/* NK: хуудсан дээр ажиллах хэсэг (үсгээр нь <script>-д орно → гаднын хувьсагч ашиглахгүй).
   Бичих зам = хуучин хуудастай ижил: POST board-data {action:'money', do:'tx_tag' | 'tx_add'} → money_action(). */
function money2Client(B) {
  var R = document.querySelector('.m2'); if (!R) return;
  var U = 'https://starshopping.app.n8n.cloud/webhook/board-data', k = '';
  try { k = localStorage.getItem('ss_board_key') || ''; } catch (x) { /* хувийн горим */ }
  var each = function (l, f) { Array.prototype.forEach.call(l, f); };
  function filter(det, g) {
    each(det.querySelectorAll('.mq-fl button'), function (b) { b.classList.toggle('on', b.dataset.f === g); });
    each(det.querySelectorAll('.mq-x'), function (x) { x.hidden = !!g && x.dataset.g !== g; });
  }
  function el(tag, cls, tx) { var e = document.createElement(tag); if (cls) e.className = cls; if (tx) e.textContent = tx; return e; }
  function close() { each(R.querySelectorAll('.mq-e'), function (e) { e.remove(); }); }
  function edit(x) {
    var was = x.querySelector('.mq-e'); close(); if (was) return;
    var amt = Number(x.dataset.amt), gap = !!x.dataset.gap, e = el('div', 'mq-e');
    var sel = el('select'); sel.setAttribute('aria-label', 'Ангилал');
    sel.appendChild(new Option('Юуны гүйлгээ вэ?', ''));
    [['business', 'Бизнес'], ['personal', 'Хувийн'], ['transfer', 'Данс хооронд'], ['other_work', 'Бусад ажил']].forEach(function (s) {
      var og = el('optgroup'); og.label = s[1];
      B.cats.forEach(function (c) { if (c.s === s[0] && (c.d === 'both' || c.d === (amt > 0 ? 'in' : 'out'))) og.appendChild(new Option(c.l, c.k)); });
      if (og.children.length) sel.appendChild(og);
    });
    sel.value = x.dataset.c || ''; if (sel.selectedIndex < 0) sel.value = '';
    var po = el('select'); po.setAttribute('aria-label', 'Аль татан авалт'); po.appendChild(new Option('Аль татан авалтын карго вэ?', ''));
    B.pos.forEach(function (p) { po.appendChild(new Option('PO' + p.po + ' · ' + String(p.t || '').replace(/^PO\d+\s*/, '') + (Number(p.paid) ? ' · төлсөн ' + Number(p.paid).toLocaleString('en-US') + '₮' : ''), p.po)); });
    var nt = el('input'); nt.type = 'text'; nt.placeholder = 'Тайлбар (заавал биш)'; nt.maxLength = 80;
    var u = (x.dataset.u || '').trim(), lab = el('label'), ck = el('input'); ck.type = 'checkbox'; lab.appendChild(ck); lab.appendChild(document.createTextNode('Цаашид «' + u + '» гэсэн утгатай бүгдийг ингэж ангилна'));
    var canRule = !gap && u.replace(/\s/g, '').length >= 4 && /[^\d\s]/.test(u) && !/\d{6}/.test(u);
    var ok = el('button', 'mq-bt mq-go', 'Хадгалах'), no = el('button', 'mq-bt', 'Болих'), msg = el('div', 'mq-o'); ok.type = no.type = 'button';
    /* app.js busy(): «.out.on» байвал хуудсыг дахин зурахгүй → бөглөж байхад алга болохгүй */
    var hold = el('i', 'out on'); hold.style.display = 'none';
    [sel, po, nt, ok, no].concat(canRule ? [lab] : [], [msg, hold]).forEach(function (q) { e.appendChild(q); });
    var tog = function () { po.style.display = sel.value === 'cargo' ? '' : 'none'; }; sel.onchange = tog; tog();
    no.onclick = close;
    ok.onclick = function () {
      var c = B.cats.filter(function (z) { return z.k === sel.value; })[0];
      if (!c) { msg.textContent = 'Ангиллаа сонгоно уу.'; return; }
      if (c.k === 'cargo' && !po.value && !nt.value.trim() && !/PO\d/i.test(x.dataset.nt || '')) { msg.textContent = 'Аль татан авалтын карго болохыг сонгоно уу (мэдэхгүй бол тайлбарт бичнэ үү).'; return; }
      var add = [c.k === 'cargo' && po.value ? 'PO' + po.value + ' карго' : '', nt.value.trim()].filter(Boolean).join(' · '), old = x.dataset.nt || '';
      var b = gap ? { action: 'money', do: 'tx_add', account_id: Number(x.dataset.acc), at: x.dataset.at, amount: amt, scope: c.s, category: c.k, utga: (add ? add + ' · ' : '') + 'мессеж ирээгүй' }
        : { action: 'money', do: 'tx_tag', id: Number(x.dataset.id), scope: c.s, category: c.k, note: add ? (old && old.length < 140 ? old + ' · ' : '') + add : undefined, rule: canRule && ck.checked };
      ok.disabled = true; msg.className = 'mq-o ok'; msg.textContent = 'Хадгалж байна…';
      fetch(U + '?k=' + encodeURIComponent(k), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { if (!j || j.ok === false) throw new Error((j && (j.error || j.message)) || 'алдаа'); msg.textContent = 'Хадгаллаа. Тоог шинэчилж байна…'; if (window.ssRefresh) window.ssRefresh(); else location.reload(); })
        .catch(function (er) { ok.disabled = false; msg.className = 'mq-o'; msg.textContent = 'Хадгалагдсангүй: ' + er.message + '. Дахин дарна уу.'; });
    };
    x.appendChild(e); sel.focus();
  }
  R.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    if (b.dataset.ed) { edit(b.closest('.mq-x')); return; }
    if (b.dataset.f !== undefined) { filter(b.closest('details'), b.dataset.f); return; }
    if (b.dataset.acc) {
      var g = b.dataset.g, t = document.getElementById(g === 'nosms' ? '' : 'mq-tx-' + b.dataset.acc) || R.querySelector('[data-keep="mq-todo"]');
      if (!t) return; t.open = true; if (t.id) filter(t, t.querySelector('.mq-fl [data-f="' + g + '"]') ? g : '');
      t.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    }
  });
}
