/* Самбар · АЖИЛТНУУД (Агент Оффис · Үе 0, блок AO3, 2026-12-13)
   Өгөгдөл: ?view=agents → board_read 'agents' = {office: agent_office(), learn: al_board(), wbr: wbr7()}. Зөвхөн УНШИНА.
   Бүтэц (самбарын стандарт): 1 мөр дүгнэлт → 4 KPI → ажилтны өрөөнүүд → 2 график (суралцсан дүрэм · таамаг/бодит)
   → 2 карт (ажлын дараалал · давтагдсан саад) → дэлгэрэнгүй (нээгддэг). 3D оффис дараа нь ижил өгөгдлөөр. */
function renderAgents(DATA, QUERY) {
  const D = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const OF = D.office || {};
  const LR = D.learn || {};
  const A = (v) => (Array.isArray(v) ? v : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ubD = (iso) => (iso ? new Date(new Date(iso).getTime() + 8 * 3600000) : null);
  const now = D.now ? new Date(D.now) : new Date();
  const ago = (iso) => {
    if (!iso) return 'ул мөр алга';
    const m = Math.round((now - new Date(iso)) / 60000);
    if (m < 1) return 'дөнгөж сая';
    if (m < 60) return m + ' мин өмнө';
    if (m < 60 * 24) return Math.round(m / 60) + ' цагийн өмнө';
    return Math.round(m / 1440) + ' хоногийн өмнө';
  };
  const hm = (iso) => { const d = ubD(iso); return d ? d.toISOString().slice(5, 16).replace('-', '/').replace('T', ' ') : '—'; };

  // Ажилтны төлөв: crit = 3 дараалан муу эсвэл хоцорсон; warn = сүүлийнх муу; plan = төлөвлөгдсөн; ok
  // EV1: «амжилт»-ыг агентын өөрийн статусаар биш, DB-ийн бодит үр дүнгээр (agent_outcome)
  const OC = {};
  A((D.outcome || {}).agents).forEach((x) => { if (x && x.key) OC[x.key] = x; });
  const stateOf = (a) => {
    if (a.status === 'planned') return 'plan';
    const oc = OC[a.key];
    if (oc && oc.verdict === 'silent_fail') return 'crit';
    const w = a.watch || {};
    if (w.streak_bad || has(w.overdue_min) || w.never) return 'crit';
    if (a.last && (a.last.status === 'warn' || a.last.status === 'fail')) return 'warn';
    if (oc && oc.verdict === 'weak') return 'warn';
    return 'ok';
  };
  const ST = { crit: ['Анхаарал', 'var(--crit)', 'var(--crit-a)'], warn: ['Сүүлийнх муу', 'var(--warn)', 'var(--warn-a)'],
               ok: ['Хэвийн', 'var(--good)', 'var(--good-a)'], plan: ['Төлөвлөгдсөн', 'var(--mut)', 'var(--s2)'] };
  const ORD = { crit: 0, warn: 1, ok: 2, plan: 3 };
  const AG = A(OF.agents).map((a) => Object.assign({ st: stateOf(a) }, a))
    .sort((x, y) => ORD[x.st] - ORD[y.st] || n(x.room && x.room.slot) - n(y.room && y.room.slot));

  const G = LR.goals || {};
  const OA = G.owner_approval || {};
  const TS = G.tests || {};
  const FC = G.forecast || {};
  const RL = { kids_baby: 'Хүүхэд, нярайн бараа', mn_common: 'Монголд аль хэдийн зарагддаг', no_desire: 'Авах хүсэл төрүүлэхгүй',
               price_value: 'Үнэ зөвтгөгдөхгүй', narrow: 'Хэрэглэгчийн хүрээ нарийн', season: 'Улирал таарахгүй',
               install: 'Суурилуулах шаардлагатай', ingestible: 'Ууж/идэж хэрэглэдэг', not_product: 'Бараа биш карт' };
  const RULES = A(LR.rules).filter((r) => r.status === 'active')
    .map((r) => ({ label: RL[r.key] || r.key, rule: r.rule, hard: r.hard, support: n((r.stats || {}).support), leak: n((r.stats || {}).leak) }))
    .sort((x, y) => y.support - x.support);
  const QUE = A(OF.queue);
  const REP = A((LR.lessons || {}).repeating);

  const out = [];
  const o = (s) => out.push(s);

  const CSS = '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.ag{display:flex;flex-direction:column;gap:14px}'
    + '.ag .aghero{display:flex;gap:14px;align-items:center;flex-wrap:wrap;background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--hc);border-radius:14px;padding:16px 18px}'
    + '.ag .aghero .agic{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:var(--ha);color:var(--hc);font-size:19px;font-weight:800;flex:none}'
    + '.ag .aghero .agtx{flex:1 1 320px;min-width:0}.ag .agt1{font-size:17px;font-weight:700;line-height:1.35}.ag .agt2{font-size:12.5px;color:var(--ink2);margin-top:3px;line-height:1.5}'
    + '.ag .agwin{font-size:11px;color:var(--mut);text-align:right;line-height:1.5}'
    + '.ag .krow{margin:0}'
    + '.ag .agsec{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;margin:4px 2px -4px}.ag .agsec b{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--mut);font-weight:700}.ag .agsec span{font-size:11.5px;color:var(--mut)}'
    + '.ag .agrooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}'
    + '.ag .agr{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:13px 14px 12px;display:flex;flex-direction:column;gap:7px;position:relative;overflow:hidden;min-width:0}'
    + '.ag .agr:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--rc)}'
    + '.ag .agr.crit{border-color:var(--crit)}.ag .agr.plan{opacity:.72;border-style:dashed}'
    + '.ag .agrh{display:flex;align-items:flex-start;gap:9px;min-width:0}'
    + '.ag .agav{width:30px;height:30px;border-radius:9px;background:var(--rc);color:#fff;display:grid;place-items:center;font-weight:800;font-size:13px;flex:none}'
    + '.ag .agnm{flex:1;min-width:0}.ag .agnm b{display:block;font-size:13.5px;font-weight:700;line-height:1.25}.ag .agnm span{font-size:10.5px;color:var(--mut)}'
    + '.ag .aglt{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:999px;background:var(--lb);color:var(--lc);white-space:nowrap;flex:none}'
    + '.ag .aglt i{width:7px;height:7px;border-radius:50%;background:var(--lc)}'
    + '.ag .agrole{font-size:11.5px;color:var(--ink2);line-height:1.4}'
    + '.ag .aglast{font-size:11.5px;line-height:1.45;color:var(--ink2);background:var(--s2);border-radius:9px;padding:7px 9px}.ag .aglast>span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}'
    + '.ag .aglast em{font-style:normal;color:var(--mut)}'
    + '.ag .agft{display:flex;align-items:center;gap:8px;font-size:10.5px;color:var(--mut);flex-wrap:wrap}'
    + '.ag .agdots{display:inline-flex;gap:3px}.ag .agdots i{width:9px;height:9px;border-radius:3px;background:var(--ln2)}.ag .agdots i.ok{background:var(--good)}.ag .agdots i.warn{background:var(--warn)}.ag .agdots i.fail{background:var(--crit)}'
    + '.ag .agft .sp{flex:1}'
    + '.ag .agg2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}@media(max-width:980px){.ag .agg2{grid-template-columns:minmax(0,1fr)}}'
    + '.ag .agcd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:15px 16px 12px;min-width:0;display:flex;flex-direction:column;gap:8px}'
    + '.ag .agch{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.ag .agch b{font-size:13.5px;font-weight:700}.ag .agch span{font-size:11.5px;color:var(--mut)}'
    + '.ag .agbars{display:flex;flex-direction:column;gap:7px}.ag .agbr{display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr) 40px;gap:9px;align-items:center;font-size:12px}'
    + '.ag .agbr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink2)}.ag .agtr{height:9px;background:var(--s2);border-radius:999px;overflow:hidden}.ag .agtr i{display:block;height:100%;border-radius:999px}'
    + '.ag .agbr em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums;font-weight:700}'
    + '.ag .agpo{display:flex;flex-direction:column;gap:10px}.ag .agpr{display:grid;grid-template-columns:minmax(0,120px) minmax(0,1fr);gap:9px;align-items:center;font-size:12px}'
    + '.ag .agpr>span{color:var(--ink2);line-height:1.3}.ag .agpr>span small{display:block;color:var(--mut);font-size:10.5px}'
    + '.ag .agpb{display:flex;flex-direction:column;gap:3px}.ag .agpb div{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--mut)}.ag .agpb i{display:block;height:8px;border-radius:99px}'
    + '.ag .aglgd{display:flex;gap:14px;font-size:11px;color:var(--mut)}.ag .aglgd i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}'
    + '.ag .agq{display:flex;flex-direction:column}.ag .agqi{display:grid;grid-template-columns:4px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 2px;border-bottom:1px solid var(--ln3);font-size:12.5px;line-height:1.4}'
    + '.ag .agqi:last-child{border-bottom:0}.ag .agqi>i{align-self:stretch;border-radius:2px;background:var(--ln2)}.ag .agqi>i.p1{background:var(--crit)}.ag .agqi>i.p2{background:var(--warn)}'
    + '.ag .agqi span{min-width:0;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}'
    + '.ag .agz{font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}.ag .agz.green{background:var(--good-a);color:var(--good)}.ag .agz.yellow{background:var(--warn-a);color:var(--warn)}.ag .agz.red{background:var(--crit-a);color:var(--crit)}'
    + '.ag .agz.patched{background:var(--blue-a);color:var(--f3)}.ag .agz.queued,.ag .agz.new{background:var(--warn-a);color:var(--warn)}.ag .agz.reopened{background:var(--crit-a);color:var(--crit)}.ag .agz.fixed{background:var(--good-a);color:var(--good)}'
    + '.ag details.agmore{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:12px 16px}.ag details.agmore>summary{cursor:pointer;font-weight:650;font-size:13px;color:var(--ink2)}'
    + '.ag .agnote{font-size:11.5px;color:var(--mut);line-height:1.5;margin:6px 0 0}'
    + '.ag .agca{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:18px}.ag .agca details{border-bottom:1px solid var(--ln3);padding:7px 0}.ag .agca summary{list-style:none;cursor:pointer}.ag .agca summary::-webkit-details-marker{display:none}'
    + '.ag .agca .agbr{grid-template-columns:minmax(0,190px) minmax(0,1fr) 62px}.ag .agca .agbr em small{font-weight:600;font-size:10px;margin-left:3px}.ag .agcx{font-size:11px;color:var(--mut);line-height:1.5;margin:6px 0 2px}.ag .agcx q{display:block;color:var(--ink2);quotes:none;margin-top:2px}'
    + '.ag .agwant{display:flex;flex-wrap:wrap;gap:6px}.ag .agwant span{font-size:12px;padding:5px 9px;border-radius:999px;background:var(--s2);border:1px solid var(--ln3)}.ag .agwant span b{font-weight:700;margin-left:4px;color:var(--f3)}'
    + '@media(max-width:760px){.ag .agca{grid-template-columns:1fr}}'
    + '.ag .agw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}@media(max-width:860px){.ag .agw{grid-template-columns:minmax(0,1fr)}}'
    + '.ag .agwr{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 2px;border-bottom:1px solid var(--ln3)}'
    + '.ag .agwr>i{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:800;background:var(--s2);color:var(--mut)}'
    + '.ag .agwr>i.y{background:var(--good-a);color:var(--good)}.ag .agwr>i.n{background:var(--crit-a);color:var(--crit)}'
    + '.ag .agwr b{display:block;font-size:12.5px;font-weight:650;line-height:1.3}.ag .agwr small{display:block;font-size:10.5px;color:var(--mut);line-height:1.35;margin-top:2px}'
    + '.ag .agask{background:var(--s1);border:1px solid var(--warn);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}'
    + '.ag .agaq{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--ln3)}.ag .agaq:first-of-type{border-top:0}'
    + '.ag .agaq b{display:block;font-size:13.5px;line-height:1.35}.ag .agaq small{display:block;font-size:11px;color:var(--mut);margin-top:3px}'
    + '.ag .agab{display:flex;gap:8px}.ag .agab button{font:inherit;font-size:13px;font-weight:700;border-radius:10px;padding:9px 14px;cursor:pointer;border:1px solid var(--ln)}'
    + '.ag .agab .yes{background:var(--good);color:#fff;border-color:var(--good)}.ag .agab .no{background:var(--s2);color:var(--ink2)}.ag .agab button:disabled{opacity:.5;cursor:default}'
    + '.ag .agrec{font-size:11.5px;color:var(--mut);line-height:1.6}.ag .agrec b{color:var(--ink2);font-weight:650}'
    + '@media(max-width:560px){.ag .agbf{flex-direction:column;align-items:stretch}.ag .agbf textarea{width:100%;box-sizing:border-box;flex:none}.ag .agbb{width:100%}.ag .agbb #bossGo{flex:1}.ag .agaq{grid-template-columns:minmax(0,1fr)}.ag .agab button{flex:1}}'
    + '.ag .agboss{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}'
    + '.ag .agbf{display:flex;gap:8px;align-items:flex-end}.ag .agbf textarea{flex:1;min-height:46px;max-height:180px;resize:vertical;font:inherit;font-size:14px;line-height:1.45;padding:10px 12px;border-radius:10px;border:1px solid var(--ln);background:var(--bg);color:var(--ink)}'
    + '.ag .agbb{display:flex;gap:8px}.ag .agbf button.mic{background:var(--s2);color:var(--ink);border-color:var(--ln);font-size:17px;padding:10px 14px}.ag .agbf button.mic.rec{background:var(--crit);border-color:var(--crit);color:#fff;animation:agpulse 1.2s infinite}@keyframes agpulse{50%{opacity:.6}}'
    + '.ag .agbf button{font:inherit;font-size:13.5px;font-weight:700;border-radius:10px;padding:11px 16px;cursor:pointer;background:var(--ink);color:var(--bg);border:1px solid var(--ink);white-space:nowrap}.ag .agbf button:disabled{opacity:.5}'
    + '.ag .agbl{display:flex;flex-direction:column}.ag .agbi{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 2px;border-top:1px solid var(--ln3);font-size:12.5px;line-height:1.4}'
    + '.ag .agbi small{display:block;color:var(--mut);font-size:10.5px}.ag .agbmsg{font-size:12px;color:var(--good);min-height:16px}.ag .agbmsg.err{color:var(--crit)}'
    + '.ag .agwv{text-align:right;white-space:nowrap}.ag .agwv b{font-size:16px;font-variant-numeric:tabular-nums}.ag .agwv small{text-align:right}'
    + '@media(max-width:560px){.ag .agbr{grid-template-columns:minmax(0,130px) minmax(0,1fr) 30px}.ag .agrooms{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ag .agr.crit,.ag .agr.warn{grid-column:1/-1}.ag .agr.ok .agrole,.ag .agr.ok .aglast,.ag .agr.plan .agrole,.ag .agr.plan .aglast,.ag .agr.ok .aglt,.ag .agr.plan .aglt{display:none}.ag .agr.ok,.ag .agr.plan{padding:10px 11px;gap:6px}.ag .agr.ok .agav,.ag .agr.plan .agav{width:24px;height:24px;font-size:11px;border-radius:7px}.ag .agr.ok .agnm b,.ag .agr.plan .agnm b{font-size:12.5px}.ag .agwin{text-align:left}}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Ажилтнууд</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Ажилтнууд</div><div class="bs">агентууд юу хийж байна, юунаас суралцаж байна · ' + esc(hm(OF.as_of)) + ' УБ</div></div></div></header>');
  o(typeof ssNav === 'function' ? ssNav('agents', themeQ) : '');

  if (!AG.length) {
    o('<div class="al crit"><span class="tag">алдаа</span><span>Ажилтнуудын өгөгдөл ирсэнгүй (agent_office).</span></div></div></body></html>');
    return out.join('');
  }

  o('<div class="ag">');

  // 1 · Дүгнэлт
  const bad = AG.filter((a) => a.st === 'crit');
  const warn = AG.filter((a) => a.st === 'warn');
  const active = AG.filter((a) => a.status === 'active').length;
  const planned = AG.filter((a) => a.st === 'plan').length;
  let lv = 'good', t1, t2;
  if (bad.length) {
    lv = 'crit';
    const b = bad[0], w = b.watch || {}, bo = OC[b.key];
    t1 = bo && bo.verdict === 'silent_fail' ? b.name + ' — 7 хоногийн ' + n(bo.runs) + ' ажиллагааны ' + n(bo.ok_pct) + '% нь л бодит үр дүнтэй' : b.name + (w.streak_bad ? ' сүүлийн 3 ажиллагаандаа бүгд муу дууссан' : has(w.overdue_min) ? ' ' + Math.round(n(w.overdue_min) / 60) + ' цаг хоцорсон' : ' ажилласан ул мөргүй');
    t2 = (bo && bo.last && bo.last.why ? 'Сүүлийнх ' + n(bo.last.real_min) + ' мин ажилласан: ' + String(bo.last.why).slice(0, 130) : b.last && b.last.summary ? String(b.last.summary).slice(0, 150) : '') + (bad.length > 1 ? ' · бас ' + (bad.length - 1) + ' ажилтан анхаарал хүлээж байна' : '');
  } else if (warn.length) {
    lv = 'warn';
    t1 = warn.map((a) => a.name).join(', ') + ' — сүүлийн ажиллагаа муу дууссан';
    t2 = 'Дараагийн ажиллагаа хэвийн бол автоматаар ногоон болно.';
  } else {
    t1 = 'Бүх ажилтан хэвийн ажиллаж байна';
    t2 = active + ' идэвхтэй ажилтан хуваарьдаа ажилласан.';
  }
  const HC = { good: ['var(--good)', 'var(--good-a)', '✓'], warn: ['var(--warn)', 'var(--warn-a)', '!'], crit: ['var(--crit)', 'var(--crit-a)', '!'] }[lv];
  o('<div class="aghero" style="--hc:' + HC[0] + ';--ha:' + HC[1] + '"><div class="agic">' + HC[2] + '</div><div class="agtx"><div class="agt1">' + esc(t1) + '</div><div class="agt2">' + esc(t2) + '</div></div>'
    + '<div class="agwin">' + AG.length + ' ажилтан<br>' + active + ' идэвхтэй · ' + planned + ' төлөвлөгдсөн</div></div>');

  // 1а · «Дарга» — эзний даалгавар шууд менежерийн дараалалд (блок BS1)
  const BOSS = A(D.boss);
  const BST = { new: ['шинэ', 'new'], planned: ['төлөвлөсөн', 'queued'], doing: ['хийж байна', 'queued'], waiting_owner: ['таны шийдвэр', 'reopened'], done: ['хийгдсэн', 'fixed'], dropped: ['хаагдсан', 'patched'], failed: ['бүтэлгүй', 'reopened'] };
  o('<div class="agboss" id="boss"><div class="agch"><b>Дарга · даалгавар өгөх</b><span>менежер 08:21 · 17:21-д авч гүйцэтгэнэ, шар бүсийнхийг танаас асууна</span></div>'
    + '<div class="agbf"><textarea id="bossTx" maxlength="4000" placeholder="Жишээ: Хаалганы гэрлийн зарыг яагаад буурсныг шалгаад санал гарга"></textarea><div class="agbb"><button id="bossMic" class="mic" title="Ярьж бичүүлэх">🎤</button><button id="bossGo">Илгээх</button></div></div><div class="agbmsg" id="bossMsg"></div>');
  if (BOSS.length) {
    o('<div class="agbl">');
    BOSS.slice(0, 5).forEach((b) => { const s = BST[b.status] || [b.status, 'new'];
      o('<div class="agbi"><div>' + esc(b.text) + '<small>' + esc(ago(b.at)) + (b.result ? ' · ' + esc(String(b.result).slice(0, 120)) : '') + '</small></div><span class="agz ' + s[1] + '">' + esc(s[0]) + '</span></div>'); });
    o('</div>');
  }
  o('</div>');

  // 1б · Таны шийдвэр хүлээж буй (нэг товшилтын батлалт, блок OA1)
  const AS = D.asks || {};
  const OPEN = A(AS.open), REC = A(AS.recent);
  if (OPEN.length || REC.length) {
    o('<div class="agask" id="ask"><div class="agch"><b>' + (OPEN.length ? 'Таны шийдвэр хүлээж буй · ' + OPEN.length : 'Таны сүүлийн шийдвэрүүд') + '</b><span>менежер дараагийн ажиллагаандаа гүйцэтгэнэ · өдөрт ≤3 асуулт</span></div>');
    OPEN.forEach((q) => {
      o('<div class="agaq" data-id="' + n(q.id) + '"><div><b>' + esc(q.ask || q.title) + '</b><small>#' + n(q.id) + ' · ' + esc(q.title) + ' · ' + esc(ago(q.at)) + '</small></div>'
        + '<div class="agab"><button class="yes" data-d="approve">✓ Зөвшөөрөх</button><button class="no" data-d="reject">✗ Татгалзах</button></div></div>');
    });
    if (REC.length) o('<div class="agrec">' + REC.map((r) => (r.decision === 'approve' ? '✓ ' : '✗ ') + '<b>' + esc(String(r.title || '').slice(0, 60)) + '</b>' + (r.note ? ' — ' + esc(r.note) : '') + ' · ' + esc(ago(r.at))).join('<br>') + '</div>');
    o('</div>');
  }

  // 2 · KPI
  const apPct = has(OA.last20_pct) ? n(OA.last20_pct) : null;
  const err = has(FC.sales7_median_err) ? Math.round(n(FC.sales7_median_err) * 100) : null;
  const openQ = QUE.length;
  const repQ = QUE.filter((q) => q.area === 'learn').length;
  const k = (cls, l, v, s) => '<div class="k ' + cls + '"><div class="kl">' + l + '</div><div class="kv">' + v + '</div><div class="ks">' + s + '</div></div>';
  o('<div class="krow krow4">'
    + k(apPct === null ? '' : apPct >= 80 ? 'good' : apPct >= 50 ? 'warn' : 'crit', 'Таны батлалт', apPct === null ? '—' : apPct + '%', 'сүүлийн ' + n(OA.last20_n) + ' санал · зорилт ' + n(OA.target_pct || 80) + '%')
    + k(n(TS.true_win) >= n(TS.called_win) && n(TS.called_win) ? 'good' : 'warn', 'Үнэн WIN', n(TS.true_win) + ' / ' + n(TS.called_win), 'WIN гэж дуудсанаас 45 хоногт ≥100ш · ' + n(TS.pending) + ' хүлээгдэж')
    + k(err === null ? '' : err <= 25 ? 'good' : err <= 45 ? 'warn' : 'crit', '7 хоногийн таамаг', err === null ? '—' : err + '%', 'голч алдаа · муж дотор ' + (has(FC.sales7_in_range_pct) ? n(FC.sales7_in_range_pct) + '%' : '—') + ' · ' + n(FC.sales7_n) + ' оноо')
    + k(openQ > 8 ? 'warn' : '', 'Нээлттэй ажил', String(openQ), repQ + ' давтагдсан саад · менежер авна')
    + '</div>');

  // 2а · Бодит үр дүн (EV1) — агент өөрөө «амжилттай» гэснийг биш, DB-д үлдсэн үр дүнг тоолно
  const OCL = A((D.outcome || {}).agents);
  if (OCL.length) {
    const NM = { researcher: 'Судлаач', product_hunter: 'Бараа хайгч', nexpress: 'Nexpress бүртгэгч', manager: 'Менежер' };
    const um = OCL.find((x) => x.key === 'unmeasured');
    o('<div class="agcd"><div class="agch"><b>Бодит үр дүн · ' + n((D.outcome || {}).days || 7) + ' хоног</b><span>агентын өөрийн статусаар биш, өгөгдлийн санд үлдсэн үр дүнгээр</span></div><div class="agw">');
    OCL.filter((x) => NM[x.key]).forEach((x) => {
      const ok = x.verdict === 'ok', bad = x.verdict === 'silent_fail';
      const ic = ok ? ['y', '✓'] : bad ? ['n', '✗'] : x.verdict === 'no_runs' ? ['', '…'] : ['', '!'];
      let v, det;
      if (x.key === 'manager') { v = n(x.done) + ' хаасан'; det = n(x.stale) + ' ажил 2+ хоног хөдлөөгүй'; }
      else if (x.key === 'nexpress') { v = has(x.ok_pct) ? n(x.ok_pct) + '%' : '—'; det = n(x.runs) + ' захиалга · 90 мин дотор бүртгэсэн' + (n(x.stuck) ? ' · ' + n(x.stuck) + ' гацсан' : ''); }
      else {
        v = has(x.ok_pct) ? n(x.ok_pct) + '%' : '—';
        const L = x.last || {};
        det = n(x.runs) + ' ажиллагаа · ' + n(x.ok) + ' бодит, ' + n(x.silent_fail) + ' дэмий' + (n(x.overclaim) ? ' · ' + n(x.overclaim) + ' удаа ажилласнаасаа илүү гэж бичсэн' : '')
          + (L.at ? ' · сүүлд ' + L.at + ': ' + n(L.real_min) + ' мин' + (has(L.said_min) && L.overclaim ? ' (өөрөө ' + n(L.said_min) + ' гэсэн)' : '') : '');
      }
      o('<div class="agwr"><i class="' + ic[0] + '">' + ic[1] + '</i><div><b>' + esc(NM[x.key]) + '</b><small>' + esc(det) + '</small></div>'
        + '<div class="agwv"><b style="color:' + (ok ? 'var(--good)' : bad ? 'var(--crit)' : 'var(--ink2)') + '">' + esc(v) + '</b><small>' + esc(x.metric || '') + '</small></div></div>');
    });
    const EVN = { researcher: 'Судлаач', product_hunter: 'Хайгч', nexpress: 'Nexpress', manager: 'Менежер', win_manager: 'Win менежер', chat_manager: 'Чат менежер' };
    const EVL = A((D.eval || {}).agents).filter((x) => x && EVN[x.agent]);
    const evTxt = EVL.length ? '<div class="agnote">Өдрийн шалгагч (EV2, ' + n((D.eval || {}).days || 7) + ' хоног, тэнцсэн %): ' + EVL.map((x) => esc(EVN[x.agent]) + ' <b style="color:' + (n(x.pass_pct) >= 80 ? 'var(--good)' : n(x.pass_pct) >= 50 ? 'var(--ink2)' : 'var(--crit)') + '">' + n(x.pass_pct) + '%</b>').join(' · ') + '</div>' : '';
    o('</div>' + evTxt + (um ? '<div class="agnote">Хэмжүүргүй (зөвхөн өөрийн статус): ' + esc(A(um.agents).join(', ')) + ' — эвалаар нэмнэ.</div>' : '') + '</div>');
  }

  // 2б · Долоо хоногийн тойм (WBR · 7 хэмжүүр, блок WB1)
  const WB = D.wbr || {};
  const WM = A(WB.metrics);
  if (WM.length) {
    const md = (d) => (d ? String(d).slice(5).replace('-', '/') : '');
    o('<div class="agcd"><div class="agch"><b>Долоо хоногийн тойм · 7 хэмжүүр</b><span>' + esc(md(WB.from)) + '–' + esc(md(WB.to)) + ' · зорилтод хүрсэн ' + n(WB.hit) + ' / ' + n(WB.measured) + ' (хэмжигдсэн)</span></div><div class="agw">');
    WM.forEach((m) => {
      const u = m.unit || '';
      const v = has(m.now) ? m.now + u : '—';
      const prev = has(m.prev) ? 'өмнөх 7 хоног ' + m.prev + u : '';
      const ic = m.ok === true ? ['y', '✓'] : m.ok === false ? ['n', '✗'] : ['', '…'];
      o('<div class="agwr"><i class="' + ic[0] + '">' + ic[1] + '</i><div><b>' + esc(m.label) + '</b><small>' + esc(m.detail || '') + (m.ok === null ? ' · хэмжилт хангалтгүй' : '') + '</small></div>'
        + '<div class="agwv"><b style="color:' + (m.ok === true ? 'var(--good)' : m.ok === false ? 'var(--crit)' : 'var(--ink2)') + '">' + esc(v) + '</b><small>зорилт ' + esc(m.target) + (prev ? ' · ' + esc(prev) : '') + '</small></div></div>');
    });
    o('</div><div class="agnote">Ням гараг бүр шинэчлэгдэнэ. Эдгээр 7 тоо Агент Оффис ажиллаж байгаа эсэхийн хэмжүүр — мэдрэмжээр биш.</div></div>');
  }

  // 2в · Хэрэглэгч чатад юу асууж, юу хүсэж байна (блок AL4)
  const CH = D.chat || {};
  const CT = A(CH.topics).filter((t) => n(t.n) > 0);
  const CW = A(CH.wants);
  if (CT.length || CW.length) {
    const maxC = Math.max(1, ...CT.map((t) => n(t.n)));
    o('<div class="agcd"><div class="agch"><b>Хэрэглэгч чатад юу асууж байна</b><span>сүүлийн ' + n(CH.days || 7) + ' хоног · ' + n(CH.convs) + ' яриа · ' + n(CH.msgs) + ' мессеж</span></div><div class="agca"><div class="agbars">');
    CT.forEach((t) => {
      const d = n(t.n) - n(t.n_prev);
      const up = n(t.n_prev) ? Math.round(100 * d / n(t.n_prev)) : null;
      const big = n(t.n) >= 10 && (up === null ? n(t.n) >= 10 : up >= 50);
      const pr = A(t.products)[0];
      o('<details><summary><div class="agbr"><span>' + esc(t.label) + '</span><div class="agtr"><i style="width:' + Math.max(4, Math.round(100 * n(t.n) / maxC)) + '%;background:' + (big ? 'var(--warn)' : 'var(--f3)') + '"></i></div>'
        + '<em>' + n(t.n) + '<small style="color:' + (d > 0 ? 'var(--warn)' : 'var(--mut)') + '">' + (d > 0 ? '▲' + d : d < 0 ? '▼' + (-d) : '') + '</small></em></div></summary>'
        + '<div class="agcx">' + (pr ? 'Ихэвчлэн: ' + esc(pr.name) + ' (' + n(pr.n) + ')' : '') + ' · өмнөх ' + n(CH.days || 7) + ' хоногт ' + n(t.n_prev)
        + A(t.ex).map((x) => '<q>«' + esc(x) + '»</q>').join('') + '</div></details>');
    });
    o('</div><div><div class="agcx" style="margin-top:0"><b style="color:var(--ink)">Бидний зардаггүй, асуусан бараа</b> · 30 хоног</div><div class="agwant">'
      + (CW.length ? CW.map((w) => '<span>' + esc(w.text) + (n(w.n) > 1 ? '<b>' + n(w.n) + '</b>' : '') + '</span>').join('') : '<span>Одоогоор алга</span>')
      + '</div><div class="agnote">Эдгээр нь хайгчийн «бодит эрэлт» дохио болж автоматаар орно. Давтагдсан асуултад креатив, бот, барааны хуудас урьдчилж хариулах ёстой — менежер ба чатбот менежер үүнийг уншина.</div></div></div>'
      + '<div class="agnote">Мөр дээр дарвал жишээ асуулт гарна. Цаг тутам шинэчлэгдэнэ; утасны дугаарыг нууж харуулна.</div></div>');
  }

  // 3 · Өрөөнүүд
  o('<div class="agsec"><b>Өрөөнүүд</b><span>өнгөтэй тэмдэг = сүүлийн 3 ажиллагаа · асуудалтай нь эхэнд</span></div><div class="agrooms">');
  AG.forEach((a) => {
    const s = ST[a.st];
    const rc = (a.room && a.room.color) || 'var(--ln2)';
    const ini = String(a.name || '?').trim().slice(0, 1).toUpperCase();
    const last3 = A(a.watch && a.watch.last3).slice(0, 3).reverse();
    const lastTxt = a.last ? '<em>' + esc(ago(a.last.at)) + ':</em> ' + esc(String(a.last.summary || '').slice(0, 170)) : '<em>' + (a.st === 'plan' ? 'Хараахан эхлээгүй — ' + esc(a.schedule || '') : 'Ул мөр алга') + '</em>';
    o('<div class="agr ' + a.st + '" style="--rc:' + esc(rc) + '">'
      + '<div class="agrh"><div class="agav">' + esc(ini) + '</div><div class="agnm"><b>' + esc(a.name) + '</b><span>' + esc(a.schedule || 'үргэлж') + (a.model ? ' · ' + esc(a.model) : '') + '</span></div>'
      + '<span class="aglt" style="--lc:' + s[1] + ';--lb:' + s[2] + '"><i></i>' + s[0] + '</span></div>'
      + '<div class="agrole">' + esc(a.role) + '</div>'
      + '<div class="aglast"><span>' + lastTxt + '</span></div>'
      + '<div class="agft"><span class="agdots">' + (last3.length ? last3.map((x) => '<i class="' + esc(x) + '"></i>').join('') : '<i></i><i></i><i></i>') + '</span>'
      + '<span>7 хоногт ' + n(a.runs_7d) + (n(a.warn_7d) ? ' · <b style="color:var(--warn)">' + n(a.warn_7d) + ' муу</b>' : '') + '</span><span class="sp"></span>'
      + (n(a.open_tasks) ? '<span>' + n(a.open_tasks) + ' ажил</span>' : '') + '</div></div>');
  });
  o('</div>');

  // 4 · Хоёр график
  o('<div class="agg2">');
  const maxS = Math.max(1, ...RULES.map((r) => n(r.support)));
  o('<div class="agcd"><div class="agch"><b>Таны шийдвэрээс суралцсан дүрэм</b><span>хэдэн удаа ийм шалтгаанаар татгалзсан</span></div><div class="agbars">');
  RULES.forEach((r) => {
    const c = r.hard ? 'var(--crit)' : n(r.leak) > 0 ? 'var(--warn)' : 'var(--f3)';
    o('<div class="agbr" title="' + esc(r.rule) + '"><span>' + esc(r.label) + (r.hard ? ' · хатуу' : '') + '</span><div class="agtr"><i style="width:' + Math.max(4, Math.round(100 * n(r.support) / maxS)) + '%;background:' + c + '"></i></div><em>' + n(r.support) + '</em></div>');
  });
  o('</div><div class="agnote">Агентууд ажлын эхэнд эдгээрийг уншина. Таны шинэ «Хасах» шалтгаан бүрээр цаг тутам шинэчлэгдэнэ.</div></div>');

  const PO = A(FC.restock).filter((r) => has(r.actual)).map((r) => {
    const q = String(r.q || ''); const po = (q.match(/\((PO\d+)\)/) || [])[1] || '';
    const nm = q.split(/ \d+\s*(ш|хос) татсан/)[0].split(' · ')[0];
    return Object.assign({ label: (po ? po + ' · ' : '') + nm }, r);
  });
  const maxP = Math.max(1, ...PO.map((r) => Math.max(n(r.forecast), n(r.actual))));
  o('<div class="agcd"><div class="agch"><b>Таамаг ба бодит</b><span>татан авалтын дараах 21 хоног, өдөрт зарагдсан</span></div>'
    + '<div class="aglgd"><span><i style="background:var(--ln2)"></i>таамаг</span><span><i style="background:var(--f3)"></i>бодит</span></div><div class="agpo">');
  PO.forEach((r) => {
    const ratio = n(r.actual) ? n(r.forecast) / n(r.actual) : 0;
    const off = ratio >= 1.5 || (ratio && ratio <= 0.67);
    o('<div class="agpr"><span>' + esc(r.label) + '<small>' + (off ? '<b style="color:var(--crit)">' + (Math.round(ratio * 10) / 10) + '× зөрсөн</b>' : '<b style="color:var(--good)">ойр</b>') + '</small></span><div class="agpb">'
      + '<div><i style="width:' + Math.round(100 * n(r.forecast) / maxP) + '%;background:var(--ln2)"></i>' + r.forecast + '</div>'
      + '<div><i style="width:' + Math.round(100 * n(r.actual) / maxP) + '%;background:var(--f3)"></i>' + r.actual + '</div></div></div>');
  });
  if (!PO.length) o('<div class="agnote">Шийдэгдсэн татан авалтын таамаг хараахан алга.</div>');
  o('</div><div class="agnote">' + n((LR.debt || {}).predictions_open) + ' таамаг хугацаагаа хүлээж байна — бодит дүн ирмэгц систем өөрөө оноожуулна.</div></div>');
  o('</div>');

  // 5 · Хоёр карт
  o('<div class="agg2">');
  o('<div class="agcd"><div class="agch"><b>Ажлын дараалал</b><span>' + openQ + ' нээлттэй · ногоон = агент өөрөө, шар = таны нэг товшилт</span></div><div class="agq">');
  QUE.slice(0, 6).forEach((q) => {
    o('<div class="agqi"><i class="p' + n(q.priority) + '"></i><span>' + esc(q.title) + '</span><span class="agz ' + esc(q.zone) + '">' + (q.zone === 'green' ? 'ногоон' : q.zone === 'red' ? 'улаан' : 'шар') + '</span></div>');
  });
  o('</div></div>');
  const LS = { patched: 'засагдсан · хэмжиж байна', queued: 'дараалалд', new: 'шинэ', reopened: 'дахин гарсан', fixed: 'бүрэн засагдсан' };
  o('<div class="agcd"><div class="agch"><b>Давтагдсан саад</b><span>агентуудын өөрсдийн бичсэн сургамж</span></div><div class="agq">');
  REP.slice(0, 5).forEach((l) => {
    o('<div class="agqi"><i class="' + (l.status === 'reopened' ? 'p1' : l.status === 'patched' ? '' : 'p2') + '"></i><span><b>' + n(l.seen) + '×</b> ' + esc(String(l.text || '').slice(0, 110)) + '</span><span class="agz ' + esc(l.status) + '">' + esc(LS[l.status] || l.status) + '</span></div>');
  });
  o('</div><div class="agnote">Засвар суусны дараа тухайн агент 3 удаа ажиллаад дахин гараагүй бол «бүрэн засагдсан», гарвал «дахин гарсан» болно.</div></div>');
  o('</div>');

  // 6 · Дэлгэрэнгүй
  o('<details class="agmore"><summary>Дэлгэрэнгүй — бүх ажил, тайлбар</summary><div class="sc" style="margin-top:8px"><table><tr><th>#</th><th>Ажил</th><th>Бүс</th><th>Хэн</th><th>Хугацаа</th></tr>');
  QUE.forEach((q) => { o('<tr><td>' + n(q.id) + '</td><td style="white-space:normal">' + esc(q.title) + '</td><td>' + esc(q.zone) + '</td><td>' + esc(q.assignee || '—') + '</td><td>' + esc(q.due_on || '—') + '</td></tr>'); });
  o('</table></div><div class="agnote">Өгөгдөл: agent_office() (ажилтан, дараалал), al_board() (суралцах систем). Шар тэмдэг = сүүлийн ажиллагаа муу; улаан = 3 дараалан муу эсвэл хуваариасаа хоцорсон — Харуул танд сануулна.</div></details>');

  o('</div></div>');
  o('<script>(function(){var t=document.getElementById("bossTx"),g=document.getElementById("bossGo"),m=document.getElementById("bossMsg"),mic=document.getElementById("bossMic");if(!t||!g)return;var voice=false,vid=null;'
    + 'function msg(x,err){m.className="agbmsg"+(err?" err":"");m.textContent=x}'
    + 'var rec=null;'
    + 'function wav(ch,rate){var n=0;ch.forEach(function(c){n+=c.length});var all=new Float32Array(n),o=0;ch.forEach(function(c){all.set(c,o);o+=c.length});'
    + 'var r=rate/16000,len=Math.floor(n/r),pcm=new Int16Array(len);for(var i=0;i<len;i++){var v=all[Math.floor(i*r)];v=v<-1?-1:v>1?1:v;pcm[i]=v<0?v*32768:v*32767}'
    + 'var buf=new ArrayBuffer(44+len*2),dv=new DataView(buf);function ws(off,str){for(var i=0;i<str.length;i++)dv.setUint8(off+i,str.charCodeAt(i))}'
    + 'ws(0,"RIFF");dv.setUint32(4,36+len*2,true);ws(8,"WAVE");ws(12,"fmt ");dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,16000,true);dv.setUint32(28,32000,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);ws(36,"data");dv.setUint32(40,len*2,true);'
    + 'for(var j=0;j<len;j++)dv.setInt16(44+j*2,pcm[j],true);var u=new Uint8Array(buf),s="";for(var k=0;k<u.length;k+=32768)s+=String.fromCharCode.apply(null,u.subarray(k,k+32768));return btoa(s)}'
    + 'function poll(id,n){window.ssRpc("boss_voice_get",{id:id}).then(function(j){if(!j||j.ok===false)throw new Error("алдаа");'
    + 'if(j.status==="done"&&j.text){t.value=(t.value?t.value+" ":"")+j.text;voice=true;vid=j.id;msg("✓ Танилаа — буруу үгийг засаад «Илгээх» дарна уу (таны засвараас танигч суралцана)");t.focus();return}'
    + 'if(j.status==="fail"||(j.status==="done"&&!j.text)){msg(j.error==="silent"?"Дуу сонсогдсонгүй — микрофон руу ойртож дахин ярина уу":"Танихад алдаа гарлаа — дахин оролдоно уу",true);return}'
    + 'if(n>=4&&!j.worker_alive&&n%5===4)msg("Танигч хариу өгөхгүй байна — Mac асаалттай эсэхийг шалгана уу (хүлээж байна…)",true);'
    + 'if(n>60){msg("Удаж байна — Mac дээрх танигч унтраалттай байж магадгүй. Бичвэрээр бичнэ үү.",true);return}setTimeout(function(){poll(id,n+1)},2000)})'
    + '.catch(function(e){msg("Шалгаж чадсангүй: "+e.message,true)})}'
    + 'function stop(){if(!rec)return;var r=rec;rec=null;clearTimeout(r.to);mic.classList.remove("rec");mic.textContent="🎤";try{r.node.disconnect();r.src.disconnect();r.stream.getTracks().forEach(function(x){x.stop()});r.ctx.close()}catch(e){}'
    + 'var dur=r.chunks.reduce(function(a,c){return a+c.length},0)/r.rate;if(dur<0.6){msg("Хэт богино — дахин оролдоно уу",true);return}'
    + 'msg("Илгээж байна…");var b=wav(r.chunks,r.rate);window.ssRpc("boss_voice_put",{audio_b64:b,sr:16000}).then(function(j){if(!j||j.ok===false)throw new Error((j&&j.error)||"алдаа");msg("Танин байна… (~10–30 сек)");poll(j.id,0)})'
    + '.catch(function(e){msg("Илгээж чадсангүй: "+e.message,true)})}'
    + 'if(mic){if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))mic.style.display="none";'
    + 'mic.addEventListener("click",function(){if(rec){stop();return}if(!window.ssRpc){msg("Хуудсаа дахин ачаална уу",true);return}'
    + 'navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(function(stream){'
    + 'var AC=window.AudioContext||window.webkitAudioContext,ctx=new AC(),src=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(4096,1,1),chunks=[];'
    + 'node.onaudioprocess=function(e){chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))};src.connect(node);node.connect(ctx.destination);'
    + 'rec={ctx:ctx,src:src,node:node,stream:stream,chunks:chunks,rate:ctx.sampleRate,to:setTimeout(stop,90000)};mic.classList.add("rec");mic.textContent="■";msg("Ярьж байна… дуусмагц ■ дарна уу (≤90 сек)")})'
    + '.catch(function(){msg("Микрофон ашиглах зөвшөөрөл өгөөгүй байна",true)})})}'
    + 'function send(){var v=(t.value||"").trim();if(v.length<3){m.className="agbmsg err";m.textContent="Даалгавраа бичнэ үү";return}'
    + 'if(!window.ssRpc){m.className="agbmsg err";m.textContent="Хуудсаа дахин ачаална уу";return}g.disabled=true;g.textContent="…";'
    + 'window.ssRpc("boss_say",{text:v,voice:voice,voice_id:vid}).then(function(j){if(!j||j.ok===false)throw new Error(j&&j.error==="limit"?"24 цагт 30-аас олон даалгавар":(j&&j.error)||"алдаа");'
    + 't.value="";voice=false;vid=null;m.className="agbmsg";m.textContent="✓ Дараалалд орлоо (#"+j.id+") — менежер дараагийн ажиллагаандаа авна";})'
    + '.catch(function(e){m.className="agbmsg err";m.textContent="Илгээж чадсангүй: "+e.message}).then(function(){g.disabled=false;g.textContent="Илгээх"})}'
    + 'g.addEventListener("click",send);t.addEventListener("keydown",function(e){if(e.key==="Enter"&&(e.metaKey||e.ctrlKey))send()});})();</script>');
  o('<script>document.querySelectorAll(".agaq .agab button").forEach(function(b){b.addEventListener("click",function(){'
    + 'var row=b.closest(".agaq"),id=row.dataset.id,d=b.dataset.d,note="";'
    + 'if(d==="reject"){note=prompt("Яагаад татгалзаж байна вэ? (заавал биш)")||"";}'
    + 'if(!window.ssRpc){alert("Хуудсаа дахин ачаална уу");return}'
    + 'row.querySelectorAll("button").forEach(function(x){x.disabled=true});b.textContent="…";'
    + 'window.ssRpc("work_queue_decide",{id:id,decision:d,note:note}).then(function(j){if(!j||j.ok===false)throw new Error((j&&j.error)||"алдаа");'
    + 'row.innerHTML="<div><b>"+(d==="approve"?"✓ Зөвшөөрсөн":"✗ Татгалзсан")+" — менежер дараагийн ажиллагаандаа авна</b></div>";})'
    + '.catch(function(e){row.querySelectorAll("button").forEach(function(x){x.disabled=false});b.textContent=d==="approve"?"✓ Зөвшөөрөх":"✗ Татгалзах";alert("Хадгалж чадсангүй: "+e.message)});'
    + '})});</script>');
  o('</body></html>');
  return out.join('');
}
if (typeof module !== 'undefined') module.exports = { renderAgents };
