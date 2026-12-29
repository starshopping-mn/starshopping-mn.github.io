/* Самбар · WIN PRODUCT (блок WN; DZ 12/11 — «Шийдвэр» таб = эзний ганц ажлын хуудас, 2026-12-11 — эзэн 12/11 00:15: «Win бараа олох бүх хуудсыг нэг WIN Product хуудас болго;
   чи 100% бие дааж өдөр бүр сэрж ажилла, би эцсийн барааг батлана; сайжруулалтын нэг мөрийн засвар энэ бүлэгт»).
   Өгөгдөл: ?view=win → board_read 'win' → win_page() (WP4 12/29; win_hub() нь агентуудынх). Бусад табууд (Хайлт, Тест, Шууд захиалга, Систем дүгнэлт) нь хуучин хуудсууд —
   app.js тэдгээрийн дээр ижил табын мөр зурна. Энд: tab=decide (анхдагч) ба tab=improve. */
function renderWin(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const tab = Q.tab === 'improve' ? 'improve' : 'decide';
  const A = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mnt = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') + '₮' : '—');
  const ub = (s) => { if (!s) return '—'; const t = new Date(new Date(s).getTime() + 8 * 3600e3).toISOString(); return t.slice(5, 10).replace('-', '/') + ' ' + t.slice(11, 16); };
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => (typeof x === 'string' ? x : JSON.stringify(x)));

  const P = A(d.pending), D = A(d.decided), W = A(d.worklog), I = A(d.improve), F = A(d.finder), S = d.satisfaction || {}, C = d.cards || {};
  const out = [];
  const o = (s) => out.push(s);
  const CSS = '.w{max-width:1200px;margin:0 auto;padding:14px 16px 60px}'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.wn{display:flex;flex-direction:column;gap:16px;margin-top:6px}'
    + '.wn .vd{background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--gold);border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.45}'
    + '.wn .wk{grid-template-columns:repeat(4,minmax(0,1fr));margin:0}@media(max-width:620px){.wn .wk{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.wn .wc{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;min-width:0}'
    + '.wn .wc.pro{border-color:var(--gold-ln)}.wn .wch{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.wn .wcn{font-size:17px;font-weight:700}'
    + '.wn .tag{font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;border:1px solid currentColor}'
    + '.wn .why{font-size:14px;line-height:1.55}.wn .why b{color:var(--gold)}'
    + '.wn .meta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}@media(max-width:700px){.wn .meta{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.wn .meta div{background:var(--s2);border-radius:9px;padding:8px 10px;min-width:0}.wn .meta i{display:block;font-style:normal;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);font-weight:700}'
    + '.wn .meta b{display:block;font-size:14px;font-variant-numeric:tabular-nums;margin-top:2px;overflow-wrap:anywhere}'
    + '.wn .rk{font-size:13px;color:var(--ink2);line-height:1.5}.wn .ev a{color:var(--f3);font-size:12.5px;margin-right:10px;word-break:break-all}'
    + '.wn .dec{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.wn .dec input{flex:1;min-width:180px;font:inherit;font-size:13px;padding:8px 10px;border:1px solid var(--ln2);border-radius:8px;background:var(--s2);color:var(--ink)}'
    + '.wn .bt{font:inherit;font-weight:700;font-size:13px;padding:8px 16px;border-radius:999px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);cursor:pointer}'
    + '.wn .bt.ok{background:var(--good);border-color:var(--good);color:#fff}.wn .bt.no{color:var(--crit);border-color:var(--crit)}.wn .msg{font-size:12.5px;color:var(--mut)}'
    + '.wn .cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:16px 18px;min-width:0}.wn .cd h3{margin:0 0 8px;font-size:14px}'
    + '.wn .g2{display:grid;grid-template-columns:1.15fr 1fr;gap:14px}@media(max-width:980px){.wn .g2{grid-template-columns:1fr}}'
    + '.wn .ln{font-size:13px;line-height:1.5;padding:7px 0;border-bottom:1px solid var(--ln3)}.wn .ln:last-child{border-bottom:0}.wn .ln small{color:var(--mut)}'
    + '.wn .ln.imp{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;font-size:13.5px;line-height:1.45}@media(max-width:560px){.wn .ln.imp{grid-template-columns:minmax(0,1fr);justify-items:start}}'
    + '.wn .em{color:var(--mut);font-size:13px;padding:16px;border:1px dashed var(--ln2);border-radius:12px;text-align:center;background:var(--s1)}'
    + '.wn details{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:12px 16px}.wn summary{cursor:pointer;font-weight:650}'
    + '.wn h4.wdh{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:8px 0 -4px;font-weight:700;display:flex;gap:10px;align-items:center}.wn h4.wdh:after{content:"";flex:1;height:1px;background:var(--ln)}'
    + '.wn .ask{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:12px 14px;display:grid;grid-template-columns:34px 1fr auto;gap:12px;align-items:center}'
    + '.wn .ask .aic{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-size:16px;background:var(--gold-a)}.wn .ask .q{font-size:13.5px;line-height:1.45}.wn .ask .q small{display:block;color:var(--mut);font-size:11.5px;margin-top:3px}'
    + '.wn .ask .fx{display:inline-block;margin-top:5px;font-size:11.5px;color:var(--warn);background:var(--warn-a);border-radius:6px;padding:2px 8px}'
    + '.wn .bts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;align-items:center}'
    + '.wn .b1{border:1px solid var(--ln2);background:var(--s1);color:var(--ink);border-radius:8px;padding:7px 12px;font:inherit;font-size:12.5px;font-weight:650;cursor:pointer;white-space:nowrap}.wn .b1.ok{background:var(--good);color:#fff;border-color:var(--good)}.wn .b1:disabled,.wn .bt:disabled{opacity:.55;cursor:default}'
    + '.wn .tp{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:14px 16px}.wn .tph{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.wn .tph b{font-size:15px}.wn .tph small{color:var(--mut)}'
    + '.wn .tstep{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:14px 0 8px}.wn .tstep div{font-size:12px;color:var(--mut);text-align:center;line-height:1.3}.wn .tstep i{display:block;height:6px;border-radius:3px;background:var(--ln);margin-bottom:6px}'
    + '.wn .tstep .dn{color:var(--ink2)}.wn .tstep .dn i{background:var(--good)}.wn .tstep .me{color:var(--warn);font-weight:700}.wn .tstep .me i{background:var(--warn)}.wn .tstep .cl{color:var(--f3);font-weight:700}.wn .tstep .cl i{background:var(--f3)}'
    + '.wn .mat{display:grid;grid-template-columns:1.1fr 1fr;gap:12px;margin-top:10px}.wn .mat>div{background:var(--s2);border-radius:8px;padding:10px 12px;font-size:12.5px;line-height:1.5;min-width:0}'
    + '.wn .lb{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);font-weight:700;margin-bottom:5px}'
    + '.wn .vl{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid var(--ln3);font-size:12px}.wn .vl:last-child{border:0}.wn .vl a{color:var(--f3);min-width:0;overflow-wrap:anywhere}.wn .vl b{white-space:nowrap;font-variant-numeric:tabular-nums}'
    + '.wn .pi{display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap}.wn .pi input{flex:1;min-width:180px;border:1px solid var(--ln2);background:var(--s2);border-radius:8px;padding:8px 10px;font:inherit;font-size:12.5px;color:var(--ink)}'
    + '.wn .top{display:grid;grid-template-columns:150px minmax(0,1fr);grid-template-rows:auto 1fr;gap:0 16px}.wn .top>img,.wn .top>.noimg{grid-row:1/3}.wn .top>.rec{align-self:start}.wn .top img,.wn .noimg{width:150px;height:150px;object-fit:cover;border-radius:10px;border:1px solid var(--ln)}.wn .noimg{display:grid;place-items:center;color:var(--mut);font-size:12px;background:var(--s2)}'
    + '.wn .ttl{font-size:17px;font-weight:700;line-height:1.3}.wn .ttl small{display:block;font-size:12px;font-weight:400;color:var(--mut);margin-top:2px}'
    + '.wn .wpill{display:inline-block;font-size:11px;font-weight:750;padding:3px 10px;border-radius:999px;margin:8px 6px 0 0}.wn .wpill.wb{background:var(--blue-a);color:var(--f3)}.wn .wpill.g{background:var(--good-a);color:var(--good)}.wn .wpill.n{background:var(--s2);color:var(--ink2)}'
    + '.wn .rec{margin-top:10px;background:var(--gold-a);border:1px solid var(--gold-ln);border-radius:8px;padding:9px 12px;font-size:13px;line-height:1.5}.wn .rec b{color:var(--gold)}'
    + '.wn .tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.wn .tl2{background:var(--s2);border-radius:8px;padding:9px 11px;min-width:0}.wn .tl2 i{display:block;font-style:normal;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);font-weight:700}.wn .tl2 b{display:block;font-size:17px;margin-top:3px;font-variant-numeric:tabular-nums}.wn .tl2 small{font-size:11px;color:var(--ink2)}'
    + '.wn .g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.wn .pn{border:1px solid var(--ln);border-radius:8px;padding:11px 12px;font-size:12.5px;line-height:1.5;min-width:0}'
    + '.wn .br{margin:6px 0 9px}.wn .br div{display:flex;justify-content:space-between;gap:8px;font-size:12px}.wn .br b{font-variant-numeric:tabular-nums}.wn .br u{display:block;height:7px;background:var(--ln3);border-radius:4px;margin-top:3px;overflow:hidden;text-decoration:none}.wn .br u s{display:block;height:100%;background:var(--f3);border-radius:4px}'
    + '.wn .nt{font-size:11.5px;color:var(--mut)}.wn .mn{display:flex;gap:10px;align-items:center;margin-top:8px;font-size:11.5px}.wn .mn img,.wn .mn .wph{width:54px;height:54px;object-fit:cover;border-radius:8px;border:1px solid var(--ln);flex:none}.wn .mn .wph{display:grid;place-items:center;color:var(--mut);font-size:10px;background:var(--s2)}.wn .mn a{color:var(--f3)}'
    + '.wn .kv2{display:grid;grid-template-columns:70px 1fr;gap:4px 8px}.wn .kv2 i{font-style:normal;color:var(--mut);font-size:11.5px}.wn .pn ul{margin:0;padding-left:17px}.wn .pn li{margin:2px 0}'
    + '.wn details.in{border:0;padding:4px 0 0;background:none;font-size:12px;color:var(--ink2)}.wn details.in summary{font-weight:600;font-size:12px;color:var(--f3)}'
    + '.wn .wlinks{font-size:12px;display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--mut)}.wn .wlinks a{color:var(--f3)}'
    + '.wn .flow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:var(--ink2)}.wn .flow span{background:var(--s2);border-radius:6px;padding:3px 8px}.wn .flow em{font-style:normal;color:var(--mut)}'
    + '.wn .pc2 .dec{border-top:1px solid var(--ln);padding-top:12px}'
    + '.wn .pe{border:1px solid var(--gold-ln);background:var(--gold-a);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:7px}.wn .per{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.wn .pe .pin{width:150px;font:700 18px/1.2 inherit;padding:7px 10px;border:1px solid var(--ln2);border-radius:8px;background:var(--s1);color:var(--ink)}.wn .pe .pp{font-size:14px;font-weight:600}.wn .pe .pw{font-size:12.5px;line-height:1.45}.wn .pe .prs{display:none;padding:8px 10px;border:1px solid var(--crit);border-radius:8px;background:var(--s1);color:var(--ink);font:13px inherit}.wn .pe .pa{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.wn .wfp .kv2{grid-template-columns:62px 1fr}'
    /* W25 (12/23): зарцуулах төлөвлөгөө (.pz*) · таамаг-захиалга-бодит (.tk*) · төлөвийн шошго (.chp) */
    + '.wn .chp{display:inline-block;font-size:11.5px;font-weight:700;line-height:1.35;padding:4px 10px;border-radius:999px;background:var(--s2);color:var(--ink2);white-space:nowrap}.wn .chp.g{background:var(--good-a);color:var(--good)}.wn .chp.y{background:var(--warn-a);color:var(--warn)}.wn .chp.r{background:var(--crit-a);color:var(--crit)}.wn .chp.i{background:var(--blue-a);color:var(--f3)}'
    + '.wn .pzl{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:3px 16px}.wn .pzr{display:grid;grid-template-columns:92px minmax(0,1fr) 108px 168px;gap:3px 14px;align-items:center;padding:11px 0;border-bottom:1px solid var(--ln3)}.wn .pzr:last-child{border-bottom:0}.wn .pzr.off{opacity:.6}.wn details.in.pzd{padding:0}.wn details.in.pzd summary{padding:11px 0;font-size:13px}.wn details.in.pzd[open] summary{border-bottom:1px solid var(--ln3)}'
    + '.wn .pzt{font-size:12.5px;font-weight:650;color:var(--ink2);font-variant-numeric:tabular-nums;white-space:nowrap}.wn .pzw{min-width:0}.wn .pzw b{display:block;font-size:14px;font-weight:650;line-height:1.35}.wn .pzw small{display:block;font-size:12.5px;color:var(--mut);line-height:1.45;margin-top:2px}.wn .pzw small em{font-style:normal;color:var(--ink2)}'
    + '.wn .pzm{font-size:14px;font-weight:700;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.wn .pzs{text-align:right}'
    /* W26 (12/23): тооцооны карт (.mw*) — саарал = зайлшгүй зардал, цэнхэр = бараа, цайвар цэнхэр = дараагийн бараанд хадгалах */
    + '.wn .mwg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.wn .mwc{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:14px 16px 12px;min-width:0;--mw-m:color-mix(in srgb,var(--mut) 55%,var(--s1));--mw-g:var(--f3);--mw-s:color-mix(in srgb,var(--f3) 38%,var(--s1))}'
    + '.wn .mwh{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.wn .mwh b{font-size:14px;font-weight:650;line-height:1.35}.wn .mwh small{display:block;font-size:12.5px;color:var(--mut);font-weight:400}'
    + '.wn .mwn{font-size:24px;font-weight:700;letter-spacing:-.01em;margin-top:8px;font-variant-numeric:tabular-nums;line-height:1.2}.wn .mwn small{display:block;font-size:12.5px;font-weight:400;letter-spacing:0;color:var(--mut);margin-top:3px}'
    + '.wn .mwb{display:flex;gap:2px;height:12px;margin:12px 0 4px}.wn .mwb i{display:block;min-width:3px;border-radius:3px;background:var(--mw-m)}.wn .mwb i.g{background:var(--mw-g)}.wn .mwb i.s{background:var(--mw-s)}.wn .mwb i.x{background:var(--crit)}'
    + '.wn .mwl{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:0 9px;font-size:13.5px}.wn .mwl>div{display:contents}.wn .mwl i{width:9px;height:9px;border-radius:3px;background:var(--mw-m);margin-top:14px}.wn .mwl .g i{background:var(--mw-g)}.wn .mwl .s i{background:var(--mw-s)}.wn .mwl .x i{background:var(--crit)}'
    + '.wn .mwl span,.wn .mwl b{padding:8px 0;border-bottom:1px solid var(--ln3);line-height:1.4;min-width:0}.wn .mwl>div:last-child span,.wn .mwl>div:last-child b{border-bottom:0}.wn .mwl b{font-weight:650;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.wn .mwl small{display:block;font-size:12.5px;color:var(--mut)}.wn .mwl .dn span,.wn .mwl .dn b{color:var(--mut)}'
    + '.wn .mwk{padding:11px 16px}.wn .mwk summary{font-size:13px;font-weight:650}.wn .mwk summary em{font-style:normal;color:var(--warn)}.wn .mwk summary em.r{color:var(--crit)}.wn .mwk ul{margin:9px 0 2px;padding:0;list-style:none;font-size:13px;line-height:1.5}.wn .mwk li{padding:5px 0 5px 22px;position:relative;border-top:1px solid var(--ln3)}.wn .mwk li:before{content:"✓";position:absolute;left:2px;color:var(--good);font-weight:700}.wn .mwk li.warn:before{content:"!";color:var(--warn)}.wn .mwk li.fail:before{content:"✕";color:var(--crit)}'
    + '.wn .pzm small{display:block;font-size:12px;font-weight:600;color:var(--mut);margin-top:1px}.wn .pzm small.y{color:var(--warn)}'
    + '@media(max-width:860px){.wn .mwg{grid-template-columns:1fr}}'
    + '.wn .tkb{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:14px 16px 4px}.wn .tkg{display:flex;gap:10px 22px;align-items:center;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid var(--ln)}.wn .tkg p{margin:0;flex:1;min-width:230px;font-size:13.5px;line-height:1.5}.wn .tkg p small{display:block;font-size:12.5px;color:var(--mut)}'
    + '.wn .tkd{display:flex;gap:6px}.wn .tkd i{width:22px;height:22px;box-sizing:border-box;border-radius:7px;border:1.5px solid var(--ln2);display:grid;place-items:center;font:700 11px/1 inherit;font-style:normal;color:var(--mut)}.wn .tkd i.g{background:var(--good-a);border-color:var(--good);color:var(--good)}.wn .tkd i.r{background:var(--crit-a);border-color:var(--crit);color:var(--crit)}.wn .tkd i.y{border-color:var(--warn);color:var(--warn)}'
    + '.wn .tkr{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,.85fr) minmax(0,1.35fr) minmax(0,.8fr) minmax(0,1.1fr) 128px;gap:4px 14px;align-items:center;padding:10px 0;border-bottom:1px solid var(--ln3);font-size:13px}.wn .tkr:last-child{border-bottom:0}.wn .tkr.off{opacity:.6}.wn .tkr>div{min-width:0}.wn .tkr b{display:block;font-weight:650;line-height:1.35;font-variant-numeric:tabular-nums}.wn .tkr small{display:block;font-size:12px;color:var(--mut);line-height:1.4;margin-top:1px}'
    + '.wn .tkr.hd6{padding:9px 0;font-size:11.5px;font-weight:650;color:var(--mut)}.wn .tkr u{display:none}.wn .tkr .tks{text-align:right}'
    + '@media(max-width:760px){.wn .pzr{grid-template-columns:minmax(0,1fr) auto;gap:5px 12px;padding:12px 0}.wn .pzs{order:2}.wn .pzw{order:3}.wn .pzm{order:4;align-self:start}'
    + '.wn .tkr{grid-template-columns:1fr 1fr;gap:9px 14px;padding:13px 0}.wn .tkr.hd6{display:none}.wn .tkr .tkn{grid-column:1/-1;padding-right:126px}.wn .tkr .tks{position:absolute;right:0;top:12px}.wn .tkr{position:relative}.wn .tkr u{display:block;text-decoration:none;font-size:11.5px;color:var(--mut);margin-bottom:1px}}'
    /* RX (12/24): хурд ба зардал (.sp*) — бүтэн өнгө = үлдэх, цайвар = хасаж болох · бичлэгийн багц (.pk*) · сувгийн хүснэгт (.ch*) */
    + '.wn .spg{display:grid;gap:10px;margin:13px 0 2px}.wn .spr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;font-size:13.5px;line-height:1.35}.wn .spr b{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}.wn .spr small{font-weight:400;font-size:12.5px;color:var(--mut)}.wn .spr span small{display:block}'
    + '.wn .spt{grid-column:1/-1;position:relative;height:12px;border-radius:3px;background:var(--ln3)}.wn .spt i{position:absolute;top:0;bottom:0;border-radius:3px;background:var(--mw-g)}.wn .spt i.s{background:var(--mw-s);border-left:2px solid var(--s1);box-sizing:border-box}'
    + '.wn .spq{display:flex;gap:4px 16px;flex-wrap:wrap;font-size:12.5px;color:var(--mut);margin:9px 0 2px}.wn .spq i{display:inline-block;width:9px;height:9px;border-radius:3px;background:var(--mw-g);margin-right:6px}.wn .spq i.s{background:var(--mw-s)}'
    + '.wn .spn{font-size:13.5px;line-height:1.45;border-top:1px solid var(--ln3);margin-top:9px;padding-top:9px}.wn details.in.spk{padding:7px 0 2px}.wn details.in.spk summary{font-size:13px}.wn .spu{margin:6px 0 0;padding:0;list-style:none;font-size:13px;line-height:1.45}.wn .spu li{display:grid;grid-template-columns:86px minmax(0,1fr);gap:0 10px;padding:7px 0;border-top:1px solid var(--ln3)}.wn .spu b{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}.wn .spu small{display:block;font-size:12.5px;color:var(--mut)}.wn .spm{margin:8px 0 0;font-size:12px;color:var(--mut)}'
    + '.wn .pkg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px}.wn .pkb{background:var(--s2);border-radius:10px;padding:11px 12px;min-width:0;display:flex;flex-direction:column;gap:7px}.wn .pkh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;line-height:1.35}.wn .pkh small{font-weight:400;color:var(--mut)}.wn .pkc{padding:5px 10px;font-size:12px}'
    + '.wn .pks{font-size:12.5px;color:var(--ink2);line-height:1.4}.wn .pkt{font-size:14px;line-height:1.6;white-space:pre-line;overflow-wrap:anywhere}.wn .pkw{font-size:12.5px;line-height:1.45}.wn .pkw div{display:grid;grid-template-columns:46px minmax(0,1fr);gap:0 8px;padding:5px 0;border-top:1px solid var(--ln3)}.wn .pkw i{font-style:normal;color:var(--mut);font-variant-numeric:tabular-nums}.wn .pkw a,.wn .pks a{color:var(--f3);white-space:nowrap}'
    + '.wn .cht{width:100%;border-collapse:collapse;font-size:13px}.wn .cht th{font-size:11.5px;font-weight:650;letter-spacing:0;text-transform:none;line-height:1.3;color:var(--mut);text-align:right;padding:6px 0 6px 10px;border-bottom:1px solid var(--ln);vertical-align:bottom}.wn .cht td{text-align:right;padding:8px 0 8px 10px;border-bottom:1px solid var(--ln3);font-variant-numeric:tabular-nums}.wn .cht th:first-child,.wn .cht td:first-child{text-align:left;padding-left:0}.wn .chx{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 2px}'
    + '@media(max-width:860px){.wn .pkg{grid-template-columns:1fr}}@media(max-width:560px){.wn .cht th:nth-child(3),.wn .cht td:nth-child(3){display:none}.wn .cht th,.wn .cht td{padding-left:6px}}'
    + '@media(max-width:900px){.wn .tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.wn .g3,.wn .mat{grid-template-columns:1fr}.wn .top{grid-template-columns:96px minmax(0,1fr)}.wn .top>img,.wn .top>.noimg{grid-row:1}.wn .top>.rec{grid-column:1/-1}.wn .top img,.wn .noimg{width:96px;height:96px}.wn .ask{grid-template-columns:1fr}.wn .ask .aic{display:none}.wn .bts{justify-content:flex-start}'
    + '.wn .tstep{grid-template-columns:1fr;gap:6px}.wn .tstep div{display:flex;gap:8px;align-items:center;text-align:left}.wn .tstep div br{display:none}.wn .tstep i{width:28px;flex:none;margin:0}.wn .dec input{flex-basis:100%}}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Win Product</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Starshopping</div><div class="bs">win product · Claude шийднэ, та батална · ' + esc(ub(d.as_of)) + '</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('win', themeQ) : '');
  o('<div class="wn">');

  const pros = P.filter((x) => x.verdict === 'win_pro' || x.verdict === 'candidate'); /* WL1 12/21: тестийн нэр дэвшигч мөн таны шийдвэрийг хүлээнэ */
  const last = W[0];
  if (tab === 'decide') {
    /* DZ (12/11 13:58): «Шийдвэр» = эзний ГАНЦ ажлын хуудас. Дараалал: 1 · таны хийх зүйл (owner_asks) → 2 · тест явц (алхам + reel-ийн материал)
       → 3 · шинэ бараа (бүрэн мэдээлэлтэй карт: зураг, мөнгө, эрэлт, бараа юу вэ, эрсдэл, бичлэг) → 4 · түүх (хураасан). */
    const AS = A(d.asks), PL = A(d.pipeline), T = A(d.tests);
    /* WP2: улирлын нэр монголоор; бичлэгийн холбоосыг зохиогчоор нь нэрлэнэ (өмнө нь бүгд «tiktok.com») */
    const SN = { all_year: 'жилийн турш', year_round: 'жилийн турш', winter: 'өвөл', autumn: 'намар', spring: 'хавар', summer: 'зун', tsagaan_sar: 'Цагаан сар', new_year: 'Шинэ жил', gift: 'бэлэг', gift_newyear: 'Шинэ жилийн бэлэг', new_year_gift: 'Шинэ жилийн бэлэг', heating_season: 'халаалтын улирал', march8: '3-р сарын 8', womens_day: '3-р сарын 8', valentine: '2-р сарын 14', outdoor: 'гадаа', travel: 'аялал', auto: 'машин', ice: 'мөс', ice_fishing: 'мөсний загасчлал', hunting: 'ан', autumn_hunting: 'намрын ан', spring_cleaning: 'хаврын цэвэрлэгээ', spring_renovation: 'хаврын засвар', winter_dry_skin: 'өвлийн хуурай арьс', winter_indoor: 'өвөл гэртээ', winter_smog: 'утаа' };
    const sname = (t) => SN[t] || String(t).replace(/_/g, ' ');
    const vname = (v) => { const h = (String(v.url || '').match(/@([A-Za-z0-9._]+)/) || [])[1]; return h ? '@' + h + (v.match === 'same' ? ' · ижил бараа' : v.match === 'similar' ? ' · төстэй загвар' : '') : short(v.url); };
    const img = (s) => (typeof s === 'string' && /^(data:image\/(jpeg|png|webp);base64,|https:\/\/)/.test(s) ? s : '');
    const cap = (s) => { const t = String(s || ''); return t.charAt(0).toUpperCase() + t.slice(1); };
    const url = (s) => (typeof s === 'string' && /^https:\/\//.test(s) ? s : '');
    const short = (s) => { const t = String(s || ''); return t.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]; };
    const kfmt = (v) => (has(v) ? (n(v) >= 1e6 ? (n(v) / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n(v) >= 1000 ? (n(v) / 1000).toFixed(n(v) >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n(v))) : String(v || '—'));
    /* WP1 (12/28, эзэн 18:59: Win Pro-г Claude 100% бие даана): дараагийн тест ба нөөцийг Claude сонгоно (recheck_on = нөөц). Толгойд зөвхөн танаас үнэхээр хүлээж буй асуултыг тоолно */
    const td0 = String((d.week || {}).today || new Date(Date.now() + 288e5).toISOString().slice(0, 10)), rsv = (w) => !!w.recheck_on && String(w.recheck_on) > td0;   /* WP3: огноо нь болсон нөөц дараагийн тестэд орно */
    const next2 = pros.filter((x) => !rsv(x)), resv = pros.filter(rsv);
    const shortN = (w) => String(w.product || '').replace(/(\s*\([^)]*\))+\s*$/, '');
    const nWait = AS.length;
    /* RX (12/24): бэлэн багц (wf_pack → wf_pack_set DB-д шалгагдсан): 3 уншлага, 3 тайлбар, 1688 мессеж, хуулах товчтой */
    const packBox = (k, id, vids, chk) => {
      const R = A(k && k.reels), od = (k && k.order) || {}; if (!R.length) return '';
      const HK = { problem: 'Асуудлаас эхэлнэ', demo: 'Хэрэглээг харуулна', reveal: 'Сэтгэлд хүрнэ', compare: 'Харьцуулна' };
      const box = (t, sub, body, after) => '<div class="pkb"><div class="pkh"><b>' + esc(t) + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '</b><button type="button" class="b1 pkc">Хуулах</button></div>' + (after && after[0] ? after[0] : '') + '<div class="pkt">' + esc(body) + '</div>' + (after && after[1] ? after[1] : '') + '</div>';
      return '<details class="pkd" data-keep="pk-' + esc(id) + '"><summary>Бичлэгийн багц бэлэн: ' + R.length + ' уншлага, ' + A(k.captions).length + ' тайлбар, 1688 мессеж' + (chk === undefined ? '' : chk && chk.ok ? ' <span class="chp g">✓ давхар шалгасан</span>' : ' <span class="chp">давхар шалгаагүй</span>') + '</summary>'
        + '<div class="pkg">' + R.map((r, i) => box('Reel ' + (i + 1), (HK[r.hook] || '') + (has(r.sec) ? ', ' + n(r.sec) + ' сек' : ''), String(r.vo || '').replace(/\[[a-z ]+\]\s*/gi, ''), [
          '<div class="pks">Дэлгэцийн бичиг: <b>' + esc(r.screen || '') + '</b></div>',
          '<details class="in"><summary>Кадрын дараалал (' + A(r.shots).length + ')</summary><div class="pkw">' + A(r.shots).map((x) => '<div><i>' + esc(x.sec || '') + '</i><span>' + esc(x.see || '') + (url(x.src) ? ' <a href="' + esc(url(x.src)) + '" target="_blank" rel="noopener">' + esc(/1688/.test(x.src) ? '1688' : /tiktok/.test(x.src) ? 'TikTok' : 'бичлэг') + ' ' + esc(x.at || '') + ' ↗</a>' : '') + '</span></div>').join('') + '</div></details>'])).join('') + '</div>'
        + '<div class="pkg">' + A(k.captions).map((c, i) => box('Тайлбар ' + (i + 1), '', c)).join('') + '</div>'
        + '<div class="pkg" style="grid-template-columns:1fr">' + (od.msg_cn ? box('1688 дэлгүүрт явуулах мессеж', 'төлөхөөс өмнө нөөц лавлана', od.msg_cn, ['<div class="pks">' + (url(od.offer_url) ? '<a href="' + esc(url(od.offer_url)) + '" target="_blank" rel="noopener">1688 хуудас ↗</a> · ' : '') + esc(od.sku || '') + (has(od.unit_cny) ? ' · ¥' + n(od.unit_cny) : '') + '</div>']) : '')
        + (k.facts ? '<div class="pks">' + esc(k.facts) + '</div>' : '') + '</div>'
        + (A(vids).length ? '<div class="pks" style="margin-top:9px">Бусад бичлэг: ' + A(vids).filter((v) => url(v.url)).slice(0, 6).map((v) => '<a href="' + esc(url(v.url)) + '" target="_blank" rel="noopener">' + esc((String(v.url).match(/@[^/]+/) || [short(v.url)])[0]) + (has(v.views) ? ' ' + kfmt(v.views) : '') + ' ↗</a>').join(' · ') + '</div>' : '') + '</details>';
    };
    // 0 · дүгнэлт (нэг мөр)
    o('<div class="vd">' + (nWait ? '<b>Танаас ' + nWait + ' зүйл хүлээж байна:</b> ' + AS.map((a) => esc(({ reel: 'reel', stock_policy: 'нөөцийн шийдвэр', support: 'дэмжлэгийн шат', bundle: 'багц', money_review: 'мөнгөний тулгалт', money_recon: 'мөнгөний тулгалт', ads_on: 'зар асаах', test: 'тестийн шийдвэр', restock: 'татан авалт', nexpress_cancel: 'Nexpress', nexpress_address: 'Nexpress хаяг', nx_split_side: 'Nexpress хороо', meta_spend_cap: 'зарын хязгаар', tool_budget: 'хэрэгслийн төсөв' })[a.kind] || 'асуулт')).join(', ') + '.'
      : '<b>Танаас хүлээж буй зүйл алга.</b>')
      + (next2.length ? ' Дараагийн тест: ' + next2.map((w) => esc(shortN(w))).join(', ') + '.' : '') + (resv.length ? ' Нөөцөд ' + resv.length + ' бараа.' : '')
      + (P.length - pros.length ? ' Ажиглалтад ' + (P.length - pros.length) + ' бараа.' : '')
      + '<div class="rk" style="margin-top:5px">' + (last ? 'Claude сүүлд ' + esc(ub(last.at)) + (last.note ? ' — ' + esc(String(last.note).replace(/owner_asks #\d+/g, 'таны хариуг бүртгэсэн')) : '') + ' · ' : '') + 'дараагийн ажиллагаа 13:40 / 21:40 · Танд хамаатай бүх зүйл зөвхөн энэ хуудсанд гарна.</div></div>');

    // таны хийх зүйл (WP3, эзэн 12/28 19:59: дууссан хэсэг алга болно — асуулт байхгүй бол зөвхөн дээд мөр хэлнэ)
    let H = 0; const hd = (t) => o('<h4 class="wdh">' + (++H) + ' · ' + t + '</h4>');
    if (AS.length) hd('Таны хийх зүйл');
    const ico = { reel: '🎬', stock_policy: '📦', support: '📣', bundle: '🎁', test: '🧪', money_review: '💰', money_recon: '💰', ads_on: '📣', restock: '📦', meta_spend_cap: '💳', nexpress_cancel: '🚚', nexpress_address: '🚚', nx_split_side: '🚚' };
    AS.forEach((a) => {
      const opts = A(a.options).length ? A(a.options) : ['Тийм', 'Үгүй'];
      const q = String(a.question || '').replace(/^[^\p{L}\p{N}«("]+\s*/u, '');   /* W25: зөвхөн эхний эможиг авна («Шилжүүлэг …» гэсэн эхний үг алга болдог байсан) */
      const fx = q.split(' — ').length > 1 && /Claude засав/.test(q) ? q.slice(q.lastIndexOf(' — ') + 3) : '';
      const body = fx ? q.slice(0, q.lastIndexOf(' — ')) : q;
      o('<div class="ask" data-ask="' + esc(a.id) + '"><div class="aic">' + (ico[a.kind] || '❔') + '</div><div class="q">' + esc(body)
        + '<small>' + esc(a.at || '') + '</small>' + (fx ? '<span class="fx">' + esc(fx) + '</span>' : '') + '</div><div class="bts">'
        + opts.map((op, i) => '<button class="b1 ' + (i === 0 ? 'ok' : '') + '" data-ap="' + (i === 0 ? '1' : '0') + '" data-ans="' + esc(op) + '">' + esc(op) + '</button>').join('')
        + '<span class="msg"></span></div></div>');
    });

    // 2 · мөнгө зарцуулах төлөвлөгөө (W26, 12/23) — d.week = money_week(): Nexpress-ийн тооцоо бүрийн хуваарь, хоёр дахь аргаар шалгасан (money_week_check);
    //     d.plan = buy_plan_view(): барааны нөхцөл, төлөв. Бүх тоог DB бодно, энд зөвхөн зурна
    const md = (x) => String(x || '').slice(5).replace('-', '/');
    const WK = d.week || {}, CD = A(WK.cards), FU = WK.fund || {};
    const PZ = A((d.plan || {}).rows).filter((r) => !CD.length || (r.kind !== 'cargo' && r.kind !== 'usd'));   /* карго, зарын карт тооцооны картад гарна */
    if (CD.length || PZ.length) {
      hd('Мөнгө зарцуулах төлөвлөгөө');
      const nb2 = (t) => t.replace(/(\d)–(\d)/g, '$1⁠–⁠$2');   /* «9–14ш» мөрийн дундуур тасрахгүй */
      const grp = (l) => (l.k === 'po' || l.k === 'goods' ? 'g' : l.k === 'carry' ? 's' : l.k === 'short' ? 'x' : '');
      const card = (c) => {
        const inn = A(c['in']), rest = inn.filter((x) => x.k !== 'settle'), arr = c.state === 'arrived';
        // жижиг, бэлэн болсон мөрүүдийг «Бусад»-д нийлүүлнэ
        const tiny = (l) => l.done && (l.k === 'fx' || l.k === 'other' || l.k === 'own') && Math.abs(n(l.mnt)) < 100000;
        const T0 = A(c.lines), oth = T0.filter(tiny).reduce((x, l) => x + n(l.mnt), 0);
        const L = T0.filter((l) => !tiny(l)).concat(oth ? [{ k: 'other', what: 'Бусад', mnt: oth, done: true }] : []).sort((x, y) => (x.k === 'carry' || x.k === 'short') - (y.k === 'carry' || y.k === 'short') || (y.done ? 1 : 0) - (x.done ? 1 : 0));
        const wait = n((WK.wait || {}).waited);
        const chip = arr ? '<span class="chp g">✓ ' + esc(md(c.on)) + '-нд орсон</span>'
          : c.state === 'due' && !(WK.today && String(c.lo) > String(WK.today)) /* RX */ ? '<span class="chp y">' + (wait ? wait + ' хоног хүлээж байна' : 'Хүлээж байна') + '</span>'
            : '<span class="chp' + (c.state === 'open' ? ' i' : '') + '">' + esc(md(c.lo)) + (c.lo !== c.hi ? '–' + esc(md(c.hi)) : '') + '-нд орно</span>';
        const seg = { m: 0, g: 0, s: 0, x: 0 }; L.forEach((l) => { seg[grp(l) || 'm'] += Math.abs(n(l.mnt)); });
        return '<section class="mwc"><div class="mwh"><b>Nexpress ' + esc(md(c.from)) + '–' + esc(md(c.to)) + '<small>' + esc(c.basis || '') + '</small></b>' + chip + '</div>'
          + '<div class="mwn">' + mnt(c.net) + (rest.length ? '<small>' + rest.map((x) => '+ ' + esc(String(x.what).charAt(0).toLowerCase() + String(x.what).slice(1)) + ' ' + mnt(x.mnt)).join(' ') + '</small>' : '') + '</div>'
          + '<div class="mwb" role="img" aria-label="' + esc('Зайлшгүй зардал ' + mnt(seg.m) + ', бараа ' + mnt(seg.g) + ', хадгалах ' + mnt(seg.s)) + '">' + [['m', 'Зайлшгүй зардал'], ['g', 'Бараа'], ['s', 'Хадгалах'], ['x', 'Дутна']].filter((x) => seg[x[0]] > 0).map((x) => '<i class="' + x[0] + '" style="flex:' + Math.round(seg[x[0]] / 1000) + ' 1 0" title="' + x[1] + ': ' + mnt(seg[x[0]]) + '"></i>').join('') + '</div>'
          + '<div class="mwl">' + L.map((l) => '<div class="' + grp(l) + (l.done ? ' dn' : '') + '"><i></i><span>' + (l.done ? '✓ ' : '') + nb2(esc(l.what)) + (l.note ? '<small>' + esc(l.note) + '</small>' : '') + '</span><b>' + (l.k === 'short' ? '−' : '') + mnt(Math.abs(n(l.mnt))) + '</b></div>').join('') + '</div></section>';
      };
      if (CD.length) {
        /* WP3: бараагаа захиалж дууссан тооцоо нэг мөр болж хураагдана, дараагийн хоёр тооцоо гол карт болно */
        const isG = (l) => l.k === 'goods' || l.k === 'po', fin = (c) => c.state === 'arrived' && A(c.lines).some(isG) && A(c.lines).every((l) => !isG(l) || l.done);
        const FN = CD.filter(fin), OP = CD.filter((c) => !fin(c)), later = OP.slice(2), LB = { usd: 'зарын карт', loan: 'зээл', cargo: 'карго', personal: 'хувийн зарлага' };
        FN.forEach((c) => { const lf = A(c.lines).filter((l) => !l.done && LB[l.k]); o('<details class="mwk" data-keep="fn-' + esc(c.on) + '"><summary>✓ ' + esc(md(c.on)) + '-нд орсон ' + mnt(c.net) + ' хуваарилагдсан' + (lf.length ? '. Үлдсэн: ' + lf.map((l) => LB[l.k] + ' ' + mnt(l.mnt) + (/^\d\d\/\d\d$/.test(l.note || '') ? ' (' + esc(l.note) + ')' : '')).join(', ') : '') + '</summary><div class="mwg" style="margin-top:10px">' + card(c) + '</div></details>'); });
        if (OP.length) o('<div class="mwg">' + OP.slice(0, 2).map(card).join('') + '</div>');
        if (later.length) o('<details class="mwk"><summary>Дараагийн тооцоо, ' + esc(md(later[0].lo)) + '–' + esc(md(later[0].hi)) + ' (таамаг)</summary><div class="mwg" style="margin-top:10px">' + later.map(card).join('') + '</div></details>');
      }
      if (PZ.length) {
        const stl = { done: ['g', '✓ Хийгдсэн'], ordered: ['g', '✓ Захиалсан'], ready: ['g', 'Захиалж болно'], wait: ['', 'Хүлээж байна'], no: ['y', 'Нөхцөл биелээгүй'], late: ['r', 'Өдөр өнгөрсөн'], limit: ['i', 'Сүүлчийн өдөр'] };
        const lim = new Date(Date.now() + 8 * 3600e3 + 9 * 864e5).toISOString().slice(0, 10), td = String(WK.today || '');
        const row = (r) => {
          const f = FU[r.id] || {}, po = r.po || {}, off = r.state === 'done' || r.state === 'ordered', cash = r.state === 'ready' && f.d && td && String(f.d) > td;
          const s = cash ? ['y', 'Мөнгө хүлээж байна'] : stl[r.state] || ['', r.state || '—'];
          const fund = off || r.state === 'limit' || r.state === 'no' || !CD.length || f.ok === undefined ? '' : f.ok ? '<small>мөнгө хүрнэ</small>' : f.later ? '' : n(f.mnt) > 0 ? '<small class="y">' + (has(f.qty) ? n(f.qty) + 'ш-д хүрнэ' : mnt(f.mnt) + ' хүрнэ') + '</small>' : '<small class="y">мөнгө хүрэхгүй</small>';
          return '<div class="pzr' + (off ? ' off' : '') + '"><div class="pzt">' + (!off && f.d && String(f.d) > String(r.to || r.from) ? '≈' + esc(md(f.d)) /* WP1: төлөвлөсөн өдрөөс хойш л мөнгө хүрэх бол тэр өдөр */ : esc(md(r.from)) + (r.to && r.to !== r.from ? '–' + esc(md(r.to)) : '')) + '</div>'
            + '<div class="pzw"><b>' + nb2(esc(r.what)) + '</b><small>' + esc(off && po.po ? 'PO ' + po.po + ' · ' + n(po.qty) + 'ш · ' + md(po.on) : r.cond || '') + (r.owner && !off ? ' · та шийднэ' : '') + (r.now && !off ? '<br><em>Одоо: ' + esc(r.now) + '</em>' : '') + '</small></div>'
            + '<div class="pzm">' + (has(r.mnt) && !off ? mnt(r.mnt) : '') /* WP1: захиалсан мөрийн бодит дүн дээрх картад бий */ + fund + '</div><div class="pzs"><span class="chp ' + s[0] + '">' + esc(s[1]) + '</span></div></div>';
        };
        const dn = (r) => r.state === 'done' || r.state === 'ordered';   /* WP3: хийгдсэн нь хураагдана */
        const dR = PZ.filter(dn), now = PZ.filter((r) => !dn(r) && String(r.from) <= lim), later = PZ.filter((r) => !dn(r) && String(r.from) > lim);
        o('<div class="pzl">' + now.map(row).join('') + (later.length ? '<details class="in pzd"><summary>' + esc(md(later[0].from)) + '-оос хойших ' + later.length + ' зүйл</summary>' + later.map(row).join('') + '</details>' : '') + (dR.length ? '<details class="in pzd" data-keep="pzdone"><summary>✓ Хийгдсэн ' + dR.length + '</summary>' + dR.map(row).join('') + '</details>' : '') + '</div>');
      }
      const CK = A((WK.check || {}).checks), nb = CK.filter((c) => c.level === 'fail').length, nw = CK.filter((c) => c.level === 'warn').length;
      if (CK.length) {
        const rk = { fail: 0, warn: 1, ok: 2 };
        o('<details class="mwk"' + (nb ? ' open' : '') + '><summary>Давхар шалгалт: ' + (nb ? '<em class="r">' + nb + ' зөрүү</em>' : 'тооцоо таарсан') + (nw ? ', <em>' + nw + ' анхааруулга</em>' : '') + '</summary><ul>'
          + CK.slice().sort((x, y) => rk[x.level] - rk[y.level]).map((c) => '<li class="' + esc(c.level) + '">' + esc(c.text) + '</li>').join('') + '</ul></details>');
      }
    }

    // хурд ба зардал (RX, 12/24) — d.speed = win_speed(): манай өгөгдлийн медиан хоног; d.cost = cost_path(): сарын багцууд. Тоог DB бодно
    const SP = d.speed || {}, CP = d.cost || {}, SS = A(SP.steps), LV = A(SP.levers), CR = A(CP.rows);
    if (SS.length || CR.length) {
      hd('Хурд ба зардал');
      const dc = (v) => String(Math.round(n(v) * 10) / 10).replace('.', ','), us = (v) => '$' + Math.round(n(v)), ml = (v) => '≈' + dc(n(v) / 1e6) + ' сая₮';
      const sub = (s) => { const x = s.split ? 'Хятад дотор ' + dc(s.split.cn) + ', Эрээнээс УБ ' + dc(s.split.ub) : s.left && n(s.left.units) ? 'Агуулахад ' + n(s.left.units) + 'ш (' + ml(s.left.mnt) + ')' + (s.left.fast && n(s.left.fast.cover) ? '; эргэлттэй ' + n(s.left.fast.units) + 'ш нь ' + n(s.left.fast.cover) + ' хоногт дуусна' : n(s.left.cover) ? ' = ' + n(s.left.cover) + ' хоногийн борлуулалт' : '') : s.unpaid && n(s.unpaid.n) ? n(s.unpaid.n) + ' хүргэлтийн мөнгө дунджаар ' + dc(s.unpaid.age) + ' хоног хүлээж байна' : ''; return x ? '<small>' + esc(x) + '</small>' : ''; };
      const SL = (SS.find((s) => s.k === 'stock') || {}).slow || {};
      const cut = (k) => { const x = LV.find((l) => l.k === k); return x ? Math.max(0, n(x.save)) : 0; };
      const tot = (loop, c) => SS.filter((s) => s.loop === loop).reduce((x, s) => x + n(s.days) - (c ? cut(s.k) : 0), 0);
      const C0 = tot('cash'), C1 = tot('cash', 1), N0 = tot('new'), N1 = tot('new', 1), pc = (x) => (C0 ? (100 * x / C0).toFixed(1) : 0) + '%';
      let at = 0;
      o('<div class="mwg">');
      if (C0) o('<section class="mwc"><div class="mwh"><b>Мөнгөний эргэлт<small>Хятадад төлсөн мөнгө дансанд буцаж орох хугацаа</small></b><span class="chp">жилд ' + Math.round(365 / C0) + ' удаа</span></div>'
        + '<div class="mwn">' + dc(C0) + ' хоног<small>' + (C1 < C0 ? 'Боломжит ' + dc(C1) + ' хоног, жилд ' + Math.round(365 / C1) + ' удаа' + (() => { const g = LV.find((x) => x.k === 'cargo' && x.proven === false && n(x.save)); return g ? '. Хасах ' + dc(C0 - C1) + ' хоногийн ' + dc(g.save) + ' нь каргоны туршаагүй амлалт' : ''; })() : '') + '</small></div>'
        + '<div class="spg">' + SS.filter((s) => s.loop === 'cash').map((s) => { const L = n(s.days), c = cut(s.k), l = at; at += L;
          return '<div class="spr"><span>' + esc(s.label) + sub(s) + '</span><b>' + dc(L) + (c ? ' <small>→ ' + dc(L - c) + '</small>' : '') + '</b><div class="spt"><i style="left:' + pc(l) + ';width:' + pc(L - c) + '"></i>' + (c ? '<i class="s" style="left:' + pc(l + L - c) + ';width:' + pc(c) + '"></i>' : '') + '</div></div>'; }).join('') + '</div>'
        + '<div class="spq"><span><i></i>үлдэх хугацаа</span><span><i class="s"></i>хасаж болох</span></div>'
        + (N0 ? '<div class="spn">Шинэ бараа олсноос захиалга өгөх хүртэл <b>' + dc(N0) + ' хоног</b>' + (N1 < N0 ? ', боломжит ' + dc(N1) : '') + '</div>' : '')
        + (A(SP.on_way).length ? '<div class="spn">Замд яваа: ' + A(SP.on_way).map((x) => esc(String(x.name || '').split(' · ')[0]) + ' <b>' + n(x.days) + ' хоног</b>' + (has(x.ereen_days) ? ' (Эрээнд ' + n(x.ereen_days) + ')' : '')).join(', ') + '</div>' : '')
        + (A(SL.items).length ? '<div class="spn">Удаан эргэж буй: ' + A(SL.items).slice(0, 4).map((x) => esc(x.name) + ' <b>' + n(x.units) + 'ш</b>' + (has(x.days) ? ' (' + n(x.days) + ' хоног)' : ' (зарагдаагүй)')).join(', ') + ' · ' + ml(SL.mnt) + '</div>' : '')
        + (LV.length ? '<details class="in spk" data-keep="spd"><summary>Хурдасгах ' + LV.length + ' алхам</summary><ul class="spu">' + LV.slice().sort((x, y) => n(y.save) - n(x.save)).map((x) => '<li><b>−' + dc(x.save) + ' хоног</b><span>' + esc(x.what) + '<small>' + esc(x.state || '') + (x.who ? ' · ' + esc(x.who) : '') + '</small></span></li>').join('') + '</ul>' + (SP.note ? '<p class="spm">' + esc(SP.note) + '.</p>' : '') + '</details>' : '') + '</section>');
      if (CR.length) {
        const chg = CR.filter((r) => n(r.now) !== n(r.next)).sort((x, y) => String(x.on).localeCompare(String(y.on))), same = CR.filter((r) => n(r.now) === n(r.next));
        const now = n(CP.now_usd), set = n(CP.set_usd), last = chg.length ? chg[chg.length - 1].on : '';
        const mk = new Date(Date.now() + 288e5).toISOString().slice(0, 7), pm = A(CP.months).filter((x) => String(x.m) < mk).pop();
        o('<section class="mwc"><div class="mwh"><b>Сарын багцууд<small>Нэг хүргэсэн захиалгад ' + mnt(CP.per_order_now) + (set < now ? ' → ' + mnt(CP.per_order_set) : '') + '</small></b>' + (set < now ? '<span class="chp g">−' + Math.round(100 * (1 - set / now)) + '%</span>' : '') + '</div>'
          + '<div class="mwn">' + us(now) + (set < now ? ' → ' + us(set) + '<small>' + esc(md(last)) + ' гэхэд сард ≈' + mnt(Math.round(n(CP.save_mnt) / 1000) * 1000) + ' хэмнэнэ' + (pm ? ' · ' + Number(String(pm.m).slice(5)) + '-р сард бодитоор ' + us(pm.usd) : '') + '</small>' : '') + '</div>'
          + '<div class="mwb" role="img" aria-label="' + esc('Үлдэх ' + us(set) + ', хасагдах ' + us(now - set)) + '"><i class="g" style="flex:' + set + '"></i>' + (now > set ? '<i class="s" style="flex:' + (now - set) + '"></i>' : '') + '</div>'
          + '<div class="mwl">' + chg.map((r) => '<div class="s"><i></i><span>' + (r.state === 'done' ? '✓ ' : '') + esc(r.vendor) + '<small>' + esc(md(r.on)) + (r.note ? ' · ' + esc(String(r.note).split('. ')[0]) : '') + '</small></span><b>' + us(r.now) + ' → ' + us(r.next) + '</b></div>').join('')
          + (same.length ? '<div class="g"><i></i><span>Хэвээр<small>' + same.map((r) => esc(String(r.vendor).replace(/ \(.*\)$/, '')) + ' ' + us(r.now)).join(', ') + '</small></span><b>' + us(same.reduce((x, r) => x + n(r.now), 0)) + '</b></div>' : '') + '</div></section>');
      }
      o('</div>');
    }

    // тест явц
    if (PL.length || T.length) hd('Тест явц');
    const STEPS = ['Батлагдсан', 'Бүртгэсэн', 'Таны reel', 'Зар 09:00', '24ц: эхний багц', '72ц: үлдсэн тоо', 'Нөөц хуудас'];
    PL.forEach((t) => {
      const miss = A(t.missing);
      const at = miss.includes('product') || miss.includes('money') ? 1 : miss.includes('creatives') ? 2 : 3;
      const vp = t.video_pack || {}, V = A(vp.videos);
      const reelAsk = AS.find((a) => a.kind === 'reel' && String(a.ref) === String(t.test_id));
      o('<div class="tp"><div class="tph"><b>№' + esc(t.test_id) + ' · ' + esc(t.name || t.slug || '') + '</b><small>' + (has(t.sell) ? mnt(t.sell) : '') + (has(t.profit) ? ' · ашиг/ш ' + mnt(t.profit) : '') + ' · тест $10 · 24ц · эхлэх ' + esc(ub(t.start_next)) + '</small></div>');
      o('<div class="tstep">' + STEPS.map((s, i) => '<div class="' + (i < at ? 'dn' : i === at ? (at === 2 ? 'me' : 'cl') : '') + '"><i></i>' + esc(s) + (i === 0 && t.selected_at ? '<br> ' + esc(ub(t.selected_at).slice(0, 5)) : '') + '</div>').join('') + '</div>');
      o('<div class="rk"><b style="color:' + (t.who === 'owner' ? 'var(--warn)' : 'var(--good)') + '">' + (t.who === 'owner' ? 'ТАНЫ АЛХАМ' : 'CLAUDE') + '</b> · ' + esc(t.next || '') + '</div>');
      if (A(vp.reels).length) o(packBox(vp, 't' + t.test_id, V));   /* RX */
      else if (vp.angle || vp.ad_text || V.length) {
        o('<div class="mat"><div>' + (vp.angle ? '<div class="lb">Эхний 3 секунд (hook)</div>' + esc(cap(vp.angle.replace(/^Эхний 3 сек:\s*/, ''))) : '')
          + (vp.ad_text ? '<div class="lb" style="margin-top:9px">Зарын текст</div>' + esc(vp.ad_text) : '') + '</div>'
          + '<div><div class="lb">Жишээ бичлэг (гадаад)</div>' + (V.length ? V.slice(0, 5).map((v) => '<div class="vl">' + (url(v.url) ? '<a href="' + esc(url(v.url)) + '" target="_blank" rel="noopener">' + esc(String(v.what || short(v.url)).split(/[;—]/)[0].slice(0, 70)) + '</a>' : esc(v.what || '')) + '<b>' + (has(v.likes) ? kfmt(v.likes) + ' ♥' : '') + '</b></div>').join('') : '<div class="rk">Бичлэг алга.</div>') + '</div></div>');
      }
      if (reelAsk && t.who === 'owner') o('<div class="pi" data-ask="' + esc(reelAsk.id) + '"><input placeholder="Reel-ийн линк (заавал биш — Claude өөрөө олно)" maxlength="300"><button class="b1 ok" data-ap="1" data-ans="Нийтэлсэн">Нийтэлсэн</button><span class="msg"></span></div>');
      o('</div>');
    });
    if (T.length) {
      const vc = (v) => ({ win: 'var(--good)', early_win: 'var(--good)', not_win: 'var(--crit)', invalid: 'var(--crit)', fix: 'var(--crit)', extend: 'var(--warn)', quiet: 'var(--mut)', on_track: 'var(--gold)' })[v] || 'var(--ink2)';
      o('<div class="tp"><div class="tph"><b>Явж буй тест</b></div>' + T.map((t) => '<div class="ln"><b style="color:' + vc(t.verdict) + '">' + esc(t.line || t.slug || '') + '</b>'
        + (t.next ? '<br><small>Дараагийн алхам: ' + esc(t.next) + '</small>' : '')
        + (Array.isArray(t.warnings) && t.warnings.length ? '<br><small>⚠ ' + esc(t.warnings.join(' · ')) + '</small>' : '') + '</div>').join('')
        + '<div class="rk" style="margin-top:6px">Дүрэм: 24 цагт ≥3 хаягтай захиалга, ашиг нь зарын мөнгөнөөс ≥3 дахин бол эхний багц (≤1 сая₮). 72 цагт ≥3,5 дахин бол үлдсэн тоо. Хүрэхгүй бол систем хаана, мессеж явахгүй.</div></div>');
    }

    // 3 · шинэ бараа · бүрэн мэдээлэлтэй карт
    hd('Дараагийн тест');
    /* WP3 (KB1, CM1): хайгчийн явц — давталт ба ангиллын газрын зураг, win_repeat() */
    const RP = d.repeat || {}, MC = RP.cats || {};
    if (has(MC.all)) o('<div class="rk" style="margin:-3px 0 11px">Хайгч АНУ-ын ' + n(MC.all) + ' ангиллаас ' + n(MC.done) + '-ыг уншиж дууссан, үзсэн барааг дахин үзэхгүй. <a style="color:var(--f3)" href="/board/?view=mine' + (themeQ ? '&amp;theme=' + themeQ : '') + '">Хайлтын явц</a></div>');
    if (!next2.length) o('<div class="em">Дараагийн тестэд сонгосон бараа алга. Claude өдөрт 4 удаа хайгч, судлаачийн олсныг шүүж энд гаргана.</div>');
    const cardW = (w) => {
      const rz = String(w.risks || '').match(/^\[НӨӨЦӨД [\d/]+\] ([\s\S]*?) · /), pr = (w.first_po || {}).pred || {};   /* WP1: нөөцөд орсон шалтгаан; шүүгчийн таамаг */
      const z = w.dossier || {}, m = z.money || {}, dm = z.demand || {}, u = z.und || {}, pk = z.pack || {};
      const pro = w.verdict === 'win_pro', cand = w.verdict === 'candidate'; /* WL1 */
      const ev = Array.isArray(w.evidence) ? w.evidence : [];
      const im = img(z.img);
      o('<section class="wc pc2 ' + (pro ? 'pro' : '') + '" data-id="' + esc(w.id) + '"><div class="top">' + (im ? '<img src="' + esc(im) + '" alt="" referrerpolicy="no-referrer">' : '<div class="noimg">зураг алга</div>') + '<div>');
      o('<div class="ttl">' + esc(String(w.product || '').replace(/\s*\([^)]*\)\s*$/, '')) + '<small>' + esc(((String(w.product || '').match(/\(([^)]*)\)\s*$/) || [])[1]) || '') + (z.cat ? ' · ' + esc(z.cat) : '') + ' · ' + esc(ub(w.made_at)) + '</small></div>');
      o('<span class="wpill ' + (pro ? 'g' : 'wb') + '">' + (pro ? 'WIN PRO · тест хийгээгүй' : cand ? 'Тест хийгээгүй · ялсан бараа биш' : 'АЖИГЛАЛТ') + (pro && has(w.confidence) ? ' · таны батлалт ' + w.confidence + '%' : '') + '</span>'
        + (dm.first_mover ? '<span class="wpill g">Монголд анхдагч · 0 зарагч</span>' : has(dm.mn_found) ? '<span class="wpill n">Монголд зарагч ' + n(dm.mn_found) + '</span>' : '')
        + (has(dm.signals_n) ? '<span class="wpill ' + (n(dm.signals_n) >= 2 ? 'g' : 'wb') + '">Эрэлтийн дохио ' + n(dm.signals_n) + '/3</span>' : '')
        + (has(pr.base45) || has(dm.market_45d) ? '<span class="wpill ' + (n(has(pr.base45) ? pr.base45 : dm.market_45d) >= n(dm.cap_min || 100) ? 'g' : 'wb') + '">Зах зээл ~' + n(has(pr.base45) ? pr.base45 : dm.market_45d) + ' ш/45 хоног</span>' : ''));
      o('</div><div class="rec"><b>Claude-ийн санал: ' + (pro ? 'батлах.' : cand ? (rsv(w) ? 'нөөцөд, ' + md(w.recheck_on) + '-нд дахин жишнэ.' : 'дараагийн тест' + (has(pr.p_win) ? ', ялах магадлал ' + Math.round(100 * n(pr.p_win)) + '%' : '') + '. Бичлэг бэлэн болмогц зарыг Claude асаана.') : 'одоо батлахгүй.') + '</b> ' + esc(rz ? rz[1] + '.' : w.why_mn || '') + '</div></div>');
      const sell = has(m.sell) ? m.sell : w.price_mnt, landed = has(m.landed) ? m.landed : w.cost_mnt;
      const tile = (l, v, s, c) => '<div class="tl2"><i>' + l + '</i><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b><small>' + s + '</small></div>';
      o('<div class="tiles">'
        + tile('Зарах үнэ', mnt(sell), m.price_by === 'owner' ? 'та баталсан' + (m.price_at ? ' ' + esc(ub(m.price_at).slice(0, 5)) : '') : 'санал')
        + tile('Буух өртөг', mnt(landed), (has(m.cny) ? '¥' + m.cny : '') + (has(m.ship_cny) ? ' + ¥' + m.ship_cny : '') + (has(m.weight_g) ? ' · ' + (n(m.weight_g) / 1000) + ' кг' : ''))
        + tile('Ашиг / ширхэг', mnt(m.profit), 'хүргэлт хассан', 'var(--good)')
        + tile('Зарын дээд зардал', has(m.cpa_max) ? '≈' + mnt(m.cpa_max) : '—', 'нэг захиалгад')
        + tile('Тест', mnt(m.test_mnt), '$10 · 24ц · ≥3 захиалга') + '</div>');
      if (z.wf) {   /* WF1 (12-14): эзэн үнийг өсгөж болно; систем доод үнэ ба үнэ цэнийн таазаар шаардлага тавина */
        const fl = n(m.min_sell), ce = n(m.ceiling), ld = n(m.landed), PH = A(z.price_hist), lastp = PH.length ? PH[PH.length - 1] : null;
        o('<div class="pe" data-vid="' + esc(w.id) + '" data-floor="' + fl + '" data-ceil="' + ce + '" data-land="' + ld + '">'
          + '<div class="lb">Зарах үнэ — та өсгөж болно</div>'
          + '<div class="per"><input class="pin" type="number" inputmode="numeric" step="1000" min="' + fl + '" value="' + n(sell) + '"><span class="pp"></span></div>'
          + '<div class="rk">Доод үнэ <b>' + mnt(fl) + '</b> (40,000₮ ашигтай). Хүмүүс <b>' + mnt(ce) + '</b> хүртэл төлнө гэж тооцсон.</div>' + (m.ceiling_basis ? '<details class="in" data-keep="cb' + esc(w.id) + '"><summary>Дээд үнийг юугаар тогтоосон</summary><div style="margin-top:5px;line-height:1.5">' + esc(m.ceiling_basis).replace(/https?:\/\/[^\s),;<]+/g, (x) => '<a style="color:var(--f3)" href="' + x + '" target="_blank" rel="noopener">эх сурвалж ↗</a>') + '</div></details>' : '')
          + '<div class="pw"></div>'
          + '<input class="prs" placeholder="Таазаас дээш бол яагаад энэ үнэ вэ (заавал, ≥10 тэмдэгт)" maxlength="300">'
          + '<div class="pa"><button class="bt ok pbt">Үнэ хадгалах</button><span class="msg">' + (lastp ? 'Сүүлд ' + esc(ub(lastp.at)) + ' · ' + mnt(lastp.price) + (lastp.why ? ' · ' + esc(lastp.why) : '') : 'Одоо систем тогтоосон доод үнэ') + '</span></div></div>');
      }
      // эрэлт · бараа юу вэ · эрсдэл
      const nums = z.wf ? [['TikTok · үзэлт', dm.views], ['TikTok Shop · 7 хоногт зарагдсан', dm.sold_7d], ['Ижил бараа тавьсан креатор', dm.creators], ['Монголд зарагч · ' + n(dm.mn_queries) + ' хайлт', dm.mn_found]]
        : [['Гадаад (TikTok) · 30 хоног', dm.abroad_30d], ['1688 (Хятад) · нийт', dm.cn_sales], ['Монголд зарагч · ' + n(dm.mn_queries) + ' хайлт', dm.mn_found]];
      const toNum = (v) => { const s = String(v === null || v === undefined ? '' : v).trim(); const k = /k$/i.test(s); const x = parseFloat(s); return isNaN(x) ? null : x * (k ? 1000 : 1); };
      const mx = Math.max(1, ...nums.map((x) => toNum(x[1]) || 0));
      o('<div class="g3"><div class="pn"><div class="lb">Эрэлт</div>' + nums.map((x) => { const v = toNum(x[1]); return '<div class="br"><div><span>' + esc(x[0]) + '</span><b>' + (v === null ? '—' : esc(kfmt(v)) + (/зарагдсан|нийт/.test(x[0]) ? ' ш' : '')) + '</b></div><u><s style="width:' + (v === null ? 0 : Math.round(100 * v / mx)) + '%"></s></u></div>'; }).join('')
        + '<div class="nt">' + (dm.listed ? 'Гарсан: ' + esc(dm.listed.replace('months ago', 'сарын өмнө').replace('days ago', 'хоногийн өмнө')) : '') + (dm.price_usd ? ' · $' + esc(dm.price_usd) : '') + '</div>'
        + A(dm.mn_proofs).map((p) => '<div class="mn">' + (img(p.img) ? '<img src="' + esc(img(p.img)) + '" alt="" referrerpolicy="no-referrer">' : '<div class="wph">зураг</div>') + '<div><b>' + esc(p.page || '') + '</b>' + (p.verdict === 'diff' ? ' — <b>өөр бараа</b>' : p.verdict === 'same' ? ' — <b style="color:var(--crit)">ижил бараа</b>' : '') + (has(p.price) ? ' · ' + mnt(p.price) : '') + (url(p.url) ? ' · <a href="' + esc(url(p.url)) + '" target="_blank" rel="noopener">пост ↗</a>' : '') + '</div></div>').join('') + '</div>');
      o('<div class="pn"><div class="lb">Бараа юу вэ</div><div class="kv2">' + [['Юу', u.what], ['Яаж', u.how], ['Хэн авах', w.buyer || u.who], ['Хэзээ', u.when], ['Орлох', u.replaces]].filter((x) => x[1]).map((x) => '<i>' + x[0] + '</i><span>' + esc(x[1]) + '</span>').join('') + '</div></div>');
      /* WP4 (12/29): урт догол мөр биш — эхний 3 эрсдэл нэг нэг мөрөөр, үлдсэн нь хураалттай */
      const rl = A(w.risks_l).length ? A(w.risks_l) : w.risks ? [rz ? String(w.risks).slice(rz[0].length) : w.risks] : [], more = rl.concat(A(z.unknown).slice(0, 4), u.doubts ? [u.doubts] : []);
      const brief = (s) => { s = String(s || '').trim(); const m = s.slice(28).search(/ \(|: |; | — |\. /), t = m >= 0 && m + 28 <= 130 ? s.slice(0, m + 28) : s.length <= 130 ? s : s.slice(0, 130).replace(/\s+\S*$/, '') + '…'; return t.replace(/[\s,;:.(·—-]+$/, ''); };
      o('<div class="pn"><div class="lb">Гол эрсдэл</div>' + (rl.length ? '<ul>' + rl.slice(0, 3).map((r) => '<li>' + esc(brief(r)) + '</li>').join('') + '</ul>' : '<div class="nt">Тэмдэглэсэн эрсдэл алга.</div>')
        + (more.length ? '<details class="in" data-keep="rk' + esc(w.id) + '"><summary>Бүтэн жагсаалт, ' + more.length + '</summary><ul style="margin-top:6px">' + more.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul></details>' : '') + '</div></div>');
      if (w.pack && w.pack.blocked) o('<div class="pks" style="margin-top:9px">Бичлэгийн багц гацсан: ' + esc(String(w.pack.blocked).slice(0, 160)) + '</div>');   /* RX8 */
      if (w.pack && w.pack.ok && w.pack.pack) o(packBox(w.pack.pack, w.id, pk.videos, w.pack.checked || null));   /* RX: wf_pack */
      else if (pk.angle || A(pk.videos).length) {
        o('<div class="mat"><div>' + (pk.angle ? '<div class="lb">Бичлэгийн санаа (эхний 3 сек)</div>' + esc(cap(pk.angle.replace(/^Эхний 3 сек:\s*/, ''))) : '') + (pk.ad_text ? '<div class="lb" style="margin-top:9px">Зарын текст</div>' + esc(pk.ad_text) : '') + '</div>'
          + '<div><div class="lb">Олдсон бичлэг</div>' + A(pk.videos).slice(0, 4).map((v) => '<div class="vl">' + (url(v.url) ? '<a href="' + esc(url(v.url)) + '" target="_blank" rel="noopener">' + esc(String(v.what || vname(v)).split(/[;—(]/)[0].slice(0, 70)) + '</a>' : esc(v.what || '')) + '<b>' + (has(v.likes) ? kfmt(v.likes) + ' ♥' : has(v.views) ? kfmt(v.views) + ' үзэлт' : '') + '</b></div>').join('') + '</div></div>');
      }
      if (z.wf) {
        const pa = z.path || {}, ds = dm.desire || {};
        o('<details class="wfp" data-keep="wf' + esc(w.id) + '"><summary>Хэрхэн шалгагдсан</summary>'
          + '<div class="kv2" style="margin-top:10px;font-size:13px;line-height:1.5"><i>Олсон</i><span>Хайгч · ' + esc(({ fyp: 'TikTok For You', tag: 'TikTok хэштэг', echotik: 'EchoTik жагсаалт', search: 'TikTok хайлт', owner: 'та', fastmoss: 'FastMoss', tiktok: 'TikTok + Wildberries' })[pa.src] || pa.src || '') + ' · ' + esc(ub(pa.found)) + (dm.listed ? ' · бичлэг ' + esc(dm.listed) : '') + '</span>'
          + '<i>Монгол</i><span>' + (has(dm.mn_found) ? n(dm.mn_found) + ' зарагч' : '—') + ' · Ad Library: ' + esc(({ checked: 'шалгасан', down: 'унтарсан — FB хайлтаар', unknown: '—' })[dm.mn_adlib] || dm.mn_adlib || '—') + ' · FB хайлт ' + n(dm.mn_queries) + (dm.mn_why ? '<br><small>' + esc(dm.mn_why) + '</small>' : '') + '</span>'
          + '<i>Хүсэл</i><span>' + (has(ds.score) ? '<b>' + n(ds.score) + '/10</b> ' : '—') + (ds.why ? esc(ds.why) : '') + '</span>'
          + '<i>Эрэлт</i><span>' + (has(dm.signals_n) ? '<b>' + n(dm.signals_n) + '/3</b> дохио' : '—') + ' <small>(үзэлт ≥100K · 7 хоногт ≥100 зарагдсан · ≥3 креатор; ≥2 хэрэгтэй)</small></span>'
          + '<i>Зах зээл</i><span>' + (has(dm.market_45d) ? '<b>~' + n(dm.market_45d) + ' ш / 45 хоног</b> (судлаачийн таамаг, зорилт ' + n(dm.cap_min || 100) + ')' : '—') + (dm.market_basis ? '<br><small>' + esc(dm.market_basis) + '</small>' : '') + '</span>'
          + (dm.score ? '<i>Win шалгуур</i><span>' + [['pain','асуудал'],['pride','бахархал'],['use','хэрэглээ'],['special','шинэлэг'],['look','үнэтэй харагдах']].map((k) => { const v = (dm.score[k[0]] || {}); return has(v.v) ? '<b title="' + esc(v.why || '') + '">' + k[1] + ' ' + n(v.v) + '</b>' : ''; }).filter(Boolean).join(' · ') + '</span>' : '')
          + (A(dm.real_videos).length ? '<i>Бодит бичлэг</i><span>' + A(dm.real_videos).slice(0, 3).map((v) => url(v.url) ? '<a href="' + esc(url(v.url)) + '" target="_blank" rel="noopener">' + esc(v.creator || 'бичлэг') + ' ↗</a>' : '').join(' · ') + '</span>' : '')
          + '<i>Улирал</i><span>' + (A(dm.season_tags).length ? esc([...new Set(A(dm.season_tags).map(sname))].join(', ')) + ' · ' : '') + (dm.season_now_ok === true ? '<b style="color:var(--good)">одоо зарах цаг</b>' : dm.season_now_ok === false ? '<b style="color:var(--warn)">одоо биш</b>' : '—') + (dm.season_note ? '<br><small>' + esc(dm.season_note) + '</small>' : '') + '</span></div></details>');
      }
      const links = [[m.offer, '1688 нийлүүлэгч'], [z.video_url || z.src_url || w.src_url, z.wf ? 'TikTok бичлэг' : 'EchoTik / эх үүсвэр'], [z.product_url, 'TikTok Shop / EchoTik']].concat(ev.map((e) => [e.url, String(e.what || '').split(/[(—;]/)[0].slice(0, 40)]));
      const seen = {};
      o('<div class="wlinks">' + links.filter((x) => url(x[0]) && !seen[x[0]] && (seen[x[0]] = 1)).map((x) => '<a href="' + esc(url(x[0])) + '" target="_blank" rel="noopener">' + esc(x[1] || short(x[0])) + ' ↗</a>').join('') + (has(z.ev_n) ? '<span>нотолгоо ' + n(z.ev_n) + '</span>' : '') + '</div>');
      o('<div class="flow"><em>Батлавал:</em><span>тест үүснэ</span>→<span>бичлэгийн материал энд</span>→<span>та reel</span>→<span>09:00 зар</span>→<span>24ц: эхний багц (та төлнө)</span>→<span>72ц: үлдсэн тоо</span>→<span>Нөөц хуудас</span></div>');
      o('<div class="dec"><input placeholder="Шалтгаан (хасах бол заавал — систем үүнээс сурна)" maxlength="300"><button class="bt ok" data-d="approve">Батлах · тест</button><button class="bt no" data-d="reject">Хасах</button><span class="msg">' + (pro ? '' : rsv(w) ? 'Дарахгүй бол нөөцөд үлдэнэ' : 'Дарах шаардлагагүй. Хэрэггүй гэж үзвэл шалтгаанаа бичээд «Хасах»') + '</span></div></section>');
    };
    next2.forEach(cardW);
    if (resv.length) { o('<details class="mwk" data-keep="resv"><summary>Нөөцөд ' + resv.length + ' бараа, одоо хийх зүйл алга: ' + resv.map((w) => esc(shortN(w))).join(', ') + '</summary><div style="display:flex;flex-direction:column;gap:16px;margin-top:12px">'); resv.forEach(cardW); o('</div></details>'); }

    // таамаг · захиалга · бодит (W25, 12/23) — win_track(): таамаг зар эхлэхэд түгжигдэнэ, бодитыг 45 нөөцтэй өдрөөр хэмжинэ
    const TK = A((d.track || {}).rows), G = (d.track || {}).gate || {};
    if (TK.length) {
      const c1 = (v) => (has(v) ? String(n(v)).replace('.', ',') : '—'), sy = (v) => (has(v) ? (Math.round(n(v) / 1e5) / 10).toFixed(1).replace('.', ',') + ' сая₮' : '');
      const st = { win: ['g', 'WIN'], selling: ['i', 'Зарагдаж байна'], transit: ['i', 'Замд яваа'], testing: ['y', 'Тестэд'], decide: ['y', 'Дүн хүлээнэ'], loss: ['r', 'LOSS'], not_win: ['r', 'WIN биш'] };
      const nOf = n(G.of) || 8, nR = n(G.right), nW = n(G.wrong), nO = Math.max(0, n(G.started) - nR - nW);
      hd('Таамаг · захиалга · бодит');
      const fin = (r) => r.state === 'win' || r.state === 'loss' || r.state === 'not_win', cur = TK.filter((r) => !fin(r)), old = TK.filter(fin);
      const TK_ROWS = cur.map(tkRow).join('') + (old.length ? '<details class="in pzd"' + (cur.length ? '' : ' open') + '><summary>Дүн нь гарсан ' + old.length + ' тест</summary>' + old.map(tkRow).join('') + '</details>' : '') + '</div>';
      o('<div class="tkb"><div class="tkg"><p><b>' + (n(G.practice) + nOf) + ' тестийн зам: ' + (n(G.practice) ? n(G.practice) + ' дасгал дууссан, дараагийн ' : '') + nOf + ' нь шалгалт. Эхэлсэн ' + n(G.started) + ', зөв ' + nR + ', буруу ' + nW + '</b><small>WIN = 45 нөөцтэй өдөрт ≥80ш эсвэл зар хассан ≥3 сая₮ ашиг. ≥7 зөв бол тестгүй захиална, ≥5 буруу бол эхний багцыг ч 72 цагт шийднэ.</small></p><div class="tkd">'
        + Array.from({ length: nOf }, (_, i) => (i < nR ? '<i class="g">✓</i>' : i < nR + nW ? '<i class="r">✕</i>' : i < nR + nW + nO ? '<i class="y">•</i>' : '<i>' + (i + 1) + '</i>')).join('') + '</div></div>'
        + '<div class="tkr hd6"><div>Бараа</div><div>Таамаг, 45 өдөр</div><div>72 цагийн тест</div><div>Захиалсан</div><div>Бодит, 45 өдөр</div><div class="tks">Төлөв</div></div>'
        + TK_ROWS);
      function tkRow(r) {
          const s = st[r.state] || ['', r.state || '—'], pr = r.pred || {}, h2 = r.h24 || {}, h7 = r.h72 || {}, a = r.actual || {}, l1 = r.lot1 || {};
          const sold = n(a.days) > 0 || n(a.units45) > 0;
          return '<div class="tkr' + (r.state === 'loss' || r.state === 'not_win' ? ' off' : '') + '"><div class="tkn"><b>' + esc(String(r.name || r.slug || '').replace(/\s*\([^)]*\)\s*$/, '')) + '</b><small>' + esc(md(r.launched)) + ' · ' + (r.src === 'систем' ? 'системийн олсон' + (r.counts ? ' · шалгалт №' + n(r.gate_n) : ' · сургуулилт') : 'таны сонголт') + '</small></div>'
            + '<div><u>Таамаг, 45 өдөр</u><b>' + (has(pr.units45) ? '≈' + n(pr.units45) + 'ш' : '—') + '</b><small>' + (has(pr.p_win) ? 'WIN ' + Math.round(n(pr.p_win) * (n(pr.p_win) <= 1 ? 100 : 1)) + '%' : has(pr.units45) ? 'системийн таамаг' : 'таамаггүй') + '</small></div>'
            + '<div><u>72 цагийн тест</u><b>' + n(h7.orders) + ' захиалга · ' + c1(h7.ratio) + ' дахин</b><small>' + (h7.done ? '24 цагт ' + n(h2.orders) + ' · ' + c1(h2.ratio) : 'явж байна') + '</small></div>'
            + '<div><u>Захиалсан</u><b>' + (n(r.ordered) ? n(r.ordered) + 'ш' : '—') + '</b><small>' + (n(r.ordered) ? (r.last_recv ? 'ирсэн ' + esc(md(r.last_recv)) : 'замд яваа') : has(l1.qty) ? 'санал ' + n(l1.qty) + 'ш' : '') + '</small></div>'
            + '<div><u>Бодит, 45 өдөр</u><b>' + (sold ? n(a.units45) + 'ш' + (has(a.profit45) ? ' · ' + sy(a.profit45) : '') : '—') + '</b><small>' + (sold ? n(a.days) + '/45 нөөцтэй өдөр' : '') + '</small></div>'
            + '<div class="tks"><span class="chp ' + s[0] + '">' + esc(s[1]) + '</span></div></div>';
      }
    }

    // түүх (хураасан)
    hd('Түүх');
    o('<details><summary>Claude-ийн хассан ' + A(d.rejected_by_claude).length + ' — яагаад</summary>' + (A(d.rejected_by_claude).length ? A(d.rejected_by_claude).map((w) => '<div class="ln"><b>' + esc(w.product) + '</b> <small>' + esc(ub(w.at)) + '</small><br><small>' + esc(w.risks || '') + '</small></div>').join('') : '<div class="rk">Одоохондоо алга.</div>') + '</details>');
    o('<details><summary>Таны сүүлийн шийдвэрүүд (' + D.length + ')</summary>' + (D.length ? D.map((w) => '<div class="ln">' + (w.owner_decision === 'approve' ? '✓ ' : '✕ ') + '<b>' + esc(w.product) + '</b> <small>' + esc(ub(w.owner_at)) + (w.owner_reason ? ' · ' + esc(w.owner_reason) : '') + (w.test_note ? ' · ' + esc(w.test_note) : '') + '</small></div>').join('') : '<div class="rk">Одоохондоо алга.</div>') + '</details>');
  } else {
    // САЙЖРУУЛАЛТ
    /* WP4 (12/29): «Засварууд» = таны хэлээр нэг мөр (win_improve.plain); батлагдсан эсэхийг шалгах өдрөөр нь харуулна */
    const okI = (x) => /^\s*баталсан/i.test(x.result || ''), badI = (x) => x.status === 'rejected' || /^\s*(ялгарсангүй|батлагдаагүй|буцаасан)/i.test(x.result || ''), nOk = I.filter(okI).length, nW = I.filter((x) => !okI(x) && !badI(x) && x.review_on).length;
    o('<div class="vd"><b>Сүүлийн 2 долоо хоногийн ' + I.length + ' засвар:</b> ' + nOk + ' нь үр дүнгээрээ батлагдсан, ' + nW + ' нь шалгах өдрөө хүлээж байна.</div>');
    /* RX (12/24): бараа олох сувгууд — d.lane = tw_lane(): суваг бүр шүүлтүүрээр хэдэн хувь давсан; FastMoss-ыг орлох шалгуур */
    const LN = d.lane || {}, LL = A(LN.lanes), EX = LN.exit || {};
    if (LL.length) {
      const nm = { fastmoss: 'FastMoss', echotik: 'EchoTik', tiktok: 'TikTok + Wildberries', pilot: 'Туршилт (гараар)' }, dp = (v) => (has(v) ? String(Math.round(n(v))) + '%' : '—');
      const chk = (ok, t) => '<span class="chp' + (ok ? ' g' : '') + '">' + (ok ? '✓ ' : '') + esc(t) + '</span>';
      o('<div class="cd"><h3>Бараа олох сувгууд</h3><table class="cht"><thead><tr><th>Суваг</th><th>Олсон</th><th>Монголд<br>давсан</th><th>Гүн<br>үзсэн</th><th>Шүүгчид<br>хүрсэн</th><th>Хувь</th></tr></thead><tbody>'
        + LL.slice().sort((x, y) => n(y.ready_pct) - n(x.ready_pct)).map((l) => '<tr><td><b>' + esc(nm[l.lane] || l.lane) + '</b></td><td>' + n(l.found) + '</td><td>' + n(l.mn_ok) + '</td><td>' + n(l.deep_done) + '</td><td>' + n(l.ready) + '</td><td><b>' + dp(l.ready_pct) + '</b></td></tr>').join('') + '</tbody></table>'
        + (EX.decide_on ? '<div class="rk" style="margin-top:10px">TikTok + Wildberries нь FastMoss-ыг орлох шалгуур, ' + esc(String(EX.decide_on).slice(5).replace('-', '/')) + '-нд шийднэ:</div><div class="chx">'
          + chk(n(EX.deep_done) >= n(EX.need_deep), 'Гүн үзсэн ' + n(EX.deep_done) + ' / ' + n(EX.need_deep)) + chk(n(EX.ready) >= n(EX.need_ready), 'Давсан ' + n(EX.ready) + ' / ' + n(EX.need_ready))
          + chk(n(EX.ready) > 0 && n(EX.ready_pct) >= n(EX.fm_ready_pct), 'Хувь ' + dp(EX.ready_pct) + ', FastMoss ' + dp(EX.fm_ready_pct)) + chk(n(EX.runs) > 0 && n(EX.runs_ok) >= 0.8 * n(EX.runs), 'Бүрэн ажиллагаа ' + n(EX.runs_ok) + ' / ' + n(EX.runs)) + '</div>' : '') + '</div>');
    }
    const imd = (s) => String(s || '').slice(5, 10).replace('-', '/');
    o('<div class="g2"><div class="cd"><h3>Засварууд</h3>' + (I.length ? I.map((x) => '<div class="ln imp"><span>' + esc(x.line) + ' <small>' + esc(ub(x.at).slice(0, 5)) + '</small></span>' + (okI(x) ? '<span class="chp g">Батлагдсан</span>' : badI(x) ? '<span class="chp r">Нэмэр болоогүй</span>' : x.review_on ? '<span class="chp">' + esc(imd(x.review_on)) + '-нд шалгана</span>' : '<span class="chp">Хийсэн</span>') + '</div>').join('') : '<div class="rk">Одоохондоо алга.</div>') + '</div>');
    o('<div class="cd"><h3>Хайгч, судлаачийн сүүлийн ажиллагаа</h3>' + (F.length ? F.map((f) => '<div class="ln"><b>' + esc(f.task === 'search' ? 'Хайгч' : 'Судлаач') + '</b> <small>' + esc(ub(f.at)) + ' · ' + (has(f.min) ? n(f.min).toFixed(0) + ' мин' : '') + (has(f.evidence) ? ' · нотолгоо ' + n(f.evidence) : '') + (has(f.reels) ? ' · reel ' + n(f.reels) : '') + '</small>'
      + (A(f.walls).length ? '<br><small style="color:var(--crit)">Хаалт: ' + A(f.walls).slice(0, 3).map(esc).join(' · ') + '</small>' : '') + '</div>').join('') : '<div class="rk">Алга.</div>') + '</div></div>');
  }
  // Claude-ийн санах ой (хоёр табад)
  o('<details><summary>Claude-ийн ажлын тэмдэглэл, сүүлийн ' + W.length + '</summary>' + (W.length ? W.map((l) => '<div class="ln"><b>' + esc(ub(l.at)) + ' · ' + esc(l.run) + (l.page ? ' · ' + esc(l.page) : '') + '</b>'
    + (list(l.done).length ? '<br><small>Хийсэн: ' + list(l.done).map(esc).join(' · ') + '</small>' : '')
    + (list(l.next).length ? '<br><small>Дараа: ' + list(l.next).map(esc).join(' · ') + '</small>' : '')
    + (list(l.open).length ? '<br><small style="color:var(--warn)">Таны оролцоо: ' + list(l.open).map(esc).join(' · ') + '</small>' : '') + '</div>').join('') : '<div class="rk">Claude-ийн анхны ажиллагаа хараахан болоогүй.</div>') + '</details>');

  o('</div></div>');
  // Батлах / Хасах — ssRpc('win_owner_decide') (түлхүүрийг сервер шалгана). Цонх (alert/confirm) ашиглахгүй.
  // DZ: эзний асуултын товч — ssRpc('owner_ask_board') (түлхүүрийг сервер шалгана)
  o('<script>(function(){document.querySelectorAll("[data-ask] .b1").forEach(function(b){b.addEventListener("click",function(){var box=b.closest("[data-ask]"),msg=box.querySelector(".msg"),inp=box.querySelector("input"),ans=b.getAttribute("data-ans")+(inp&&inp.value.trim()?" · "+inp.value.trim():"");'
    + 'box.querySelectorAll(".b1").forEach(function(x){x.disabled=true});msg.textContent="Хадгалж байна…";'
    + '(window.ssRpc?window.ssRpc("owner_ask_board",{id:Number(box.getAttribute("data-ask")),approve:b.getAttribute("data-ap")==="1",answer:ans}):Promise.reject(new Error("rpc"))).then(function(r){if(r&&r.ok===false)throw new Error(r.error||"алдаа");msg.textContent="✓ "+b.getAttribute("data-ans")+" — Claude дараагийн ажиллагаандаа авна";document.querySelectorAll("[data-ask=\\""+box.getAttribute("data-ask")+"\\"]").forEach(function(x){x.style.opacity=".55"})}).catch(function(e){msg.textContent="Алдаа: "+e.message;box.querySelectorAll(".b1").forEach(function(x){x.disabled=false})});});});})();</script>');
  o('<script>(function(){document.querySelectorAll(".wc .dec .bt").forEach(function(b){b.addEventListener("click",function(){var sec=b.closest(".wc"),dec=b.closest(".dec"),inp=dec.querySelector("input"),msg=dec.querySelector(".msg"),d=b.getAttribute("data-d"),r=(inp.value||"").trim();'
    + 'if(d==="reject"&&r.length<3){msg.textContent="Хасах шалтгаанаа бичнэ үү";inp.focus();return;}'
    + 'dec.querySelectorAll(".bt").forEach(function(x){x.disabled=true});msg.textContent="Хадгалж байна…";'
    + '(window.ssRpc?window.ssRpc("win_owner_decide",{id:Number(sec.getAttribute("data-id")),decision:d,reason:r}):Promise.reject(new Error("rpc"))).then(function(){msg.textContent=d==="approve"?"✓ Батлагдлаа — тест үүсч, «Тест явц»-д гарна":"✕ Хасагдлаа — шалтгаанаас систем сурна";sec.style.opacity=".55"}).catch(function(e){msg.textContent="Алдаа: "+e.message;dec.querySelectorAll(".bt").forEach(function(x){x.disabled=false})});});});})();</script>');
  /* WP4: хугацаа нь дууссан зураг хоосон дөрвөлжин болж үлдэхгүй */
  o('<script>(function(){function ph(i){var t=i.closest(".top"),s=document.createElement("div");s.className=t?"noimg":"wph";s.textContent=t?"зураг алга":"зураг";if(i.parentNode)i.replaceWith(s)}function bad(i){return i.complete&&!i.naturalWidth}document.querySelectorAll(".wn .top img,.wn .mn img").forEach(function(i){i.addEventListener("error",function(){ph(i)},{once:true});if(bad(i))ph(i)})})();</script>');
  /* RX: багцын «Хуулах» — зөвхөн төхөөрөмжийн санах ойд хуулна, серверт юу ч бичихгүй */
  o('<script>(function(){document.querySelectorAll(".pkc").forEach(function(b){b.addEventListener("click",function(){var t=b.closest(".pkb").querySelector(".pkt").textContent;function ok(){b.textContent="✓ Хуулсан";setTimeout(function(){b.textContent="Хуулах"},1800)}function old(){var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();try{if(document.execCommand("copy"))ok();else b.textContent="Хуулж чадсангүй"}catch(e){b.textContent="Хуулж чадсангүй"}a.remove()}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,old)}else{old()}})})})();</script>');
  /* WF1: үнэ засах — ssRpc('wf_price_set') (түлхүүрийг сервер шалгана; доод үнээс доош, таазаас дээш шалтгаангүй бол сервер татгалзана) */
  o('<script>(function(){function f(v){return Math.round(v).toLocaleString("en-US")+"₮"}document.querySelectorAll(".pe").forEach(function(b){var i=b.querySelector(".pin"),pp=b.querySelector(".pp"),pw=b.querySelector(".pw"),rs=b.querySelector(".prs"),bt=b.querySelector(".pbt"),msg=b.querySelector(".msg"),fl=+b.getAttribute("data-floor"),ce=+b.getAttribute("data-ceil"),ld=+b.getAttribute("data-land");'
    + 'function up(){var v=+i.value||0,pr=v-ld-7000;pp.textContent="ашиг/ш "+f(pr);pp.style.color=v<fl?"var(--crit)":"var(--good)";rs.style.display=v>ce?"block":"none";'
    + 'pw.innerHTML=v<fl?"<b style=\\"color:var(--crit)\\">Доод үнээс бага — 40,000₮ ашиг гарахгүй.</b>":v>ce?"<b style=\\"color:var(--warn)\\">Таазаас "+f(v-ce)+" дээш.</b> Үнэ цэнээс давсан үнэ эрэлтийг бууруулна: тест энэ үнээр явна, 24ц дүн муу гарвал систем доод үнэ рүү буцаахыг санал болгоно.":v>fl?"Доод үнээс "+f(v-fl)+" дээш — ашиг нэмэгдэнэ, таазаас доош тул эрсдэл бага.":"";}'
    + 'i.addEventListener("input",up);up();bt.addEventListener("click",function(){var v=+i.value||0;if(v<fl){msg.textContent="Доод үнэ "+f(fl);return;}if(v>ce&&rs.value.trim().length<10){msg.textContent="Шалтгаанаа бичнэ үү";rs.focus();return;}bt.disabled=true;msg.textContent="Хадгалж байна…";'
    + '(window.ssRpc?window.ssRpc("wf_price_set",{id:Number(b.getAttribute("data-vid")),price:v,reason:rs.value.trim()}):Promise.reject(new Error("rpc"))).then(function(r){if(r&&r.ok===false){bt.disabled=false;msg.textContent=r.error||"алдаа";if(r.need_reason){rs.style.display="block";rs.focus();}return;}msg.textContent="✓ "+f(v)+" хадгалагдлаа · ашиг "+f(r.profit);bt.disabled=false;}).catch(function(e){bt.disabled=false;msg.textContent="Алдаа: "+(e&&e.message||e);});});});})();</script>');
  o('</body></html>');
  return out.join('');
}
