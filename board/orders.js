/* Самбар · ЗАХИАЛГА (блок C1, 2026-10-03)
   Өгөгдөл: ?view=orders2 → orders_page(p) (шүүлт = URL query бүхэлдээ), extra districts → district_list().
   Үнэн = order_stage(): захиалга = ХАЯГТАЙ (order|confirmed|delivered|paid); утас/нэр л үлдээсэн = СОНИРХОЛ (lead).
   Эзний шийдвэр (10-03): LOSS → сонирхогчид юу ч явахгүй; WIN → бараа ирэхэд эзэн ӨӨРӨӨ залгаж
   «хаяг оруулах → батлах» эсвэл «цуцлах». Товч бүр = POST action=order → order_action v2 (SQL дотроо B1 функцүүд). */
function renderOrders(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const tq = themeQ ? '&theme=' + themeQ : '';
  const A = (v) => (Array.isArray(v) ? v : []);
  const n = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '';
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mnt = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') + '₮' : '—');
  const big = (v) => { if (!has(v)) return '—'; const x = n(v); return x >= 1e6 ? (x / 1e6).toFixed(2).replace(/\.?0+$/, '') + ' сая' : Math.round(x).toLocaleString('en-US'); };
  const dt = (s) => { if (!s) return '—'; const t = new Date(s); if (isNaN(t)) return String(s).slice(0, 10); return t.toLocaleString('en-GB', { timeZone: 'Asia/Ulaanbaatar', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ''); };
  const day = (s) => { if (!s) return '—'; const t = new Date(s); if (isNaN(t)) return String(s).slice(5, 10); return t.toLocaleString('en-GB', { timeZone: 'Asia/Ulaanbaatar', month: '2-digit', day: '2-digit' }); };
  const ago = (s) => { if (!s) return ''; const h = (Date.now() - new Date(s).getTime()) / 36e5; return h < 1 ? Math.round(h * 60) + ' мин' : h < 48 ? Math.round(h) + ' цаг' : Math.round(h / 24) + ' хоног'; };

  const C = d.counts || {}, F = d.facets || {}, FL = d.filters || {};
  const O_ALL = A(d.orders), CALL_ALL = A(d.call_list);
  // WT (2026-12-07, эзэн): бараа нь ирээгүй тест/урьдчилсан барааны нээлттэй мөрийг үндсэн табуудаас салгаж «⏳ Ирэхийг хүлээж» табд харуулна.
  // Бараа live болох эсвэл нөөцтэй (stock_ok) болмогц мөр үндсэн табууд руу өөрөө буцна. Хайлт (?q=) хийхэд бүгд хуучнаараа харагдана.
  const isArrive = (r) => !has(Q.q) && (r.mode === 'test' || r.mode === 'preorder') && !r.stock_ok && ['lead', 'order', 'confirmed'].indexOf(r.stage) >= 0 && !r.shipped_at;
  const ARRV = O_ALL.filter(isArrive), ARRV_ID = {};
  ARRV.forEach((r) => { ARRV_ID[r.order_id] = 1; });
  const O = O_ALL.filter((r) => !ARRV_ID[r.order_id]), CALL = CALL_ALL.filter((r) => !(r && ARRV_ID[r.order_id]));
  const arrN = (f) => ARRV.filter(f).length;
  const CK = { lead: n(C.lead) - arrN((r) => r.stage === 'lead'), confirmed: n(C.confirmed) - arrN((r) => r.stage === 'confirmed'), call_ready: n(C.call_ready) - arrN((r) => r.stage === 'lead' && r.call_ready) };
  const LS = d.lead_sms && typeof d.lead_sms === 'object' ? d.lead_sms : {}, LST = d.lead_sms_stat || {};   /* NK 12/02: сонирхолд хаяг асуух SMS */
  const DIST = A(Array.isArray(d.districts) ? d.districts : d.districts && (d.districts.districts || d.districts.body) || []); // C1b: district_list() → {districts:[…]}
  const SPLIT = (d.districts && !Array.isArray(d.districts) && d.districts.split) || {};   /* NXS2 (12/21): Nexpress хоёр хуваасан хороо → талууд */
  const addressed = O.filter((r) => ['order', 'confirmed', 'delivered', 'paid'].indexOf(r.stage) >= 0);
  const leads = O.filter((r) => r.stage === 'lead');
  // HG (11-13): сайтын машин шалгагчаас «утсаа үлдээсэн» хүмүүс (web_callbacks, status new). Захиалга БИШ — SMS/зарын тоонд орохгүй.
  const CBK = A(d.callbacks).filter((c) => c && typeof c === 'object' && has(c.phone));
  // HW (11-16, эзэн): өнгө/размер сонгосон ч утсаа үлдээгээгүй чат — чатаар нь бичиж утас авна (захиалга БИШ)
  const NOPH = A(d.nophone).filter((c) => c && typeof c === 'object');
  // 10/25 (эзэн): сонирхлыг багцаар «архивлах» = цуцлалт (түгжсэн бараа нөөцөд буцна), бүртгэл устахгүй → 🗄 Архив хэсэгт, «Сэргээх» боломжтой.
  const isArch = (r) => r.stage === 'cancelled' && /цуцлав: архив/.test(String(r.confirm_note || '')); // CG: хаягтай боловч SMS/төлбөрт хариугүй (автомат) мөр мөн энд
  const archived = O.filter(isArch).sort((a, b) => new Date(b.cancelled_at || b.placed_at) - new Date(a.cancelled_at || a.placed_at));
  const others = O.filter((r) => ['cancelled', 'test', 'duplicate'].indexOf(r.stage) >= 0 && !isArch(r));
  // S8 ОРОН НУТАГ: 100% урьдчилж төлнө. Идэвхтэй = хаягтай, ачаагүй. Эдгээр нь дээд талын тусдаа блокт гарна.
  const ubDate = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Ulaanbaatar' });
  const TODAY = ubDate(Date.now()), TOMORROW = ubDate(Date.now() + 864e5);
  // DA2 (2026-10-30, эзэн): Nexpress-ийн өдрийн хаалт. DB nx_cutoff_min()-тэй ИЖИЛ байх ёстой (716 = 11:56 → 11:55:59 хүртэл баталсан = өнөөдөр).
  const NX_CUT = 716, NX_CUT_TXT = '11:55';
  const ubMin = (() => { const p = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Ulaanbaatar', hour12: false }).split(':'); return (+p[0]) * 60 + (+p[1]); })();
  // NXO1 (2026-12-25, эзэн): Nexpress ажиллахгүй өдрүүд DB `nx_off_days`-ээс ирнэ (d.queue.nx_off); nx_closed = серверийн бэлэн өгүүлбэр (хаалтгүй үед null)
  const NX_OFF = (d.queue && d.queue.nx_off) || [], NX_CLOSED = (d.queue && d.queue.nx_closed) || '';
  const nxOpen = (iso) => { let x = iso; for (let i = 0; i < 31 && NX_OFF.indexOf(x) >= 0; i++) x = ubDate(Date.parse(x + 'T12:00:00+08:00') + 864e5); return x; };
  const NXDAY = nxOpen(ubMin < NX_CUT ? TODAY : TOMORROW);
  const cutBanner = () => { if (NX_CLOSED) return '<div class="sm" style="margin:6px 0 10px;padding:8px 10px;border-radius:10px;background:rgba(234,88,12,.12)">⏸ <b>' + esc(NX_CLOSED) + '</b></div>';
    const left = NX_CUT - ubMin; const hm = String(Math.floor(ubMin / 60)).padStart(2, '0') + ':' + String(ubMin % 60).padStart(2, '0');
    return '<div class="sm" style="margin:6px 0 10px;padding:8px 10px;border-radius:10px;background:' + (left > 0 && left <= 30 ? 'rgba(234,88,12,.12)' : left > 0 ? 'rgba(22,101,52,.08)' : 'rgba(100,116,139,.10)') + '">⏰ <b>Nexpress-ийн өдрийн хаалт ' + NX_CUT_TXT + '</b> · одоо ' + hm + ' (УБ) → '
      + (left > 0 ? 'одоо баталсан захиалга <b>ӨНӨӨДӨР</b> явна' + (left <= 30 ? ' · <b>' + left + ' минут үлдлээ</b>' : '') + '. Хуваарьт Claude 11:40-өөс 11:57 хүртэл минут тутам шинэ баталгааг шалгаж бүртгэнэ.'
        : 'хаалт өнгөрсөн — одоо баталсан захиалга <b>МАРГААШ (' + TOMORROW.slice(5).replace('-', '/') + ')</b> автоматаар явна.') + ' <span class="mut">(хуудсыг дахин ачаалж цагийг шинэчилнэ)</span></div>'; };
  const WD = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
  const dLabel = (iso) => { const t = new Date(iso + 'T12:00:00+08:00'); return iso.slice(5).replace('-', '/') + ' ' + WD[t.getUTCDay()] + (iso === TODAY ? ' · ӨНӨӨДӨР (' + NX_CUT_TXT + ' хүртэл баталсан)' : iso === TOMORROW ? ' · маргааш' : iso === ubDate(Date.now() + 2 * 864e5) ? ' · нөгөөдөр' : ''); };
  const isAct = (r) => r.is_rural && ['order', 'confirmed'].indexOf(r.stage) >= 0 && !r.shipped_at;
  const ruralAct = O.filter(isAct);
  const rWait = ruralAct.filter((r) => !r.prepaid_at && !r.stock_ok);
  const rPay = ruralAct.filter((r) => !r.prepaid_at && r.stock_ok)
    .sort((a, b) => (b.placed_mode === 'live' ? 1 : 0) - (a.placed_mode === 'live' ? 1 : 0) || new Date(a.placed_at) - new Date(b.placed_at));
  // CZ5 (2026-10-30, эзэн): батлаагүй орон нутаг Nexpress/түгээлтэд ОРОХГҮЙ — залгаж «✓ Баталсан» дарсны дараа л
  const rCall = rPay.filter((r) => r.stage !== 'confirmed');
  const rOk = rPay.filter((r) => r.stage === 'confirmed');
  // CZ7 (2026-10-30, эзэн): орон нутагт ч «хэдэнд явуулах» өдөр. Хоосон = дараагийн бүртгэлд (11:19); өдөр сонговол тэр өглөө Nexpress-д бүртгэнэ.
  const rDate = (r) => '<label class="dlv' + (r.deliver_on ? ' set' : '') + '">📅 явуулах өдөр: <input type="date" class="dlvi" data-id="' + esc(r.order_id) + '" value="' + esc(r.deliver_on || '') + '" min="' + TODAY + '" title="Хоосон = дараагийн бүртгэл (өдөр бүр 11:19). Өдөр сонговол тэр өглөө Nexpress-д бүртгэнэ."></label>'
    + (r.deliver_on && r.deliver_on > TODAY ? '<span class="pill warn">⏳ ' + esc(r.deliver_on.slice(5).replace('-', '/')) + '-нд бүртгэнэ</span>' : (r.deliver_on ? '' : '<span class="sm mut">хоосон = дараагийн бүртгэлд</span>'));
  const rShip = ruralAct.filter((r) => r.prepaid_at).sort((a, b) => new Date(a.prepaid_at) - new Date(b.prepaid_at));
  // CZ (2026-10-29, эзэн): Gyals-д цаашид өгөхгүй → «Nexpress-д бүртгэх» = дараалалд (do=nexpress); хуваарьт Claude (Haiku, Mac+Chrome) 11:40-д
  // Nexpress вэбэд бүртгээд courier_queue_done → shipped (carrier nexpress, tracking = Nexpress дугаар). d.queue = courier_queue_view().
  const NXQ = {}; ((d.queue && d.queue.rows) || []).forEach((q) => { NXQ[q.order_id] = q; });
  /* NS2 (2026-12-13): Nexpress-ийн агуулахад чөлөөт бараа хүрэлцэхгүй тул дараалалд оруулаагүй захиалга */
  const NXH = {}; ((d.queue && d.queue.holds) || []).forEach((h) => { NXH[h.order_id] = h; });
  const holdPill = (r) => { const h = NXH[r.order_id]; if (!h) return ''; return '<span class="pill warn" title="Манай системд үлдэгдэл бий ч Nexpress-ийн агуулахад одоо алга (цуцлагдсан бараа жолоочоор буцаж яваа байж магадгүй). Nexpress тоолгоор бараа нэмэгдмэгц автоматаар дараалалд орно. Яаралтай бол залгаж өөр размер санал болгох эсвэл «📦 Nexpress-д бүртгэх» гараар.">⏸ Nexpress-д ' + esc(((h.short || [])[0] || {}).ext_name || 'бараа') + ' алга — ирмэгц автоматаар</span> '; };
  const qPill = (r) => { const q = NXQ[r.order_id]; if (!q) return ''; if (q.registered_at) return '<span class="pill ok" title="Nexpress-д бүртгэгдсэн ' + esc(day(q.registered_at)) + '">Nexpress ' + esc(q.external_id || '✓') + '</span>';
    /* NXK1 (2026-12-20): шалтгааныг ИЛ бичнэ (утсан дээр title харагддаггүй). q.why = courier_queue_view-ийн тайлбар: хороо хуваагдсан / хүргэлтгүй хороо / маргааш тусдаа хүргэлт */
    const why = q.why || q.last_error || '';
    const pill = q.why_kind === 'hold' ? '<span class="pill info">⏳ Nexpress — ' + (NX_CLOSED && why === NX_CLOSED ? 'хаалттай өдөр' : 'маргааш өглөө') + '</span>'
      : why ? '<span class="pill crit">⚠ Nexpress-д бүртгэгдээгүй' + (q.last_error && q.attempts > 1 ? ' ×' + q.attempts : '') + '</span>'
      : '<span class="pill info" title="Хуваарьт ажил цаг тутам :40-д Nexpress-д бүртгэнэ (12:00-ийн хаалтаас өмнө 11:20, 11:40)">⏳ Nexpress дараалалд</span>';
    return pill + ' <button class="btn oa" data-id="' + esc(r.order_id) + '" data-do="nexpress_undo" title="Дарааллаас хасах">болих</button>'
      + (why ? '<span class="nxwhy' + (q.why_kind === 'hold' ? ' hold' : '') + '">' + esc(why) + '</span>' : ''); };
  const nxBtn = (r) => NXQ[r.order_id] && !NXQ[r.order_id].registered_at ? qPill(r)
    : (NXH[r.order_id] ? holdPill(r) : autoPill(r)) + '<button class="btn go oa" data-id="' + esc(r.order_id) + '" data-do="nexpress" title="Nexpress бүртгэлийн дараалалд — 11:40-д автоматаар бүртгэнэ">📦 Nexpress-д бүртгэх</button>';
  // CZ9 (2026-10-30, эзэн): автомат дараалал — pg_cron 11:35/11:39-д courier_queue_autofill() ижил дүрмээр нэмнэ; энд зөвхөн урьдчилан харуулна
  const nxAuto = (r) => ['order', 'confirmed'].indexOf(r.stage) >= 0 && !r.shipped_at && r.has_address && !!(r.stock_ready_at || r.stock_ok)
    && (r.is_rural ? (r.stage === 'confirmed' || !!r.prepaid_at) : ((r.stage === 'confirmed' || r.placed_mode === 'live') && !(r.pay_requested_at && !r.prepaid_at)));
  const autoPill = (r) => (nxAuto(r) && !NXQ[r.order_id] ? '<span class="pill info" title="Товч дарахгүй ч 11:35–11:55-д дараалалд орж Nexpress-д бүртгэгдэнэ (' + NX_CUT_TXT + ' хүртэл баталсан = өнөөдөр). Өөр өдөр явуулах бол 📅 сонго, явуулахгүй бол Цуцлах.">⏱ автоматаар · ' + ((r.deliver_on || NXDAY) > TODAY ? (r.deliver_on || NXDAY).slice(5).replace('-', '/') : 'өнөөдөр') + '</span> ' : '');
  const callBtn = (r) => (has(r.phone) ? '<button class="btn go cb" data-tel="' + esc(r.phone) + '" title="Дугаарыг хуулаад залгана">📞 Залгах</button> ' : '');
  const SRC = { ad: 'зар', web: 'вэб', chat: 'чат', ig: 'IG чат', comment: 'сэтгэгдэл', fb: 'FB', bio: 'bio холбоос', organic: 'органик' };
  const STG = { lead: 'сонирхол', order: 'хаягтай', confirmed: 'баталгаажсан', delivered: 'хүргэгдсэн', paid: 'төлсөн', cancelled: 'цуцлагдсан', test: 'тест', duplicate: 'давхардал' };
  const anyFilter = ['slug', 'product_id', 'page_id', 'creative_id', 'source', 'test_id', 'stage', 'q', 'from', 'to', 'include_test'].some((k) => has(Q[k]));

  const out = [];
  // v3 (2026-10-22): хэсгүүдийг таб болгоно — буферт зурж, төгсгөлд нэг л таб харагдана. Хэсэг бүрийн агуулга хэвээр.
  const T = { main: [], dsp: [], nx: [], rural: [], wait: [], lead: [], arr: [], other: [] };
  let cur = out;
  const o = (s) => cur.push(s);
  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Захиалга</title>');
  o('<style>'
    + '.w{max-width:1240px;margin:0 auto;padding:14px 16px 60px}'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0 10px}.kp div{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:10px 12px}.kp b{display:block;font-size:22px;line-height:1.1}.kp span{font-size:11.5px;color:var(--mut)}.kp .warn b{color:var(--warn,#b45309)}.kp .crit b{color:var(--crit,#b91c1c)}.kp .ok b{color:#2f7d4f}.kp .info b{color:var(--blue,#1f5fb0)}'
    + '.flt{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:10px 12px;margin:8px 0 14px}.flt select,.flt input{box-sizing:border-box;padding:6px 8px;border:1px solid var(--ln2);border-radius:8px;background:var(--bg);color:var(--ink);font:12.5px system-ui,sans-serif;max-width:100%}.flt label{font-size:12px;color:var(--mut);display:flex;gap:4px;align-items:center}.flt .sep{flex-basis:100%;height:0}'
    + 'table.ot{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12.5px;background:var(--s1);border:1px solid var(--ln);border-radius:12px;overflow:hidden}table.ot th{background:var(--s2);text-align:left;padding:8px 8px;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--mut)}table.ot td{padding:8px;border-top:1px solid var(--ln3);vertical-align:top;overflow-wrap:anywhere;white-space:normal;border-bottom:0}table.ot tr.done td{color:var(--mut)}table.ot tr.call td{background:rgba(31,95,176,.07)}table.ot tr.urg td{background:rgba(220,38,38,.11)}table.ot tr.urg td:first-child{box-shadow:inset 4px 0 0 #dc2626}.rural{border:1px solid rgba(180,83,9,.35);border-radius:14px;padding:6px 12px 12px;margin:14px 0 18px;background:rgba(180,83,9,.04)}.rural h3{font-size:13.5px;margin:12px 0 6px}'
    + '.pill{display:inline-block;max-width:100%;white-space:normal;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:600;background:var(--s2);color:var(--ink2);margin:1px 2px 1px 0}.pill.ok{background:rgba(34,197,94,.16);color:#2e9a5a}.pill.warn{background:rgba(245,158,11,.18);color:#c27a06}.pill.crit{background:rgba(239,68,68,.16);color:#d64b4b}.pill.info{background:rgba(59,130,246,.16);color:#4f8ddc}.pill.gold{background:var(--gold-a);color:var(--gold)}'
    + '.btn{padding:5px 9px;border:1px solid var(--ln2);border-radius:8px;background:var(--s1);color:var(--ink);font:600 12px system-ui,sans-serif;cursor:pointer;margin:1px 2px 1px 0}.btn.go{background:var(--ink);color:var(--bg);border-color:var(--ink)}.btn.stop{color:#d64b4b;border-color:rgba(239,68,68,.45)}.btn:disabled{opacity:.5;cursor:default}'
    + '.tw{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:12px}td.acts{white-space:normal}@media(max-width:820px){table.ot{table-layout:auto;min-width:900px}}'
    + '.frm{display:none;margin-top:6px;padding:8px;background:var(--s2);border-radius:8px}.frm.on{display:block}.frm input,.frm select{box-sizing:border-box;padding:6px 8px;border:1px solid var(--ln2);border-radius:6px;background:var(--bg);color:var(--ink);font:13px system-ui,sans-serif;margin:2px 4px 2px 0;max-width:100%}.frm select.dsel{min-width:min(210px,100%)}.frm .sug{margin-top:4px}.frm .sug button{margin:2px}'
    + '.nxwhy{display:block;margin:4px 0 2px;padding:5px 8px;border-left:3px solid var(--crit);border-radius:6px;background:rgba(239,68,68,.08);font-size:12px;line-height:1.4;color:var(--ink);white-space:normal;max-width:460px}.nxwhy.hold{border-left-color:#4f8ddc;background:rgba(59,130,246,.08)}'
    + '.dlv{display:block;margin-top:5px;font-size:11.5px;color:var(--mut)}.dlv input{box-sizing:border-box;padding:3px 5px;border:1px solid var(--ln2);border-radius:6px;background:var(--bg);color:var(--ink);font:12px system-ui,sans-serif;max-width:100%}.dlv.set{color:#2e9a5a;font-weight:600}.gxbar{margin:6px 0 14px;padding:8px 12px;border:1px dashed var(--ln2);border-radius:10px;font-size:12.5px}.gxbar table{margin-top:8px;font-size:12px;border-collapse:collapse;width:100%}.gxbar td,.gxbar th{border-top:1px solid var(--ln3);padding:4px 6px;text-align:left}.dsp{border:1px solid rgba(34,197,94,.35);border-radius:14px;padding:6px 12px 12px;margin:14px 0 18px;background:rgba(34,197,94,.04)}.dsp h3{font-size:13.5px;margin:12px 0 6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}tr.tch td{background:rgba(34,197,94,.10)!important}tr.tch td:first-child{box-shadow:inset 5px 0 0 #22c55e}tr.tlast td{background:rgba(34,197,94,.24)!important}tr.tlast td:first-child{box-shadow:inset 8px 0 0 #16a34a}.tchb{font-size:11px;padding:2px 7px;margin-top:4px}tr.tch .tchb{background:#16a34a;color:#fff;border-color:#16a34a}.tlastb{display:inline-block;margin-top:3px;padding:1px 6px;border-radius:999px;background:#16a34a;color:#fff;font-size:10.5px;font-weight:700}.tchbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--mut);margin:4px 0 8px}td.stk{font-size:11.5px;line-height:1.45}td.stk .ok{color:#2e9a5a;font-weight:700}td.stk .no{color:#d64b4b;font-weight:700}td.stk .sg{display:block;margin-top:3px;color:var(--mut)}td.stk .sg b{color:var(--ink2);font-weight:600}.frm.sku select{min-width:180px}'
    + '.out{display:none;margin:6px 0;font-size:12.5px}.out.on{display:block}#otoast.on{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9500;margin:0;box-sizing:border-box;width:max-content;max-width:min(640px,calc(100vw - 28px));padding:11px 16px;border-radius:14px;background:var(--ink);color:var(--bg);font-size:13.5px;font-weight:600;line-height:1.4;box-shadow:0 10px 34px rgba(0,0,0,.4);cursor:pointer}#otoast.bad{background:#b3261e;color:#fff}tr.sv{opacity:.45}.mut{color:var(--mut)}.sm{font-size:11.5px}'
    + 'h2{font-size:15px;margin:22px 0 8px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}h2 .cnt{font-size:12px;color:var(--mut);font-weight:500}'
    + 'details.more{margin-top:4px}details.more summary{cursor:pointer;font-size:11.5px;color:var(--mut)}details.more div{font-size:11.5px;color:var(--ink2);margin-top:3px}'
    + '.wcr{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding:10px 12px;margin:0 0 8px;background:var(--s1);border:1px solid var(--ln);border-radius:12px}.wcm{flex:1 1 190px;min-width:0;font-size:13.5px;line-height:1.45}.wcm b{font-size:15px;letter-spacing:.02em}.wca{display:flex;flex-wrap:wrap;gap:6px}'
    + '.callbox{background:rgba(31,95,176,.08);border:1px solid rgba(31,95,176,.35);border-radius:12px;padding:10px 12px;margin:8px 0 12px;font-size:13px}.callbox b{display:block;margin-bottom:4px}'
    + 'footer{margin:26px 0 10px;font-size:12px;color:var(--mut)}'
    /* v3 (2026-10-22): тоо = холбоос, шүүлт хураангуй, табууд, нэг гол товч + ⋯ цэс, хаяг 2 мөр */
    + '.kp a{display:block;color:inherit;text-decoration:none;transition:border-color .15s}.kp a:hover{border-color:var(--ln2)}.kp a.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}'
    + '.fbox{margin:8px 0 12px}.fbox>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fbox>summary::-webkit-details-marker{display:none}.fbox .chips{display:inline-flex;gap:4px;flex-wrap:wrap;align-items:center}.fbox[open] .flt{margin-top:8px}'
    + '.otabs{display:flex;gap:4px;flex-wrap:wrap;margin:12px 0 10px;padding:4px;background:var(--s2);border-radius:12px}.otb{flex:1 1 auto;min-width:120px;padding:9px 12px;border:0;border-radius:9px;background:transparent;color:var(--ink2);font:600 13px system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px}.otb b{font-size:14px;color:var(--ink)}.otb .sm{font-weight:500;color:var(--mut)}.otb.on{background:var(--s1);color:var(--ink);box-shadow:0 1px 4px rgba(0,0,0,.08)}.otb[data-urg] b{color:#d64b4b}'
    + '.pane{display:none}.pane.on{display:block}'
    + '.arv-v{background:var(--s1);border:1px solid var(--ln);border-left:3px solid var(--f3);border-radius:9px;padding:11px 14px;margin:0 0 12px;font-size:13.5px}.arv{background:var(--s1);border:1px solid var(--ln);border-radius:14px;margin:0 0 12px;overflow:hidden}.arv-h{display:grid;grid-template-columns:1.4fr repeat(4,1fr);gap:12px;align-items:center;padding:14px 16px}.arv-n{font-weight:700;font-size:15px}.arv-s{font-size:11.5px;color:var(--mut);margin-top:2px}.arv-k b{display:block;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}.arv-k span{font-size:11px;color:var(--mut)}.arv details>summary{cursor:pointer;padding:9px 16px;border-top:1px solid var(--ln);font-size:12.5px;color:var(--gold);font-weight:650}@media(max-width:700px){.arv-h{grid-template-columns:1fr 1fr}.arv-h>div:first-child{grid-column:1/-1}}'
    + '.menu{display:inline-block;vertical-align:top}.menu>summary{list-style:none;display:inline-block;padding:5px 9px}.menu>summary::-webkit-details-marker{display:none}.menu .mi{display:flex;flex-wrap:wrap;gap:2px;margin-top:4px;padding:5px;background:var(--s2);border-radius:8px}'
    + '.adr{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer}.adr.open{display:block;-webkit-line-clamp:unset}'
    + '@media(max-width:620px){.otb{min-width:46%}}'
    + '</style></head><body><div class="w">');

  // ── толгой + навигаци (C0: Нүүр·Тест / Захиалга / Мөнгө / Нөөц·PO / Судалгаа)
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Starshopping</div>');
  o('<div class="bs">захиалга · ' + esc(String(d.generated_at || '').replace('T', ' ').slice(0, 16)) + ' UTC</div></div>');
  o('<div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(ssNav('orders', themeQ));

  // IL (11-16, аудит Е): «Шалгах» мөр — чатын менежерийн «хүн хэрэгтэй» (зэрэг 3) олдворыг эзний өдөр тутмын хуудсанд харуулна.
  //   Өгөгдөл: d.chat = cm_board (app.js extra). Олдвор байхгүй / өгөгдөл ирээгүй бол юу ч зурахгүй. Зөвхөн унших — үйлдэл хийхгүй.
  (function () {
    const CH = d.chat && typeof d.chat === 'object' && d.chat.ok ? d.chat : null;
    if (!CH) return;
    const KN = { exchange: 'солилт хүссэн', unanswered: 'хариугүй үлдсэн', open_turn: 'ээлж хаагдаагүй', order_guard: 'захиалга ≠ чат', reg_fail: 'бүртгэл/хаяг хадгалагдаагүй', phone_no_lead: 'утас өгсөн — захиалгагүй' };
    const seen = {}, rows = [];
    A(CH.todo).forEach((x) => { if (!x || n(x.sev) < 3) return; const key = String(x.phone || x.conv || x.order_id || rows.length); if (seen[key]) return; seen[key] = 1; rows.push(x); });
    if (!rows.length) return;
    const cq = themeQ ? '&theme=' + themeQ : '';
    const one = (x) => {
      const nm = esc(x.who || x.phone || 'нэр бүртгэгдээгүй') + (x.who && x.phone ? ' · ' + esc(x.phone) : '');
      const kn = KN[x.k] ? ' <span style="color:var(--mut)">(' + KN[x.k] + ')</span>' : '';
      return (x.phone ? '<a href="/board/?view=orders&q=' + encodeURIComponent(x.phone) + cq + '"><b>' + nm + '</b></a>' : '<b>' + nm + '</b>') + kn;
    };
    o('<div class="al crit" style="margin:10px 0 4px;flex-wrap:wrap"><span class="tag">Шалгах</span><span style="flex:1;min-width:220px">Чат: <b>' + rows.length + ' яриа</b> хүн хүлээж байна — '
      + rows.slice(0, 4).map(one).join(' · ') + (rows.length > 4 ? ' · +' + (rows.length - 4) : '')
      + '</span><a href="/board/?view=chat' + cq + '" style="flex:none;font-weight:700">Чат хуудас →</a></div>');
  })();

  // ── NE (12/01): «Үнэ дурдсан сэтгэгдэл» (FB + IG) — comment-guard (Edge) үнэ/хямд эх сурвалж дурдсан сэтгэгдлийг автоматаар НУУСАН. Өгөгдөл: d.cguard = cg_board (app.js extra).
  //   Товч: «Facebook-т нээх» (эзэн устгана) · «Устгасан ✓» → cg_act done · «Буруу таньсан» → cg_act fp (Edge буцааж гаргана). Facebook-оос устгавал систем өөрөө хасна.
  (() => {
    const CG = d.cguard && typeof d.cguard === 'object' && d.cguard.ok ? d.cguard : null;
    if (!CG) return;
    /* NG1 01/02: сөрөг сэтгэгдэл — CG.neg (verdict attack = гүтгэлэг, автоматаар нуусан · complaint = гомдол / эргэлзээ, нуугаагүй — эзэн хариулна). CG.open = үнэ дурдсан (хуучнаараа). */
    const NEG = Array.isArray(CG.neg) ? CG.neg : [], LEAK = Array.isArray(CG.open) ? CG.open : [];
    if (!LEAK.length && !NEG.length) {   /* NJ 12/02: үнэ дурдсан сэтгэгдэл алга үед ч хамгаалагч ажиллаж байгааг нэг мөрөөр харуулна */
      const n7 = CG.n7 || {}, lc = CG.last_check ? new Date(CG.last_check) : null;
      const lct = lc && !isNaN(lc) ? String(lc.getMonth() + 1).padStart(2, '0') + '/' + String(lc.getDate()).padStart(2, '0') + ' ' + String(lc.getHours()).padStart(2, '0') + ':' + String(lc.getMinutes()).padStart(2, '0') : '—';
      o('<div style="margin:8px 0 2px;font-size:12.5px;color:var(--mut)">💬 Сэтгэгдлийн хамгаалагч: 7 хоногт <b>' + (Number(n7.checked) || 0) + '</b> сэтгэгдэл шалгасан (IG ' + (Number(n7.ig) || 0) + ') · үнэ дурдсан <b>0</b> · сөрөг <b>0</b> · сүүлд ' + lct + '</div>');
      return;
    }
    o('<style>.cgx{border:1px solid var(--ln2);border-left:4px solid var(--crit);border-radius:12px;background:var(--s1);padding:12px 14px;margin:10px 0 4px}'
      + '.cgx .cgh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:8px}.cgx .cgh b{font-size:15px}.cgx .cgh span{font-size:12px;color:var(--mut)}'
      + '.cgx .cgr{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--ln3)}'
      + '.cgx .cgw b{display:block;font-size:13px;overflow-wrap:anywhere}.cgx .cgw span{font-size:11.5px;color:var(--mut)}'
      + '.cgx .cgt{font-size:13px;min-width:0}.cgx .cgt q{display:block;background:var(--s2);border-radius:8px;padding:6px 9px;quotes:none;overflow-wrap:anywhere}'
      + '.cgx .cgt small{display:block;color:var(--mut);font-size:11.5px;margin-top:4px}'
      + '.cgx .cgs{display:inline-block;font-size:11px;padding:2px 8px;border-radius:99px;border:1px solid var(--warn);color:var(--warn);margin-right:6px}'
      + '.cgx .cga{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}'
      + '.cgx .cgb{font:inherit;font-size:12.5px;font-weight:600;padding:7px 11px;border-radius:9px;border:1px solid var(--ln2);background:var(--bg);color:var(--ink);text-decoration:none;white-space:nowrap;cursor:pointer}'
      + '.cgx .cgb.p{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
      + '@media(max-width:700px){.cgx .cgr{grid-template-columns:minmax(0,1fr)}.cgx .cga{justify-content:flex-start}}</style>');
    const dt2 = (s) => { const t = new Date(s); return isNaN(t) ? '' : String(t.getMonth() + 1).padStart(2, '0') + '/' + String(t.getDate()).padStart(2, '0') + ' ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); };
    const http = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '');
    const row = (x) => {
      const lnk = http(x.permalink);
      const src = (x.post_title ? '«' + esc(x.post_title) + '»' : 'Пост') + (x.ad_code ? ' · зар ' + esc(x.ad_code) : ' · органик');
      const kd = x.verdict === 'attack' ? 'a' : x.verdict === 'complaint' ? 'c' : 'l', site = x.channel === 'ig' ? 'Instagram' : 'Facebook', pre = kd === 'a' ? 'гүтгэлэг · ' : '';   /* NG1 */
      const tag = kd === 'c' ? '<span class="cgs">гомдол · нуугаагүй</span>'
        : x.hidden ? '<span class="cgs">' + pre + 'нуусан</span>' : '<span class="cgs" style="color:var(--crit);border-color:var(--crit)">' + pre + 'нууж чадсангүй</span>';
      return '<div class="cgr"><div class="cgw"><b>' + esc(x.author || 'нэр мэдэгдэхгүй') + '</b><span>' + dt2(x.at) + ' · ' + site + '</span></div>'
        + '<div class="cgt"><q>' + esc(x.message || '') + '</q><small>' + tag + src + (x.why ? ' · ' + esc(x.why) : '') + '</small></div>'
        + '<div class="cga">' + (lnk ? '<a class="cgb p" href="' + esc(lnk) + '" target="_blank" rel="noopener">' + site + (kd === 'c' ? '-т нээж хариулах ↗' : '-т нээх ↗') + '</a>' : '')
        + (kd === 'c' ? '<button class="cgb cg-x" data-id="' + esc(String(x.id)) + '" data-do="done">Шийдсэн ✓</button>'
          : '<button class="cgb cg-x" data-id="' + esc(String(x.id)) + '" data-do="done">Устгасан ✓</button>'
          + '<button class="cgb cg-x" data-id="' + esc(String(x.id)) + '" data-do="fp">Буруу таньсан</button>') + '</div></div>';
    };
    const nA = NEG.filter((x) => x.verdict === 'attack').length, nC = NEG.length - nA, nH = NEG.filter((x) => x.verdict === 'attack' && x.hidden).length;
    o('<div class="cgx"><div class="cgh">' + (NEG.length
        ? '<b>💬 Анхаарах сэтгэгдэл — ' + (NEG.length + LEAK.length) + '</b><span>' + [nC ? 'гомдол ' + nC + ' (нуугаагүй — хариулна уу)' : '', nA ? 'гүтгэлэг ' + nA + (nH === nA ? ' (автоматаар нуусан)' : ' (нуусан ' + nH + ')') : '', LEAK.length ? 'үнэ дурдсан ' + LEAK.length + ' (автоматаар нуусан)' : ''].filter(Boolean).join(' · ') + '</span>'
        : '<b>💬 Үнэ дурдсан сэтгэгдэл — ' + LEAK.length + '</b><span>автоматаар НУУСАН (бусад хүн харахгүй) · Facebook / Instagram-д ороод устгана уу</span>') + '</div>'
      + NEG.concat(LEAK).slice(0, 30).map(row).join('') + '</div>');
    o('<script>(function(){document.querySelectorAll(".cg-x").forEach(function(b){b.addEventListener("click",function(){if(!window.ssRpc){b.textContent="хуудсаа дахин ачаал";return}var r=b.closest(".cgr");b.disabled=true;'
      + 'window.ssRpc("cg_act",{id:b.dataset.id,do:b.dataset.do}).then(function(j){if(!j||j.ok===false)throw new Error("x");r.style.opacity=".4";r.querySelector(".cga").innerHTML="<span style=\\"font-size:12px\\">"+(b.dataset.do==="fp"?"буцааж гаргаж байна ✓":"тэмдэглэв ✓")+"</span>"})'
      + '.catch(function(){b.disabled=false;b.textContent="алдаа — дахин дар"})})})})();</script>');
  })();

  // ── тоонууд (шүүсэн олонлог)
  // v3: тоо бүр шүүлтүүр — дарвал тэр захиалгууд (URL дээр үлдэнэ). Идэвхтэй нь тодорно.
  const kpLink = (stage, tab) => { const ps = new URLSearchParams(); Object.keys(Q).forEach((k) => { if (k !== 'stage' && k !== 'tab' && k !== 'view' && Q[k] !== '') ps.set(k, Q[k]); }); ps.set('view', 'orders'); if (stage) ps.set('stage', stage); if (tab) ps.set('tab', tab); return '/board/?' + ps.toString().replace(/&/g, '&amp;'); };
  const kpTile = (cls, v, label, stage, tab) => '<a class="' + cls + (Q.stage === stage && stage ? ' on' : '') + '" href="' + kpLink(stage, tab) + '"><b>' + v + '</b><span>' + label + '</span></a>';
  o('<div class="kp">'
    + kpTile('ok', n(C.addressed), 'хаягтай захиалга · ' + big(C.amount_addressed) + '₮', 'addressed', 'main')
    + kpTile(CK.lead ? 'warn' : '', CK.lead, 'сонирхол (утас/нэр л)', 'lead', 'lead')
    + kpTile('', CK.confirmed, 'баталгаажсан', 'confirmed', 'main')
    + kpTile('info', n(C.paid), 'төлсөн · ' + big(C.amount_paid) + '₮', 'paid', 'main')
    + kpTile(n(C.cancelled) ? 'crit' : '', n(C.cancelled), 'цуцлагдсан', 'cancelled', 'other')
    + (CK.call_ready ? kpTile('info', CK.call_ready, 'залгах (WIN/амьд бараа)', 'lead', 'lead') : '')
    + '</div>');

  // ── шүүлт (GET маягт — URL дээр үлдэнэ, хуваалцаж болно)
  const sel = (name, label, items, val, lab) => {
    let h = '<label>' + label + ' <select name="' + name + '"><option value="">бүгд</option>';
    items.forEach((it) => { const v = it.v, t = it.t; h += '<option value="' + esc(v) + '"' + (String(val || '') === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; });
    return h + '</select></label>';
  };
  // v3: шүүлт хураангуй хэлбэрт — идэвхтэй шүүлт байвал нээлттэй, нэрс нь гарчигт.
  const FLBL = { slug: 'бараа', page_id: 'page', creative_id: 'AD', source: 'эх үүсвэр', test_id: 'тест', stage: 'шат', q: 'хайлт', from: 'эхлэх', to: 'дуусах', include_test: 'тест харуулах' };
  const actF = Object.keys(FLBL).filter((k) => has(Q[k])).map((k) => FLBL[k] + ': ' + (k === 'stage' ? (STG[Q[k]] || Q[k]) : Q[k]));
  o('<details class="fbox" data-keep="flt"' + (anyFilter ? ' open' : '') + '><summary><span class="btn">⚙ Шүүлт' + (actF.length ? ' <b>' + actF.length + '</b>' : '') + '</span>' + (actF.length ? '<span class="chips">' + actF.map((x) => '<span class="pill gold">' + esc(x) + '</span>').join('') + '<a class="btn" href="/board/?view=orders' + tq + '" style="text-decoration:none">Цэвэрлэх</a></span>' : '<span class="sm mut">бараа · page · AD · эх үүсвэр · тест · шат · огноо · хайлт</span>') + '</summary>');
  o('<form class="flt" method="get" action="/board/"><input type="hidden" name="view" value="orders">' + (themeQ ? '<input type="hidden" name="theme" value="' + themeQ + '">' : ''));
  o(sel('slug', 'Бараа', A(F.products).map((p) => ({ v: p.slug, t: String(p.name || p.slug).split(' · ')[0] + ' (' + n(p.n) + ')' })), Q.slug));
  o(sel('page_id', 'Page', A(F.pages).map((p) => ({ v: p.page_id, t: p.name + ' (' + n(p.n) + ')' })), Q.page_id));
  o(sel('creative_id', 'AD', A(F.ads).map((a) => ({ v: a.creative_id, t: a.creative_id + ' (' + n(a.n) + ')' })), Q.creative_id));
  o(sel('source', 'Эх үүсвэр', A(F.sources).map((s) => ({ v: s.source, t: (SRC[s.source] || s.source) + ' (' + n(s.n) + ')' })), Q.source));
  o(sel('test_id', 'Тест', A(F.tests).map((t) => ({ v: t.test_id, t: '#' + t.test_id + ' ' + String(t.name || '').slice(0, 24) + (t.result ? ' · ' + t.result.toUpperCase() : '') + ' (' + n(t.n) + ')' })), Q.test_id));
  o(sel('stage', 'Шат', [{ v: 'addressed', t: 'хаягтай (бүгд)' }].concat(['lead', 'order', 'confirmed', 'delivered', 'paid', 'cancelled'].map((s) => ({ v: s, t: STG[s] + (F.stages && has(F.stages[s]) ? ' (' + n(F.stages[s]) + ')' : '') }))), Q.stage));
  o('<label>Огноо <input type="date" name="from" value="' + esc(Q.from || '') + '"> – <input type="date" name="to" value="' + esc(Q.to || '') + '"></label>');
  o('<label>Хайх <input name="q" value="' + esc(Q.q || '') + '" placeholder="утас / нэр / хаяг" size="16"></label>');
  o('<label><input type="checkbox" name="include_test" value="true"' + (Q.include_test === 'true' ? ' checked' : '') + '> тест харуулах</label>');
  o('<button class="btn go">Шүүх</button>' + (anyFilter ? ' <a class="btn" href="/board/?view=orders' + tq + '" style="text-decoration:none">Цэвэрлэх</a>' : '') + '<span class="sm mut" style="margin-left:auto">сүүлийн ' + n(FL.days || 60) + ' хоног' + (Q.from || Q.to ? ' (огноогоор)' : '') + '</span></form></details>');
  o('<div class="out" id="out-o"></div>');

  // ── мөрийн туслахууд
  const srcCell = (r) => {
    const bits = [];
    bits.push('<span class="pill ' + (r.source === 'ad' ? 'gold' : '') + '">' + esc(SRC[r.source] || r.source || '—') + '</span>');
    if (r.creative_id) bits.push('<span class="sm mut">' + esc(r.creative_id) + '</span>');
    else if (r.page_name) bits.push('<span class="sm mut">' + esc(r.page_name) + '</span>');
    return bits.join('<br>');
  };
  const more = (r) => '<details class="more" data-keep="m-' + esc(r.order_id) + '"><summary>дэлгэрэнгүй</summary><div>'
    + 'page: ' + esc(r.page_name || r.page_id || '—') + ' · суваг: ' + esc(r.channel || '—') + (r.test_id ? ' · тест #' + esc(r.test_id) + (r.test_result ? ' (' + esc(r.test_result) + ')' : '') : '') + (r.conv_ref ? ' · ref: ' + esc(r.conv_ref) : '')
    + (r.confirm_note ? '<br>тэмдэглэл: ' + esc(r.confirm_note) : '') + (r.review_reason ? '<br>⚑ ' + esc(r.review_reason) : '') + (r.cancel_reason ? '<br>цуцалсан: ' + esc(r.cancel_reason) : '')
    + '<br><span class="mut">' + esc(r.order_id) + '</span></div></details>';
  const DSET = new Set(DIST);
  const addrForm = (r, withSku) => {
    let h = '<div class="frm" id="f-' + esc(r.order_id) + '">';
    // DA4 (2026-10-30, эзэн): батлахаас өмнө бараа/хувилбар + хүргэх өдөр (хаалтаас хойш бол маргаашаас эхэлнэ)
    if (withSku && canSwap(r)) h += '<div class="sm" style="margin:2px 0 6px">' + skuBtn(r) + ' <span class="mut">← бараа/өнгө/размер/тоо зөв эсэхийг шалга</span></div>';
    if (DIST.length) {
      /* OG1 (2026-12-20): өмнө нь маягт бүрд бүх дүүрэг/хороог (≈220 option × ≈240 маягт = 53,000 элемент, 3.6 MB) бичдэг байсан →
         дахин зурах бүрд хуудас ≈0.9 сек гацдаг байв. Одоо зөвхөн одоогийн утга; бүтэн жагсаалтыг жагсаалтыг нээх мөчид fillD() дүүргэнэ. */
      let cur = r.district && DSET.has(r.district) ? r.district : '';
      if (cur && SPLIT[cur]) { const m = /^(.{1,40}?) тал · /.exec(r.has_address ? (r.address || '') : ''); if (m && SPLIT[cur].indexOf(m[1]) >= 0) cur = cur + '|' + m[1]; }   /* NXS2 */
      h += '<select class="dsel" id="d-' + esc(r.order_id) + '" data-d="' + esc(cur) + '"><option value="">— дүүрэг / хороо —</option>' + (cur ? '<option value="' + esc(cur) + '" selected>' + esc(cur.indexOf('|') > 0 ? cur.replace('|', ' · ') + ' тал' : cur) + '</option>' : '') + '</select> ';
    } else h += '<input list="dl-d" id="d-' + esc(r.order_id) + '" placeholder="Дүүрэг N-р хороо" value="' + esc(r.district || '') + '" size="22"> ';
    h += '<input id="a-' + esc(r.order_id) + '" placeholder="Байр, орц, тоот" value="' + esc((function (a) { const m = /^(.{1,40}?) тал · /.exec(a), sp = SPLIT[r.district]; return DIST.length && m && sp && sp.indexOf(m[1]) >= 0 ? a.slice(m[0].length) : a; })(r.has_address ? (r.address || '') : '')) + '" size="24"> '
      + '<input id="n-' + esc(r.order_id) + '" placeholder="тэмдэглэл (сонголттой)" size="16"> '
      + (r.shipped_at ? '' : '<label class="sm" title="' + (NXDAY > TODAY ? 'Өнөөдрийн Nexpress хаагдсан (' + NX_CUT_TXT + ') — маргаашаас' : NX_CUT_TXT + ' хүртэл баталбал өнөөдөр явна') + '">📅 <input type="date" id="w-' + esc(r.order_id) + '" min="' + NXDAY + '" value="' + esc(r.deliver_on && r.deliver_on > NXDAY ? r.deliver_on : NXDAY) + '"></label> ')
      + '<button class="btn go osave" data-id="' + esc(r.order_id) + '">Хадгалах → батлах</button><div class="sug" id="s-' + esc(r.order_id) + '"></div></div>';
    return h;
  };
  const row = (r, kind) => {
    const st = [];
    // DV (2026-11-02): очиж авах (Наран Билэг · Nexpress) — хаяг шаардлагагүй, хүргэлтийн дараалалд орохгүй
    if (r.pickup) st.push('<span class="pill info" title="Наран Билэг төвөөс өөрөө очиж авна — хаяг асуухгүй, Nexpress-д бүртгэхгүй. Мөнгө Nexpress-ийн тооцоонд «салбараас авсан» гэж орно.">🏬 очиж авна</span>');
    if (r.stage === 'paid') st.push('<span class="pill ok">төлсөн ' + mnt(r.paid_mnt) + ' · ' + day(r.paid_at) + '</span>');
    else if (r.stage === 'delivered') st.push('<span class="pill ok">хүргэгдсэн ' + day(r.delivered_at) + '</span><span class="pill warn">төлбөр бүртгээгүй</span>');
    else if (r.stage === 'cancelled') st.push('<span class="pill crit">цуцлагдсан' + (r.cancelled_at ? ' ' + day(r.cancelled_at) : '') + '</span>');
    else if (r.stage === 'test') st.push('<span class="pill">тест</span>');
    else if (r.stage === 'lead') {
      st.push(r.call_ready ? '<span class="pill info">📞 залгах</span>' : '<span class="pill">хүлээж байна</span>');
      if (LS[r.order_id]) st.push('<span class="pill info" title="Хаяг асуух SMS явсан">💬 SMS ' + dt(LS[r.order_id]) + '</span>');   /* NK */
      if (r.test_result === 'loss') st.push('<span class="pill crit">LOSS бараа</span>');
    } else {
      st.push(r.stage === 'confirmed' ? '<span class="pill ok">баталгаажсан</span>' : '<span class="pill warn">батлаагүй</span>');
      if (r.shipped_at) st.push('<span class="pill info">ачсан ' + day(r.shipped_at) + '</span>');
      else if (r.stock_ready_at) st.push('<span class="pill info">бараа бэлэн</span>');
      else st.push('<span class="pill">' + (r.mode === 'live' ? 'нөөцөөс' : 'бараа ирээгүй') + '</span>');
      if (r.gyals_listed_at) st.push('<span class="pill">Gyals ' + day(r.gyals_listed_at) + '</span>');
      if (r.prepaid_at) st.push('<span class="pill ok">урьдчилж төлсөн ' + day(r.prepaid_at) + '</span>');
      // CP (2026-10-27, эзэн): УБ урьдчилгаа (PickPack г.м.) — мөнгө орохоос өмнө Gyals-д өгөхгүй
      else if (!r.is_rural && r.pay_requested_at && !r.shipped_at) st.push('<span class="pill warn" title="Урьдчилгааны SMS явсан — мөнгө орохоос өмнө түгээлтэд орохгүй">💳 урьдчилгаа хүлээж буй · ' + esc(ago(r.pay_requested_at)) + '</span>');
      if (r.deliver_sms_at) st.push('<span class="pill info">💬 SMS ' + dt(r.deliver_sms_at) + '</span>');
    }
    // FO (2026-11-07): суулгах заавар reel-ийн холбоос явсан эсэх (чат эсвэл SMS)
    if (r.guide_at) st.push('<span class="pill info" title="Хаалганы гэрэл суулгах заавар бичлэгийн холбоос явсан">📘 заавар · ' + (r.guide_ch === 'chat' ? 'чат' : 'SMS') + ' ' + dt(r.guide_at) + '</span>');
    // M6: хүргэх өдөр (хоосон = маргааш). Зөвхөн УБ, хаягтай, ачаагүй.
    if (['order', 'confirmed'].indexOf(r.stage) >= 0 && !r.shipped_at && !r.is_rural) {
      st.push('<label class="dlv' + (r.deliver_on ? ' set' : '') + '">📅 хүргэх: <input type="date" class="dlvi" data-id="' + esc(r.order_id) + '" value="' + esc(r.deliver_on || '') + '" min="' + TODAY + '" title="Хоосон = өнөөдөр. Өөр өдөр авна гэвэл сонго."></label>' + (r.deliver_on ? '' : '<span class="sm mut">хоосон = өнөөдөр</span>'));
    }
    if (r.needs_review && r.review_reason) st.push('<span class="pill warn" title="' + esc(r.review_reason) + '">⚑ ' + esc(String(r.review_reason).slice(0, 26)) + '</span>');
    const addr = r.has_address
      ? esc(r.district || '') + (r.address ? '<br><span class="sm mut">' + esc(r.address) + '</span>' : '')
      : '<span class="pill crit">хаяггүй</span>' + (r.address ? '<br><span class="sm mut">' + esc(r.address) + '</span>' : '');
    const cls = (kind === 'other' ? 'done' : '') + (r.stage === 'lead' && r.call_ready ? ' call' : '');
    let h = '<tr class="' + cls + '" data-keep="o-' + esc(r.order_id) + '"><td>' + (kind === 'lead' ? '<input type="checkbox" class="lsel" data-id="' + esc(r.order_id) + '" data-t="' + esc(r.placed_at || '') + '" aria-label="сонгох" style="width:18px;height:18px;vertical-align:middle;margin:0 4px 4px 0"> ' : '') + dt(r.placed_at) + '<br><span class="sm mut">' + esc(ago(r.placed_at)) + '</span></td>'
      + '<td>' + srcCell(r) + '</td>'
      + '<td><b>' + esc(r.customer || '—') + '</b><br><a href="tel:' + esc(r.phone) + '">' + esc(r.phone || '') + '</a>' + (kind === 'other' ? '' : '<br><button class="btn tchb" title="Залгасан/ярьсан гэж тэмдэглэх (зөвхөн энэ төхөөрөмжид)">☐ залгасан</button>') + '</td>'
      + '<td>' + esc(String(r.product || '').split(' · ')[0]) + (r.variant ? ' <b>' + esc(r.variant) + '</b>' : '') + (n(r.qty) > 1 ? ' ×' + n(r.qty) : '') + '<br><span class="sm mut">' + mnt(r.amount_mnt) + '</span></td>'
      + stkCell(r)
      + '<td><div class="adr" title="Дарвал бүтнээр">' + addr + '</div></td><td>' + st.join('') + more(r) + '</td><td class="acts">';
    const id = esc(r.order_id);
    // v3 (2026-10-22): мөр бүрт НЭГ гол товч (дараагийн алхам) + «⋯» цэсэнд бусад нь. Товчнууд, үйлдлүүд хэвээр — зөвхөн байрлал.
    const menu = (items) => (items.length ? '<details class="menu" data-keep="mn-' + id + '"><summary class="btn mb" title="Бусад үйлдэл">⋯</summary><div class="mi">' + items.join('') + '</div></details>' : '');
    if (kind === 'lead') {
      h += callBtn(r) + (has(r.phone) ? '<button class="btn oa" data-id="' + id + '" data-do="lead_sms" title="Утсаа аваагүй бол: «залгасан ч холбогдсонгүй — хаягаа хариу бичээрэй, 12:00-аас өмнө бол өнөөдөр хүргэнэ» SMS (NK)">💬 SMS</button> ' : '')
        + '<button class="btn go oa" data-id="' + id + '" data-do="addr">Хаяг оруулах</button>'
        + menu(['<button class="btn stop oa" data-id="' + id + '" data-do="cancel" title="Авахгүй гэвэл">Цуцлах</button>']) + addrForm(r, true);
    } else if (kind === 'addressed') {
      const live = ['order', 'confirmed'].indexOf(r.stage) >= 0;
      const bShip = '<button class="btn oa" data-id="' + id + '" data-do="shipped" title="Хүргэгчид өгсөн">Ачсан</button>';
      const bSms = '<button class="btn oa" data-id="' + id + '" data-do="deliver_sms" title="Утас холбогдоогүй бол: хаяг + «маргааш хүргэнэ, авах бол Тийм гэж хариу бич» SMS (M5)">💬 ' + (r.deliver_sms_at ? 'SMS дахин' : 'Хүргэлтийн SMS') + '</button>';
      // CH (2026-10-25, эзэн): «төлсөн» = мөнгө данс руу орсон. Энд зөвхөн «Хүргэгдсэн» (do=delivered); мөнгө Түгээлт → «💰 Gyals тооцоо»-оор бүртгэгдэнэ.
      const bPaid = r.shipped_at ? '<button class="btn oa" data-id="' + id + '" data-do="delivered" title="Хүргэгдсэн — мөнгө хараахан ирээгүй">✓ Хүргэгдсэн</button>' : '';
      const rest = [];
      // CP: УБ урьдчилгаа — SMS явсан, мөнгө ороогүй бол гол товч «✓ Мөнгө орсон»
      const ubOpen = live && !r.is_rural && !r.shipped_at;
      const ubWait = ubOpen && !r.prepaid_at && !!r.pay_requested_at;
      const bPreSms = '<button class="btn oa" data-id="' + id + '" data-do="prepay_sms" title="PickPack хайрцаг, итгэл муутай г.м. — данс, дүн, гүйлгээний утгатай SMS. Мөнгө орох хүртэл хүргэлтэд өгөхгүй.">💳 ' + (r.pay_requested_at ? 'Урьдчилгаа SMS дахин' : 'Урьдчилгаа SMS') + '</button>';
      if (ubWait) {
        h += '<button class="btn go oa" data-id="' + id + '" data-do="prepaid" title="Мөнгө данс руу орсон">✓ Мөнгө орсон</button>';
        rest.push(bPreSms, bShip);
      } else if (r.stage === 'order') {
        h += '<button class="btn go oa" data-id="' + id + '" data-do="confirm" title="Утсаар ярьж баталгаажуулсан">Батлах</button>';
        if (!r.shipped_at && !r.is_rural) rest.push(bSms);
        if (!r.shipped_at) rest.push(bShip);
        rest.push(bPaid);
      } else if (r.stage === 'confirmed') {
        if (!r.shipped_at) { h += bShip.replace('class="btn oa"', 'class="btn go oa"'); if (!r.is_rural) rest.push(bSms); rest.push(bPaid); }
        else h += bPaid.replace('class="btn oa"', 'class="btn go oa"');
      } else if (r.stage === 'delivered') {
        h += '<span class="pill info" title="Хүргэгч мөнгө шилжүүлэхэд Түгээлт таб → «💰 Хүргэлтийн тооцоо нийлэх»">💰 мөнгө хүргэлтийн тооцоогоор</span>';
      }
      if (ubOpen && !ubWait && !r.prepaid_at) rest.push(bPreSms);
      if (ubOpen && r.prepaid_at) rest.push('<button class="btn oa" data-id="' + id + '" data-do="prepaid_undo" title="Андуурч дарсан бол">↩ мөнгө орсонгүй</button>');
      if (['order', 'confirmed', 'delivered'].indexOf(r.stage) >= 0) rest.push('<button class="btn oa" data-id="' + id + '" data-do="addr">Хаяг засах</button>', skuBtn(r), '<button class="btn stop oa" data-id="' + id + '" data-do="cancel">Цуцлах</button>');
      h += menu(rest.filter(Boolean)) + addrForm(r);
    } else if (kind === 'other' && r.stage === 'cancelled') {   // DA4: цуцалсныг сэргээх (шинэ сонирхол үүсгэнэ, хуучин мөр түүхэнд үлдэнэ)
      h += /сэргээгдсэн →/.test(String(r.confirm_note || '')) ? '<span class="pill ok">сэргээгдсэн</span>'
        : callBtn(r) + '<button class="btn go orst" data-id="' + id + '" title="Сонирхол руу буцаана; хувилбар нөөцөд байвал дахин түгжинэ">↩ Сэргээх</button>';
    }
    return h + '</td></tr>';
  };
  // M4 (2026-10-19): «Нөөц» багана — тухайн хувилбарын сул үлдэгдэл + өөр сонголт (stock_public-аас хуудсан дээр бөглөнө)
  /* MT 12/01 (эзэн: «бараа сонгох товч алга»): хувилбаргүй захиалгад товч «➕ Бараа сонгох» гэж улаанаар гарна */
  const canSwap = (r) => has(r.slug) && (r.stage === 'lead' || (['order', 'confirmed'].indexOf(r.stage) >= 0 && !r.shipped_at));
  const stkCell = (r) => canSwap(r)
    ? '<td class="stk" data-slug="' + esc(r.slug) + '" data-var="' + esc(r.variant || '') + '" data-al="' + ((r.stock_ready_at || r.stock_ok) ? 1 : 0) + '" data-qty="' + (n(r.qty) || 1) + '" data-lead="' + (r.stage === 'lead' ? 1 : 0) + '"><span class="mut">…</span></td>'
    : '<td class="stk"><span class="mut">—</span></td>';
  const skuBtn = (r) => (canSwap(r) ? '<button class="btn osku" data-id="' + esc(r.order_id) + '" data-slug="' + esc(r.slug) + '" data-var="' + esc(r.variant || '') + '" data-qty="' + (n(r.qty) || 1) + '" title="Өнгө/размер эсвэл тоог солих (мэдэгдэл явахгүй)">' + (has(r.variant) ? '🔁 Бараа / тоо солих' : '<b style="color:var(--crit)">➕ Бараа сонгох</b>') + '</button><div class="frm sku" id="k-' + esc(r.order_id) + '"></div>' : '');
  const table = (rows, kind, empty) => {
    o('<div class="tw"><table class="ot"><colgroup><col style="width:7%"><col style="width:9%"><col style="width:12%"><col style="width:14%"><col style="width:12%"><col style="width:15%"><col style="width:13%"><col style="width:18%"></colgroup><thead><tr><th>Огноо</th><th>Эх үүсвэр</th><th>Хэн</th><th>Бараа</th><th>Нөөц</th><th>Хаяг</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>');
    rows.forEach((r) => o(row(r, kind)));
    if (!rows.length) o('<tr><td colspan="8" class="mut">' + empty + '</td></tr>');
    o('</tbody></table></div>');
  };

  // ── 0 · ОРОН НУТАГ (S8, 2026-10-08): утсаар хаяг → «шилжүүлээрэй» → SMS → мөнгө орсон → Gyals-д өгөх
  const rRow = (r, mode) => {
    const id = esc(r.order_id);
    const urgent = mode === 'pay' && r.placed_mode === 'live';
    const prod = esc(String(r.product || '').split(' · ')[0]) + (r.variant ? ' <b>' + esc(r.variant) + '</b>' : '') + (n(r.qty) > 1 ? ' ×' + n(r.qty) : '') + '<br><span class="sm mut">' + mnt(r.amount_mnt) + '</span>';
    const where = '<b>' + esc(String(r.district || '').replace(/^Орон нутаг\s*/, '')) + '</b>' + (r.address ? '<br><span class="sm mut">' + esc(r.address) + '</span>' : '<br><span class="pill crit">хаяг дутуу</span>');
    const who = '<b>' + esc(r.customer || '—') + '</b><br><a href="tel:' + esc(r.phone) + '">' + esc(r.phone || '') + '</a><br><button class="btn tchb" title="Залгасан/ярьсан гэж тэмдэглэх">☐ залгасан</button>';
    let st = '', acts = '';
    if (mode === 'pay' && r.stage !== 'confirmed') {
      // CZ5: батлаагүй — Nexpress товч байхгүй; залгаад тохирвол «✓ Баталсан»
      st = (urgent ? '<span class="pill crit">🔴 яаралтай залга</span>' : '<span class="pill info">📞 залгаж батлах</span>')
        + '<span class="pill">Nexpress авахдаа ' + mnt(r.amount_mnt) + '</span>' + rDate(r);
      acts = callBtn(r) + '<button class="btn go oa" data-id="' + id + '" data-do="confirm" title="Утсаар ярьж тохирсон — Nexpress-д бүртгэх жагсаалт руу (мэдэгдэл явахгүй)">✓ Баталсан</button> '
        + '<button class="btn oa" data-id="' + id + '" data-do="addr">Хаяг засах</button> <button class="btn stop oa" data-id="' + id + '" data-do="cancel">Цуцлах</button> ' + skuBtn(r) + addrForm(r);   // EC (2026-11-02, эзэн): орон нутагт ч бараа/тоо солих
    } else if (mode === 'pay') {
      // CZ2 (2026-10-30, эзэн): орон нутагт Nexpress өөрөө залгаж тооцоо авна → урьдчилгаа шаардахгүй, авах дүн = үнэ (COD)
      st = '<span class="pill ok">✓ баталсан' + (r.confirmed_at ? ' ' + dt(r.confirmed_at) : '') + '</span>'
        + '<span class="pill">Nexpress авахдаа ' + mnt(r.amount_mnt) + '</span>' + (r.pay_requested_at ? '<span class="pill ok">урьдчилгааны SMS явсан ' + dt(r.pay_requested_at) + '</span>' : '') + rDate(r);
      acts = callBtn(r) + nxBtn(r) + ' '
        + '<button class="btn oa" data-id="' + id + '" data-do="prepaid" title="Хэрэв урьдчилж шилжүүлсэн бол — Nexpress авах дүн 0 болно">✓ урьдчилж төлсөн</button> '
        + '<button class="btn oa" data-id="' + id + '" data-do="addr">Хаяг засах</button> <button class="btn stop oa" data-id="' + id + '" data-do="cancel">Цуцлах</button> ' + skuBtn(r) + addrForm(r);   // EC (2026-11-02, эзэн): орон нутагт ч бараа/тоо солих
    } else if (mode === 'ship') {
      st = '<span class="pill ok">төлсөн ' + mnt(r.prepaid_mnt) + ' · ' + dt(r.prepaid_at) + '</span>';
      acts = '<button class="btn go oa" data-id="' + id + '" data-do="shipped" title="Хүргэгч/унаанд өгсөн">Хүргэлтэд өглөө</button> '
        + '<button class="btn oa" data-id="' + id + '" data-do="prepaid_undo" title="Андуурч дарсан бол">↩ мөнгө орсонгүй</button> '
        + '<button class="btn oa" data-id="' + id + '" data-do="addr">Хаяг засах</button> ' + skuBtn(r) + addrForm(r);
    } else {
      /* RSK 12/13 (эзэн: 99412441 — хаяг оруулсан ч бараа сонгож баталж чадаагүй): хувилбаргүй захиалга «бараа ирээгүй» биш — бараа сонгох товч заавал */
      if (!has(r.variant)) {
        st = '<span class="pill crit">бараа сонгоогүй</span>';
        acts = skuBtn(r) + ' <button class="btn oa" data-id="' + id + '" data-do="addr">Хаяг засах</button> <button class="btn stop oa" data-id="' + id + '" data-do="cancel">Цуцлах</button>' + addrForm(r);
      } else {
        st = '<span class="pill">бараа ирээгүй</span>';
        acts = '<span class="sm mut">Бараа ирмэгц «залгах» жагсаалтад орно</span>';
      }
    }
    return '<tr class="' + (urgent ? 'urg' : '') + '" data-keep="r-' + id + '"><td>' + dt(mode === 'ship' ? r.prepaid_at : r.placed_at) + '<br><span class="sm mut">' + esc(ago(mode === 'ship' ? r.prepaid_at : r.placed_at)) + '</span></td>'
      + '<td>' + who + '</td><td>' + prod + '</td><td>' + where + '</td><td>' + st + '</td><td class="acts">' + acts + '</td></tr>';
  };
  const rTable = (rows, mode) => {
    o('<div class="tw"><table class="ot"><colgroup><col style="width:8%"><col style="width:14%"><col style="width:18%"><col style="width:20%"><col style="width:16%"><col style="width:24%"></colgroup><thead><tr><th>' + (mode === 'ship' ? 'Төлсөн' : 'Огноо') + '</th><th>Хэн</th><th>Бараа · дүн</th><th>Аймаг · хаяг</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>');
    rows.forEach((r) => o(rRow(r, mode)));
    o('</tbody></table></div>');
  };
  cur = T.rural;
  if (ruralAct.length) {
    o('<div class="rural"><h2 style="margin-top:10px">🚚 Орон нутаг — Nexpress хүргэнэ, авахдаа төлнө <span class="cnt">' + ruralAct.length + '</span></h2>');
    o('<p class="sm mut">10/30-аас (эзэн): Nexpress орон нутгийн хэрэглэгч рүү өөрөө залгаж тооцоогоо авдаг. Залгаж батлаад <b>📦 Nexpress-д бүртгэх</b> — авах дүн = барааны үнэ. Урьдчилж шилжүүлсэн хүн байвал <b>✓ урьдчилж төлсөн</b> (авах дүн 0).</p>');
    if (rCall.length) {
      const nu = rCall.filter((r) => r.placed_mode === 'live').length;
      o('<h3>📞 Залгаж батлах <span class="sm mut">(батлаагүй бол Nexpress-д бүртгэгдэхгүй, түгээлтэд орохгүй)</span> <span class="cnt">' + rCall.length + '</span>' + (nu ? ' <span class="pill crit">🔴 ' + nu + ' яаралтай — бэлэн бараатай захиалсан</span>' : '') + '</h3>');
      rTable(rCall, 'pay');
    }
    if (rOk.length) {
      o('<h3>✅ Баталсан — Nexpress-д бүртгэх <span class="sm mut">(Түгээлт табд ч харагдана)</span> <span class="cnt">' + rOk.length + '</span></h3>');
      rTable(rOk, 'pay');
    }
    if (rShip.length) {
      const tsv = rShip.map((r) => [r.phone, r.customer, String(r.district || '').replace(/^Орон нутаг\s*/, ''), r.address, String(r.product || '').split(' · ')[0] + (r.variant ? ' ' + r.variant : '') + (n(r.qty) > 1 ? ' x' + n(r.qty) : '')].map((x) => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
      o('<h3>📦 Мөнгө орсон — хүргэлтэд өгөх <span class="sm mut">(Түгээлт табд ч харагдана)</span> <span class="cnt">' + rShip.length + ' · ' + big(rShip.reduce((s, r) => s + n(r.prepaid_mnt), 0)) + '₮</span> <button class="btn go cp" data-n="' + rShip.length + '" data-tsv="' + esc(tsv).replace(/\n/g, '&#10;').replace(/\t/g, '&#9;') + '">📋 Жагсаалт хуулах</button></h3>');
      rTable(rShip, 'ship');
    }
    if (rWait.length) {
      o('<h3>⏳ Бараа ирэхийг хүлээж буй <span class="cnt">' + rWait.length + '</span></h3>');
      rTable(rWait, 'wait');
    }
    o('</div>');
  }

  // ── 1 · Хаягтай захиалга
  // M5b (2026-10-19): «Хүргэлтийн SMS» явуулсан, батлаагүй → «Хүлээлэг» хэсэгт. «Батлах» дарвал эндээс гарна.
  const isWait = (r) => !!r.deliver_sms_at && r.stage === 'order' && !r.shipped_at;
  // DA (2026-10-30, эзэн): «Хаягтай» = зөвхөн үйлдэл хүлээж буй (ачаагүй). Ачсан (Gyals/Nexpress) → «🚚 Замд», хүргэгдсэн/төлсөн → «✅ Дууссан» (хаалттай).
  const isGo = (r) => !!r.shipped_at && ['order', 'confirmed'].indexOf(r.stage) >= 0;
  const isDone = (r) => ['delivered', 'paid'].indexOf(r.stage) >= 0;
  const addrMain = addressed.filter((r) => !isAct(r) && !isWait(r) && !isGo(r) && !isDone(r));
  const addrGo = addressed.filter(isGo).sort((a, b) => new Date(b.shipped_at) - new Date(a.shipped_at));
  const addrDone = addressed.filter(isDone).sort((a, b) => new Date(b.paid_at || b.delivered_at || b.shipped_at || b.placed_at) - new Date(a.paid_at || a.delivered_at || a.shipped_at || a.placed_at));
  const addrWait = addressed.filter((r) => !isAct(r) && isWait(r)).sort((a, b) => new Date(a.deliver_sms_at) - new Date(b.deliver_sms_at));
  // M11 (2026-10-20): 📦 НӨӨЦ ЗАХИАЛГА — чатаар дууссан хувилбарыг ~10–14 хоногт захиалсан. Хувилбараар бүлэглэнэ (1688-д захиалах тоо).
  // Бараа ирж хүлээн авмагц stock_reallocate оноож (stock_ok) — тэгэхэд л түгээлтэд орно.
  const isBO = (r) => /нөөц захиалга/i.test(String(r.review_reason || '')) && ['lead', 'order', 'confirmed'].indexOf(r.stage) >= 0 && !r.shipped_at && !(r.stock_ready_at || r.stock_ok);
  const bo = O.filter(isBO);
  cur = T.dsp;
  o(cutBanner());
  if (bo.length) {
    const BG = {};
    bo.forEach((r) => { const k = String(r.product || '').split(' · ')[0] + (r.variant ? ' · ' + r.variant : ''); (BG[k] = BG[k] || []).push(r); });
    o('<div class="dsp"><h2 style="margin-top:10px">📦 Нөөц захиалга — бараа авчрах <span class="cnt">' + bo.length + ' захиалга · ' + bo.reduce((s, r) => s + (n(r.qty) || 1), 0) + 'ш</span></h2>');
    o('<p class="sm mut">Чатаар дууссан хувилбарыг «ойролцоогоор 10–14 хоногт» гэж захиалсан. 1688-д захиалах тоо = «Ширхэг». Бараа ирж хүлээн авмагц систем автоматаар оноож, түгээлтэд оруулна.</p>');
    o('<div class="tw"><table class="ot"><thead><tr><th>Хувилбар</th><th>Ширхэг</th><th>Хэн · хэзээ</th></tr></thead><tbody>');
    Object.keys(BG).sort().forEach((k) => {
      const rows = BG[k].slice().sort((a, b) => new Date(a.placed_at) - new Date(b.placed_at));
      o('<tr data-keep="bo-' + esc(k) + '"><td><b>' + esc(k) + '</b></td><td>' + rows.reduce((s, r) => s + (n(r.qty) || 1), 0) + '</td><td>'
        + rows.map((r) => esc(r.customer || '—') + ' <a href="tel:' + esc(r.phone) + '">' + esc(r.phone || '') + '</a> <span class="sm mut">' + esc(ago(r.placed_at)) + '</span>').join('<br>') + '</td></tr>');
    });
    o('</tbody></table></div></div>');
  }
  // M6 · 📦 ТҮГЭЭЛТ: баталгаажсан, УБ, ачаагүй → хүргэх өдрөөр (хоосон/өнгөрсөн = маргааш). Gyals-д хуулах.
  // M7: эзэн баталсан ЭСВЭЛ нөөцтэй (live) бараа хаягтай захиалсан → дуудлагагүйгээр түгээлтэд. deliver_on-г DB тавина (өгсөн өдөр + 1).
  // M12 (2026-10-22, эзэн): орон нутгийн ТӨЛСӨН захиалга (rShip) мөн түгээлтэд — маргааш Gyals-д өгөх жагсаалт нэг газар. Төлөөгүй орон нутаг орохгүй.
  const dspUb = addressed.filter((r) => !isAct(r) && !r.is_rural && !r.shipped_at && (r.stage === 'confirmed' || (r.stage === 'order' && r.placed_mode === 'live')) && !isBO(r)
    && !(r.pay_requested_at && !r.prepaid_at));   // CP: УБ урьдчилгаа ороогүй → түгээлтэд орохгүй
  const dsp = dspUb.concat(rShip).concat(rOk);   // CZ5: орон нутгаас зөвхөн БАТАЛСАН (эсвэл төлсөн) түгээлтэд
  const dspOk = (r) => !!(r.stock_ready_at || r.stock_ok || (r.prepaid_at));
  // M9 (2026-10-20): Gyals Excel (татах) + Gyals тайлан (оруулах) — өгөгдлийг клиент скрипт рүү дамжуулна
  const gxRow = (r) => ({ id: r.order_id, customer: r.customer || '', phone: r.phone || '', district: String(r.district || '').replace(/^Орон нутаг\s*/, ''), address: r.address || '',
    product: String(r.product || '').split(' · ')[0], variant: r.variant || '', qty: n(r.qty) || 1, amount: Math.round(n(r.amount_mnt)), note: r.confirm_note || '',
    rural: !!r.is_rural, prepaid: Math.round(n(r.prepaid_mnt)), paid: !!(r.prepaid_at) });
  const GX = { groups: {}, codes: {} };
  O.forEach((r) => { if (r.order_id) GX.codes[String(r.order_id).slice(0, 8)] = { id: r.order_id, name: r.customer || '', phone: r.phone || '', stage: r.stage }; });
  // M13 (2026-10-24, эзэн): ТҮГЭЭЛТ = 3 алхам. ① Өдрийн жагсаалт → «Хуулах + Gyals-д өгсөн» (do=shipped) → мөр жагсаалтаас гарна, дахин явахгүй.
  // ② 🚚 Gyals дээр (shipped, төлбөргүй) → «Хүргэгдсэн / Хойшилсон / Буцсан» (do=gyals). ③ Хүргэх өдөр өнгөрсөн, өгсөн гэж тэмдэглээгүй мөрийг
  // өнөөдрийнх рүү чимээгүй чихэхгүй — «Өгсөн үү?» гэж тусад нь асууна (10/23-нд өгсөн 5 захиалга 10/24-ний жагсаалтад дахин орсон алдааны засвар).
  // CK (10/26): 10/20–10/21-ний захиалга shipped_at-гүй, шууд «хүргэгдсэн» болсон тул өмнө нь тооцооны самбарт ороогүй (2.07 сая₮ харагдахгүй байв).
  const gyDay = (r) => (r.shipped_at || r.deliver_on || r.delivered_at || '').slice(0, 10);
  const onGyals = O.filter((r) => (r.shipped_at || r.stage === 'delivered') && ['order', 'confirmed', 'delivered'].indexOf(r.stage) >= 0 && r.carrier !== 'gyals')
    .sort((a, b) => gyDay(a).localeCompare(gyDay(b)));
  const rowsTsv = (rows) => rows.map((r) => [r.phone, r.customer, r.district, r.address, String(r.product || '').split(' · ')[0] + (r.variant ? ' ' + r.variant : '') + (n(r.qty) > 1 ? ' x' + n(r.qty) : ''), r.prepaid_at ? '0 (ТӨЛСӨН)' : Math.round(n(r.amount_mnt))].map((x) => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
  const attr = (s) => esc(s).replace(/\n/g, '&#10;').replace(/\t/g, '&#9;');
  // 10/24 (эзэн): хуулах текст = Gyals-д шууд paste хийх уншигдахуйц жагсаалт (УБ бэлнээр · УБ төлсөн · орон нутаг төлсөн, дугаарласан, нийт дүнтэй).
  const gyalsText = (k, rows) => {
    const paidR = (r) => !!r.prepaid_at;
    const secs = [
      ['— УЛААНБААТАР (бараагаа авахдаа төлнө) —', rows.filter((r) => !r.is_rural && !paidR(r))],
      ['— УЛААНБААТАР (ТӨЛБӨР ТӨЛСӨН · авах дүн 0₮) —', rows.filter((r) => !r.is_rural && paidR(r))],
      ['— ОРОН НУТАГ (ТӨЛБӨР ТӨЛСӨН · авах дүн 0₮) —', rows.filter((r) => r.is_rural && paidR(r))],
      ['— ОРОН НУТАГ (ТӨЛӨӨГҮЙ) —', rows.filter((r) => r.is_rural && !paidR(r))]
    ].filter((x) => x[1].length);
    const clean = (x) => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    let i = 0, due = 0;
    const lines = [k.slice(5).replace('-', '/') + ' · Starshopping · хүргэлтийн жагсаалт'];
    secs.forEach((x) => {
      lines.push('', x[0]);
      x[1].forEach((r) => {
        const paid = paidR(r), amt = Math.round(n(r.amount_mnt));
        if (!paid) due += amt;
        lines.push((++i) + '. ' + clean(r.phone) + ' · ' + [clean(String(r.district || '').replace(/^Орон нутаг\s*/, '')), clean(r.address)].filter(Boolean).join(', ')
          + (r.customer ? ' (' + clean(r.customer) + ')' : '') + ' · ' + clean(String(r.product || '').split(' · ')[0]) + (r.variant ? ' ' + clean(r.variant) : '') + (n(r.qty) > 1 ? ' ×' + n(r.qty) : '')
          + ' · ' + (paid ? '0₮ (ТӨЛСӨН)' : amt.toLocaleString('en-US') + '₮'));
      });
    });
    lines.push('', 'Нийт ' + i + ' захиалга · авах дүн ' + due.toLocaleString('en-US') + '₮');
    return lines.join('\n');
  };
  const dShort = (iso) => dLabel(iso).replace(/ · .*$/, '');
  const whoTd = (r) => '<td><b>' + esc(r.customer || '—') + '</b><br><a href="tel:' + esc(r.phone) + '">' + esc(r.phone || '') + '</a></td>';
  const addrTd = (r) => '<td>' + esc(r.district || '') + (r.address ? '<br><span class="sm mut">' + esc(r.address) + '</span>' : '') + '</td>';
  const goodsTd = (r) => '<td>' + esc(String(r.product || '').split(' · ')[0]) + (r.variant ? ' <b>' + esc(r.variant) + '</b>' : '') + (n(r.qty) > 1 ? ' ×' + n(r.qty) : '') + '</td>';
  const amtTd = (r) => '<td>' + (r.prepaid_at ? '<span class="pill ok">төлсөн ' + mnt(r.prepaid_mnt) + '</span><br><span class="sm mut">авах дүн 0</span>' : mnt(r.amount_mnt)) + '</td>';
  const COLS = '<colgroup><col style="width:16%"><col style="width:30%"><col style="width:24%"><col style="width:12%"><col style="width:18%"></colgroup>';
  const late = [], G = {};
  dsp.forEach((r) => {
    if (r.deliver_on && r.deliver_on < TODAY) { late.push(r); return; }
    const k = r.deliver_on || NXDAY;   // DA2: хоосон = хаалтаас өмнө өнөөдөр, хойно маргааш (DB-д ихэвчлэн аль хэдийн тавигдсан)
    (G[k] = G[k] || []).push(r);
  });
  o('<div class="dsp"><h2 style="margin-top:10px">📦 Түгээлт</h2>');
  o('<div class="callbox" style="margin-bottom:10px"><b>Урсгал — 3 алхам</b>'
    + '<b>Nexpress (CZ):</b> «📦 Nexpress-д бүртгэх» → дараалалд; хуваарьт Claude өдөр бүр 11:40-д (Mac + Chrome асаалттай) Nexpress вэбэд бүртгээд энд «Nexpress #…» болгоно. 12:00-оос хойш бүртгэгдсэн нь маргаашийн хүргэлт. Алдаатай мөр ⚠ улаанаар — шалтгааныг нь хулганаар харна.<br>'
    + '① <b>Өдрийн жагсаалт</b>: хаягтай, баталгаажсан захиалга хүргэх өдрөөрөө энд орно. «📦 Nexpress дараалалд» дармагц хуваарьт Claude бүртгээд «Nexpress #…» болгоно — тэр мөр жагсаалтаас гарна, <b>дахин явахгүй</b>.<br>'
    + '② <b>🚚 Nexpress — тооцоо хүлээж буй</b>: хүргэлтэд гарсан захиалга. Nexpress-ийн төлвөөр автоматаар «Хүргэгдсэн / Цуцлагдсан» болно; шаардлагатай бол гараар «✓ Хүргэгдсэн / Хойшилсон / ↩ Буцсан». Мөнгө ирэхэд «💰 Хүргэлтийн тооцоо нийлэх».<br>'
    + '③ Хүргэх өдөр нь өнгөрсөн ч хүргэлтэд гараагүй мөр байвал дээр нь «⚠ хүргэлтэд өгсөн үү?» гэж асууна. Nexpress-д <b>12:00</b>-аас өмнө бүртгэсэн нь тэр өдрийн хүргэлт.</div>');
  if (late.length) {
    o('<h3>⚠ Өмнөх өдрийн жагсаалт — хүргэлтэд өгсөн үү? <span class="cnt">' + late.length + '</span></h3>');
    o('<p class="sm mut">Хүргэх өдөр нь өнгөрсөн ч «хүргэлтэд өгсөн» гэж тэмдэглэгдээгүй. Өгсөн бол «Өгсөн» → 🚚 Nexpress хэсэгт шилжинэ. Өгөөгүй бол «Өнөөдөр өгнө» → өнөөдрийн жагсаалтад орно.</p>');
    o('<div class="tw"><table class="ot">' + COLS + '<thead><tr><th>Хэн</th><th>Хаяг</th><th>Бараа</th><th>Дүн</th><th>Шийдэх</th></tr></thead><tbody>');
    late.forEach((r) => o('<tr data-keep="dl-' + esc(r.order_id) + '">' + whoTd(r) + addrTd(r) + goodsTd(r) + amtTd(r)
      + '<td><span class="pill crit">📅 ' + esc(r.deliver_on.slice(5).replace('-', '/')) + '</span><br><button class="btn go oa" data-id="' + esc(r.order_id) + '" data-do="shipped">Өгсөн</button> <button class="btn dtoday" data-id="' + esc(r.order_id) + '" data-d="' + TODAY + '">Өнөөдөр өгнө</button></td></tr>'));
    o('</tbody></table></div>');
  }
  const gkeys = Object.keys(G).sort();
  if (!gkeys.length && !late.length) o('<p class="sm mut">Хүргэлтэд өгөх захиалга алга.</p>');
  gkeys.forEach((k) => {
    const rows = G[k].slice().sort((a, b) => (a.is_rural ? 1 : 0) - (b.is_rural ? 1 : 0) || String(a.district || '').localeCompare(String(b.district || '')));
    const ok = rows.filter(dspOk);
    GX.groups[k] = ok.map(gxRow);
    const kk = esc(k.slice(5).replace('-', '/'));
    const head = k === TODAY ? '📋 Өнөөдөр хүргэлтэд өгөх' : k === TOMORROW ? '🕓 Маргааш өгөх — бүрдэж байна' : '📅 Дараа өгөх';
    o('<h3>' + head + ' · ' + esc(dShort(k)) + ' <span class="cnt">' + ok.length + ' захиалга · авах ' + big(ok.reduce((s, r) => s + (r.prepaid_at ? 0 : n(r.amount_mnt)), 0)) + '₮</span>'
      + (rows.length > ok.length ? ' <span class="pill crit">⚠ ' + (rows.length - ok.length) + ' бараа оноогдоогүй</span>' : '') + '</h3>');
    if (k === TOMORROW) o('<p class="sm mut">Өнөөдөр орж ирж буй захиалгууд энд нэмэгдсээр байна. Орой хаяггүй хүмүүс рүү залгаж шийдээд маргааш 12:00-аас өмнө Nexpress-д бүртгэнэ.</p>');
    const nq = ok.filter((r) => !NXQ[r.order_id]);
    if (ok.length) o('<div style="margin:4px 0 8px">' + (nq.length > 1 ? '<button class="btn go nxall" data-ids="' + esc(nq.map((r) => r.order_id).join(',')) + '">📦 ' + nq.length + ' захиалгыг Nexpress дараалалд</button> ' : '')
      + '<button class="btn cp" data-n="' + ok.length + '" data-tsv="' + attr(gyalsText(k, ok)) + '" title="Тэмдэглэхгүй, зөвхөн хуулна">📋 зөвхөн хуулах</button></div>');
    o('<div class="tw"><table class="ot">' + COLS + '<thead><tr><th>Хэн</th><th>Хаяг</th><th>Бараа</th><th>Дүн</th><th>Төлөв</th></tr></thead><tbody>');
    rows.forEach((r) => {
      const good = dspOk(r), rp = !!(r.prepaid_at);
      o('<tr data-keep="d-' + esc(r.order_id) + '"' + (rp ? ' style="background:rgba(22,101,52,.07)"' : '') + '>' + whoTd(r) + addrTd(r) + goodsTd(r) + amtTd(r)
        + '<td>' + (rp ? '<span class="pill ok">' + (r.is_rural ? '🚚 орон нутаг · ' : '💳 урьдчилж ') + 'төлсөн ' + day(r.prepaid_at) + '</span>' : (good ? '<span class="pill ok">бэлэн</span>' : '<span class="pill crit">⚠ бараа оноогдоогүй</span>'))
        + (r.stage === 'order' && !rp ? '<span class="pill">дуудлагагүй</span>' : '') + '<br>' + (good ? nxBtn(r) : '<span class="sm mut">бараа оноогдоогүй — дараалалд орохгүй</span>') + '</td></tr>');
    });
    o('</tbody></table></div>');
  });
  o('<h3 style="margin-top:18px">🚚 Nexpress — тооцоо хүлээж буй <span class="cnt">' + onGyals.length + ' захиалга · замд ' + onGyals.filter((r) => r.stage !== 'delivered').length + ' · хүргэгдсэн ' + onGyals.filter((r) => r.stage === 'delivered').length + ' · Хүргэлтээс авах ' + big(onGyals.reduce((s, r) => s + (r.prepaid_at ? 0 : n(r.amount_mnt)), 0)) + '₮</span>'
    + (onGyals.filter((r) => r.stage !== 'delivered').length > 1 ? ' <button class="btn go gyall" data-ids="' + esc(onGyals.filter((r) => r.stage !== 'delivered').map((r) => r.order_id).join(',')) + '">✓ Бүгд хүргэгдсэн</button>' : '') + '</h3>');
  if (!onGyals.length) o('<p class="sm mut">Одоогоор Nexpress дээр хүргэлт хүлээж буй захиалга алга.</p>');
  else {
    o('<div class="tw"><table class="ot">' + COLS + '<thead><tr><th>Хэн</th><th>Хаяг</th><th>Бараа</th><th>Авах дүн</th><th>Дүн ирэхэд</th></tr></thead><tbody>');
    onGyals.forEach((r) => {
      const id = esc(r.order_id), held = /хойшилсон/i.test(String(r.confirm_note || ''));
      o('<tr data-keep="g-' + id + '">' + whoTd(r) + addrTd(r) + goodsTd(r) + amtTd(r)
        + '<td>' + (r.shipped_at ? '<span class="pill info">өгсөн ' + day(r.shipped_at) + '</span>' : '') + (NXQ[r.order_id] && NXQ[r.order_id].registered_at ? qPill(r) : '') + (held ? '<span class="pill warn">хойшилсон</span>' : '') + '<br>'
        + (r.stage === 'delivered'
          ? '<span class="pill ok">хүргэгдсэн ' + day(r.delivered_at) + '</span><span class="pill warn">мөнгө ирээгүй</span>'
          : '<button class="btn go gyr" data-id="' + id + '" data-st="Хүргэсэн">✓ Хүргэгдсэн</button> <button class="btn gyr" data-id="' + id + '" data-st="Хойшилсон">Хойшилсон</button> <button class="btn stop gyr" data-id="' + id + '" data-st="Цуцалсан">↩ Буцсан</button>') + '</td></tr>');
    });
    o('</tbody></table></div>');
    // CH (2026-10-25, эзэн): «💰 Gyals тооцоо нийлэх» — Gyals мөнгө шилжүүлэхэд. Авах дүн − ирсэн дүн = Gyals-ын хүргэлтийн хөлс, захиалга бүрт тэнцүү.
    // Захиалга бүр do=paid: paid_mnt = бүтэн үнэ (урьдчилж төлсөн бол тэр дүн), delivery_cost_mnt = хөлсний хувь → орлого цэвэр дүнгээр бүртгэгдэнэ.
    const gsGross = (r) => Math.round(r.prepaid_at ? n(r.prepaid_mnt) || n(r.amount_mnt) : n(r.amount_mnt));
    const gsDue = (r) => (r.prepaid_at ? 0 : Math.round(n(r.amount_mnt)));
    const gs = onGyals.slice().sort((a, b) => (a.stage === 'delivered' ? 0 : 1) - (b.stage === 'delivered' ? 0 : 1) || gyDay(a).localeCompare(gyDay(b)));
    // CK: Gyals-д өгсөн өдөр бүрээр — хэд өгсөн, хэд нь хүргэгдсэн/замд, Gyals-аас авах дүн, эзний данс руу шууд төлсөн нь тусдаа
    const GD = {};
    gs.forEach((r) => { const k = gyDay(r) || '?'; const g = GD[k] = GD[k] || { n: 0, cod: 0, pre: 0, pren: 0, dlv: 0, ongy: 0 };
      g.n++; if (r.prepaid_at) { g.pre += gsGross(r); g.pren++; } else g.cod += gsDue(r); if (r.stage === 'delivered') g.dlv++; else g.ongy++; });
    const GT = Object.values(GD).reduce((t, g) => ({ n: t.n + g.n, cod: t.cod + g.cod, pre: t.pre + g.pre, pren: t.pren + g.pren, dlv: t.dlv + g.dlv, ongy: t.ongy + g.ongy }), { n: 0, cod: 0, pre: 0, pren: 0, dlv: 0, ongy: 0 });
    const codN = GT.n - GT.pren, feeGuess = 6000;
    o('<details class="gsx-box" data-keep="gsettle" style="margin-top:14px;border:1px solid var(--bd,#ddd);border-radius:10px;padding:8px 10px"' + (gs.some((r) => r.stage === 'delivered') ? ' open' : '') + '><summary><b>💰 Хүргэлтийн тооцоо нийлэх</b> <span class="sm mut">— хүргэгч мөнгө шилжүүлэхэд энд бүртгэнэ</span></summary>'
      + '<p class="sm mut">Мөнгөнд нь орсон захиалгуудыг чагтлаад (хүргэгдсэн нь анхнаасаа чагттай), данс руу орсон дүнг бичнэ. <b>Авах дүн − ирсэн дүн = хүргэлтийн хөлс</b>, захиалга бүрт тэнцүү хуваагдана. Дарахад захиалга бүр «төлсөн» болж, Мөнгө хуудсанд орлого хөлс хассан цэвэр дүнгээр орно.</p>'
      + (d.courier ? (function (K) { const U = n(K.unregistered), L = A(K.settlements)[0];
          return '<div class="sm" style="margin:6px 0 8px;padding:8px 10px;border-radius:9px;background:' + (U >= 1000 ? 'rgba(245,158,11,.14)' : U <= -1000 ? 'rgba(239,68,68,.10)' : 'rgba(34,197,94,.10)') + ';line-height:1.6">'
            + '🏦 <b>Банкнаас:</b> хүргэлтийн компаниас нийт ' + mnt(K.received) + ' орсон (' + n(K.received_n) + ' гүйлгээ' + (L ? ', сүүлийнх ' + day(L.at) + ' ' + mnt(L.amount) + ' «' + esc(L.utga || '') + '»' : '') + ') · захиалгад бүртгэсэн ' + mnt(K.registered)
            + (U >= 1000 ? ' → <b>бүртгээгүй ' + mnt(U) + '</b> — доорх дүнд автоматаар бөглөгдсөн, тухайн мөнгөнд орсон захиалгуудыг чагтлаад нийлүүл.'
               : U <= -1000 ? ' → <b>⚠️ бүртгэсэн нь ' + mnt(-U) + '-өөр их</b>: мөнгө нь банкинд харагдахгүй байна (SMS ирээгүй эсвэл «Хүргэлтийн компанийн тооцоо» гэж ангилаагүй) — Мөнгө → Данс ба гүйлгээ.'
               : ' → ✓ тэнцүү.')
            + (n(K.debts_open) > 0 ? '<br>💳 Нээлттэй өр <b>' + mnt(K.debts_open) + '</b> — хүргэлтийн мөнгө ормогц ХХБ руу буцаана.' : '') + '</div>'; })(d.courier) : '')
      + '<h4 style="margin:8px 0 4px">Хүргэлтэд өгсөн бүх захиалга — тооцоо хүлээж буй</h4>'
      + '<div class="tw"><table class="ot gsum"><thead><tr><th>Өгсөн өдөр</th><th>Захиалга</th><th>Хүргэгдсэн / замд</th><th>Хүргэлтээс авах (COD)</th><th>Эзний данс руу төлсөн</th></tr></thead><tbody>'
      + Object.keys(GD).sort().map((k) => { const g = GD[k]; return '<tr><td>' + esc(k.slice(5).replace('-', '/')) + '</td><td>' + g.n + '</td><td>' + g.dlv + ' / ' + g.ongy + '</td><td><b>' + mnt(g.cod) + '</b></td><td>' + (g.pren ? mnt(g.pre) + ' (' + g.pren + ')' : '—') + '</td></tr>'; }).join('')
      + '<tr class="tot"><td><b>Нийт</b></td><td><b>' + GT.n + '</b></td><td>' + GT.dlv + ' / ' + GT.ongy + '</td><td><b>' + mnt(GT.cod) + '</b></td><td>' + (GT.pren ? mnt(GT.pre) + ' (' + GT.pren + ')' : '—') + '</td></tr></tbody></table></div>'
      + '<p class="sm" style="margin:6px 0 10px"><b>Хүргэлтээс хүлээж буй дүн: ' + mnt(GT.cod) + '</b> (' + codN + ' захиалга) − хүргэлтийн хөлс ~' + mnt(codN * feeGuess) + ' (' + codN + ' × ' + feeGuess.toLocaleString('en-US') + '₮ таамаг) ≈ <b>' + mnt(GT.cod - codN * feeGuess) + '</b>. Бодит хөлсийг хүргэгчийн шилжүүлсэн дүнгээс систем өөрөө гаргана. «Эзний данс руу төлсөн» нь орон нутгийн урьдчилгаа — хүргэгчээс авахгүй, орлогод аль хэдийн орсон.</p>'
      + '<div class="tw"><table class="ot"><thead><tr><th></th><th>Хэн</th><th>Бараа</th><th>Авах дүн</th><th>Төлөв</th></tr></thead><tbody>');
    gs.forEach((r) => {
      const dl = r.stage === 'delivered';
      o('<tr><td><input type="checkbox" class="gsx" data-id="' + esc(r.order_id) + '" data-due="' + gsDue(r) + '" data-gross="' + gsGross(r) + '"' + (dl || (r.prepaid_at) ? ' checked' : '') + '></td>'
        + whoTd(r) + goodsTd(r) + '<td>' + (gsDue(r) ? mnt(gsDue(r)) : '<span class="pill ok">0 · урьдчилж ' + mnt(gsGross(r)) + '</span>') + '</td>'
        + '<td>' + (dl ? '<span class="pill ok">хүргэгдсэн ' + day(r.delivered_at) + '</span>' : '<span class="pill info">замд · өгсөн ' + day(r.shipped_at) + '</span>') + (r.prepaid_at ? '<span class="pill ok">эзэнд төлсөн</span>' : '') + '</td></tr>');
    });
    o('</tbody></table></div>'
      + '<div style="margin-top:6px;line-height:2">Сонгосон <b id="gs-n">0</b> захиалга · авах дүн <b id="gs-due">—</b><br>'
      + 'Хүргэлтээс данс руу орсон: <input id="gs-recv" type="number" min="0" step="1000" inputmode="numeric" placeholder="жишээ 820000" style="width:140px"' + (d.courier && n(d.courier.unregistered) >= 1000 ? ' value="' + Math.round(n(d.courier.unregistered)) + '"' : '') + '> ₮<br>'
      + 'Хүргэлтийн хөлс: <b id="gs-fee">—</b> · нэг захиалгад <b id="gs-per">—</b> · цэвэр орлого <b id="gs-net">—</b><br>'
      + '<button class="btn go" id="gs-go" disabled>💰 Тооцоо нийлэх — сонгосныг «төлсөн» болгох</button></div></details>');
  }
  o('</div>');
  // DU (2026-11-02): Gyals хаагдсан — «📤 Gyals тайлан оруулах» хассан (handler нь элементгүй бол өөрөө гарна)
  cur = T.main;
  o('<h2>Хаягтай захиалга' + (ruralAct.length ? ' <span class="sm mut">(орон нутгийнхаас бусад)</span>' : '') + ' <span class="cnt">' + addrMain.length + ' · ' + big(addrMain.reduce((s, r) => s + n(r.amount_mnt), 0)) + '₮</span></h2>');
  o('<div class="tchbar"><span>🟩 ногоон = залгасан/товч дарсан · <b>СҮҮЛД</b> = хамгийн сүүлд ажилласан мөр</span><button class="btn" id="tch-go">↓ Сүүлд залгасан руу очих</button><button class="btn" id="tch-clr" title="Өнөөдрийн тэмдэглэгээг арилгах">Тэмдэглэгээ арилгах</button></div>');
  table(addrMain, 'addressed', anyFilter ? 'Шүүлтэд таарах, ачаагүй захиалга алга' : 'Үйлдэл хүлээж буй хаягтай захиалга алга ✓');
  const nxN = addrGo.filter((r) => NXQ[r.order_id] && NXQ[r.order_id].registered_at).length;
  if (addrGo.length) {
    o('<details class="gsx-box" data-keep="addr-go" style="margin-top:14px;border:1px solid var(--bd,#ddd);border-radius:10px;padding:8px 10px"' + (anyFilter ? ' open' : '') + '><summary><b>🚚 Замд — ачсан, хүргэгдээгүй</b> <span class="cnt">' + addrGo.length + ' · ' + big(addrGo.reduce((s, r) => s + n(r.amount_mnt), 0)) + '₮</span> <span class="sm mut">' + (nxN ? 'Nexpress ' + nxN + ' · ' : '') + 'бусад ' + (addrGo.length - nxN) + ' — «Хүргэгдсэн»-ийг эндээс эсвэл Түгээлт табаас</span></summary>');
    table(addrGo, 'addressed', '');
    o('</details>');
  }
  if (addrDone.length) {
    o('<details class="gsx-box" data-keep="addr-done" style="margin-top:10px;border:1px solid var(--bd,#ddd);border-radius:10px;padding:8px 10px"' + (anyFilter ? ' open' : '') + '><summary><b>✅ Дууссан — хүргэгдсэн / төлсөн</b> <span class="cnt">' + addrDone.length + ' · ' + big(addrDone.reduce((s, r) => s + n(r.amount_mnt), 0)) + '₮</span></summary>');
    table(addrDone, 'addressed', '');
    o('</details>');
  }
  cur = T.wait;
  if (addrWait.length) {
    o('<h2>⏳ Хүлээлэг — SMS явуулсан, хариу хүлээж буй <span class="cnt">' + addrWait.length + ' · ' + big(addrWait.reduce((s, r) => s + n(r.amount_mnt), 0)) + '₮</span></h2>');
    o('<p class="sm mut">Утсаа аваагүй хүмүүс. Утсандаа ирсэн хариуг шалгаад: «Тийм» гэсэн бол <b>Батлах</b>, авахгүй гэсэн бол <b>Цуцлах</b>. Хариу ирээгүй бол дахин залга эсвэл <b>SMS дахин</b>.</p>');
    table(addrWait, 'addressed', '');
  }

  // ── 2 · Сонирхол (хаяггүй). WIN/амьд бараа руу залгах жагсаалт дээр нь
  cur = T.lead;
  o(cutBanner());
  if (CBK.length) {
    o('<h2>📞 Залгуулах хүсэлт — сайтаас утсаа үлдээсэн <span class="cnt">' + CBK.length + '</span></h2>');
    o('<p class="sm mut">Сайтын машин шалгагч дээр «Мэдэхгүй» дараад утсаа үлдээсэн хүмүүс. <b>Захиалга биш</b> — автомат SMS явахгүй, зарын тоонд орохгүй. Залгаад хаалганы доод гэрлийг нь хамт шалгаарай; авъя гэвэл захиалгыг нь ердийн замаар авна. Залгасны дараа «✓ Залгасан» дарвал жагсаалтаас гарна.</p>');
    CBK.forEach((c) => {
      const tel = String(c.phone);
      o('<div class="wcr"><div class="wcm"><b>' + esc(tel.length === 8 ? tel.slice(0, 4) + ' ' + tel.slice(4) : tel) + '</b> · ' + esc(ago(c.at)) + ' өмнө'
        + (c.has_order ? ' <span class="pill ok">дараа нь захиалсан</span>' : '')
        + '<div class="sm mut">' + esc(c.car || 'машин сонгоогүй') + (has(c.product) || has(c.slug) ? ' · ' + esc(c.product || c.slug) : '') + '</div></div>'
        + '<div class="wca">' + callBtn(c) + '<button class="btn go wcb" data-id="' + esc(c.id) + '" data-st="called">✓ Залгасан</button>'
        + '<button class="btn stop wcb" data-id="' + esc(c.id) + '" data-st="dead" title="Авахгүй / холбогдохгүй — жагсаалтаас хасна">Авахгүй</button></div></div>');
    });
  }
  if (NOPH.length) {
    o('<h2>💬 Утас үлдээгээгүй — өнгө/размер сонгосон <span class="cnt">' + NOPH.length + '</span></h2>');
    o('<p class="sm mut">Бот утас асуусан ч бичээгүй хүмүүс (48 цагт). <b>Захиалга биш</b> — чатаар нь бичиж утсыг нь аваарай. Утсаа бичмэгц бот захиалгыг бүртгэж, эндээс гарна.</p>');
    NOPH.forEach((c) => {
      o('<div class="wcr"><div class="wcm"><b>' + esc(c.name || 'Нэргүй') + '</b> · ' + esc(ago(c.at)) + ' өмнө'
        + '<div class="sm mut">' + esc(c.product || '') + (has(c.item) ? ' · ' + esc(c.item) : '') + '</div></div>'
        + '<div class="wca">' + (has(c.chat_url) ? '<a class="btn go" target="_blank" rel="noopener" href="' + esc(c.chat_url) + '">💬 Чат нээх</a>' : '') + '</div></div>');
    });
  }
  o('<h2>Сонирхол — утас/нэр үлдээсэн, хаяггүй <span class="cnt">' + leads.length + '</span></h2>');
  if (n(LST.sent)) o('<p class="sm mut">💬 Хаяг асуух SMS (30 хоног): <b>' + n(LST.sent) + '</b> хүнд явсан · <b>' + n(LST.addr) + '</b> нь хаягаа өгсөн</p>');   /* NK */
  if (CALL.length) o('<div class="callbox"><b>📞 Залгах жагсаалт · ' + CALL.length + ' хүн (WIN эсвэл амьд бараа)</b>Залгаад хаягаа өгвөл «Хаяг оруулах» → захиалга болж баталгаажна. Авахгүй гэвэл «Цуцлах». Мөр бүрийн «📞 Залгах» товч дугаарыг хуулж, залгана. SMS автоматаар явахгүй — эзэн өөрөө залгана.</div>');
  else o('<p class="sm mut">Залгах жагсаалт хоосон: эдгээр бараа WIN болоогүй / бараа ирээгүй. LOSS барааны сонирхогчид юу ч илгээхгүй.</p>');
  if (leads.length) o('<div class="tchbar" style="flex-wrap:wrap;gap:8px"><label style="display:flex;align-items:center;gap:6px;font-weight:600"><input type="checkbox" id="lsel-all" style="width:18px;height:18px"> бүгдийг сонгох</label>'
    + '<button class="btn" id="lsel-48" title="48 цагаас өмнө орсон сонирхлыг сонгоно">48 цагаас хуучныг сонгох</button>'
    + '<button class="btn stop" id="lsel-arch" disabled>🗄 Сонгосныг архивлах (<b id="lsel-n">0</b>)</button>'
    + '<span class="sm mut">Архивлавал тэдний түгжсэн бараа нөөцөд буцаж сайт дээр нээгдэнэ. Бүртгэл устахгүй — доорх «Архив»-аас сэргээж болно.</span></div>');
  table(leads.slice().sort((a, b) => (b.call_ready ? 1 : 0) - (a.call_ready ? 1 : 0) || new Date(b.placed_at) - new Date(a.placed_at)), 'lead', 'Хаяггүй сонирхол алга');
  o('<details data-keep="arch" style="margin-top:14px"><summary style="cursor:pointer;font-size:13.5px;font-weight:600;margin:6px 0 8px">🗄 Архив — авахгүй/хариугүй сонирхол, SMS-д 12ц хариугүй, орон нутаг 6ц төлбөр ороогүй (' + archived.length + ')</summary>');
  if (!archived.length) o('<p class="sm mut">Архив хоосон.</p>');
  else {
    o('<div class="tw"><table class="ot"><colgroup><col style="width:14%"><col style="width:18%"><col style="width:22%"><col style="width:22%"><col style="width:24%"></colgroup><thead><tr><th>Архивласан · шалтгаан</th><th>Хэн</th><th>Бараа</th><th>Анх орсон · эх үүсвэр</th><th>Үйлдэл</th></tr></thead><tbody>');
    archived.forEach((r) => {
      const done = /сэргээгдсэн →/.test(String(r.confirm_note || ''));
      const why = (String(r.confirm_note || '').match(/цуцлав: архив:\s*([^(·]+)/) || [])[1] || '';
      o('<tr class="done" data-keep="a-' + esc(r.order_id) + '"><td>' + dt(r.cancelled_at || r.placed_at) + (why ? '<br><span class="sm mut">' + esc(why.trim()) + '</span>' : '') + (r.has_address ? '<br><span class="pill">хаягтай</span>' : '') + '</td>'
        + '<td><b>' + esc(r.customer || '—') + '</b><br><a href="tel:' + esc(r.phone) + '">' + esc(r.phone || '') + '</a></td>'
        + '<td>' + esc(String(r.product || '').split(' · ')[0]) + (r.variant ? ' <b>' + esc(r.variant) + '</b>' : '') + (n(r.qty) > 1 ? ' ×' + n(r.qty) : '') + '</td>'
        + '<td>' + dt(r.placed_at) + '<br>' + srcCell(r) + '</td>'
        + '<td>' + (done ? '<span class="pill ok">сэргээгдсэн</span>' : callBtn(r) + '<button class="btn go orst" data-id="' + esc(r.order_id) + '" title="Сонирхол руу буцаана; размер нөөцөд байвал дахин түгжинэ">↩ Сэргээх</button>') + '</td></tr>');
    });
    o('</tbody></table></div>');
  }
  o('</details>');

  // ── CZ9 · NEXPRESS — бүртгэгдсэн хүргэлтүүд өдрөөр (эзэн 10/30: «12 цагаас хойш Mac дээрээ суухад бүртгэгдсэн бүгдийг нэг дор харна»)
  cur = T.nx;
  const nxReg = O.filter((r) => NXQ[r.order_id] && NXQ[r.order_id].registered_at && r.stage !== 'cancelled');
  const nxDay = (r) => ubDate(Date.parse(NXQ[r.order_id].registered_at));
  const NXD = {}; nxReg.forEach((r) => { const k = nxDay(r); (NXD[k] = NXD[k] || []).push(r); });
  const nxOpenQ = O.filter((r) => NXQ[r.order_id] && !NXQ[r.order_id].registered_at && ['order', 'confirmed'].indexOf(r.stage) >= 0);
  const nxAutoN = dsp.filter((r) => nxAuto(r) && !NXQ[r.order_id]).length;
  {
    o('<h2 style="margin-top:10px">🚚 Nexpress хүргэлт <span class="cnt">' + nxReg.length + ' бүртгэгдсэн</span></h2>');
    o('<p class="sm mut">Өдөр бүр 11:35-д бэлэн захиалга дараалалд өөрөө орж, 11:40-д Claude (Mac + Chrome) Nexpress-д бүртгэнэ; 12:00-оос өмнө бүртгэгдсэн нь тэр өдөртөө хүргэгдэнэ. Та зөвхөн орон нутгийн захиалгыг залгаж «✓ Баталсан» дарна.</p>');
    o('<div class="sm" style="margin:6px 0 10px"><b>Дараагийн бүртгэлд:</b> дараалалд ' + nxOpenQ.length + (nxAutoN ? ' · автоматаар орох ' + nxAutoN : '') + (nxReg.length ? '' : ' · бүртгэгдсэн алга') + '</div>');
    Object.keys(NXD).sort().reverse().forEach((k) => {
      const rows = NXD[k].slice().sort((a, b) => (a.is_rural ? 1 : 0) - (b.is_rural ? 1 : 0) || String(a.district || '').localeCompare(String(b.district || '')));
      const dl = rows.filter((r) => r.stage === 'delivered' || r.stage === 'paid').length, pd = rows.filter((r) => r.stage === 'paid').length;
      o('<h3>' + esc(k.slice(5).replace('-', '/')) + (k === TODAY ? ' · өнөөдөр' : '') + ' <span class="cnt">' + rows.length + ' захиалга · COD ' + big(rows.reduce((s, r) => s + (r.prepaid_at ? 0 : n(r.amount_mnt)), 0)) + '₮ · хүргэгдсэн ' + dl + ' · төлсөн ' + pd + '</span></h3>');
      o('<div class="tw"><table class="ot">' + COLS + '<thead><tr><th>Хэн</th><th>Хаяг</th><th>Бараа</th><th>Дүн</th><th>Nexpress</th></tr></thead><tbody>');
      rows.forEach((r) => {
        const q = NXQ[r.order_id];
        o('<tr data-keep="n-' + esc(r.order_id) + '">' + whoTd(r) + addrTd(r) + goodsTd(r) + amtTd(r)
          + '<td><span class="pill ok" title="Бүртгэсэн ' + esc(dt(q.registered_at)) + '">' + esc(q.external_id || '✓') + '</span><br>'
          + (r.stage === 'paid' ? '<span class="pill ok">төлсөн ' + day(r.paid_at) + '</span>' : r.stage === 'delivered' ? '<span class="pill ok">хүргэгдсэн ' + day(r.delivered_at) + '</span><span class="pill warn">тооцоо хүлээж буй</span>' : '<span class="pill info">замд · ' + esc(dt(q.registered_at)) + '</span>')
          + (q.carrier_status && r.stage !== 'paid' ? '<br><span class="pill' + (q.carrier_status === 'Хүргэгдсэн' ? ' ok' : q.carrier_status === 'Цуцлагдсан' ? ' crit' : q.carrier_status === 'Хойшилсон' ? ' warn' : '') + '" title="Nexpress төлөв · ' + esc(dt(q.carrier_status_at)) + '">Nexpress: ' + esc(q.carrier_status) + '</span>' : '')   // CZ10: 21:05-ийн синк
          + (r.is_rural ? '<span class="pill">орон нутаг</span>' : '') + '</td></tr>');
      });
      o('</tbody></table></div>');
    });
    if (!nxReg.length) o('<p class="mut">Бүртгэгдсэн хүргэлт алга.</p>');
  }
  // ── 3 · Цуцлагдсан / тест (нуусан)
  cur = T.other;
  if (others.length) {
    o('<details data-keep="others"><summary style="cursor:pointer;font-size:13.5px;font-weight:600;margin:18px 0 8px">Цуцлагдсан · тест · давхардал (' + others.length + ')</summary>');
    table(others, 'other', '');
    o('</details>');
  }
  // ── WT · ⏳ Ирэхийг хүлээж (бараа ирээгүй тест/урьдчилсан бараа)
  cur = T.arr;
  if (ARRV.length) {
    const grp = {};
    ARRV.forEach((r) => { (grp[r.slug] = grp[r.slug] || []).push(r); });
    const keys = Object.keys(grp).sort((a, b) => grp[b].length - grp[a].length);
    const sumAmt = ARRV.reduce((s, r) => s + n(r.amount_mnt), 0);
    o('<div class="arv-v">⏳ <b>' + keys.length + ' бараа ирэхийг хүлээж байна · ' + ARRV.length + ' хүн · ' + big(sumAmt) + '₮.</b> <span class="mut">Бараа агуулахад орж live болмогц эдгээр мөр үндсэн табууд руу өөрөө шилжинэ.</span></div>');
    keys.forEach((k) => {
      const R = grp[k].slice().sort((a, b) => new Date(b.placed_at) - new Date(a.placed_at));
      const adr = R.filter((r) => r.stage !== 'lead');
      const ub = adr.filter((r) => !r.is_rural).length, rur = adr.filter((r) => r.is_rural).length, ph = R.length - adr.length;
      const qty = R.reduce((s, r) => s + (n(r.qty) || 1), 0), amt = R.reduce((s, r) => s + n(r.amount_mnt), 0);
      const r0 = R[0], tr = R.find((r) => has(r.test_result)), tid = R.find((r) => has(r.test_id));
      o('<div class="arv"><div class="arv-h"><div><div class="arv-n">' + esc(String(r0.product || k).split(' · ')[0]) + '</div><div class="arv-s">'
        + (r0.mode === 'test' ? 'тест' : 'урьдчилсан') + (tid ? ' №' + esc(tid.test_id) : '') + (tr ? ' · <span class="pill ok">' + esc(String(tr.test_result).toUpperCase()) + '</span>' : '') + '</div></div>'
        + '<div class="arv-k"><b>' + ub + '</b><span>хаягтай · УБ</span></div><div class="arv-k"><b>' + rur + '</b><span>орон нутаг</span></div>'
        + '<div class="arv-k"><b>' + ph + '</b><span>зөвхөн утас</span></div><div class="arv-k"><b>' + big(amt) + '₮</b><span>' + qty + ' ш</span></div></div>');
      o('<details data-keep="arv-' + esc(k) + '"><summary>' + R.length + ' хүний жагсаалт</summary>');
      if (adr.length) table(adr, 'addressed', '');
      if (ph) table(R.filter((r) => r.stage === 'lead'), 'lead', '');
      o('</details></div>');
    });
  }
  // «Сонирхол»-ын «бүгдийг сонгох / архивлах» энэ табын мөрийг барихгүй (санамсаргүй архивлахаас хамгаална)
  for (let i = 0; i < T.arr.length; i++) T.arr[i] = String(T.arr[i]).replace(/<input type="checkbox" class="lsel"/g, '<input type="hidden" class="lsel-arr"');
  cur = out;
  // ── Табууд: Хаягтай · Түгээлт · Орон нутаг · Хүлээлэг · Сонирхол · Бусад. Яаралтай орон нутаг байвал тэр нь эхэнд нээгдэнэ.
  cur = out;
  const nUrg = rCall.filter((r) => r.placed_mode === 'live').length;
  const TABS = [
    ['main', 'Хаягтай', addrMain.length, addrGo.length ? addrGo.length + ' замд' : '', true],
    ['dsp', 'Түгээлт', dsp.length, [onGyals.length ? onGyals.length + ' замд' : '', rShip.length ? rShip.length + ' орон нутаг' : '', bo.length ? bo.length + ' нөөц' : ''].filter(Boolean).join(' · '), true],
    ['nx', 'Nexpress', nxReg.length, (nxOpenQ.length + nxAutoN) ? (nxOpenQ.length + nxAutoN) + ' дараагийн бүртгэлд' : '', true],
    ['rural', 'Орон нутаг', ruralAct.length, nUrg ? nUrg + ' яаралтай' : '', ruralAct.length > 0],
    ['wait', 'Хүлээлэг SMS', addrWait.length, '', addrWait.length > 0],
    ['lead', 'Сонирхол', leads.length, [CBK.length ? CBK.length + ' залгуулах хүсэлт' : '', NOPH.length ? NOPH.length + ' утасгүй' : '', CALL.length ? CALL.length + ' залгах' : ''].filter(Boolean).join(' · '), leads.length > 0 || CBK.length > 0 || NOPH.length > 0],
    ['arr', '⏳ Ирэхийг хүлээж', ARRV.length, ARRV.length ? new Set(ARRV.map((r) => r.slug)).size + ' бараа' : '', ARRV.length > 0],
    ['other', 'Бусад', others.length, 'цуцлагдсан · тест', others.length > 0]
  ].filter((t) => t[4]);
  const defTab = Q.tab && TABS.some((t) => t[0] === Q.tab) ? Q.tab : (nUrg ? 'rural' : (anyFilter ? 'main' : ''));
  // EP (2026-11-04, эзэн: архивласан хүнийг хайхад олдохгүй байсан — тэр нь «Сонирхол → Архив» табд нуугдсан байв):
  // хайлт хийхэд олдсон бүх мөр (архив, цуцлагдсан ч) табын ДЭЭР нэг дор харагдана; архивласан бол шууд «↩ Сэргээх».
  if (has(Q.q)) {
    o('<section class="qres" style="margin:10px 0 14px"><h3 style="margin:0 0 6px;font-size:15px">🔎 «' + esc(Q.q) + '» — хайлтын үр дүн (' + O.length + ')</h3>'
      + (O.some(isArch) ? '<p class="sm mut" style="margin:0 0 6px">Архивласан сонирхлыг «↩ Сэргээх» дарж Сонирхол руу буцаана — хувилбар нөөцөд байвал дахин түгжинэ.</p>' : ''));
    table(O.slice().sort((a, b) => new Date(b.placed_at) - new Date(a.placed_at)), 'other', 'Олдсонгүй — сонгосон хугацаанд ийм утас / нэр / хаяг алга. Огноо шүүлтийг сунгаж үзнэ үү.');
    o('</section>');
  }
  o('<div class="otabs" id="otabs" role="tablist" data-def="' + esc(defTab) + '">');
  TABS.forEach((t) => o('<button type="button" class="otb" role="tab" data-tab="' + t[0] + '"' + (t[0] === 'rural' && nUrg ? ' data-urg="1"' : '') + '>' + esc(t[1]) + ' <b>' + t[2] + '</b>' + (t[3] ? '<span class="sm">· ' + esc(t[3]) + '</span>' : '') + '</button>'));
  o('</div>');
  TABS.forEach((t) => { o('<section class="pane" data-pane="' + t[0] + '">'); out.push(...T[t[0]]); o('</section>'); });
  o('<datalist id="dl-d"></datalist>');
  o('<footer>Блок C1 · захиалга = дүүрэг/хороо + хаяг (B1). Хаяг оруулах = захиалга + баталгаажсан. Төлсөн = хүргэгдэж мөнгөө авсан (COD); орон нутаг = Nexpress COD, залгаж баталсны дараа бүртгэнэ (CZ6); Nexpress бүртгэл өдөр бүр 11:40 (CZ9). Цуцлах → нөөц дэвтэрт буцна. Шүүлт URL дээр хадгалагдана — хуваалцаж болно.</footer></div>');

  // ── үйлдлүүд
  o('<script>(function(){var k="";try{k=localStorage.getItem("ss_board_key")||""}catch(x){}'
    + 'function e(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]})}'
    /* OG1: мэдэгдлийг хуудасны дээд хэсэгт бичээд тийш нь гүйлгэдэг байсан → ажиллаж байсан мөр харагдахаас алга болдог байв. Одоо доод талд хөвнө; дахин зурсны дараа ч үлдэнэ. */
    + 'var sayT;function say(id,msg,bad,keep){var o=document.getElementById("otoast");if(!o){o=document.createElement("div");o.id="otoast";o.setAttribute("role","status");o.onclick=function(){o.className="out";window.__ordSay=null};document.body.appendChild(o)}'
    + 'o.className="out on"+(bad?" bad":"");o.innerHTML=(bad?"⚠️ ":"✅ ")+e(msg);var ms=keep||(bad?12000:6000);if(!keep)window.__ordSay={m:msg,b:!!bad,u:Date.now()+ms};clearTimeout(sayT);sayT=setTimeout(function(){o.className="out"},ms)}'
    + '(function(){var s=window.__ordSay;if(s&&s.u-Date.now()>800)say("",s.m,s.b,s.u-Date.now())})();'
    + 'function done(el){var tr=el&&el.closest&&el.closest("tr");if(tr)tr.classList.add("sv")}'
    + 'var SPL=' + JSON.stringify(SPLIT).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + ';'
    + 'var DL=' + JSON.stringify(DIST).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + ';'
    + 'function fillD(s){if(!s||s.tagName!=="SELECT"||s.dataset.f)return;s.dataset.f="1";var v=s.value,d=s.dataset.d||"",h="<option value=\\"\\">— дүүрэг / хороо —</option>",o=function(val,t){h+="<option value=\\""+e(val)+"\\""+(val===d?" selected":"")+">"+e(t)+"</option>"};for(var i=0;i<DL.length;i++){var sp=SPL[DL[i]];if(sp&&sp.length>1){for(var j=0;j<sp.length;j++)o(DL[i]+"|"+sp[j],DL[i]+" · "+sp[j]+" тал");o(DL[i],DL[i]+" (тал мэдэхгүй)")}else o(DL[i],DL[i])}s.innerHTML=h;s.value=v}'
    + 'document.body.addEventListener("pointerdown",function(ev){var s=ev.target&&ev.target.closest&&ev.target.closest("select.dsel");if(s)fillD(s)},true);'
    + 'document.body.addEventListener("focusin",function(ev){var s=ev.target;if(s&&s.matches&&s.matches("select.dsel"))fillD(s)});'
    + 'function post(b,btn,out){if(btn){btn.disabled=true;btn.dataset.tx=btn.textContent;btn.textContent="…"}'
    + 'return window.ssWrite(b)'
    + '.then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json()}).then(function(j){if(!j||j.ok===false){var x=new Error((j&&(j.error||j.message))||"алдаа");x.j=j;throw x}if(btn)btn.textContent="✓";return j})'
    + '.catch(function(x){if(btn){btn.disabled=false;btn.textContent=btn.dataset.tx}if(out)say(out,x.message,true);throw x})}'
    + 'function reload(ms){try{var a=document.querySelector(".otb.on");if(a)sessionStorage.setItem("ss_orders_keep",a.dataset.tab)}catch(x){}setTimeout(function(){if(window.ssRefresh)window.ssRefresh();else location.reload()},Math.min(ms||120,400))}'
    /* v3: табууд (localStorage ss_orders_tab; ?tab= / яаралтай орон нутаг давуу) + хаяг дарвал бүтнээр */
    + '(function(){var bar=document.getElementById("otabs");if(!bar)return;var KT="ss_orders_tab",bs=bar.querySelectorAll(".otb"),has={};bs.forEach(function(b){has[b.dataset.tab]=1});'
    + 'var t=bar.dataset.def;if(!t){try{t=localStorage.getItem(KT)||""}catch(x){}}try{var kp=sessionStorage.getItem("ss_orders_keep");if(kp){sessionStorage.removeItem("ss_orders_keep");if(has[kp])t=kp}}catch(x){}if(!has[t])t="main";'
    + 'function set(v,save){bs.forEach(function(b){b.classList.toggle("on",b.dataset.tab===v)});document.querySelectorAll(".pane").forEach(function(p){p.classList.toggle("on",p.dataset.pane===v)});if(save){try{localStorage.setItem(KT,v)}catch(x){}}}'
    + 'set(t,false);bar.addEventListener("click",function(ev){var b=ev.target.closest(".otb");if(b)set(b.dataset.tab,true)})})();'
    + 'document.body.addEventListener("click",function(ev){var a=ev.target.closest&&ev.target.closest(".adr");if(a&&!ev.target.closest("a,button"))a.classList.toggle("open")});'
    + 'document.querySelectorAll(".oa").forEach(function(b){b.addEventListener("click",function(){var id=b.dataset.id,d=b.dataset.do;'
    + 'if(d==="addr"){var f=document.getElementById("f-"+id);f.classList.toggle("on");if(f.classList.contains("on")){var s=document.getElementById("d-"+id);fillD(s);if(s&&!s.value)s.focus()}return}'
    + 'var note;if(d==="cancel"){note=prompt("Цуцлах шалтгаан (сонголттой):","");if(note===null)return}'
    + 'if(d==="paid"&&!confirm("Хүргэгдсэн (төлбөр бүрэн) гэж бүртгэх үү?"))return;'
    + 'if(d==="delivered"&&!confirm("Хүргэгдсэн гэж тэмдэглэх үү? Мөнгө хүргэгчээс ирэхэд Түгээлт → «💰 Хүргэлтийн тооцоо нийлэх»-ээр бүртгэнэ."))return;'
    + 'if(d==="prepaid"&&!confirm("Мөнгө данс руу орсныг шалгасан уу?"))return;'
    + 'if(d==="lead_sms"&&!confirm("Энэ хүнд «залгасан ч холбогдсонгүй — хаягаа хариу бичээрэй» SMS явуулах уу?"))return;'
    + 'if(d==="deliver_sms"&&!confirm("Энэ хүнд хаяг + «маргааш хүргэнэ, авах бол Тийм гэж хариу бич» SMS явуулах уу?"))return;'
    + 'post({action:"order",order_id:id,do:d,note:note||undefined,by:"самбар"},b,"out-o").then(function(j){say("out-o",{confirm:"Баталгаажлаа",cancel:"Цуцлагдлаа",shipped:"Ачсан гэж тэмдэглэв",prepay_sms:(j.already?"SMS саяхан дараалалд орсон — дахин явуулсангүй":"Төлбөрийн SMS дараалалд орлоо — Mac-ээс 1–2 минутад явна"),prepaid:"Мөнгө орсон гэж бүртгэгдлээ ✓",deliver_sms:(j.already?"SMS саяхан дараалалд орсон — дахин явуулсангүй":"Хүргэлтийн SMS дараалалд орлоо — Mac-ээс 1–2 минутад явна"),lead_sms:(j.already?"Энэ хүнд 12 цагийн дотор SMS явсан — дахин явуулсангүй":"Хаяг асуух SMS дараалалд орлоо — Mac-ээс 1–2 минутад явна"),prepaid_undo:"Буцаалаа",nexpress:"Nexpress дараалалд орлоо — 11:40-д автоматаар бүртгэнэ",nexpress_undo:"Дарааллаас хасав",delivered:"Хүргэгдсэн ✓ — мөнгө хүргэлтийн тооцоогоор",paid:"Төлбөр бүртгэгдлээ ✓ "+(j.paid_mnt?Number(j.paid_mnt).toLocaleString("en-US")+"₮":"")}[d]||"OK");done(b);reload()}).catch(function(){})})});'
    + 'document.querySelectorAll(".osave").forEach(function(b){b.addEventListener("click",function(){var id=b.dataset.id,dv=(document.getElementById("d-"+id).value||"").trim(),av=(document.getElementById("a-"+id).value||"").trim(),nv=(document.getElementById("n-"+id).value||"").trim();'
    + 'if(!dv||!av){say("out-o","Дүүрэг/хороо ба байр-тоот хоёулаа хэрэгтэй",true);return}'
    + 'var pp=dv.split("|");if(pp.length===2){dv=pp[0];av=pp[1]+" тал · "+av.replace(/^[^·]{1,40} тал *· */,"")}'   /* NXS2: тал → хаягийн эхэнд «<тал> тал · » */
    + 'post({action:"order",order_id:id,do:"address",district_full:dv,address_detail:av,note:nv||undefined,by:"самбар"},b,"out-o").then(function(){var w=document.getElementById("w-"+id),wv=w&&w.value||"",fm=document.getElementById("f-"+id);done(b);if(fm)fm.classList.remove("on");if(wv&&w.min&&wv>w.min){return post({action:"order",order_id:id,do:"deliver_on",date:wv,by:"самбар"},null,"out-o").then(function(){say("out-o","Баталгаажлаа ✓ · хүргэх өдөр "+wv.slice(5).replace("-","/"));reload()})}say("out-o","Баталгаажлаа ✓ · хүргэх өдөр "+(w?w.min.slice(5).replace("-","/"):"дараагийн бүртгэл"));reload()})'
    + '.catch(function(x){var sg=x.j&&x.j.suggest;if(sg&&sg.length){var box=document.getElementById("s-"+id);box.innerHTML="Ойролцоо: "+sg.slice(0,12).map(function(s){return "<button class=\\"btn\\" data-v=\\""+e(s)+"\\">"+e(s)+"</button>"}).join("");box.querySelectorAll("button").forEach(function(sb){sb.addEventListener("click",function(){var s=document.getElementById("d-"+id);s.value=sb.dataset.v;box.innerHTML=""})})}})})});'
    + 'function cp(t){try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t)}catch(x){}return new Promise(function(res){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy")}catch(x){}a.remove();res()})}'
    + 'document.querySelectorAll(".wcb").forEach(function(b){b.addEventListener("click",function(){var st=b.dataset.st;if(st==="dead"&&!confirm("Энэ хүсэлтийг жагсаалтаас хасах уу?"))return;'
    + 'if(!window.ssRpc){say("out-o","Хуудсаа дахин ачаална уу",true);return}b.disabled=true;var tx=b.textContent;b.textContent="…";'
    + 'window.ssRpc("web_callback_mark",{id:b.dataset.id,status:st}).then(function(j){if(!j||j.ok===false)throw new Error((j&&j.error)||"алдаа");say("out-o",st==="called"?"Залгасан гэж тэмдэглэв ✓":"Жагсаалтаас хаслаа");reload()})'
    + '.catch(function(x){b.disabled=false;b.textContent=tx;say("out-o",x.message,true)})})});'
    + 'document.querySelectorAll(".cb").forEach(function(b){b.addEventListener("click",function(){var t=b.dataset.tel;cp(t).then(function(){say("out-o","Дугаар хуулагдлаа: "+t+" — залгаж байна…")});setTimeout(function(){location.href="tel:"+t.replace(/[^0-9+]/g,"")},150)})});'
    + 'document.querySelectorAll(".cp").forEach(function(b){b.addEventListener("click",function(){cp(b.dataset.tsv).then(function(){say("out-o","Жагсаалт хуулагдлаа ("+b.dataset.n+" мөр)")})})});'
    + '(function(){var bs=function(){return [].slice.call(document.querySelectorAll(".lsel"))};var upd=function(){var n=bs().filter(function(x){return x.checked}).length,c=document.getElementById("lsel-n"),b=document.getElementById("lsel-arch");if(c)c.textContent=n;if(b)b.disabled=!n};document.body.addEventListener("change",function(ev){if(ev.target&&ev.target.classList&&ev.target.classList.contains("lsel"))upd()});document.body.addEventListener("ss:restored",upd);var all=document.getElementById("lsel-all");if(all)all.addEventListener("change",function(){bs().forEach(function(x){x.checked=all.checked});upd()});var h48=document.getElementById("lsel-48");if(h48)h48.addEventListener("click",function(){var lim=Date.now()-48*3600e3;bs().forEach(function(x){var t=Date.parse(x.dataset.t||"");x.checked=!isNaN(t)&&t<lim});upd()});var ab=document.getElementById("lsel-arch");if(ab)ab.addEventListener("click",function(){var ids=bs().filter(function(x){return x.checked}).map(function(x){return x.dataset.id});if(!ids.length)return;if(!confirm(ids.length+" сонирхлыг архивлах уу?\\n\\nТэдний түгжсэн бараа нөөцөд буцаж сайт дээр нээгдэнэ. Бүртгэл устахгүй — «Архив»-аас сэргээж болно."))return;ab.disabled=true;var ok=0,fail=0;ids.reduce(function(p,id){return p.then(function(){return post({action:"order",order_id:id,do:"cancel",note:"архив: сонирхол (залгасан, авахгүй/хариугүй)",by:"самбар · архив"},null,null).then(function(){ok++}).catch(function(){fail++})})},Promise.resolve()).then(function(){say("out-o",ok+" сонирхол архивлагдлаа — бараа нөөцөд буцлаа ✓"+(fail?" · "+fail+" алдаа":""),fail>0);reload(900)})});document.querySelectorAll(".orst").forEach(function(b){b.addEventListener("click",function(){if(!confirm("Энэ хүнийг Сонирхол руу сэргээх үү? Размер нөөцөд байвал дахин түгжинэ."))return;post({action:"order",order_id:b.dataset.id,do:"restore",by:"самбар"},b,"out-o").then(function(j){say("out-o",j&&j.error==="unknown_do"?"Сэргээх SQL хараахан суугаагүй байна (main/sql/2026-10-25-CF файлыг paste хий)":"Сэргээгдлээ — Сонирхол руу буцлаа ✓");reload(900);try{sessionStorage.setItem("ss_orders_keep","lead")}catch(x){}}).catch(function(){})})})})();'
    + 'document.querySelectorAll(".cpm").forEach(function(b){b.addEventListener("click",function(){var ids=(b.dataset.ids||"").split(",").filter(Boolean),k=b.dataset.k;cp(b.dataset.tsv).then(function(){if(!confirm(k+" жагсаалт ("+ids.length+" захиалга) хуулагдлаа.\\n\\nЭдгээрийг хүргэлтэд ӨГСӨН гэж тэмдэглэх үү? Тэмдэглэсэн мөр жагсаалтаас гарч «Gyals дээр» хэсэгт шилжинэ, дахин явахгүй.")){say("out-o","Жагсаалт хуулагдлаа (тэмдэглээгүй)");return}b.disabled=true;var ok=0,fail=0;ids.reduce(function(p,id){return p.then(function(){return post({action:"order",order_id:id,do:"shipped",by:"самбар · түгээлт"},null,null).then(function(){ok++}).catch(function(){fail++})})},Promise.resolve()).then(function(){say("out-o",ok+" захиалга хүргэлтэд өгсөн гэж тэмдэглэгдлээ ✓"+(fail?" · "+fail+" алдаа":""),fail>0);reload(900)})})})});'
    + 'document.querySelectorAll(".gyr").forEach(function(b){b.addEventListener("click",function(){var st=b.dataset.st,note;if(st==="Цуцалсан"){note=prompt("Буцсан шалтгаан (сонголттой):","");if(note===null)return}else if(st==="Хүргэсэн"&&!confirm("Хүргэгдсэн гэж тэмдэглэх үү? Мөнгө хүргэгчээс ирэхэд «💰 Хүргэлтийн тооцоо нийлэх»-ээр бүртгэнэ."))return;post({action:"order",order_id:b.dataset.id,do:"gyals",status:st,note:note||undefined,by:"самбар · хүргэлт"},b,"out-o").then(function(){say("out-o",st==="Хүргэсэн"?"Хүргэгдсэн ✓":st==="Хойшилсон"?"Хойшилсон гэж тэмдэглэв":"Буцсан — захиалга цуцлагдаж бараа нөөцөд буцлаа");reload(900)}).catch(function(){})})});'
    + 'document.querySelectorAll(".gyall").forEach(function(b){b.addEventListener("click",function(){var ids=(b.dataset.ids||"").split(",").filter(Boolean);if(!confirm(ids.length+" захиалгыг бүгдийг нь хүргэгдсэн гэж тэмдэглэх үү? (мөнгө — «💰 Хүргэлтийн тооцоо»-оор)"))return;b.disabled=true;var ok=0,fail=0;ids.reduce(function(p,id){return p.then(function(){return post({action:"order",order_id:id,do:"gyals",status:"Хүргэсэн",by:"самбар · хүргэлт"},null,null).then(function(){ok++}).catch(function(){fail++})})},Promise.resolve()).then(function(){say("out-o",ok+" захиалга хүргэгдсэн ✓"+(fail?" · "+fail+" алдаа":""),fail>0);reload(900)})})});'
    + 'document.querySelectorAll(".nxall").forEach(function(b){b.addEventListener("click",function(){var ids=(b.dataset.ids||"").split(",").filter(Boolean);if(!confirm(ids.length+" захиалгыг Nexpress дараалалд оруулах уу? (11:40-д автоматаар бүртгэнэ)"))return;b.disabled=true;var ok=0,fail=0;ids.reduce(function(p,id){return p.then(function(){return post({action:"order",order_id:id,do:"nexpress",by:"самбар · бөөнөөр"},null,null).then(function(){ok++}).catch(function(){fail++})})},Promise.resolve()).then(function(){say("out-o",ok+" захиалга Nexpress дараалалд ✓"+(fail?" · "+fail+" алдаа":""),fail>0);reload(900)})})});'
    + '(function(){var bx=document.querySelectorAll(".gsx"),inp=document.getElementById("gs-recv"),go=document.getElementById("gs-go");if(!go||!inp)return;'
    + 'function fm(x){return Math.round(x).toLocaleString("en-US")+"₮"}'
    + 'function calc(){var due=0,gr=0,c=0;bx.forEach(function(b){if(b.checked){due+=+b.dataset.due;gr+=+b.dataset.gross;c++}});var R=inp.value===""?null:Math.round(+inp.value),f=R===null?null:due-R;'
    + 'document.getElementById("gs-n").textContent=c;document.getElementById("gs-due").textContent=fm(due);'
    + 'document.getElementById("gs-fee").textContent=f===null?"—":(f<0?"⚠ ирсэн дүн авах дүнгээс их":fm(f));document.getElementById("gs-per").textContent=f===null||!c||f<0?"—":fm(f/c);'
    + 'document.getElementById("gs-net").textContent=f===null||f<0?"—":fm(gr-f);go.disabled=!(c&&R!==null&&f>=0);return{due:due,gr:gr,c:c,R:R,f:f}}'
    + 'bx.forEach(function(b){b.addEventListener("change",calc)});inp.addEventListener("input",calc);document.body.addEventListener("ss:restored",calc);calc();'
    + 'go.addEventListener("click",function(){var s=calc();if(!(s.c&&s.R!==null&&s.f>=0))return;var per=Math.floor(s.f/s.c),rem=s.f-per*s.c;'
    + 'if(per>15000&&!confirm("Нэг захиалгын хөлс "+fm(per)+" — их байна. Дүнгээ шалгасан уу?"))return;'
    + 'if(!confirm(s.c+" захиалгыг ТӨЛСӨН болгоно.\\nХүргэгчээс ирсэн: "+fm(s.R)+"\\nХүргэлтийн хөлс: "+fm(s.f)+" ("+fm(per)+" / захиалга)\\nЦэвэр орлого: "+fm(s.gr-s.f)+"\\nЗөв үү?"))return;'
    + 'go.disabled=true;go.textContent="…";var list=[],i=0,ok=0,fail=0,now=new Date().toISOString();bx.forEach(function(b){if(b.checked)list.push(b)});'
    + 'list.reduce(function(p,b){var fee=per+(i++<rem?1:0);return p.then(function(){return post({action:"order",order_id:b.dataset.id,do:"paid",paid_mnt:+b.dataset.gross,delivery_cost_mnt:fee,paid_at:now,by:"самбар · хүргэлтийн тооцоо"},null,null).then(function(){ok++}).catch(function(){fail++})})},Promise.resolve())'
    + '.then(function(){say("out-o",ok+" захиалга төлсөн ✓ · хөлс "+fm(s.f)+" · цэвэр орлого "+fm(s.gr-s.f)+(fail?" · "+fail+" АЛДАА — дахин шалга":""),fail>0);reload(1200)})})})();'
    + 'document.querySelectorAll(".dtoday").forEach(function(b){b.addEventListener("click",function(){post({action:"order",order_id:b.dataset.id,do:"deliver_on",date:b.dataset.d,by:"самбар"},b,"out-o").then(function(){say("out-o","Өнөөдрийн жагсаалтад орлоо");reload(900)}).catch(function(){})})});'
    + '(' + ssStockUI.toString() + ')(post,say,reload,e);'
    + '(' + ssTouchUI.toString() + ')();'
    + '(' + ssDeliverUI.toString() + ')(post,say,reload);'
    + '(' + ssGyalsUI.toString() + ')(post,say,reload,e,' + JSON.stringify(GX).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + ');'
    + '})();</script></body></html>');
  return out.join('');
}

/* M4 (2026-10-19) · «Нөөц» багана + «Бараа солих». Хуудсан дээр stock_public (anon, нийтийн RPC) уншина.
   available = агуулах(+зам) − хаягтай захиалгууд → сонирхогч (хаяггүй) мөрөнд «сул N» = түүнд өгч болох тоо.
   10/24 засвар: онооллыг stock_ready_at-аас гадна stock_ok (sale move бий)-оор таньдаг болгов — live бараанд захиалга орох мөчид
   нөөц оноогдож хасагддаг тул сонирхогчийн өөрийн ширхэг аль хэдийн түүнийх; өмнө нь XL 0 болмогц 5 XL сонирхогч «дууссан» гэж буруу харагдаж байсан.
   Солих = POST action=order do=sku {color,size} → order_action M4: хуучин оноолтыг чөлөөлж, шинэд нөөц байвал онооно. Мэдэгдэл явахгүй (notify_silent). */
function ssStockUI(post, say, reload, e) {
  var URL = 'https://tdnjnqftxschbliumwwm.supabase.co/rest/v1/rpc/stock_public?apikey=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkbmpucWZ0eHNjaGJsaXVtd3dtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzNzExNTgsImV4cCI6MjEwNDk0NzE1OH0.lND_YBbjyCNT-yIa27OZ3V-1_fn76i9JUYrOfrXbC1w';
  var lab = function (k) { return [k.color, k.size].filter(function (x) { return x; }).join(' '); };
  var num = function (v) { var x = Number(v); return isNaN(x) ? 0 : x; };
  fetch(URL).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (SP) {
    SP = SP && typeof SP === 'object' ? SP : {};
    document.querySelectorAll('td.stk[data-slug]').forEach(function (td) {
      var P = SP[td.dataset.slug], K = (P && P.skus) || [];
      if (!K.length) { td.innerHTML = '<span class="mut">нөөц бүртгэлгүй</span>'; return; }
      var v = (td.dataset.var || '').trim(), q = num(td.dataset.qty) || 1, al = td.dataset.al === '1';
      var need = td.dataset.lead === '1' ? q : 0; // хаягтай захиалгын өөрийн тоо available-аас аль хэдийн хасагдсан
      var own = null; K.forEach(function (k) { if (lab(k) === v) own = k; });
      var tr = P.mode === 'preorder' ? ' <span class="mut">(замд)</span>' : '';
      var h = '';
      if (!own) h = '<span class="no">хувилбар сонгоогүй</span>';
      else if (al) h = '<span class="ok">✓ оноогдсон</span><br><span class="mut">илүү ' + Math.max(0, num(own.available)) + '</span>';
      else if (num(own.available) >= need) h = '<span class="ok">✓ хүрнэ' + (num(own.available) > 0 ? ' · илүү ' + num(own.available) : '') + '</span>' + tr;
      else h = '<span class="no">дууссан</span>' + (num(own.available) < 0 ? ' <span class="mut">(' + (-num(own.available)) + ' дутуу)</span>' : '');
      var short = !own || num(own.available) < need;
      if (!al && short) {
        var alt = K.filter(function (k) { return k !== own && num(k.available) >= q; });
        if (own) alt.sort(function (a, b) { return ((b.size === own.size) - (a.size === own.size)) || ((b.color === own.color) - (a.color === own.color)) || (num(b.available) - num(a.available)); });
        else alt.sort(function (a, b) { return num(b.available) - num(a.available); });
        if (alt.length) h += '<span class="sg">санал: ' + alt.slice(0, 4).map(function (k) { return '<b>' + e(lab(k)) + '</b> ' + num(k.available); }).join(' · ') + '</span>';
        else h += '<span class="sg">өөр сул хувилбар алга</span>';
      }
      td.innerHTML = h;
    });
    document.querySelectorAll('.osku').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.id, f = document.getElementById('k-' + id);
        if (!f) return;
        if (f.classList.contains('on')) { f.classList.remove('on'); return; }
        var P = SP[b.dataset.slug], K = ((P && P.skus) || []).slice(), cur = (b.dataset.var || '').trim();
        if (!K.length) { say('out-o', 'Энэ бараанд нөөцийн хувилбар бүртгэгдээгүй', true); return; }
        var ck = null; K.forEach(function (k) { if (lab(k) === cur) ck = k; });
        K.sort(function (a, b2) { return (ck ? ((b2.size === ck.size) - (a.size === ck.size)) || ((b2.color === ck.color) - (a.color === ck.color)) : 0) || ((num(b2.available) > 0) - (num(a.available) > 0)) || (num(b2.available) - num(a.available)); });
        f.innerHTML = '<div class="sm mut">Одоо: <b>' + e(cur || '—') + '</b></div><select>' + K.map(function (k, i) {
          var L = lab(k); return '<option value="' + i + '"' + (L === cur ? ' disabled' : '') + '>' + e(L) + ' · ' + (num(k.available) > 0 ? 'сул ' + num(k.available) : 'дууссан') + (L === cur ? ' (одоогийн)' : '') + '</option>';
        }).join('') + '</select><button class="btn go">Солих</button><div class="sm mut">Мэдэгдэл явахгүй. Хуучин хувилбар оноогдсон байсан бол чөлөөлөгдөж хүлээж буй өөр захиалгад шилжинэ.</div>'
          // CZ4 (2026-10-30, эзэн): захиалгын тоо засах — order_action do=qty
          + '<div class="sm" style="margin-top:10px;border-top:1px dashed var(--bd,#ddd);padding-top:8px">Тоо: <input class="qin" type="number" min="1" max="20" step="1" value="' + (Number(b.dataset.qty) || 1) + '" style="width:60px"> <button class="btn qgo">Тоо хадгалах</button></div>'
          // HQ (2026-11-15, эзэн): нэг захиалгад ӨӨР хэмжээ/өнгө НЭМЭХ — order_action do=add_line → ижил хүн/хаяг/төлөвтэй шинэ мөр, Nexpress-д нэг хүргэлт
          + '<div class="sm" style="margin-top:10px;border-top:1px dashed var(--bd,#ddd);padding-top:8px">➕ Өөр хэмжээ нэмэх: <select class="asel">' + K.map(function (k, i) {
            return '<option value="' + i + '">' + e(lab(k)) + ' · ' + (num(k.available) > 0 ? 'сул ' + num(k.available) : 'дууссан') + '</option>';
          }).join('') + '</select> × <input class="ain" type="number" min="1" max="20" step="1" value="1" style="width:50px"> <button class="btn ago">Нэмэх</button>'
          + '<div class="mut">Ижил хүн, хаяг, төлөвтэй шинэ мөр үүсч нөөц оноогдоно · Nexpress-д нэг хүргэлтээр нэгтгэгдэнэ · SMS явахгүй</div></div>';
        var sel = f.querySelector('select'), go = f.querySelector('button.go');
        var qin = f.querySelector('.qin'), qgo = f.querySelector('.qgo'), q0 = Number(b.dataset.qty) || 1;
        qgo.addEventListener('click', function () {
          var q = Math.round(Number(qin.value));
          if (!(q >= 1 && q <= 20)) { say('out-o', 'Тоо 1–20 байх ёстой', true); return; }
          if (q === q0) { say('out-o', 'Тоо өөрчлөгдөөгүй'); return; }
          if (!confirm('Захиалгын тоог ' + q0 + ' → ' + q + ' болгох уу? (SMS явахгүй)')) return;
          post({ action: 'order', order_id: id, do: 'qty', qty: q, by: 'самбар' }, qgo, 'out-o').then(function (j) {
            say('out-o', j.unchanged ? 'Тоо өөрчлөгдөөгүй' : 'Тоо ' + j.old + ' → ' + j.qty + ' болов ✓');
            reload(900);
          }).catch(function () {});
        });
        for (var i = 0; i < sel.options.length; i++) if (!sel.options[i].disabled) { sel.selectedIndex = i; break; }
        var asel = f.querySelector('.asel'), ain = f.querySelector('.ain'), agoBtn = f.querySelector('.ago');
        for (var j = 0; j < asel.options.length; j++) if (lab(K[j]) !== cur) { asel.selectedIndex = j; break; }
        agoBtn.addEventListener('click', function () {
          var k = K[Number(asel.value)], q = Math.round(Number(ain.value));
          if (!k) return;
          if (!(q >= 1 && q <= 20)) { say('out-o', 'Тоо 1–20 байх ёстой', true); return; }
          if (!confirm('Энэ хүний захиалгад ' + lab(k) + ' ×' + q + ' нэмэх үү? (ижил хаягаар, SMS явахгүй)')) return;
          post({ action: 'order', order_id: id, do: 'add_line', color: k.color || '', size: k.size || '', qty: q, by: 'самбар' }, agoBtn, 'out-o').then(function (j) {
            say('out-o', 'Нэмэгдлээ → ' + lab(k) + ' ×' + q + (j.ref ? ' (' + j.ref + ')' : '') + (j.allocated ? ' · бараа оноогдлоо ✓' : ' · нөөц алга — хүлээлгэнд'));
            reload(900);
          }).catch(function () {});
        });
        f.classList.add('on');
        go.addEventListener('click', function () {
          var k = K[Number(sel.value)]; if (!k) return;
          if (lab(k) === cur && !confirm('«' + cur + '» хэвээр үлдээж, «чатад хэлсэн ≠ захиалга» сэрэмжлүүлгийг арилгаж баталгаажуулах уу?')) return;   // MJ
          post({ action: 'order', order_id: id, do: 'sku', color: k.color || '', size: k.size || '', by: 'самбар' }, go, 'out-o').then(function (j) {
            say('out-o', (lab(k) === cur ? 'Баталгаажлаа → ' : 'Солигдлоо → ') + lab(k) + (j.allocated ? ' · бараа оноогдлоо ✓' : ' · энэ хувилбарт нөөц алга — хүлээлгэнд'));
            reload(900);
          }).catch(function () {});
        });
      });
    });
  });
}

/* M5c (2026-10-19) · «Залгасан» тэмдэглэгээ: мөрийн аль нэг товч / утас / «☐ залгасан» дарвал мөр ногоон болно,
   хамгийн сүүлийнх нь тод ногоон + «СҮҮЛД». Зөвхөн энэ хөтөчид (localStorage ss_touched), 36 цаг хадгална. */
function ssTouchUI() {
  var KEY = 'ss_touched', TTL = 36 * 3600e3, T = {}, last = null;
  try { var j = JSON.parse(localStorage.getItem(KEY) || '{}'); T = j.t || {}; last = j.last || null; } catch (x) {}
  var now = Date.now();
  Object.keys(T).forEach(function (k) { if (now - T[k] > TTL) delete T[k]; });
  if (last && !T[last]) last = null;
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify({ t: T, last: last })); } catch (x) {} };
  var idOf = function (tr) { var k = tr && tr.getAttribute('data-keep') || ''; var m = k.match(/^[ord]-(.+)$/); return m ? m[1] : null; };
  var paint = function () {
    document.querySelectorAll('tr[data-keep]').forEach(function (tr) {
      var id = idOf(tr); if (!id) return;
      var on = !!T[id], isLast = on && id === last;
      tr.classList.toggle('tch', on); tr.classList.toggle('tlast', isLast);
      var b = tr.querySelector('.tchb'); if (b) b.textContent = on ? '✓ залгасан' : '☐ залгасан';
      var bd = tr.querySelector('.tlastb');
      if (isLast && !bd) { var td = tr.querySelector('td'); if (td) { bd = document.createElement('span'); bd.className = 'tlastb'; bd.textContent = 'СҮҮЛД'; td.appendChild(document.createElement('br')); td.appendChild(bd); } }
      if (!isLast && bd) { if (bd.previousSibling && bd.previousSibling.nodeName === 'BR') bd.previousSibling.remove(); bd.remove(); }
    });
  };
  var mark = function (id) { if (!id) return; T[id] = Date.now(); last = id; save(); paint(); };
  document.body.addEventListener('click', function (ev) {   /* OG1: <body> дээр — дахин зурахад давхардахгүй */
    var t = ev.target; if (!t || !t.closest) return;
    var tr = t.closest('tr[data-keep]'); var id = idOf(tr); if (!id) return;
    if (t.closest('.tchb')) {
      if (T[id] && id !== last) { delete T[id]; } else if (T[id] && id === last) { delete T[id]; last = null; } else { T[id] = Date.now(); last = id; }
      save(); paint(); return;
    }
    if (t.closest('td.acts button') || t.closest('a[href^="tel:"]') || t.closest('.frm button')) mark(id);
  }, true);
  var go = document.getElementById('tch-go');
  if (go) go.addEventListener('click', function () {
    var tr = last && document.querySelector('tr[data-keep="o-' + last + '"], tr[data-keep="r-' + last + '"]');
    if (tr) tr.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  var clr = document.getElementById('tch-clr');
  if (clr) clr.addEventListener('click', function () { if (!confirm('Бүх «залгасан» тэмдэглэгээг арилгах уу?')) return; T = {}; last = null; save(); paint(); });
  paint();
}

/* M6 (2026-10-19) · «📅 хүргэх» огноо солиход шууд хадгална (order_action do=deliver_on). Хоосон = маргааш. */
function ssDeliverUI(post, say, reload) {
  document.querySelectorAll('.dlvi').forEach(function (inp) {
    inp.dataset.last = inp.value || '';
    inp.addEventListener('change', function () {
      var v = inp.value || '';
      if (v === inp.dataset.last) return; // давхар change (гараар бичихэд) — нэг л удаа хадгална
      inp.dataset.last = v;
      post({ action: 'order', order_id: inp.dataset.id, do: 'deliver_on', date: v, by: 'самбар' }, null, 'out-o').then(function () {
        say('out-o', v ? 'Хүргэх өдөр: ' + v.slice(5).replace('-', '/') + ' — тэр өдрийн түгээлтэд орлоо' : 'Хүргэх өдөр арилгав — өнөөдрийн түгээлтэд');
        reload(700);
      }).catch(function () {});
    });
  });
}

/* M9 (2026-10-20) · Gyals Excel: «📥 … Excel (Gyals)» — №, Код, огноо, нэр, утас, хаяг, тайлбар, бараа, дүн + «Хүргэлтийн төлөв» (Gyals бөглөнө).
   «📤 Gyals тайлан оруулах» — буцаж ирсэн файлын Код + төлөвөөр order_action do=gyals (Хүргэсэн/Хойшилсон/Цуцалсан). ExcelJS-ийг cdnjs-ээс дарахад л ачаална. */
function ssGyalsUI(post, say, reload, e, GX) {
  var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  function lib() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = CDN; s.onload = function () { res(window.ExcelJS); }; s.onerror = function () { rej(new Error('Excel сан ачаалсангүй — интернэтээ шалга')); }; document.head.appendChild(s); });
  }
  function parseAddr(a) {
    a = String(a || ''); var kind = /Шуурхай/.test(a) ? 'Шуурхай' : 'Энгийн';
    a = a.replace(/\s*\[[^\]]*\]/g, '').trim(); var note = '', extra = '';
    var m = a.match(/\s*·\s*Тайлбар:\s*(.*)$/); if (m) { note = m[1].trim(); a = a.slice(0, m.index).trim(); }
    if (/^\d{8}$/.test(note)) { extra = note; note = ''; } else if (/^[\d#*]+$/.test(note)) note = 'Орц/хаалганы код: ' + note; else note = note.replace(/^Код:\s*/, 'Орц/хаалганы код: ');
    return { addr: a, note: note, extra: extra, kind: kind };
  }
  function ownerNote(t) { return String(t || '').split(' · ').filter(function (x) { return x && !/эзэн залгаж|урьдчилж төлсөн|Gyals хойшилсон|самбар/.test(x); }).join('; '); }
  function cellv(c) { var v = c && c.value; if (v && typeof v === 'object') { if (v.richText) return v.richText.map(function (t) { return t.text; }).join(''); if ('result' in v) return v.result; if (v.text) return v.text; } return v == null ? '' : String(v); }
  function download(k) {
    var all = (GX.groups[k] || []), ub = all.filter(function (x) { return !x.paid; }), paid = all.filter(function (x) { return x.paid; });
    if (!ub.length && !paid.length) { say('out-o', 'Энэ өдөрт Gyals-д өгөх захиалга алга', true); return; }
    lib().then(function (ExcelJS) {
      var wb = new ExcelJS.Workbook(), ws = wb.addWorksheet(k.slice(5) + ' хүргэлт', { views: [{ state: 'frozen', xSplit: 2, ySplit: 4 }] });
      var H = ['№', 'Код', 'Хүргэх огноо', 'Хүлээн авагч', 'Утас', 'Нэмэлт утас', 'Дүүрэг/хороо · аймаг', 'Дэлгэрэнгүй хаяг', 'Тайлбар (код, байршил)', 'Бараа', 'Өнгө/размер', 'Тоо', 'Авах дүн (₮)', 'Төлбөр', 'Хүргэлтийн төрөл', 'Хүргэлтийн төлөв (Gyals бөглөнө)', 'Gyals тайлбар'];
      var W = [5, 10, 11, 18, 11, 11, 20, 36, 28, 22, 12, 6, 12, 15, 11, 18, 24], NC = H.length;
      W.forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
      var F = { name: 'Arial', size: 10 }, thin = { style: 'thin', color: { argb: 'FFBFBFBF' } }, B = { top: thin, left: thin, bottom: thin, right: thin };
      var wd = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'][new Date(k + 'T12:00:00+08:00').getUTCDay()];
      ws.mergeCells(1, 1, 1, NC); ws.getCell(1, 1).value = 'Starshopping → Gyals хүргэлт · Хүргэх огноо: ' + k + ' (' + wd + ')'; ws.getCell(1, 1).font = { name: 'Arial', size: 13, bold: true };
      ws.mergeCells(2, 1, 2, NC); ws.getCell(2, 1).value = 'Илгээгч: Starshopping · 9550-5717 · ' + (paid.length ? '1-р хэсэг ТӨЛСӨН (мөнгө авахгүй) · 2-р хэсэг ТӨЛӨӨГҮЙ («Авах дүн»-г авна)' : 'Бүх захиалга хүргэлтээр төлнө — «Авах дүн»-г авна') + ' · Хүргэсний дараа «Хүргэлтийн төлөв»-ийг бөглөж буцааж явуулна уу: Хүргэсэн / Хойшилсон / Цуцалсан.'; ws.getCell(2, 1).font = { name: 'Arial', size: 10, italic: true };
      var hr = ws.getRow(4); H.forEach(function (h, i) { var c = hr.getCell(i + 1); c.value = h; c.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i >= 15 ? 'FF7F6000' : 'FF1F4E78' } }; c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; c.border = B; });
      hr.height = 30;
      var r = 4, num = 0, sums = [];
      function section(t, color) { r++; ws.mergeCells(r, 1, r, NC); var c = ws.getCell(r, 1); c.value = t; c.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } }; }
      function put(vals, fill) {
        r++; var row = ws.getRow(r);
        vals.forEach(function (v, i) { var c = row.getCell(i + 1); c.value = v; c.font = Object.assign({}, F, { bold: i === 0 || i === 4 || i === 12 }); c.alignment = { wrapText: true, vertical: 'top', horizontal: (i === 0 || i === 2 || i === 11 || i === 14) ? 'center' : 'left' }; c.border = B; if (fill) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } }; });
        row.getCell(13).numFmt = '#,##0'; row.getCell(2).font = { name: 'Arial', size: 8, color: { argb: 'FF808080' } };
        row.getCell(16).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Хүргэсэн,Хойшилсон,Цуцалсан"'] }; row.getCell(16).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF9E6' } };
      }
      function total(first, label) {
        r++; ws.mergeCells(r, 1, r, 11); ws.getCell(r, 1).value = label; ws.getCell(r, 12).value = { formula: 'SUM(L' + first + ':L' + (r - 1) + ')' }; ws.getCell(r, 13).value = { formula: 'SUM(M' + first + ':M' + (r - 1) + ')' }; ws.getCell(r, 13).numFmt = '#,##0'; ws.getCell(r, 14).value = (r - first) + ' захиалга';
        for (var i = 1; i <= NC; i++) { var c = ws.getCell(r, i); c.font = { name: 'Arial', size: 10, bold: true }; c.border = B; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } }; }
        sums.push(r);
      }
      var first;
      if (paid.length) {
        section('1. ТӨЛБӨР ТӨЛСӨН — мөнгө АВАХГҮЙ (орон нутаг → унаанд; УБ → хаягаар/PickPack)', 'FF2E7D32'); first = r + 1;
        paid.forEach(function (x) { var a = parseAddr(x.address); num++; put([num, x.id.slice(0, 8), k, x.customer || '—', x.phone, a.extra, x.district, a.addr || x.district, ['Урьдчилж төлсөн — мөнгө авахгүй', a.note, ownerNote(x.note)].filter(Boolean).join('; '), x.product, x.variant, x.qty, 0, 'ТӨЛСӨН ' + Number(x.prepaid || x.amount).toLocaleString('en-US') + '₮', x.rural ? 'Орон нутаг' : ('УБ · ' + (a.kind || 'Энгийн')), '', ''], 'FFE2EFDA'); });
        total(first, 'Төлсөн — дүн');
      }
      if (ub.length) {
        section((paid.length ? '2. ' : '') + 'ТӨЛБӨР ТӨЛӨӨГҮЙ — Улаанбаатар (хүргэхдээ «Авах дүн»-г авна)', 'FFC55A11'); first = r + 1;
        ub.forEach(function (x) { var a = parseAddr(x.address); num++; put([num, x.id.slice(0, 8), k, x.customer || '—', x.phone, a.extra, x.district, a.addr, [a.note, ownerNote(x.note)].filter(Boolean).join('; '), x.product, x.variant, x.qty, x.amount, 'Хүргэлтээр төлнө', a.kind, '', ''], a.kind === 'Шуурхай' ? 'FFFFF2CC' : null); });
        total(first, 'Төлөөгүй — авах дүн');
      }
      r++; ws.mergeCells(r, 1, r, 11); ws.getCell(r, 1).value = 'НИЙТ';
      ws.getCell(r, 12).value = { formula: sums.map(function (x) { return 'L' + x; }).join('+') }; ws.getCell(r, 13).value = { formula: sums.map(function (x) { return 'M' + x; }).join('+') }; ws.getCell(r, 13).numFmt = '#,##0'; ws.getCell(r, 14).value = num + ' захиалга';
      for (var i = 1; i <= NC; i++) { var c = ws.getCell(r, i); c.font = { name: 'Arial', size: 11, bold: true }; c.border = B; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBDD7EE' } }; }
      ws.getCell(r + 2, 1).value = '«Код» баганыг бүү өөрчил — тайланг буцааж оруулахад хэрэгтэй. Шар мөр = Шуурхай хүргэлт, ногоон = урьдчилж төлсөн.'; ws.getCell(r + 2, 1).font = { name: 'Arial', size: 9, italic: true };
      ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '4:4' };
      return wb.xlsx.writeBuffer();
    }).then(function (buf) {
      if (!buf) return;
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.download = 'Starshopping-Gyals-' + k + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      say('out-o', 'Excel татагдлаа: Starshopping-Gyals-' + k + '.xlsx — Gyals руу илгээ');
    }).catch(function (x) { say('out-o', x.message || String(x), true); });
  }
  document.querySelectorAll('.gx-dl').forEach(function (b) { b.addEventListener('click', function () { download(b.dataset.k); }); });
  var up = document.querySelector('.gx-up'), inp = document.getElementById('gx-file'), prev = document.getElementById('gx-prev');
  if (!up || !inp || !prev) return;
  up.addEventListener('click', function () { inp.value = ''; inp.click(); });
  inp.addEventListener('change', function () {
    var f = inp.files && inp.files[0]; if (!f) return;
    prev.innerHTML = '<span class="sm mut">Уншиж байна…</span>';
    Promise.all([lib(), f.arrayBuffer()]).then(function (z) { var wb = new z[0].Workbook(); return wb.xlsx.load(z[1]).then(function () { return wb; }); }).then(function (wb) {
      var items = [], bad = [];
      wb.worksheets.forEach(function (ws) {
        var hdr = 0, col = {};
        for (var i = 1; i <= Math.min(12, ws.rowCount) && !hdr; i++) {
          var row = ws.getRow(i), c = {};
          row.eachCell(function (cell, n) { var t = String(cellv(cell)).trim(); if (t === 'Код') c.code = n; if (/Хүргэлтийн төлөв/.test(t)) c.status = n; if (/Gyals тайлбар/.test(t)) c.note = n; if (t === 'Утас') c.phone = n; if (t === 'Хүлээн авагч') c.name = n; });
          if (c.status && (c.code || c.phone)) { hdr = i; col = c; }
        }
        if (!hdr) return;
        for (var j = hdr + 1; j <= ws.rowCount; j++) {
          var rw = ws.getRow(j), st = String(cellv(rw.getCell(col.status)) || '').trim(); if (!st) continue;
          var code = col.code ? String(cellv(rw.getCell(col.code)) || '').trim().toLowerCase() : '', ph = col.phone ? String(cellv(rw.getCell(col.phone)) || '').replace(/\D/g, '') : '';
          if (!/^[0-9a-f]{8}$/.test(code) && ph.length !== 8) continue; // гарчиг/нийлбэр мөр
          var hit = code && GX.codes[code];
          if (!hit && ph) { var ks = Object.keys(GX.codes).filter(function (kk) { return String(GX.codes[kk].phone).replace(/\D/g, '') === ph && ['order', 'confirmed'].indexOf(GX.codes[kk].stage) >= 0; }); if (ks.length === 1) hit = GX.codes[ks[0]]; }
          var note = col.note ? String(cellv(rw.getCell(col.note)) || '').trim() : '';
          if (hit) items.push({ id: hit.id, name: hit.name, phone: hit.phone, status: st, note: note }); else bad.push((code || ph || ('мөр ' + j)) + ' · ' + st);
        }
      });
      if (!items.length) { prev.innerHTML = '<span class="sm" style="color:#d64b4b">⚠️ Файлд «Хүргэлтийн төлөв» бөглөгдсөн мөр олдсонгүй' + (bad.length ? ' (танигдаагүй: ' + e(bad.join(', ')) + ')' : '') + '</span>'; return; }
      var cnt = { d: 0, p: 0, c: 0, x: 0 }; items.forEach(function (it) { var s = it.status.toLowerCase(); if (/хүрг/.test(s)) cnt.d++; else if (/хойш/.test(s)) cnt.p++; else if (/цуц|татгал|буц/.test(s)) cnt.c++; else cnt.x++; });
      prev.innerHTML = '<table><tr><th>Хэн</th><th>Утас</th><th>Gyals төлөв</th><th>Тайлбар</th></tr>' + items.map(function (it) { return '<tr><td>' + e(it.name || '—') + '</td><td>' + e(it.phone) + '</td><td><b>' + e(it.status) + '</b></td><td>' + e(it.note) + '</td></tr>'; }).join('') + '</table>'
        + (bad.length ? '<div class="sm" style="color:#d64b4b">Танигдаагүй мөр: ' + e(bad.join(', ')) + '</div>' : '')
        + '<div style="margin-top:6px"><button class="btn go" id="gx-apply">✓ ' + items.length + ' мөрийг оруулах</button> <span class="sm mut">Хүргэсэн ' + cnt.d + ' · Хойшилсон ' + cnt.p + ' · Цуцалсан ' + cnt.c + (cnt.x ? ' · танигдаагүй ' + cnt.x : '') + '</span></div>';
      document.getElementById('gx-apply').addEventListener('click', function () {
        var btn = this; btn.disabled = true; var ok = 0, fail = [];
        items.reduce(function (pr, it) { return pr.then(function () { return post({ action: 'order', order_id: it.id, do: 'gyals', status: it.status, note: it.note || undefined, by: 'gyals тайлан' }, null, null).then(function () { ok++; }).catch(function (x) { fail.push((it.name || it.phone) + ': ' + (x.message || 'алдаа')); }); }); }, Promise.resolve())
          .then(function () { say('out-o', 'Gyals тайлан: ' + ok + ' мөр орлоо' + (fail.length ? ' · алдаа ' + fail.length + ': ' + fail.join('; ') : ''), fail.length > 0); reload(1500); });
      });
    }).catch(function (x) { prev.innerHTML = '<span class="sm" style="color:#d64b4b">⚠️ ' + e(x.message || String(x)) + '</span>'; });
  });
}
