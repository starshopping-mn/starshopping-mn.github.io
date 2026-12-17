/* Starshopping самбар — n8n «Хуудас бүтээх» ба «Судалгааны хуудас» node-оос шилжүүлсэн (2026-09-24).
   Өгөгдөл: /webhook/board-data (түлхүүртэй). Зураг: icons.js, өнгө: board.css. */

/* CL (2026-10-26): Мөнгөний төлөвлөгөө — данс бүрийн үүрэг, дугтуй, 8 долоо хоногийн урсгал, захиалгын цэг.
   Нүүр (render.js) ба Мөнгө (money.js) хоёулаа үүнийг дууддаг. plan = money_engine().plan (cash_plan). */
function ssPlanCard(plan, opt) {
  opt = opt || {};
  const n = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '';
  const esc = (x) => String(x === null || x === undefined ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mnt = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') + '₮' : '—');
  const big = (v) => { if (!has(v)) return '—'; const x = n(v); return (x < 0 ? '−' : '') + (Math.abs(x) >= 1e6 ? (Math.abs(x) / 1e6).toFixed(2).replace(/\.?0+$/, '') + ' сая' : Math.round(Math.abs(x)).toLocaleString('en-US')); };
  const d = (x) => String(x || '').slice(5).replace('-', '/');
  if (!plan || !plan.envelopes) return '<div class="plan"><p class="sm mut">Мөнгөний төлөвлөгөө (SQL CL) хараахан суугаагүй.</p></div>';
  const T = plan.target || {}, F = plan.forecast || {}, R = plan.reorder || {}, A = plan.accounts || {}, G = plan.gyals || {}, AS = plan.assumptions || {};
  const E = {}; (plan.envelopes || []).forEach((e) => { E[e.key] = e; });
  const u = E.usd || {}, fl = E.floor || {}, g = E.goods || {}, pf = E.profit || {};
  const pct = (a, b) => (n(b) > 0 ? Math.max(0, Math.min(100, Math.round(100 * n(a) / n(b)))) : 0);
  const tile = (label, role, now, target, gap, action, cls) => '<div class="pt4 ' + (cls || '') + '"><div class="pl">' + esc(label) + '</div><div class="pv">' + big(now) + ' <span class="of">/ ' + big(target) + '</span></div>'
    + '<div class="bar"><i class="' + (pct(now, target) >= 100 ? '' : pct(now, target) >= 50 ? 'w' : 'c') + '" style="width:' + pct(now, target) + '%"></i></div>'
    + '<div class="pr">' + esc(role) + '</div>' + (action ? '<div class="pa">' + esc(action) + '</div>' : (n(gap) > 0 ? '<div class="pa">дутуу ' + mnt(gap) + '</div>' : '<div class="pa ok">✓ дүүрсэн</div>')) + '</div>';
  let h = '<div class="plan">';
  h += '<div class="pv0"><b>' + esc(plan.verdict || '') + '</b><span class="sm mut"> · ' + esc(T.rule || '') + '</span></div>';
  h += '<div class="pgrid">'
    + tile('① Хаан USD · тогтмол зардал', 'хэрэгсэл ' + big(u.subs) + ' + зар ' + big(u.ads) + ' · ' + n(AS.usd_cover_days) + ' хоног', u.now, u.target, u.gap, n(u.gap) > 0 ? '→ ' + u.action : '', n(u.gap) > 0 ? 'crit' : 'good')
    + tile('② Хаан ₮ · доод хязгаар', n(AS.floor_days) + ' хоногийн систем + зар — хэзээ ч зарцуулахгүй', fl.now, fl.target, fl.gap, '', n(fl.gap) > 0 ? 'crit' : 'good')
    + (R.mode === 'ads_off'
        ? tile('③ Бараа · татан авалт', (g.slug || '—') + ' · зар унтарсан · одоо ' + n(R.position) + 'ш · зар асаавал өдөрт ' + n(R.v_on) + ' (сүүлийн ' + n(R.on_days) + ' зартай өдөр) → ' + (has(R.cover_days_on) ? n(R.cover_days_on) + ' хоног' : '—') + ', захиалгын цэг ' + n(R.rop_on) + 'ш', g.now, g.target, 0, '→ ' + (g.action || ''), '')
        : tile('③ Бараа · татан авалт', (g.slug || '—') + (has(R.v_on) ? ' · зартай өдрийн хурд ' + n(R.v_on) + '/өдөр' : '') + ' · захиалгын цэг ' + n(R.rop) + 'ш · одоо ' + n(R.position) + 'ш (' + (has(R.cover_days_now) ? n(R.cover_days_now) + ' хоног' : '—') + ')', g.now, g.target, 0, '→ ' + (g.action || ''), n(g.q_afford) >= n(g.q_need) ? 'good' : 'warn'))
    + tile('④ Ашиг / эзний буцаалт', (pf.role || '') + ' · илүүдэл = байгаа − зорилт', n(T.surplus) > 0 ? T.surplus : 0, null, 0, n(T.invest_ok) ? '→ хөрөнгө оруулалт (split дүрмээр)' : 'эргэлт тогтвортой болтол 0', n(T.invest_ok) ? 'good' : '')
    + '</div>';
  h += '<div class="ptgt">Эргэлтийн хөрөнгийн зорилт <b>' + mnt(T.total) + '</b> = USD ' + big(T.usd) + ' + доод ' + big(T.floor) + ' + бараа ' + big(T.goods)
    + ' · одоо байгаа <b>' + mnt(T.have) + '</b> (' + esc(T.have_note || '') + ') · ' + (n(T.surplus) >= 0 ? '<span class="good">илүүдэл ' + mnt(T.surplus) + '</span>' : '<span class="crit">дутуу ' + mnt(-n(T.surplus)) + '</span>')
    + (has(T.receivable) ? ' · хүргэлтээс ирэх: хүргэгдсэн ' + big(T.receivable) + ' + замд ≈' + big(T.receivable_road) + ' (ормогц бэлэнд орно)' : '')
    + ' · хуримтлагдсан бодит ашиг' + (has(T.profit_cash_all) ? ' (нөөц+замын бараатай)' : '') + ' ' + (n(T.profit_all) < 0 ? '−' : '') + mnt(Math.abs(n(T.profit_all))) + '. Борлуулалт өсвөл зорилт өөрөө өснө (хурд × ' + n(AS.lead_days) + ' хоног).</div>';
  if (!opt.compact && Array.isArray(F.weeks) && F.weeks.length) {
    const slug = g.slug || '';
    h += '<div class="tw"><table class="ot pfc"><thead><tr><th>7 хоног</th><th>Хүргэлтээс</th><th>Хэрэгсэл</th><th>Зар</th><th>Бараа</th>' + (F.weeks.some((w) => n(w.out_debt) > 0) ? '<th>Өр</th>' : '') + '<th>Үлдэгдэл</th><th>Нөөц ' + esc(slug.split('-')[0]) + '</th></tr></thead><tbody>';
    F.weeks.forEach((w) => {
      const low = n(w.balance) < n(F.floor), st = w.stock && has(w.stock[slug]) ? Math.round(n(w.stock[slug])) : null;
      h += '<tr' + (w.w === F.min_week ? ' class="minw"' : '') + '><td>' + esc(d(w.from)) + '–' + esc(d(w.to)) + '</td><td>+' + big(w.in_gyals) + '</td><td>' + (n(w.out_subs) ? '−' + big(w.out_subs) : '') + '</td><td>−' + big(w.out_ads) + '</td><td>' + (n(w.out_po) ? '−' + big(w.out_po) : '') + (n(w.arrive_po) ? ' <span class="pill ok">+' + n(w.arrive_po) + 'ш ирнэ</span>' : '') + '</td>' + (F.weeks.some((x) => n(x.out_debt) > 0) ? '<td>' + (n(w.out_debt) ? '−' + big(w.out_debt) : '') + '</td>' : '')
        + '<td class="' + (low ? 'crit' : '') + '"><b>' + big(w.balance) + '</b></td><td>' + (st === null ? '—' : st <= 0 ? '<span class="pill crit">дууссан</span>' : st + 'ш') + '</td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<div class="foot">' + (plan.ads_on === false ? '<b>⚠️ Зар унтарсан — шинэ борлуулалт тооцоогүй;</b> зөвхөн хүргэлтэнд байгаа захиалгын мөнгө. Зар асаахад өөрөө дахин бодогдоно. ' : '') + 'Орлого = хүргэлтэд өгсөн × ' + Math.round(n(AS.ratio_shipped) * 100) + '% − хөлс ' + n(AS.gyals_fee_mnt).toLocaleString('en-US') + '₮, ' + n(AS.gyals_lag_days) + ' хоногийн хоцролттой. Борлуулалт нөөцөөр хязгаарлагдана — «дууссан» долоо хоног = алдсан орлого'
      + (F.short_units && Object.keys(F.short_units).length ? ' (' + Object.keys(F.short_units).map((k) => k + ' ' + n(F.short_units[k]) + 'ш').join(', ') + ')' : '') + '. Хамгийн бага үлдэгдэл ' + big(F.min_balance) + ' (доод хязгаар ' + big(F.floor) + '). Долоо хоног бүр хүргэлтийн тооцооны дараа дахин бодогдоно.</div>';
  }
  h += '</div>';
  return h;
}
window.ssPlanCard = ssPlanCard;
const SS_PLAN_CSS = '.plan{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:12px 14px;margin:8px 0 12px}.plan .pv0{font-size:14px;margin-bottom:8px}.plan .pgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}.plan .pt4{background:var(--bg);border:1px solid var(--ln);border-radius:12px;padding:10px 12px}.plan .pt4.crit{border-color:rgba(176,42,42,.5)}.plan .pt4.good{border-color:rgba(46,154,90,.4)}.plan .pl{font-size:12px;font-weight:700}.plan .pv{font-size:20px;letter-spacing:-.02em;margin-top:4px}.plan .pv .of{font-size:12px;color:var(--mut)}.plan .pr{font-size:11.5px;color:var(--mut);margin-top:4px;line-height:1.35}.plan .pa{font-size:12px;font-weight:600;margin-top:6px}.plan .pa.ok{color:var(--good,#2e9a5a)}.plan .bar{height:6px;background:var(--s2);border-radius:99px;overflow:hidden;margin-top:6px}.plan .bar i{display:block;height:100%;background:var(--good,#2e9a5a)}.plan .bar i.w{background:#c27a06}.plan .bar i.c{background:var(--crit,#b02a2a)}.plan .ptgt{font-size:12.5px;margin:10px 0 6px;line-height:1.5}.plan .good{color:var(--good,#2e9a5a);font-weight:600}.plan .crit{color:var(--crit,#b02a2a);font-weight:600}.plan .pfc td,.plan .pfc th{font-size:12px;padding:5px 8px;white-space:nowrap}.plan .pfc tr.minw td{background:rgba(194,122,6,.08)}.plan .pfc td.crit{color:var(--crit,#b02a2a)}.plan .foot{font-size:11.5px;color:var(--mut);margin-top:6px;line-height:1.45}';
window.SS_PLAN_CSS = SS_PLAN_CSS;

function renderBoard(DATA, QUERY) {
  const d = DATA || {};
  const E30 = d.economics_30d || {};
  const E7 = d.economics_7d || {};
  const CH = d.chain || {};
  const CF = d.confirm || {};
  const FN = d.funnel || {};
  const PU = d.pulse || {};
  const C = d.counts || {};
  const R = (d.report && d.report.total) || {};
  const NEXT = Array.isArray(d.next) ? d.next : [];
  const tests = Array.isArray(d.tests) ? d.tests : [];
  const creatives = Array.isArray(d.creatives) ? d.creatives : [];
  const products = Array.isArray(d.products) ? d.products : [];
  const lowStock = Array.isArray(d.low_stock) ? d.low_stock : [];
  const stalled = Array.isArray(d.stalled) ? d.stalled : [];
  const events = Array.isArray(d.events) ? d.events : [];
  const pages = Array.isArray(d.pages) ? d.pages : [];
  const DR = d.delivery_real || {};
  // CX3 (2026-10-28, эзэн): Хүргэлт картанд хуримтлагдсан тоо — нийт хүргэгдсэн (delivery_real) + одоо замд (money_a.econ, SQL нэмэлтгүй)
  const roadN = (() => { const E = d.money_a && d.money_a.econ; if (!E || !Array.isArray(E.by_product)) return null;
    return E.by_product.reduce((a, b) => a + (b.on_road && b.on_road.n ? Number(b.on_road.n) : 0), 0); })();
  const toCall = Array.isArray(d.to_call) ? d.to_call : [];
  const WG = Array.isArray(d.waiting_goods) ? d.waiting_goods : [];   // CJ: PO замд байгаа бараа хүлээж буй захиалга
  const wgN = WG.reduce((a, x) => a + (Number(x.orders) || 0), 0), wgLate = WG.filter((x) => (Number(x.late_days) || 0) > 0);
  const SEA = d.seasons || {};
  const seaList = Array.isArray(SEA.list) ? SEA.list : [];
  const seaNear = SEA.nearest || null;
  const duties = Array.isArray(d.duties) ? d.duties : [];
  const CAT = d.category || {};
  const ICO = window.ICONS || {};

  const BASE = 'https://starshopping.app.n8n.cloud';
  const n = (v) => (v === null || v === undefined ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined;
  const esc = (s) => String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mnt = (v) => (has(v) ? n(v).toLocaleString('en-US') + '₮' : '—');
  const short = (v) => {
    const x = n(v);
    if (x >= 1000000) return (x / 1000000).toFixed(1).replace('.0', '') + 'сая';
    if (x >= 1000) return Math.round(x / 1000) + 'м';
    return String(x);
  };
  const num = (v) => (has(v) ? String(v) : '—');
  const ago = (iso) => {
    if (!iso) return '—';
    const h = (Date.now() - new Date(iso).getTime()) / 3600000;
    if (h < 1) return Math.max(1, Math.round(h * 60)) + 'м';
    if (h < 48) return Math.round(h) + 'ц';
    return Math.round(h / 24) + 'х';
  };

  const H = [];
  // Нүүр v3 (2026-10-22): хэсгүүдийг тусдаа буферт зурж, төгсгөлд нь бүсээр (Өнөөдөр → Зар → Мөнгө → Зураглал → …) эрэмбэлнэ.
  // Код хөдөлгөхгүй — зөвхөн cur-ийг сольж бичнэ. Мэдээлэл нэгийг ч хасаагүй, зөвхөн дараалал.
  const B = { today: [], adsctl: [], ads: [], output: [], moneybar: [], money: [], rep: [], map: [], ops: [], work: [], tests: [], crea: [], prod: [] };
  let cur = H;
  const P = (s) => cur.push(s);

  const REP_JS = `<script>(function(){
var el=document.getElementById('repData');if(!el)return;
var D;try{D=JSON.parse(el.textContent)}catch(e){return}
var body=document.getElementById('repBody'),dt=document.getElementById('repDate'),seg=document.getElementById('repSeg'),tok=0;
function nf(v){v=+v||0;return (v<0?'−':'')+Math.abs(Math.round(v)).toLocaleString('en-US')+'₮'}
function row(l,v,c){return '<div class="row"><span>'+l+'</span><b class="'+(c||'')+'">'+v+'</b></div>'}
function hd(t){return '<div class="row hd2"><span>'+t+'</span></div>'}
function show(R,label){
  if(!R||!R.orders){body.innerHTML='<div class="note">Тайлан ачаалагдсангүй.</div>';return}
  var o=R.orders,rv=R.revenue||{},cs=R.costs||{},nt=R.net||{},oth=+cs.other||0;
  var h=hd(label);
  h+=row('Захиалсан',(+o.placed_n||0)+' · '+nf(o.placed_mnt));
  h+=row('Хүргэгдсэн',(+o.delivered_n||0)+' · '+nf(o.delivered_mnt));
  h+=row('Цуцлагдсан',+o.cancelled_n||0);
  h+=hd('Мөнгө');
  h+=row('Орлого (төлөгдсөн)',nf(rv.paid),'good');
  h+=row('Барааны өртөг',nf(cs.goods&&cs.goods.total));
  h+=row('Хүргэлт, буцаалт',nf(cs.delivery));
  if(oth)h+=row('Бусад',nf(oth));
  h+=row('Зарын зардал',nf(cs.ads&&cs.ads.total));
  h+=row('Системийн зардал',nf(cs.tools&&cs.tools.total));
  h+=row('Нийт зардал',nf(cs.total));
  h+=row('Цэвэр',nf(nt.real),nt.real>0?'good':nt.real<0?'crit':'');
  h+='<div class="note">Орлого = мөнгө нь орж ирсэн захиалга. Системийн зардал хугацаанд хувааж тооцогдоно.</div>';
  body.innerHTML=h;
}
function mark(m){Array.prototype.forEach.call(seg.querySelectorAll('button'),function(b){b.className='pt'+(b.getAttribute('data-m')===m?' on':'')})}
function load(from,to,label,m){
  var t=++tok;body.innerHTML='<div class="note">Ачаалж байна…</div>';
  window.ssGet('report','&from='+from+'&to='+to).then(function(R){if(t===tok)show(R,label)}).catch(function(){if(t===tok)body.innerHTML='<div class="note">Ачаалж чадсангүй.</div>'});
}
var today=window.ssToday?window.ssToday():'';
if(dt&&today)dt.max=today;
show(D,'Энэ сар · '+String(D.from).slice(5)+' → '+String(D.to).slice(5));
seg.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var m=b.getAttribute('data-m');dt.value='';mark(m);
  if(m==='m')show(D,'Энэ сар · '+String(D.from).slice(5)+' → '+String(D.to).slice(5));
  else load('2026-01-01',today||D.to,'Нийт · эхнээс','a')});
dt.addEventListener('change',function(){if(!dt.value){mark('m');show(D,'Энэ сар · '+String(D.from).slice(5)+' → '+String(D.to).slice(5));return}
  mark('');load(dt.value,dt.value,'Өдөр · '+dt.value,'d')});
})();</script>`;

  const META_JS = `<script>(function(){
var el=document.getElementById('metaData');if(!el)return;
var D;try{D=JSON.parse(el.textContent)}catch(e){return}
var K='ss_home_meta',st={page:'',ad:'',days:'30'};
try{var s0=JSON.parse(localStorage.getItem(K)||'{}');if(s0.days)st.days=String(s0.days);if(s0.page)st.page=s0.page;if(s0.ad)st.ad=s0.ad}catch(e){}
var selP=document.getElementById('mp'),selA=document.getElementById('ma'),selD=document.getElementById('md');
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function nf(v){return Math.round(v).toLocaleString('en-US')}
function key(a){return a.ad_id||('c:'+(a.creative_id||''))}
function nm(a){return a.ad_name||a.creative_id||a.ad_id||'зар'}
function all(){return (D.periods&&D.periods[st.days])||[]}
function pname(id){var p=(D.pages||[]).filter(function(x){return x.page_id===id})[0];return p?p.name:(id||'page тодорхойгүй')}
function fill(){
  var rs=all(),ids={},pg=[];
  rs.forEach(function(a){var id=a.page_id||'';if(!ids[id]){ids[id]=1;pg.push(id)}});
  if(st.page&&pg.indexOf(st.page)<0)st.page='';
  var h='<option value="">Бүх page ('+pg.length+')</option>';
  pg.forEach(function(id){h+='<option value="'+esc(id)+'">'+esc(pname(id))+'</option>'});
  selP.innerHTML=h;selP.value=st.page;
  var ads=rs.filter(function(a){return !st.page||(a.page_id||'')===st.page}),found=false;
  var h2='<option value="">Бүх зар ('+ads.length+')</option>';
  ads.forEach(function(a){if(key(a)===st.ad)found=true;h2+='<option value="'+esc(key(a))+'">'+esc(nm(a))+'</option>'});
  if(!found)st.ad='';
  selA.innerHTML=h2;selA.value=st.ad;selD.value=st.days;
}
function pick(){return all().filter(function(a){return(!st.page||(a.page_id||'')===st.page)&&(!st.ad||key(a)===st.ad)})}
function tile(l,v,s,c){return '<div class="k '+(c||'')+'"><div class="kl">'+esc(l)+'</div><div class="kv">'+esc(v)+'</div>'+(s?'<div class="ks">'+esc(s)+'</div>':'')+'</div>'}
function draw(){
  fill();
  var rs=pick(),T={sp:0,im:0,lc:0,lpv:0,ic:0,or:0,hk:0,hkw:0,hd:0,hdw:0,fq:0,fqw:0};
  rs.forEach(function(a){var f=a.funnel||{},im=+a.impressions||0;
    T.sp+=+a.spend_mnt||0;T.im+=im;T.lc+=+f.link_clicks||0;T.lpv+=+f.landing_views||0;T.ic+=+f.initiate_checkout||0;T.or+=+f.our_orders||0;
    if(a.hook_pct!=null){T.hk+=a.hook_pct*im;T.hkw+=im;if(a.hold_pct!=null){var v3=a.hook_pct*im/100;T.hd+=a.hold_pct*v3;T.hdw+=v3}}
    if(a.frequency!=null){T.fq+=a.frequency*im;T.fqw+=im}});
  var D0='—',tl=document.getElementById('mtiles'),ls=document.getElementById('mlist');
  if(!rs.length){tl.innerHTML='<div class="em" style="grid-column:1/-1">Энэ шүүлтүүрээр зар алга.</div>';ls.innerHTML='';return}
  var ctrN=T.im>0?100*T.lc/T.im:null,hook=T.hkw>0?T.hk/T.hkw:null,hold=T.hdw>0?T.hd/T.hdw:null,fq=T.fqw>0?T.fq/T.fqw:null;
  var h='';
  h+=tile('Зарцуулсан',nf(T.sp)+'₮',nf(T.im)+' үзүүлэлт');
  h+=tile('Link CTR',ctrN==null?D0:ctrN.toFixed(2)+'%','линк даралт ÷ үзүүлэлт'+(ctrN>8?' · сэжигтэй өндөр':''),ctrN>8?'warn':'');
  h+=tile('CPC',T.lc>0?nf(T.sp/T.lc)+'₮':D0,nf(T.lc)+' линк дарсан');
  var lpvPct=T.lc>0?Math.round(100*T.lpv/T.lc):null;
  h+=tile('Хуудас үзсэн',nf(T.lpv),lpvPct==null?'':lpvPct+'% нь дарсан хүнээс',T.lc>=20&&lpvPct<50?'warn':'');
  h+=tile('«Захиалах» дарсан',nf(T.ic),T.lpv>0?Math.round(100*T.ic/T.lpv)+'% нь хуудас үзсэнээс':'');
  h+=tile('Захиалга',nf(T.or),T.or>0?'нэг захиалга '+nf(T.sp/T.or)+'₮':(T.sp>0?'захиалгагүй':''),T.or===0&&T.ic>=3?'warn':'');
  h+=tile('Hook rate',hook==null?D0:hook.toFixed(1)+'%','эхний 3 сек'+(hold==null?'':' · hold '+hold.toFixed(0)+'%'),hook!=null&&hook<25?'warn':'');
  h+=tile('Давтамж',fq==null?D0:fq.toFixed(2),rs.length>1?'дундаж (impr-ээр жигнэсэн)':'нэг хүнд үзүүлсэн дундаж',fq!=null&&fq>2.5?'warn':'');
  tl.innerHTML=h;
  var t='<details class="ads"><summary>Зар бүрээр ('+rs.length+')</summary><div class="sc"><table><tr><th>Зар</th><th>Page</th><th>Зарцуулсан</th><th>CTR</th><th>Hook</th><th>Захиалга</th><th>Дүгнэлт</th></tr>';
  rs.forEach(function(a){var f=a.funnel||{};
    t+='<tr><td>'+esc(nm(a))+'</td><td>'+esc(pname(a.page_id||''))+'</td><td class="nm">'+nf(+a.spend_mnt||0)+'₮</td><td class="nm">'+(a.ctr_link_pct!=null?a.ctr_link_pct+'%':D0)+'</td><td class="nm">'+(a.hook_pct!=null?a.hook_pct+'%':D0)+'</td><td class="nm">'+(+f.our_orders||0)+'</td><td style="white-space:normal">'+esc(a.verdict||'')+((a.leaks&&a.leaks.length)?'<div class="dh">'+a.leaks.map(esc).join(' · ')+'</div>':'')+'</td></tr>'});
  ls.innerHTML=t+'</table></div></details>';
}
function save(){try{localStorage.setItem(K,JSON.stringify(st))}catch(e){}}
selP.addEventListener('change',function(){st.page=selP.value;st.ad='';save();draw()});
selA.addEventListener('change',function(){st.ad=selA.value;save();draw()});
selD.addEventListener('change',function(){st.days=selD.value;save();draw()});
draw();
})();</script>`;

  // BY (2026-10-22): «Зар удирдах» товчнууд → WF45 webhook. Түлхүүр = самбарын түлхүүр (DB талд hash-аар шалгана).
  const ADS_JS = `<script>(function(){
var root=document.getElementById('adc');if(!root)return;
var U='https://starshopping.app.n8n.cloud/webhook/ad-activate-8c4f',k='';try{k=localStorage.getItem('ss_board_key')||''}catch(e){}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var out=document.createElement('div');out.className='out';root.insertBefore(out,root.querySelector('.sc'));
function say(h,bad){out.className='out on'+(bad?' bad':'');out.innerHTML=h;out.scrollIntoView({block:'nearest'})}
function busy(on){root.querySelectorAll('.adb,[data-sel]').forEach(function(b){b.disabled=on})}
function post(body){return fetch(U,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 .then(function(r){return r.text().then(function(t){var j={};try{j=JSON.parse(t)}catch(e){}if(!r.ok)throw new Error('HTTP '+r.status+' '+(j.error||j.message||''));return j})})}
function show(j,mode){
 if(!j||j.ok===false){say('⚠️ '+esc((j&&(j.error||j.message))||'алдаа'),true);return}
 if(mode==='0700'){say('⏰ Товлолоо: '+esc(j.ad_ids?j.ad_ids.length:1)+' зар '+esc(j.run_at?new Date(j.run_at).toLocaleString('en-GB',{timeZone:'Asia/Ulaanbaatar',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'07:00')+' УБ цагт асна. Болиулах бол мөрийн «Товлолт цуцлах».');return}
 if(mode==='cancel'){say(j.cancelled?'✕ Товлолт цуцлагдлаа':'⚠️ '+esc(j.error||'товлолт олдсонгүй'),!j.cancelled);return}
 var it=j.items||[],h='';
 it.forEach(function(x){var bad=(x.audit||[]).filter(function(a){return a.indexOf('❌')===0});
  h+='<div class="adr-'+(x.activated?'ok':x.pass?'warn':'bad')+'">'+(x.activated?'✅ Асаалаа — ':x.already_active?'🟢 Аль хэдийн асаалттай — ':x.pass?'⚠️ Аудит OK, гэвч асаагаагүй — ':'⛔ Асаасангүй — ')+'<b>'+esc(x.name||x.code||x.ad_id)+'</b>'+(bad.length?'<br>'+bad.map(esc).join('<br>'):'')+(x.error&&!bad.length?'<br>'+esc(x.error):'')+'</div>'});
 say(h||'Хариу хоосон',!it.some(function(x){return x.activated}))}
function run(mode,ids,name,cid){
 var q=mode==='now'?'«'+name+'» — ОДОО асаах уу?\\nМөнгө зарцуулж эхэлнэ. Асаахын өмнө систем аудит хийнэ; унасан бол асаахгүй.':mode==='0700'?'«'+name+'» — маргааш 07:00 (УБ) асаах уу?':'«'+name+'» — товлолтыг цуцлах уу?';
 if(!confirm(q))return;busy(true);say('… ажиллаж байна (аудит + Meta), 5–15 секунд');
 var body=mode==='cancel'?{k:k,cancel_id:cid}:{k:k,ad_ids:ids,when:mode,by:'самбар'};
 post(body).then(function(j){show(j,mode);setTimeout(function(){if(window.ssRefresh)ssRefresh()},mode==='now'?4000:1500)}).catch(function(x){say('⚠️ '+esc(x.message),true)}).then(function(){busy(false)})}
root.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button[data-act]');if(!b)return;
 var act=b.dataset.act;
 if(b.dataset.sel){var ids=Array.prototype.map.call(root.querySelectorAll('.adck:checked'),function(c){return c.value});if(!ids.length)return;run(act,ids,ids.length+' зар');return}
 if(act==='cancel'){run('cancel',[],b.dataset.name,b.dataset.cid);return}
 run(act,[b.dataset.id],b.dataset.name)});
root.addEventListener('change',function(e){if(!e.target.classList.contains('adck'))return;var n=root.querySelectorAll('.adck:checked').length,s=document.getElementById('adsel');if(!s)return;s.hidden=!n;s.querySelector('i').textContent=n});
})();</script>`;

  const testAction = tests.length ? String(tests[0].ACTION || '') : '';
  const chainPct = has(CH.chain_pct) ? n(CH.chain_pct) : null;
  const chainBroken = chainPct !== null && chainPct < 70;

  // Every colour on the stage is a CSS token from «Загвар», so the drawing follows
  // the light/dark theme like the rest of the page. Order: top face, right face,
  // left face, accent (text / card marker).
  const ST = {
    idle:  ['var(--st-idle-1)',  'var(--st-idle-2)',  'var(--st-idle-3)',  'var(--st-idle-4)'],
    flow:  ['var(--st-flow-1)',  'var(--st-flow-2)',  'var(--st-flow-3)',  'var(--st-flow-4)'],
    wait:  ['var(--st-wait-1)',  'var(--st-wait-2)',  'var(--st-wait-3)',  'var(--st-wait-4)'],
    block: ['var(--st-block-1)', 'var(--st-block-2)', 'var(--st-block-3)', 'var(--st-block-4)']
  };
  const STN = { idle: 'зогсонги', flow: 'урсаж байна', wait: 'чамайг хүлээж байна', block: 'гацсан' };

  const stProducts = n(C.products) === 0 ? 'wait' : 'flow';
  const stCreative = n(C.creatives) === 0 ? (n(C.products) > 0 ? 'wait' : 'idle') : (n(PU.spend_mnt) > 0 ? 'flow' : 'idle');
  const stChat     = n(PU.msg_in) > 0 ? 'flow' : 'idle';
  const stOrder    = n(C.needs_review) > 0 ? 'wait' : (n(has(PU.orders_net) ? PU.orders_net : PU.orders) > 0 ? 'flow' : 'idle');
  const stConfirm  = n(C.awaiting_confirm) > 0 ? 'wait' : (n(PU.confirm_sent) > 0 ? 'flow' : 'idle');
  const stDeliver  = stalled.length > 0 ? 'block' : (n(PU.delivered) > 0 ? 'flow' : 'idle');

  const steps = Array.isArray(FN.steps) ? FN.steps : [];
  const fStep = (k) => steps.find((s) => s.key === k) || {};
  const fConv = fStep('conversations'), fPlaced = fStep('placed');
  // EM: бодит тоо (тест/цуцлагдсан/оператор хассан). SQL EM суугаагүй бол хуучин талбар руу буцна.
  const msgIn = has(PU.msg_in_real) ? n(PU.msg_in_real) : n(PU.msg_in);
  const ordNet = has(PU.orders_net) ? n(PU.orders_net) : n(PU.orders);
  const ordCanc = has(PU.orders_cancelled) ? n(PU.orders_cancelled) : null;
  const ordReal = has(C.orders_real) ? n(C.orders_real) : n(C.orders);
  const conv30 = has(C.conversations_30d) ? n(C.conversations_30d) : n(fConv.n);
  const botOp = has(PU.msg_bot) ? n(PU.msg_bot) + ' · ' + n(PU.msg_operator) : n(PU.msg_out);
  const fConf = fStep('confirmed'), fDeliv = fStep('delivered');

  const PODS = [
    { id: 'prod', t: 'БАРАА · ШҮҮР', v: n(C.products), u: 'идэвхтэй бараа', st: stProducts, vol: n(C.products),
      href: '/form/product', act: 'Бараа бүртгэх',
      rows: [['нөөц бага', lowStock.length], ['төлөв', STN[stProducts]]] },
    { id: 'crea', t: 'КРЕАТИВ · ЗАР', v: n(C.creatives), u: 'бүртгэлтэй креатив', st: stCreative, vol: n(C.creatives),
      href: '/form/creative', act: 'Креатив бүртгэх',
      rows: [['зар 24ц', mnt(PU.spend_mnt)], ['төлөв', STN[stCreative]]] },
    { id: 'chat', t: 'ЧАТ · СЭТГЭГДЭЛ', v: msgIn, u: 'мессеж 24ц', st: stChat, vol: n(fConv.n),
      href: '', act: '',
      rows: [['яриа 24ц', has(PU.conv_24h) ? n(PU.conv_24h) : '—'], [has(PU.msg_bot) ? 'бот · оператор' : 'бот хариу', botOp], ['яриа 30х', conv30]] },
    { id: 'ordr', t: 'ЗАХИАЛГА', v: ordNet, u: 'бодит захиалга 24ц', st: stOrder, vol: n(fPlaced.n),
      href: '/board/?view=new', act: 'Гар захиалга',
      rows: [['цуцлагдсан 24ц', ordCanc === null ? '—' : ordCanc], ['шалгах', n(C.needs_review)], ['нийт бодит', ordReal]] },
    { id: 'conf', t: 'БАТАЛГААЖУУЛАЛТ', v: n(C.awaiting_confirm), u: 'хүлээгдэж буй', st: stConfirm, vol: n(fConf.n),
      href: '/form/confirm', act: 'Утсаар баталгаажуулах',
      rows: [['утсаар залгах', toCall.length], ['баталгаажсан', has(CF.confirm_pct) ? CF.confirm_pct + '%' : '—']] },
    { id: 'delv', t: 'ХҮРГЭЛТ', v: n(PU.delivered), u: 'хүргэсэн 24ц', st: stDeliver, vol: n(fDeliv.n),
      href: '/form/delivery', act: 'Статус оруулах',
      rows: [['нийт хүргэгдсэн', (has(DR.delivered) ? n(DR.delivered) : '—') + (roadN !== null ? ' · замд ' + roadN : '')], ['гацсан', stalled.length], ['бодит хүргэлт', has(DR.pct) ? DR.pct + '%' : '—']] }
  ];

  // n8n serves webhook pages under a CSP sandbox without allow-same-origin, so
  // the browser has no localStorage here. The chosen theme therefore travels in
  // the address (?theme=dark|light) and is stamped on <html> before any CSS is
  // parsed; no query means "auto" — prefers-color-scheme decides.
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  P('<!doctype html><html lang="mn"' + (themeQ ? ' data-theme="' + themeQ + '"' : '') + '><head><meta charset="utf-8">');
  P('<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">');
  P('<meta name="color-scheme" content="light dark">');
  P('<title>Starshopping · Самбар</title>');
  P('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap">');
  // Where storage does exist (a browser without the sandbox), it still restores
  // the last choice before first paint; the try/catch swallows the sandbox error.
  if (!themeQ) P('<script>(function(){try{var t=localStorage.getItem("ss_board_theme");'
    + 'if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t);}catch(e){}})();</script>');
  P('<style>');
  P('.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}');
  P('</style></head><body class="v4"><div class="w w4">');

  const gen = String(d.generated_at || '').replace('T', ' ').slice(0, 16);
  P('<header><div class="hd"><div class="bm">S</div><div>');
  P('<div class="bt">Starshopping</div><div class="bs">самбар · ' + esc(gen) + ' UTC</div></div>');
  P(typeof ssNav === 'function' ? ssNav('home', themeQ) : '');
  P('<div class="sp"></div>');
  P('<button type="button" class="chip gold" data-say style="font:inherit;font-weight:700;cursor:pointer">🎤 Тайлан</button>');   // блок GN: дарахад өглөөний тайланг уншина (app.js)
  P('<a class="chip gold" href="/board/?view=win' + (themeQ ? '&theme=' + themeQ : '') + '">▶ Win Product</a>');
  const alive = n(PU.msg_in) > 0 || n(PU.orders) > 0;
  P('<span class="chip"><span class="dot' + (alive ? '' : ' off') + '"></span>' + (alive ? 'LIVE' : 'ЧИМЭЭГҮЙ') + '</span>');
  const SCN = d.scan || {};
  // CJ (10/26): одоо юу зарж байгаа (зар асаалттай бараа) + зах зээлийн судалгаа хэр шинэ вэ — хоёуланг нь үнэнээр
  const BUD = d.budget && Array.isArray(d.budget.items) ? d.budget.items : [];
  const sell = BUD.length ? BUD[0] : null;
  if (sell) P('<span class="chip gold">ЗАРЖ БАЙНА · ' + esc(String(sell.product || '').split(' · ')[0]) + ' <em>' + n(sell.orders_today) + ' захиалга өнөөдөр · ' + (has(sell.rate_per_day) ? n(sell.rate_per_day) + '/өдөр' : '') + '</em></span>');
  const rq = '/board/?view=research&amp;tab=rank' + (themeQ ? '&amp;theme=' + themeQ : '');
  if (CAT.chosen) {
    P('<a class="chip" href="' + rq + '">КАТЕГОРИ · ' + esc(CAT.name) + (has(CAT.days_left) ? ' <em>' + n(CAT.days_left) + ' хоног</em>' : '') + '</a>');
  } else {
    P('<a class="chip' + (SCN.stale ? ' crit' : '') + '" href="' + rq + '" title="' + esc(SCN.verdict || '') + '">СУДАЛГАА' + (CAT.top ? ' · топ ' + esc(CAT.top) : '')
      + (SCN.stale ? ' <em>скан ' + n(SCN.days_since) + ' хоног хуучирсан</em>' : has(SCN.days_since) ? ' <em>скан ' + n(SCN.days_since) + ' хоногийн өмнө</em>' : '') + '</a>');
  }
  P('<span class="chip">Meta · Supabase · Claude · Telegram</span>');
  P('<a class="rf" href="">Шинэчлэх</a>');
  P('</div></header>');

  function kpi(l, v, s, cls) {
    P('<div class="k ' + (cls || '') + '"><div class="kl">' + esc(l) + '</div><div class="kv">' + esc(v) + '</div>');
    if (s) P('<div class="ks">' + esc(s) + '</div>');
    P('</div>');
  }
  const cpaOk = has(E30.cpa_mnt) && has(E30.breakeven_cpa_mnt) && n(E30.cpa_mnt) <= n(E30.breakeven_cpa_mnt);
  const noDeliv = n(E30.delivered) === 0;

  // ── МӨНГӨ: «Мөнгө» хуудасны pnl-тэй ЯГ ИЖИЛ өгөгдөл (view=money). Үндсэн орлого = ТӨЛӨГДСӨН (хүргэгдэж мөнгө авсан).
  // «Захиалсан» нь баталгаагүй тул зөвхөн тайлбар. Хугацаа: Энэ сар (анхдагч) | Нийт.
  const MM = d.money_m && d.money_m.revenue ? d.money_m : null;
  const MA = d.money_a && d.money_a.revenue ? d.money_a : null;
  const MSG = (v) => (n(v) < 0 ? '−' : '') + Math.abs(n(v)).toLocaleString('en-US') + '₮';
  function moneyPer(kind, M, cls) {
    if (!M) return { s: '<div class="per ' + cls + '"><div class="kv">—</div><div class="ks">дата ачаалагдсангүй</div></div>', p: '<div class="per ' + cls + '"><div class="sr"><span>Мөнгөний өгөгдөл ирсэнгүй</span></div></div>' };
    const rv = M.revenue || {}, cs = M.costs || {}, nt = M.net || {};
    const tools = (cs.tools && cs.tools.items) || [];
    const bp = Array.isArray(M.by_product) ? M.by_product : [];
    const row = (l, v, c) => '<div class="sr ' + (c || '') + '"><span>' + esc(l) + '</span><b>' + esc(v) + '</b></div>';
    let s = '', p = '';
    if (kind === 'inc') {
      s = '<div class="kv">' + mnt(rv.paid) + '</div><div class="ks">' + n(rv.paid_n) + ' захиалга төлөгдсөн'
        + (n(rv.delivered_unpaid) ? ' · хүргэгдсэн, төлөгдөөгүй ' + mnt(rv.delivered_unpaid) : '')
        + (n(rv.pipeline_n) ? ' · захиалсан ' + n(rv.pipeline_n) + ' (' + mnt(rv.pipeline_gross) + ')' : '') + '</div>';
      p = row('Төлөгдсөн (бодит орлого)', mnt(rv.paid) + ' · ' + n(rv.paid_n) + ' захиалга', 'good')
        + row('Хүргэгдсэн, төлөгдөөгүй', mnt(rv.delivered_unpaid))
        + row('Захиалсан, хүргэгдээгүй', mnt(rv.pipeline_gross) + ' · ' + n(rv.pipeline_n))
        + row('Хүлээгдэх (хүргэлтэд өгсөн ' + Math.round(n(has(M.ratio_shipped) ? M.ratio_shipped : M.ratio) * 100) + '% · бусад хаягтай ' + Math.round(n(M.ratio) * 100) + '% хүргэгддэг)', mnt(rv.pipeline_expected))
        + (n(rv.delivery_cost) ? row('Хүргэлтийн хөлс', '−' + mnt(rv.delivery_cost)) + row('Цэвэр орлого (хөлс хассан)', mnt(rv.net), 'good') : '');
      bp.filter((x) => n(x.paid) > 0 || n(x.pipeline_gross) > 0).forEach((x) =>
        p += row('· ' + (x.name || x.slug), mnt(x.paid) + (n(x.pipeline_gross) ? ' (+' + short(x.pipeline_gross) + ' захиалсан)' : '')));
      p += '<div class="si sn">Үндсэн орлого = мөнгө нь орж ирсэн захиалга. «Захиалсан» нь хүргэлт баталгаажаагүй тул орлогод тооцогдоогүй.</div>';
    } else if (kind === 'exp') {
      s = '<div class="kv">' + mnt(cs.total) + '</div><div class="ks">зар ' + short(cs.ads && cs.ads.total) + ' · бараа ' + short(cs.goods && cs.goods.total)
        + ' · хүргэлт ' + short(cs.delivery) + ' · систем ' + short(cs.tools && cs.tools.total)
        + ((M.econ && M.econ.total && (n(M.econ.total.stock_mnt) + n(M.econ.total.incoming_mnt)) > 0) ? ' · үүнээс зарагдаагүй бараа (агуулах + замд) ' + short(n(M.econ.total.stock_mnt) + n(M.econ.total.incoming_mnt)) + ' — зардал биш, нөөц' : '') /* MF2 */ + '</div>';
      p = row('Зар (Meta)', mnt(cs.ads && cs.ads.total))
        + row('Бараа + карго (Эрээн/PO)', mnt(cs.goods && cs.goods.total))
        + row('Хүргэлт + буцаалт', mnt(cs.delivery))
        + row('Бусад', mnt(cs.other))
        + row('Систем / хэрэгсэл', mnt(cs.tools && cs.tools.total));
      tools.forEach((t) => p += '<div class="si">· ' + esc(t.vendor) + ' ' + mnt(t.mnt) + '</div>');
      p += row('Нийт зардал', mnt(cs.total), 'warn')
        + '<div class="si sn">Бараа = дэвтэрт төлсөн мөнгө; дэвтэрт байхгүй PO-г ¥-ээс тооцсон. Систем = дэвтэрт бичсэн хэрэгслийн төлбөр (n8n, SendPulse, Anthropic г.м.).</div>';
    } else if (M.operating && M.econ) {
      // CX (2026-10-28): бодит үр дүн = борлуулсан барааны өртгөөр (хараахан ирээгүй PO, зарагдаагүй бараа зардал биш); мөнгөний урсгал доор нь
      const OP = M.operating, ET = M.econ.total || {}, res = n(OP.result);
      s = '<div class="kv" style="color:' + (res > 0 ? 'var(--good)' : res < 0 ? 'var(--crit)' : 'inherit') + '">' + MSG(res) + '</div><div class="ks">бодит (борлуулсан барааны өртгөөр)'
        + (has(OP.expected) ? ' · хүлээгдэж буйтай ' + MSG(OP.expected) : '') + ' · мөнгөний урсгал ' + MSG(OP.cash_real) + '</div>';
      p = row('Орлого · ' + n(ET.sold_n) + ' зарагдсан', mnt(ET.revenue))
        + row('− борлуулсан барааны өртөг', '−' + mnt(ET.cogs)) + row('− хүргэлтийн хөлс, буцаалт', '−' + mnt(ET.fees)) + row('− зар', '−' + mnt(ET.ads))
        + (n(ET.loss) ? row('− хүргэгчийн алдагдал (Gyals хаалт)', '−' + mnt(ET.loss), 'crit') : '') /* MF1 2026-11-08 */
        + row('Барааны хувь нэмэр', MSG(ET.contrib), n(ET.contrib) >= 0 ? 'good' : 'crit')
        + row('− систем / хэрэгсэл / бусад', '−' + mnt(OP.fixed))
        + row('Үйл ажиллагааны үр дүн', MSG(res), res >= 0 ? 'good' : 'crit')
        + row('+ хүргэгдсэн, мөнгө ирээгүй', MSG(ET.delivered_unpaid_contrib)) + row('+ замд × ' + Math.round(n(M.econ.ratio_shipped) * 100) + '%', MSG(ET.on_road_contrib))
        + row('Хүлээгдэж буйтай', MSG(OP.expected), n(OP.expected) >= 0 ? 'good' : 'crit')
        + row('Хүргэлтийн компанид бараа (өртгөөр)', mnt(ET.stock_mnt) + ' · ' + n(ET.stock_units) + ' ш')
        + row('Мөнгөний урсгал (төлөгдсөн − данснаас гарсан бүх мөнгө)', MSG(OP.cash_real))
        + '<div class="si sn">Мөнгөний урсгал сөрөг байж болно: Хятадаас ирж буй бараа, зарагдаагүй нөөцийн мөнгө данснаас гарсан ч алдагдал биш. Бодит үр дүн = зарагдсан барааны л өртөг.</div>';
    } else {
      const real = n(nt.real);
      s = '<div class="kv" style="color:' + (real > 0 ? 'var(--good)' : real < 0 ? 'var(--crit)' : 'inherit') + '">' + MSG(real) + '</div><div class="ks">бодит (төлөгдсөн − зардал)'
        + (has(nt.expected) ? ' · хүлээгдэж буйтай ' + MSG(nt.expected) : '') + '</div>';
      p = row('Төлөгдсөн орлого', mnt(rv.paid)) + row('Нийт зардал', mnt(cs.total))
        + row('Бодит цэвэр', MSG(real), real >= 0 ? 'good' : 'crit')
        + row('+ хүргэгдсэн, төлөгдөөгүй', mnt(rv.delivered_unpaid))
        + row('+ хүлээгдэх захиалга', mnt(rv.pipeline_expected))
        + row('Хүлээгдэж буйтай цэвэр', MSG(nt.expected))
        + '<div class="si sn">Одоогоор бараа замдаа тул зардал түрүүлж, орлого дараа орно. Бодит цэвэр хүргэлт эхэлмэгц засарна.</div>';
    }
    // DF (2026-11-01): тоо аль хугацааных болохыг заавал харуулна (сар / нийт хоёр өөр тоо өгдөг тул андуурал гардаг байсан)
    const per = (M.from || M.to) ? ' · ' + String(M.from || '').slice(5, 10).replace('-', '/') + '–' + String(M.to || '').slice(5, 10).replace('-', '/') : '';
    if (per) s = s.replace(/(<div class="ks">)([\s\S]*?)(<\/div>)$/, function (_m, a1, a2, a3) { return a1 + a2 + per + a3; });
    return { s: '<div class="per ' + cls + '">' + s + '</div>', p: '<div class="per ' + cls + '">' + p + '</div>' };
  }
  function moneyTile(kind, label, extraCls) {
    const a = moneyPer(kind, MM, 'm'), b = moneyPer(kind, MA, 'a');
    P('<details class="k sea mt ' + (extraCls || '') + '" data-keep="mt-' + kind + '"><summary><div class="kl">' + esc(label) + '</div>' + a.s + b.s + '</summary>');
    P('<div class="sl">' + a.p + b.p + '</div></details>');
  }
  const mRange = (M) => (M ? esc(String(M.from || '').slice(5) + ' → ' + String(M.to || '').slice(5)) : '');
  cur = B.money;
  P('<div class="mrow2" data-per="m"><div class="sec"><b>Орлого · зардал · цэвэр</b>'
    + '<span class="sd per m">' + mRange(MM) + '</span><span class="sd per a">' + mRange(MA) + ' · эхнээс</span><span class="sp"></span>'
    + '<span class="seg perseg"><button type="button" class="pt on" data-p="m">Энэ сар</button><button type="button" class="pt" data-p="a">Нийт</button></span></div>');
  P('<div class="krow krow3">');
  moneyTile('inc', 'Орлого');
  moneyTile('exp', 'Зардал');
  moneyTile('net', 'Цэвэр');
  P('</div>');
  // v4: доод мөнгөний мөр — ижил moneyPer тоонууд (сар/нийт toggle #mrow-той хамт), дэлгэрэнгүй нь доорх «Мөнгө» хэсэгт
  cur = B.moneybar;
  const barTile = (kind, label) => {
    const a = moneyPer(kind, MM, 'm'), b = moneyPer(kind, MA, 'a');
    P('<div class="mb"><div class="l">' + esc(label) + (kind === 'inc' ? '<span class="seg perseg"><button type="button" class="pt on" data-p="m">сар</button><button type="button" class="pt" data-p="a">нийт</button></span>' : '') + '</div>' + a.s + b.s + '</div>');
  };
  P('<div class="money4" id="mrow" data-per="m">');
  barTile('inc', 'Орлого (төлөгдсөн)'); barTile('exp', 'Мөнгө гарсан'); barTile('net', 'Цэвэр');
  cur = B.money;
  // M12 (2026-10-20): Мөнгөний хөдөлгүүр — Мөнгө хуудасны engine-тэй ижил 4 тоо (бэлэн · нөөц сан · чөлөөт · тааз)
  const EN = (MM && MM.engine) || (MA && MA.engine) || null;
  if (EN) {
    const EC = EN.cash || {}, ER = EN.reserve || {}, EF = EN.free || {}, caps = Array.isArray(EN.caps) ? EN.caps : [];
    const STN = { ready: '🟢 хөрөнгө оруулалтад бэлэн', building: '🟡 нөөц сан бүрдэж байна', locked: '🔴 нөөц сан дутуу', no_snapshot: 'баланс оруулаагүй' };
    const over = caps.filter((c) => has(c.cap) && n(c.cap) > 0 && n(c.spent) >= n(c.cap)).map((c) => c.label);
    const warn = caps.filter((c) => has(c.cap) && n(c.cap) > 0 && n(c.spent) >= 0.8 * n(c.cap) && n(c.spent) < n(c.cap)).map((c) => c.label);
    P('<div class="sec"><b>Мөнгөний хөдөлгүүр</b><span class="sd">бэлэн → нөөц сан → чөлөөт → хөрөнгө оруулалт · <a href="/board/?view=money' + (themeQ ? '&amp;theme=' + themeQ : '') + '">Мөнгө хуудас</a></span></div>');
    // CL: эх сурвалж банкны SMS бол сүүлийн үлдэгдлийн цаг; snapshot бол түүний огноо
    const accAt = EC.src === 'bank' && Array.isArray(EC.accounts) ? EC.accounts.map((a) => a.in_cash && a.balance_at ? new Date(a.balance_at).getTime() : 0).reduce((m, x) => Math.max(m, x), 0) : 0;
    const balAge = accAt ? Math.floor((Date.now() - accAt) / 864e5) : EC.snapshot_d ? Math.floor((Date.now() - new Date(String(EC.snapshot_d).slice(0, 10) + 'T00:00:00+08:00').getTime()) / 864e5) : null;
    const balOld = balAge !== null && balAge > (accAt ? 1 : 3) ? ' · ⚠ ' + balAge + ' хоногийн өмнөх — ' + (accAt ? 'банкны SMS ирэхгүй байна' : 'шинэчил') : '';
    const balLbl = accAt ? 'банкны SMS ' + new Date(accAt).toLocaleString('en-GB', { timeZone: 'Asia/Ulaanbaatar', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '') : EC.snapshot_d ? 'баланс ' + String(EC.snapshot_d).slice(5).replace('-', '/') : 'баланс оруулаагүй';
    // MF3 (2026-11-08, эзэн): данс бүрийн яг одоогийн үлдэгдэл (банкны SMS-ээс)
    const BN = { khan: 'Хаан', tdb: 'ХХБ', khas: 'Хас', golomt: 'Голомт', state: 'Төрийн', cash: 'Бэлэн' };
    const accList = (Array.isArray(EC.accounts) ? EC.accounts : []).filter((a) => has(a.balance) && Math.abs(n(a.balance)) >= 1)
      .map((a) => {
        const nm = (BN[a.bank] || a.bank || '') + (a.currency === 'USD' ? ' USD' : '') + (a.in_cash ? '' : ' (' + (/зээл/i.test(a.name || '') ? 'зээлийн' : 'тооцоонд ороогүй') + ')');
        const v = a.currency === 'USD' ? '$' + n(a.balance).toFixed(2) : mnt(Math.round(n(a.balance)));
        const age = a.balance_at ? Math.floor((Date.now() - new Date(a.balance_at).getTime()) / 864e5) : null;
        return nm + ' ' + v + (age && age >= 1 ? ' (' + age + ' хоногийн өмнөх)' : '');
      });
    const accLine = accList.length ? accList.join(' · ') : '';
    const EB = [['бэлэн мөнгө', has(EC.now) ? mnt(EC.now) : '—', (accLine ? accLine + ' · ' : '') + balLbl + balOld, balOld ? 'warn' : ''],
      ['нөөц сан', has(ER.pct) ? n(ER.pct) + '%' : '—', short(ER.now) + ' / ' + short(ER.target), n(ER.pct) >= 100 ? 'good' : n(ER.pct) >= 50 ? 'warn' : 'crit'],
      ['чөлөөт', has(EF.mnt) ? MSG(EF.mnt) : '—', STN[EF.state] || '', EF.state === 'ready' ? 'good' : EF.state === 'locked' ? 'crit' : ''],
      ['сарын тааз', over.length ? 'давсан' : warn.length ? '80%+' : '✓', over.length ? over.join(', ') : warn.length ? warn.join(', ') : 'хязгаарт', over.length ? 'crit' : warn.length ? 'warn' : 'good']];
    cur = B.moneybar;
    EB.forEach((e) => P('<div class="mb mini"><div class="l">' + esc(e[0]) + '</div><div class="kv ' + e[3] + '">' + esc(e[1]) + '</div><div class="ks">' + esc(e[2]) + '</div></div>'));
    cur = B.money;
    P('<div class="krow krow4">');
    kpi('Бэлэн мөнгө', has(EC.now) ? mnt(EC.now) : '—', accAt ? (accLine ? accLine + ' · ' : '') + balLbl + balOld : EC.snapshot_d ? 'баланс ' + String(EC.snapshot_d).slice(5).replace('-', '/') + balOld + ' + төлөгдсөн ' + short(EC.in_paid) + ' − зардал ' + short(n(EC.out_ledger) + n(EC.out_ads) + n(EC.out_po)) : 'Мөнгө хуудсанд балансаа оруул');
    kpi('Нөөц сан', (has(ER.pct) ? n(ER.pct) + '%' : '—'), short(ER.now) + ' / ' + short(ER.target) + ' · ' + n(ER.months) + ' сарын систем + татан авалт', n(ER.pct) >= 100 ? 'good' : n(ER.pct) >= 50 ? 'warn' : 'crit');
    kpi('Чөлөөт мөнгө', has(EF.mnt) ? MSG(EF.mnt) : '—', STN[EF.state] || '', EF.state === 'ready' ? 'good' : EF.state === 'locked' ? 'crit' : '');
    kpi('Сарын тааз', over.length ? '🔴 давсан' : warn.length ? '🟡 80%+' : '✓', over.length ? over.join(', ') + ' давсан' : warn.length ? warn.join(', ') + ' 80%-д хүрсэн' : caps.map((c) => c.label + ' ' + short(c.spent) + (has(c.cap) ? '/' + short(c.cap) : '')).join(' · '), over.length ? 'crit' : warn.length ? 'warn' : 'good');
    P('</div>');
    // CL (2026-10-26): данс бүрийн үүрэг + 8 долоо хоногийн урсгал — энэ долоо хоногт USD руу хэд, бараанд хэд
    P('<div class="sec"><b>💼 Мөнгөний төлөвлөгөө</b><span class="sd">данс бүрийн үүрэг · энэ долоо хоногт юу хийх · <a href="/board/?view=money' + (themeQ ? '&amp;theme=' + themeQ : '') + '">8 долоо хоногийн урсгал Мөнгө хуудсанд</a></span></div>');
    P(ssPlanCard(EN.plan, { compact: true }));
    // M13 (2026-10-21): зорилгын сангууд — явц
    const GV = EN.goals || null;
    if (GV && Array.isArray(GV.goals) && GV.goals.length) {
      const PV = GV.prev || {};
      P('<div class="sec"><b>Зорилгын сангууд</b><span class="sd">ашиг → эргэлт ' + n((GV.split || {}).reinvest) + '% · нөөц ' + n((GV.split || {}).reserve) + '% · зорилго ' + n((GV.split || {}).invest) + '%'
        + (PV.month && !PV.closed ? ' · <span class="warn">' + esc(String(PV.month).slice(0, 7)) + ' сар хаагдаагүй</span>' : '') + '</span></div>');
      P('<div class="krow krow4">');
      GV.goals.slice(0, 4).forEach((g) => {
        const pct = has(g.pct) ? Math.max(0, Math.min(100, n(g.pct))) : null;
        kpi((g.emoji || '🎯') + ' ' + g.name, (pct !== null ? pct + '%' : short(g.saved_mnt)),
          (has(g.target_mnt) ? short(g.saved_mnt) + ' / ' + short(g.target_mnt) : 'хуримтлагдсан') + ' · энэ сард ~' + short(g.plan_this_month) + (has(g.months_left) ? ' · ~' + n(g.months_left) + ' сар' : '') + ' · ' + ((g.vehicle || {}).where || ''),
          pct === null ? '' : pct >= 100 ? 'good' : pct >= 50 ? 'warn' : '');
      });
      P('</div>');
    }
  }
  P('</div>');
  cur = B.moneybar;
  P('</div>');
  // HA (2026-11-13, эзэн: «тооцоо таслагдах өдрөөр би хэдэн төгрөг авах ёстой вэ»): Nexpress-ийн 7 хоногийн тооцоо.
  // Эх: nx_settle() (board_read 'nxsettle'). Үе = Пүрэв–Лхагва, мөнгө Бямбад; авах = COD − хүргэлтийн хөлс; хүргэгдсэн өдөр = Nexpress-ийн
  // «Амжилттай» цаг. Мөнгөний мөртэй ижил хэв (money4) — доор нь хоёр дахь мөр. SQL суугаагүй бол мөр гарахгүй.
  {
    const NX = d.nx && d.nx.ok ? d.nx : null;
    if (NX) {
      const dm = (x) => String(x || '').slice(5, 10).replace('-', '/');
      const DOW = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
      const dow = (x) => { const t = new Date(String(x || '').slice(0, 10) + 'T12:00:00+08:00'); return isNaN(t.getTime()) ? '' : DOW[t.getUTCDay()]; };
      const due = NX.due || null, opn = NX.open || null, cr = NX.carry || {}, ls = NX.last_settle || null;
      const lateD = due ? Math.round((new Date(String(NX.today).slice(0, 10)) - new Date(String(due.pay_day).slice(0, 10))) / 864e5) : 0;
      const cell = (l, v, s, cls, tip) => '<div class="mb"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><div class="l">' + esc(l) + '</div><div class="kv ' + (cls || '') + '">' + esc(v) + '</div><div class="ks">' + esc(s) + '</div></div>';
      const ex = (w) => (has(w.expect) ? n(w.expect) : n(w.open_net) - n(w.ret_cost));   // NX7: данс руу орох ёстой дүн
      let h = '<div class="money4 nx4" id="nxrow">';
      if (due) {
        h += cell('Энэ 7 хоногт нийлэх · ' + dm(due.from) + '–' + dm(due.to), mnt(ex(due)) /* NX7: буцаалт хасаад — Нүүртэй нэг тоо */,
          n(due.open_n) + ' хүргэлт · хөлс ' + mnt(due.open_fee) + (n(due.ret_cost) ? ', буцаалт ' + mnt(due.ret_cost) : '') + ' хассан · ' + (has(due.stmt_net) ? 'Nexpress-ийн тайлан ' + mnt(due.stmt_net) + ' · ' : '') + (lateD > 0 ? lateD + ' хоног хэтэрсэн (' + dm(due.pay_day) + ')' : dow(due.pay_day) + ' ' + dm(due.pay_day) + '-нд орох ёстой')
            + (n(NX.due_n) > 1 ? ' · нийт хүлээгдэж буй ' + short((Array.isArray(NX.weeks) ? NX.weeks : []).filter((w) => w.state === 'due').reduce((t, w) => t + ex(w), 0)) : ''),
          lateD > 0 ? 'crit' : 'warn', 'COD ' + mnt(due.open_cod) + ' − хүргэлтийн хөлс ' + mnt(due.open_fee) + (n(due.ret_n) ? ' − буцаалт ' + n(due.ret_n) + ' ш ' + mnt(due.ret_cost) : '') + ' = ' + mnt(ex(due)));
      } else {
        h += cell('Nexpress-ээс авах', '0₮', 'хаагдсан үеийн тооцоо бүгд орсон', 'good');
      }
      h += opn ? cell('Хуримтлагдаж буй · ' + dm(opn.from) + '–' + dm(opn.to), mnt(ex(opn)), n(opn.open_n) + ' хүргэлт · хөлс ' + mnt(opn.open_fee) + ' хассан · ' + dow(opn.pay_day) + ' ' + dm(opn.pay_day) + '-нд', '',
        'COD ' + mnt(opn.open_cod) + ' − хүргэлтийн хөлс ' + mnt(opn.open_fee)) : cell('Хуримтлагдаж буй', '—', 'энэ үед хүргэлт алга');
      h += ls ? cell('Сүүлд орсон', mnt(ls.amount), new Date(ls.at).toLocaleDateString('en-US', { timeZone: 'Asia/Ulaanbaatar', month: '2-digit', day: '2-digit' }) + ' · ' + String(ls.utga || ''), 'good') : cell('Сүүлд орсон', '—', 'банкны бүртгэл алга');
      const retN = due ? n(due.ret_n) : 0, retC = due ? n(due.ret_cost) : 0;
      h += n(cr.n) ? cell('Өмнөх тооцоонд ороогүй', mnt(cr.net), n(cr.n) + ' хүргэлт · Nexpress-ээс асуух', 'crit',
          dm(NX.anchor) + ' хүртэл хүргэгдсэн ч мөнгө нь ирээгүй ' + n(cr.n) + ' хүргэлт' + (retN ? ' · энэ үеийн буцаалт ' + retN + ' (' + mnt(retC) + ') — авах дүнгээс хасчихсан' : ''))
        : cell('Буцаалтын хөлс · энэ үе', retN ? '−' + mnt(retC) : '0₮', retN ? retN + ' буцаалт — авах дүнгээс хасчихсан' : 'буцаалт алга', retN ? 'warn' : 'good');
      h += '</div>';
      P(h);
      // дэлгэрэнгүй: үе бүрийн мөр (Мөнгө хэсэгт)
      cur = B.money;
      const SN = { due: ['хүлээгдэж буй', 'warn'], open: ['явж байна', ''], settled: ['нийлсэн', 'good'], empty: ['хүргэлтгүй', ''] };
      P('<div class="sec"><b>Nexpress тооцоо</b><span class="sd">7 хоног бүр (Пүрэв–Лхагва), мөнгө Бямбад · авах = COD − хүргэлтийн хөлс · хүргэгдсэн өдөр = Nexpress-ийн «Амжилттай»</span></div>');
      P('<div class="sc"><table class="nxw"><thead><tr><th>Үе</th><th class="r">Хүргэлт</th><th class="r">COD</th><th class="r">Хөлс</th><th class="r">Авах</th><th class="r">Орсон</th><th class="r">Үлдсэн</th><th>Мөнгө орох</th><th>Төлөв</th></tr></thead><tbody>'
        + (Array.isArray(NX.weeks) ? NX.weeks : []).filter((w) => n(w.n) > 0 || w.state === 'open').map((w) => {
          const st = SN[w.state] || [w.state, ''];
          return '<tr><td>' + dm(w.from) + '–' + dm(w.to) + '</td><td class="r">' + n(w.n) + '</td><td class="r">' + mnt(w.cod) + '</td><td class="r">−' + mnt(w.fee) + '</td><td class="r"><b>' + mnt(w.net) + '</b></td><td class="r">' + (n(w.paid_n) ? mnt(w.paid_net) : '—') + '</td><td class="r ' + (n(w.open_n) && w.state !== 'open' ? 'crit' : '') + '">' + (n(w.open_n) ? mnt(w.open_net) + ' (' + n(w.open_n) + ')' : '—') + '</td><td>' + dow(w.pay_day) + ' ' + dm(w.pay_day) + '</td><td class="' + st[1] + '">' + st[0] + '</td></tr>';
        }).join('') + '</tbody></table></div>');
      cur = B.moneybar;
    }
  }
  P('<script>(function(){var K="ss_home_per";var rs=document.querySelectorAll("[data-per]");if(!rs.length)return;'
    + 'function set(p){rs.forEach(function(r){r.setAttribute("data-per",p)});document.querySelectorAll(".perseg button").forEach(function(b){b.className="pt"+(b.getAttribute("data-p")===p?" on":"")})}'
    + 'var p="m";try{p=localStorage.getItem(K)==="a"?"a":"m"}catch(e){}set(p);'
    + 'document.addEventListener("click",function(e){var b=e.target.closest(".perseg button");if(!b)return;var q=b.getAttribute("data-p");try{localStorage.setItem(K,q)}catch(x){}set(q)})})();</script>');

  // FW (2026-11-09, эзэн «заа тэг»): ГАРАЛТЫН KPI — бидний 100% удирдах ажил (hook · organic пост · шинэ зар · блогер · өмнөх худалдан авагч).
  // Дүрэм: бүх зорилт 2 долоо хоног дараалан биелэх хүртэл шинэ дэд бүтэц барихгүй (мөнгө/захиалгын засвараас бусад). Эх: output_kpi().
  cur = B.output;
  {
    const OK = d.output && Array.isArray(d.output.items) ? d.output : null;
    const dm = (x) => String(x || '').slice(5).replace('-', '/');
    if (!OK) {
      P('<div class="out4"><div class="oh"><b>Гаралт · энэ 7 хоног</b><span class="od">өгөгдөл ирсэнгүй (FW суугаагүй эсвэл сүлжээ)</span></div></div>');
    } else {
      const day = Math.max(1, Math.min(7, n(OK.day) || 1)), met = n(OK.weeks_met), need = n(OK.rule_weeks) || 2;
      const MAN = { hook: 1, post: 1, creator: 1, buyer_msg: 1 };
      P('<div class="out4" id="out4"><div class="oh"><b>Гаралт · энэ 7 хоног</b><span class="od">' + esc(dm(OK.week_from) + '–' + dm(OK.week_to)) + ' · ' + day + '/7 өдөр</span>'
        + '<span class="orule ' + (met >= need ? 'ok' : 'w') + '">' + (met >= need ? '✓ ' + met + ' долоо хоног дараалан биелсэн — шинэ систем барьж болно'
          : 'Дүрэм: бүх зорилт ' + need + ' долоо хоног дараалан биелэх хүртэл шинэ систем барихгүй · одоо ' + met + '/' + need) + '</span></div><div class="og">');
      OK.items.forEach((it) => {
        const t = it.target == null ? null : n(it.target), v = n(it.n);
        const pace = t ? t * day / 7 : 0;
        const cls = t == null ? '' : v >= t ? 'good' : v >= pace ? '' : (v === 0 && day >= 3) || v < pace / 2 ? 'crit' : 'warn';
        const pct = t ? Math.min(100, Math.round(v / t * 100)) : 0;
        P('<div class="oc"><div class="l">' + esc(it.label) + '</div>');
        P('<div class="kv ' + cls + '">' + v + (t != null ? '<small> / ' + t + '</small>' : '') + '</div>');
        P('<div class="obar"><i class="' + cls + '" style="width:' + pct + '%"></i></div>');
        P('<div class="ks">өмнөх 7х: ' + n(it.prev) + ' · ' + esc(it.auto || '') + '</div>');
        if (MAN[it.kind]) P('<div class="obt"><button type="button" class="ob" data-k="' + esc(it.kind) + '">+1</button><button type="button" class="ob u" data-k="' + esc(it.kind) + '" data-u="1" title="Энэ долоо хоногийн сүүлийн гар бүртгэлийг буцаах">↶</button></div>');
        P('</div>');
      });
      P('</div><div class="out" id="out4o"></div></div>');
      P('<script>(function(){var U="https://starshopping.app.n8n.cloud/webhook/board-data",k="";try{k=localStorage.getItem("ss_board_key")||""}catch(x){}'
        + 'var w=document.getElementById("out4");if(!w)return;w.addEventListener("click",function(e){var b=e.target.closest(".ob");if(!b||b.disabled)return;'
        + 'var body={action:"money",do:"output_log",kind:b.dataset.k};if(b.dataset.u)body.undo=true;b.disabled=true;var o=document.getElementById("out4o");'
        + 'fetch(U+"?k="+encodeURIComponent(k),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})'
        + '.then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json()}).then(function(j){if(!j||j.ok===false)throw new Error((j&&(j.error||j.message))||"алдаа");'
        + 'if(window.ssRefresh)window.ssRefresh();else location.reload()})'
        + '.catch(function(x){b.disabled=false;if(o){o.className="out on";o.textContent="⚠️ "+x.message}})})})();</script>');
    }
  }

  cur = B.ops;
  P('<div class="krow krow5">');
  kpi('Хүргэлт', has(E30.delivered_pct) && !noDeliv ? E30.delivered_pct + '%' : '—', n(E30.delivered) + ' / ' + n(E30.placed) + (n(C.awaiting_confirm) ? ' · ' + n(C.awaiting_confirm) + ' хаягтай баталгаажаагүй' : '') + (wgN ? ' · ' + wgN + ' бараа хүлээж буй' : ''));
  const SRCN = { chat: 'чат', msgr: 'Messenger', fb: 'FB ref-гүй', ig: 'IG ref-гүй', web: 'өөр сайт', direct: 'шууд', '?': 'хуучин' };
  const bySrc = CH.no_creative_by_src && typeof CH.no_creative_by_src === 'object'
    ? Object.keys(CH.no_creative_by_src).map((k) => (SRCN[k] || k) + ' ' + n(CH.no_creative_by_src[k])).join(', ') : '';
  kpi('Хэмжилтийн гинж', chainPct !== null ? chainPct + '%' : '—', (CH.verdict || '') + (n(CH.no_creative) ? ' · ' + n(CH.no_creative) + '/' + n(CH.orders) + ' захиалга аль зараас ирсэн нь тодорхойгүй' + (bySrc ? ' (' + bySrc + ')' : '') : ''),
    chainPct === null ? '' : (chainBroken ? 'crit' : 'good'));

  const BAND = { far: '', act: 'good', late: 'warn', toolate: 'crit' };
  const seaCls = seaNear ? (BAND[seaNear.band] || '') : '';
  P('<details class="k sea ' + seaCls + '"><summary>');
  P('<div class="kl">Ойрын сизон</div>');
  P('<div class="kv">' + (seaNear ? n(seaNear.days_left) + ' хоног' : '—') + '</div>');
  P('<div class="ks">' + (seaNear ? esc(seaNear.name) + ' · ' + esc(seaNear.band_label)
      : 'хуанли хоосон') + '</div>');
  P('</summary><div class="sl">');
  if (!seaList.length) {
    P('<div class="sr"><span>Арга хэмжээ бүртгэгдээгүй</span></div>');
  } else {
    seaList.forEach((e) => {
      P('<div class="sr ' + (BAND[e.band] || '') + '"><span>' + esc(e.name) + '</span>');
      P('<b>' + esc(e.event_date) + ' · ' + n(e.days_left) + 'х</b></div>');
      if (e.idea) P('<div class="si">' + esc(e.idea) + '</div>');
    });
  }
  P('<div class="si sn">' + esc(SEA.rule || '') + '</div>');
  P('</div></details>');

  // Зах зээлийн скан — Ad Library-гаас долоо хоног бүр (Даваа 09:00) уншсан дохио.
  // Категори одоо «хайлтын горим»-д: энэ тайлбар л аль зах зээл рүү орохыг хэлнэ.
  const sig = Array.isArray(SCN.signal) ? SCN.signal : [];
  const ENT = SCN.entry || null;   // хаалга (≥ ашигтай үнэ, 2+ хуудас) давсан топ категори
  const scanCls = !SCN.has_data ? 'crit' : (SCN.stale ? 'warn' : (ENT ? 'good' : ''));
  P('<details class="k sea ' + scanCls + '"><summary>');
  P('<div class="kl">Зах зээл · скан</div>');
  P('<div class="kv">' + (ENT ? esc(ENT.category) + ' ✓' : (sig.length ? esc(sig[0].category) + ' ✗' : '—')) + '</div>');
  P('<div class="ks">' + (SCN.has_data
      ? n(SCN.ads_180) + ' зар 180+ · ' + n(SCN.pages_live) + ' хуудас · ' + n(SCN.days_since) + 'х өмнө'
      : 'скан ажиллаагүй') + '</div>');
  P('</summary><div class="sl">');
  if (!sig.length) {
    P('<div class="sr"><span>' + esc(SCN.verdict || 'Дохио алга') + '</span></div>');
  } else {
    sig.forEach((s, i) => {
      P('<div class="sr ' + (i === 0 ? 'good' : '') + '"><span>' + (i + 1) + '. ' + esc(s.category) + '</span>');
      P('<b>' + n(s.pages_180) + ' хуудас · ' + (has(s.median_price) ? mnt(s.median_price) : '—')
        + ' · хаалга ' + (s.gate_ok ? '✓' : '✗') + '</b></div>');
      P('<div class="si">' + esc(s.why || '') + '</div>');
    });
  }
  if (n(SCN.rising_n) > 0) P('<div class="sr warn"><span>Өсөж байна (30 хоногоос залуу, клонтой)</span><b>' + n(SCN.rising_n) + '</b></div>');
  P('<div class="si sn">Дараагийн скан: Даваа 09:00 · Chrome нээлттэй, Facebook нэвтэрсэн байх · '
    + 'хаалга: ≥' + mnt(SCN.rules && SCN.rules.viable_price_mnt) + ' үнэтэй 180+ хуудас 2+ (' + mnt(SCN.rules && SCN.rules.min_contribution_mnt)
    + ' үлдэнэ) · жин ЗЭЭЛСЭН · <a href="' + '/board/?view=research' + (themeQ ? '&theme=' + themeQ : '') + '">дэлгэрэнгүй →</a></div>');
  P('</div></details>');

  // Захиалгын маягт — сайт алхам бүрийг checkout_events-д бичнэ (Блок Z.9).
  // «Захиалах» дарсан хүн утсаа илгээх хүртэл хаана унаж байгааг нэрлэнэ.
  const CO = d.checkout || {};
  const coSteps = Array.isArray(CO.steps) ? CO.steps : [];
  const coOpen = coSteps.length ? n(coSteps[0].n) : 0;
  const coOk = coSteps.length ? n(coSteps[coSteps.length - 1].n) : 0;
  const coCls = /ГООЖИЖ/.test(CO.verdict || '') ? 'crit' : (/доош/.test(CO.verdict || '') ? 'warn' : (coOpen ? 'good' : ''));
  P('<details class="k sea ' + coCls + '"><summary>');
  P('<div class="kl">Захиалгын маягт · 7х</div>');
  P('<div class="kv">' + (coOpen ? (has(CO.submit_pct) ? CO.submit_pct : 0) + '%' : '—') + '</div>');
  P('<div class="ks">' + (coOpen ? coOpen + ' нээж · ' + coOk + ' захиалга' : 'дата алга') + '</div>');
  P('</summary><div class="sl" style="width:600px"><style>table.fa{font-size:11px;margin:0 0 6px}table.fa th,table.fa td{padding:4px 7px}table.fa tr.fa-src td{color:var(--mut)}table.fa td:first-child{white-space:normal}</style>');
  coSteps.forEach((st, i) => P('<div class="sr ' + (i && n(st.n) === 0 && coOpen ? 'crit' : '') + '"><span>' + esc(st.label) + '</span><b>' + n(st.n) + '</b></div>'));
  if (CO.leak) P('<div class="si"><b>Хамгийн их алдагдал:</b> ' + esc(CO.leak) + '</div>');
  (Array.isArray(CO.by_app) ? CO.by_app : []).slice(0, 4).forEach((a) => P('<div class="si">' + esc(a.in_app === 'fb' ? 'FB апп' : a.in_app === 'ig' ? 'IG апп' : a.in_app === 'msgr' ? 'Messenger' : 'хөтөч')
    + ' · ' + esc(a.device) + ': ' + n(a.opened) + ' нээж, ' + n(a.ok) + ' захиалга</div>'));
  (Array.isArray(CO.errors) ? CO.errors : []).slice(0, 3).forEach((e) => P('<div class="si">алдаа: ' + esc(e.detail) + ' ×' + n(e.n) + '</div>'));
  P('<div class="si sn">' + esc(CO.verdict || '') + ' · зар асаахаас өмнө энэ хувь 0 биш байх ёстой</div>');
  // Блок BC (2026-10-01): бараа × зар / суваг тус бүрээр. Өгөгдөл view=funnel → funnel_by_ad(7).
  const FA = d.funnel_ads || {};
  const faProducts = Array.isArray(FA.products) ? FA.products : [];
  const SRCL = { 'src:chat': 'Чат холбоос', 'src:msgr': 'Messenger (ref-гүй)', 'src:fb': 'FB ref-гүй', 'src:ig': 'IG ref-гүй',
                 'src:web': 'Өөр сайт', 'src:direct': 'Шууд', 'src:?': 'Тодорхойгүй (хуучин)' };
  if (faProducts.length) {
    P('<div class="si"><b>Бараа · зар бүрээр (' + n(FA.days) + 'х)</b> — мөр = зар (ref) эсвэл суваг; CPO = зардал ÷ захиалга</div>');
    faProducts.forEach((pr) => {
      P('<div class="si" style="margin-top:.4rem"><b>' + esc(pr.name || pr.slug) + '</b> · ' + n(pr.opened) + ' нээж · ' + n(pr.ok) + ' маягт · ' + n(pr.orders) + ' захиалга'
        + (has(pr.cpo_mnt) ? ' · CPO ' + mnt(pr.cpo_mnt) : '')
        // DY (2026-11-02): худалдан авагчийн чанар — A төлсөн / B хаалган дээр татгалзсан / C хаяг өгөөгүй; ₮/A = зардал ÷ төлсөн
        + (has(pr.a_paid) ? ' · <b>A ' + n(pr.a_paid) + '</b> / B ' + n(pr.b_refused) + ' / C ' + n(pr.c_noaddr) + (has(pr.cpa_real_mnt) ? ' · ₮/A ' + mnt(pr.cpa_real_mnt) : '') : '')
        + (has(pr.attributed_pct) ? ' · эх үүсвэр мэдэгдсэн ' + n(pr.attributed_pct) + '%' : '') + '</div>');
      P('<table class="fa"><tr><th></th><th>нээж</th><th>утас</th><th>маягт</th><th>захиалга</th><th>батлагд.</th><th title="A = хүргэгдсэн/төлсөн">A</th><th title="B = хаягтай ч цуцлагдсан (татгалзсан)">B</th><th title="C = хаяг өгөөгүй">C</th><th>зардал</th><th>CPO</th><th title="зардал ÷ A">₮/A</th></tr>');
      (Array.isArray(pr.rows) ? pr.rows : []).forEach((r) => {
        const label = r.kind === 'ad' ? r.key : (SRCL[r.key] || r.key);
        P('<tr class="' + (r.kind === 'src' ? 'fa-src' : '') + '"><td>' + esc(label) + (n(r.orders_chat) ? ' <small>(' + n(r.orders_chat) + ' чатаар)</small>' : '') + '</td>'
          + '<td class="nm">' + n(r.opened) + '</td><td class="nm">' + n(r.typed) + '</td><td class="nm">' + n(r.ok) + '</td>'
          + '<td class="nm">' + n(r.orders) + '</td><td class="nm">' + n(r.confirmed) + '</td>'
          + '<td class="nm"><b>' + n(r.a_paid) + '</b></td><td class="nm">' + n(r.b_refused) + '</td><td class="nm">' + n(r.c_noaddr) + '</td>'
          + '<td class="nm">' + (has(r.spend_mnt) ? short(r.spend_mnt) : '—') + '</td><td class="nm">' + (has(r.cpo_mnt) ? short(r.cpo_mnt) : '—') + '</td><td class="nm">' + (has(r.cpa_real_mnt) ? short(r.cpa_real_mnt) : '—') + '</td></tr>');
      });
      P('</table>');
    });
    P('<div class="si sn">«Чат холбоос» = ботын өгсөн холбоосоор вэбээр захиалсан; ref байвал тэр зар дээр тоологдоно. «Тодорхойгүй (хуучин)» = 2026-10-01-ээс өмнөх тэмдэггүй мөр. A = хүргэгдсэн/төлсөн, B = хаягтай ч цуцлагдсан (хаалган дээр татгалзсан/урьдчилгаа төлөөгүй), C = хаяг өгөөгүй. Зарын зорилго: ₮/A буурах, B+C багасах.</div>');
  }
  P('</div></details>');
  P('</div>');

  // Тоон нүднүүд — «Анхаарах» жагсаалтын оронд. Дарвал холбогдох хуудас руу.
  cur = B.today;
  const tq0 = themeQ ? '&theme=' + themeQ : '';
  const CNT = [
    ['Утсаар залгах', toCall.length, 'crit', '/board/?view=orders&stage=order' + tq0],
    ['Гацсан хүргэлт', stalled.length, 'crit', '/board/?view=orders&stage=confirmed' + tq0],
    ['Шалгах захиалга', n(C.needs_review), 'warn', '/board/?view=orders' + tq0],
    ['Баталгаажуулалт хүлээж буй', n(C.awaiting_confirm), 'warn', '/board/?view=orders&stage=order' + tq0],
    ['Операторын дараалал', n(C.operator_queue), 'crit', '/board/?view=chat' + tq0],
    ['Нөөц бага (размер)', lowStock.length, 'warn', '/board/?view=ops' + tq0],
    ['Бараа хүлээж буй (PO)', wgN, wgLate.length ? 'crit' : 'warn', '/board/?view=ops' + tq0]
  ];
  P('<div class="krow krow7">');
  CNT.forEach((c) => P('<a class="k cnt ' + (c[1] > 0 ? c[2] : 'zero') + '" href="' + c[3].replace(/&/g, '&amp;') + '"><div class="kl">' + esc(c[0]) + '</div><div class="kv">' + c[1] + '</div></a>'));
  P('</div>');

  // ── META ADS: page / зар / хугацаа шүүлтүүртэй. Өгөгдөл = board_meta_ads (S4), шүүлт браузерт.
  const MT = d.meta && d.meta.periods ? d.meta : null;

  // ── ЗАР УДИРДАХ (BY, 2026-10-22): ad_map-ийн төлөв (18-аас 3 цаг тутам) + «Асаах / 07:00-д асаах / Цуцлах».
  // Товч = WF45 «Зар асаагч» webhook → DB хүсэлт → Meta аудит (нэр, AN, Advantage+, review) → зөвхөн ногоон бол ACTIVE.
  // Асаах нь мөнгө зарцуулах үйлдэл тул зөвхөн эзний товч; энд автомат асаалт байхгүй.
  cur = B.adsctl;
  // ── «ТӨСӨВ НЭМЭХ ҮҮ?» (CC, 2026-10-22): budget_signal (board_read view=budget), ad set бүрт 4 төлөв.
  //    Зөвхөн зөвлөнө — төсвийг эзэн Ads Manager-т өөрөө өөрчилнө (мөнгөний үйлдэл).
  const BS = d.budget && Array.isArray(d.budget.items) ? d.budget.items : null;
  const BSI = { grow: ['🟢', 'ok', 'g'], hold: ['🟡', 'warn', 'w'], stock: ['🟠', 'warn', 'w'], cut: ['🔴', 'crit', 'c'] };
  const usd = (v) => (has(v) ? '$' + n(v).toFixed(2) : '—');
  const bkv = (l, v, c) => '<div><span class="l">' + esc(l) + '</span><div class="v ' + (c || '') + '">' + esc(v) + '</div></div>';
  if (BS && BS.length) {
    P('<h3 class="h4">Төсөв нэмэх үү?</h3>');
    BS.forEach((b) => {
      const ic = BSI[b.state] || ['·', '', ''];
      P('<div class="bud4 ' + esc(b.state) + '"><div class="bh"><b>' + ic[0] + ' ' + esc(b.title) + '</b><span>' + esc(b.product || b.adset || '') + '</span></div>');
      P('<div class="bw">' + esc(b.why || '') + '</div>');
      if (has(b.suggest_usd)) P('<div class="bs">Санал: өдрийн төсөв ' + esc(usd(b.budget_usd)) + ' → <b>' + esc(usd(b.suggest_usd)) + '</b> (≈ ' + esc(mnt(b.suggest_mnt)) + ') · Ads Manager-т та өөрөө өөрчилнө</div>');
      P('<div class="k4">' + bkv('өдрийн төсөв', usd(b.budget_usd) + ' ≈ ' + mnt(b.budget_mnt))
        + bkv('өнөөдөр', mnt(b.spend_today_mnt) + ' · ' + n(b.orders_today) + ' захиалга')
        + bkv('3 хоног: зардал/захиалга', has(b.cpo3_mnt) ? mnt(b.cpo3_mnt) : '—', has(b.cpo3_mnt) && has(b.target_mnt) ? (n(b.cpo3_mnt) <= n(b.target_mnt) ? 'g' : (n(b.cpo3_mnt) > n(b.breakeven_mnt) ? 'c' : 'w')) : '')
        + bkv('нөөц хүрэх', has(b.cover_days) ? b.cover_days + ' хоног' : '—', has(b.cover_days) ? (n(b.cover_days) >= 7 ? 'g' : (n(b.cover_days) < 5 ? 'c' : 'w')) : '') + '</div>');
      P('<ul class="bc">' + (b.checks || []).map((c) => '<li class="' + (c.ok ? 'y' : 'x') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>').join('') + '</ul>');
      if (Array.isArray(b.key_sizes) && b.key_sizes.length) P('<div class="note4">Гол размер: ' + b.key_sizes.map((k) => esc(k.sku) + ' ' + n(k.avail) + 'ш (' + esc(k.days) + ' хоног)').join(' · ') + '</div>');
      P('<div class="note4">Ашгийн босго ' + esc(mnt(b.breakeven_mnt)) + '/захиалга · өсгөх зорилт ' + esc(mnt(b.target_mnt)) + ' · хурд ' + esc(has(b.rate_per_day) ? b.rate_per_day : '—') + '/өдөр' + (n(b.in_transit) ? ' · замд ' + n(b.in_transit) + 'ш' : '') + '</div></div>');
    });
  } else if (d.budget && d.budget.ok) {
    P('<div class="note4">Төсвийн дохио: идэвхтэй ad set алга (эсвэл n8n 18 хараахан ad set-ийн төсөв татаагүй — 3 цаг тутам).</div>');
  }
  const AC = d.adsctl && Array.isArray(d.adsctl.ads) ? d.adsctl : null;
  if (!AC) {
    P('<div class="em">Зарын төлөв ачаалагдсангүй (board_read «adsctl» / ads_control).</div>');
  } else {
    const sp7 = {};
    ((MT && MT.periods && MT.periods['7']) || []).forEach((a) => { if (a.ad_id) sp7[a.ad_id] = a; });
    const ym = new Date(Date.now() + 8 * 3600000);
    const curYM = ym.toISOString().slice(0, 7);
    const kindOf = (a) => {
      if (a.pending) return 'wait';
      const es = String(a.effective_status || ''), st = String(a.status || '');
      if (!st) return 'none';
      if (es === 'ACTIVE') return 'on';
      if (es === 'PENDING_REVIEW' || es === 'IN_PROCESS') return 'rev';
      if (es === 'DISAPPROVED' || es === 'WITH_ISSUES') return 'bad';
      if (es === 'CAMPAIGN_PAUSED' || es === 'ADSET_PAUSED') return 'up';
      return 'off';
    };
    const KL = { on: ['🟢', 'асаалттай'], off: ['⚪', 'унтраалттай'], wait: ['⏰', '07:00-д товлосон'], rev: ['⏳', 'Meta шалгаж байна'],
                 bad: ['⛔', 'Meta татгалзсан'], up: ['⚪', 'кампанит унтраалттай'], none: ['·', 'төлөв ирээгүй'] };
    const canOn = (k) => k === 'off' || k === 'rev';
    const groups = {};
    AC.ads.forEach((a) => {
      const pre = String(a.code || '').replace(/-[rp]\d+[a-z]?$/, '') || '—';
      (groups[pre] = groups[pre] || []).push(a);
    });
    const isRecent = (a) => { const k = kindOf(a); const m = (String(a.name || '').match(/\b(20\d\d-\d\d)\b/) || [])[1]; return k === 'on' || k === 'wait' || k === 'rev' || m === curYM || !!sp7[a.ad_id]; };
    const gKeys = Object.keys(groups).sort((x, y) => {
      const ax = groups[x].some(isRecent) ? 0 : 1, ay = groups[y].some(isRecent) ? 0 : 1;
      return ax - ay || x.localeCompare(y);
    });
    const next07 = AC.next_0700 ? new Date(AC.next_0700).toLocaleString('en-GB', { timeZone: 'Asia/Ulaanbaatar', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '') : '07:00';
    const nOn = AC.ads.filter((a) => kindOf(a) === 'on').length, nWait = AC.ads.filter((a) => kindOf(a) === 'wait').length;
    P('<div class="adc" id="adc"><div class="adh"><span class="pill st-on">🟢 ' + nOn + ' асаалттай</span>' + (nWait ? '<span class="pill st-wait">⏰ ' + nWait + ' товлосон</span>' : '')
      + '<span class="sm mut">дараагийн 07:00 = ' + esc(next07) + ' УБ · төлөв 3 цаг тутам шинэчлэгдэнэ</span><span class="sp"></span>'
      + '<span class="adsel" id="adsel" hidden><b>Сонгосон <i>0</i></b><button type="button" class="btn go" data-act="now" data-sel="1">▶ Асаах</button><button type="button" class="btn" data-act="0700" data-sel="1">⏰ 07:00-д асаах</button></span></div>');
    P('<div class="sc"><table class="adt"><thead><tr><th></th><th>Зар</th><th>Төлөв</th><th class="nm">7 хоног ₮</th><th class="nm">Захиалга</th><th class="nm">CTR</th><th>Үйлдэл</th></tr></thead><tbody>');
    const rowOf = (a) => {
      const k = kindOf(a), s = sp7[a.ad_id] || {}, f = s.funnel || {};
      const nm = String(a.name || a.code || a.ad_id);
      const rest = nm.indexOf(' · ') > 0 ? nm.slice(nm.indexOf(' · ')) : '';
      let acts = '';
      if (k === 'wait') acts = '<button type="button" class="btn adb" data-act="cancel" data-cid="' + esc(a.pending.id) + '" data-name="' + esc(nm) + '">✕ Товлолт цуцлах</button>';
      else if (canOn(k)) acts = '<button type="button" class="btn go adb" data-act="now" data-id="' + esc(a.ad_id) + '" data-name="' + esc(nm) + '">▶ Асаах</button><button type="button" class="btn adb" data-act="0700" data-id="' + esc(a.ad_id) + '" data-name="' + esc(nm) + '">⏰ 07:00</button>';
      else if (k === 'up') acts = '<span class="sm mut">кампанит/ad set-ийг Ads Manager-т асаана</span>';
      else if (k === 'bad') acts = '<span class="sm mut">Ads Manager-т шалтгааныг үз</span>';
      return '<tr class="ak-' + k + '" data-keep="ad-' + esc(a.ad_id) + '"><td>' + (canOn(k) ? '<input type="checkbox" class="adck" value="' + esc(a.ad_id) + '" aria-label="сонгох">' : '') + '</td>'
        + '<td><b>' + esc(a.code || '—') + '</b><span class="sm mut">' + esc(rest) + '</span>' + (a.pending && a.pending.run_at ? '<br><span class="sm">⏰ ' + esc(new Date(a.pending.run_at).toLocaleString('en-GB', { timeZone: 'Asia/Ulaanbaatar', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '')) + '</span>' : '') + '</td>'
        + '<td><span class="pill st-' + k + '">' + KL[k][0] + ' ' + KL[k][1] + '</span></td>'
        + '<td class="nm">' + (has(s.spend_mnt) ? short(s.spend_mnt) : '—') + '</td><td class="nm">' + (has(f.our_orders) ? n(f.our_orders) : '—') + '</td><td class="nm">' + (has(s.ctr_link_pct) ? s.ctr_link_pct + '%' : '—') + '</td>'
        + '<td class="acts">' + acts + '</td></tr>';
    };
    const old = [];
    gKeys.forEach((g) => {
      const rows = groups[g];
      if (!rows.some(isRecent)) { old.push(g); return; }
      const on = rows.filter((a) => kindOf(a) === 'on').length;
      P('<tr class="adg"><td colspan="7"><b>' + esc(g) + '</b> <span class="sm mut">' + rows.length + ' зар · ' + on + ' асаалттай</span></td></tr>');
      rows.forEach((a) => P(rowOf(a)));
    });
    P('</tbody></table></div>');
    if (old.length) {
      const oldRows = old.reduce((s, g) => s.concat(groups[g]), []);
      P('<details class="adold" data-keep="adold"><summary>Хуучин зарууд (' + oldRows.length + ') — ' + old.map(esc).join(', ') + '</summary><div class="sc"><table class="adt"><tbody>');
      oldRows.forEach((a) => P(rowOf(a)));
      P('</tbody></table></div></details>');
    }
    P('<div class="si sn">Асаахын өмнө систем шалгана: нэр дүрэмд таарах, Audience Network хасагдсан, Advantage+ сайжруулалт унтраастай, Meta татгалзаагүй. Унасан бол асаахгүй — шалтгаан Telegram + энд. Унтраах, төсөв өсгөх одоохондоо Ads Manager-т (3-р үе шат).</div></div>');
    P(ADS_JS);
  }

  cur = B.ads;
  P('<div id="metaw"><div class="sec"><b>Үзүүлэлт · Meta Ads</b><span class="sp"></span>'
    + '<select id="mp" aria-label="Page"></select><select id="ma" aria-label="Зар"></select>'
    + '<select id="md" aria-label="Хугацаа"><option value="7">7 хоног</option><option value="30">30 хоног</option><option value="90">90 хоног</option></select></div>');
  if (!MT) {
    P('<div class="em">Meta Ads өгөгдөл ачаалагдсангүй (S4 SQL ажилласан эсэхийг шалга).</div></div>');
  } else {
    P('<div class="krow krow4" id="mtiles"></div><div id="mlist"></div></div>');
    P('<script type="application/json" id="metaData">' + JSON.stringify({ pages: MT.pages || [], periods: MT.periods || {} }).replace(/</g, '\\u003c') + '</script>');
    P(META_JS);
  }

  const S = 30, OX = 500, OY = 310, VW = 1000, VH = 600;
  const ip = (gx, gy) => [(gx - gy) * 0.866 * S + OX, (gx + gy) * 0.5 * S + OY];
  const f1 = (v) => Math.round(v * 10) / 10;
  const RING = 5.3, PR = 1.2, BR = 1.5;
  const ANG = [210, 270, 330, 30, 90, 150];
  const maxVol = Math.max(1, ...PODS.map((p) => n(p.vol)));

  // One platform. The light sits upper-left-front: the top face is lifted by a
  // sheen, the left (+y) face carries a light shade, the right (+x) face a deep
  // one, and both side faces darken towards the ground (ambient occlusion). A
  // blurred contact shadow falls back-right; the top edge catches a highlight
  // and an inset plate gives the surface a machined look.
  function quad(gx, gy, r, h) {
    const a = ip(gx - r, gy - r), b = ip(gx + r, gy - r), c = ip(gx + r, gy + r), e = ip(gx - r, gy + r);
    return { a: a, b: b, c: c, e: e,
      top: pts4([a, b, c, e], h), left: pts4([e, c], h) + ' ' + pts4([c, e], 0), right: pts4([c, b], h) + ' ' + pts4([b, c], 0) };
  }
  function pts4(arr, h) { return arr.map((p) => f1(p[0]) + ',' + f1(p[1] - h)).join(' '); }
  function pg(points, fill, extra) { return '<polygon points="' + points + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function slab(gx, gy, r, h, cols, dim) {
    const q = quad(gx, gy, r, h), c = ip(gx, gy);
    const rx = f1(r * 2 * 0.866 * S * 0.62), ry = f1(r * 2 * 0.5 * S * 0.62);
    let s = '<g' + (dim ? ' opacity=".6"' : '') + '>';
    s += '<ellipse cx="' + f1(c[0] + 6) + '" cy="' + f1(c[1] + 4) + '" rx="' + rx + '" ry="' + ry
      + '" fill="var(--shd)" style="opacity:var(--shd-o)" filter="url(#blur)"/>';
    s += pg(q.left, cols[1]) + pg(q.left, '#000', ' opacity=".08"') + pg(q.left, 'url(#ao)');
    s += pg(q.right, cols[2]) + pg(q.right, '#000', ' opacity=".22"') + pg(q.right, 'url(#ao)');
    s += pg(q.top, cols[0]) + pg(q.top, 'url(#sheen)');
    s += pg(quad(gx, gy, r * 0.8, h).top, '#fff', ' opacity=".07"')
      + pg(quad(gx, gy, r * 0.8, h).top, 'none', ' stroke="#000" stroke-opacity=".14" stroke-width=".8"');
    s += pg(q.top, 'none', ' stroke="var(--edge)" stroke-width="1" stroke-linejoin="round"');
    s += '</g>';
    return s;
  }

  function face(gx, gy, r, h) { return quad(gx, gy, r, h).top; }

  const pos = [];
  PODS.forEach((p, i) => {
    const a = ANG[i] * Math.PI / 180;
    const gx = RING * Math.cos(a), gy = RING * Math.sin(a);
    const h = 10 + Math.round(20 * (n(p.vol) / maxVol));
    const xy = ip(gx, gy);
    pos.push({ i: i, gx: gx, gy: gy, x: xy[0], y: xy[1], h: h, p: p, dep: gx + gy });
  });

  const CARD = [
    { l: 4,  t: 4,  w: 20, ax: 240, ay: 76 },
    { l: 74, t: 3,  w: 20, ax: 740, ay: 70 },
    { l: 77, t: 41, w: 20, ax: 770, ay: 298 },
    { l: 65, b: 1,  w: 20, ax: 650, ay: 524 },
    { l: 8,  b: 1,  w: 20, ax: 280, ay: 527 },
    { l: 2,  t: 40, w: 20, ax: 220, ay: 292 }
  ];

  cur = B.map;   // CY (2026-10-28, эзэн баталсан v2): Higgsfield дүрслэл (өдөр/шөнө) + амьд SVG давхарга + хоёр талд карт. Логик 1000×480.
  const SH = 558, IMH = 558;           // зураг 16:9 → 1000×558 (scene = зөвхөн зураг + амьд давхарга); тууз, картууд sbox-ийн доор (масштаблагдахгүй)
  const TX = 0, TK = 1;
  const LIVE = { prod: [380, 200], delv: [245, 345], conf: [430, 470], crea: [705, 205], chat: [830, 335], ordr: [690, 465] };
  const RINGP = [[300,255],[420,232],[600,222],[690,228],[770,290],[822,348],[780,412],[700,482],[560,497],[430,492],[320,422],[272,350]];
  const BRAIN = { base: [545, 300], dish: [545, 195] };
  const ROAD = 'M215,335 C180,330 160,300 158,268 C156,236 135,210 125,178';
  const STC = { idle: 'var(--st-idle-4)', flow: 'var(--st-flow-1)', wait: 'var(--st-wait-1)', block: 'var(--st-block-1)' };
  const stOf = (id) => { const o = pos.find((q) => q.p.id === id); return o ? o.p.st : 'idle'; };
  const cubeS = (sz) => '<polygon points="0,' + (-sz) + ' ' + f1(sz * .866) + ',' + (-sz * .5) + ' 0,0 ' + f1(-sz * .866) + ',' + (-sz * .5) + '" fill="var(--parcel)"/><polygon points="' + f1(-sz * .866) + ',' + (-sz * .5) + ' 0,0 0,' + sz + ' ' + f1(-sz * .866) + ',' + (sz * .5) + '" fill="var(--parcel2)"/><polygon points="0,0 ' + f1(sz * .866) + ',' + (-sz * .5) + ' ' + f1(sz * .866) + ',' + (sz * .5) + ' 0,' + sz + '" fill="var(--gold)"/>';
  const flowsN = Math.min(n(PU.orders), 10), delivN = Math.min(n(PU.delivered), 4);
  const planOn = EN && EN.plan && has(EN.plan.ads_on) ? !!EN.plan.ads_on : null;
  const brainL1 = 'ТАРХИ · ' + (testAction || 'ТЕСТ АЛГА');
  const brainL2 = planOn === null ? '' : (planOn ? 'зар асаалттай' : 'зар унтарсан') + (has(DR.pct) ? ' · хүргэлт ' + DR.pct + '%' : '');

  P('<div class="stage"><div class="sbox"><div class="scene scn">');
  P('<img class="scn-day" alt="" src="/board/img/scene-day.jpg" width="1000" height="' + IMH + '"><img class="scn-night" alt="" src="/board/img/scene-night.jpg" width="1000" height="' + IMH + '">');
  P('<svg class="live" viewBox="0 0 1000 ' + IMH + '" width="1000" height="' + IMH + '" aria-hidden="true">');
  P('<defs><filter id="soft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="8"/></filter>'
    + '<filter id="g2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2"/></filter>'
    + '<linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--beam)" stop-opacity="0"/><stop offset="1" stop-color="var(--beam)" stop-opacity=".55"/></linearGradient></defs>');
  P('<g transform="translate(' + TX + ',0) scale(' + TK + ')">');
  // тавцангийн төлөвийн гэрэл
  Object.keys(LIVE).forEach((id) => { const st = stOf(id), a = LIVE[id];
    P('<ellipse class="glow ' + st + '" cx="' + a[0] + '" cy="' + a[1] + '" rx="62" ry="26" fill="' + STC[st] + '" filter="url(#soft)"/>'); });
  // конвейер + илгээмж (24ц захиалга = хайрцаг)
  let rd = 'M' + RINGP[0].join(',');
  for (let i = 1; i <= RINGP.length; i++) { const p0 = RINGP[(i - 1) % RINGP.length], p1 = RINGP[i % RINGP.length], p2 = RINGP[(i + 1) % RINGP.length], pm = RINGP[(i - 2 + RINGP.length) % RINGP.length];
    rd += ' C' + f1(p0[0] + (p1[0] - pm[0]) / 6) + ',' + f1(p0[1] + (p1[1] - pm[1]) / 6) + ' ' + f1(p1[0] - (p2[0] - p0[0]) / 6) + ',' + f1(p1[1] - (p2[1] - p0[1]) / 6) + ' ' + p1[0] + ',' + p1[1]; }
  P('<path id="ringp" d="' + rd + '" fill="none" stroke="var(--beam)" stroke-width="2" stroke-opacity="' + (flowsN ? '.35' : '.12') + '" stroke-dasharray="4 10">' + (flowsN ? '<animate attributeName="stroke-dashoffset" from="0" to="-28" dur="1.6s" repeatCount="indefinite"/>' : '') + '</path>');
  for (let i = 0; i < flowsN; i++) P('<g class="anim"><animateMotion dur="18s" begin="' + f1(-(i * 18 / flowsN)) + 's" repeatCount="indefinite"><mpath href="#ringp"/></animateMotion><g transform="translate(0,-6)">' + cubeS(5.5) + '<ellipse cy="7" rx="5" ry="2" fill="#000" opacity=".25"/></g></g>');
  // тархи: долгион + радар + тавцан руу дохио
  P('<g transform="translate(' + BRAIN.base[0] + ',' + BRAIN.base[1] + ')"><ellipse class="ring" rx="70" ry="30" fill="none" stroke="var(--beam)" stroke-width="1.4"/><ellipse class="ring b" rx="70" ry="30" fill="none" stroke="var(--beam)" stroke-width="1.4"/></g>');
  P('<g transform="translate(' + BRAIN.dish[0] + ',' + BRAIN.dish[1] + ') scale(1,.5)"><path class="sweep" d="M0,0 L0,-120 A120,120 0 0,1 85,-85 Z" fill="url(#sw)"/><circle r="120" fill="none" stroke="var(--beam)" stroke-opacity=".22"/><circle r="75" fill="none" stroke="var(--beam)" stroke-opacity=".18"/></g>');
  Object.keys(LIVE).forEach((id, i) => { const a = LIVE[id];
    P('<path id="sig' + i + '" d="M' + BRAIN.base[0] + ',' + (BRAIN.base[1] - 40) + ' L' + a[0] + ',' + a[1] + '" fill="none" stroke="none"/>'
      + '<circle class="anim" r="2.6" fill="var(--beam)" filter="url(#g2)"><animateMotion dur="5s" begin="' + f1(i * .83) + 's" repeatCount="indefinite"><mpath href="#sig' + i + '"/></animateMotion><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.04;.22;.3" dur="5s" begin="' + f1(i * .83) + 's" repeatCount="indefinite"/></circle>'); });
  // хүргэлт: фургон → байшин (24ц хүргэлт бүр нэг аялал), очиход цонх асна
  P('<path id="roadp" d="' + ROAD + '" fill="none" stroke="none"/>');
  for (let i = 0; i < delivN; i++) { const b0 = f1(i * 8 / delivN);
    P('<g class="anim"><animateMotion dur="8s" begin="' + b0 + 's" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.5;1" calcMode="linear"><mpath href="#roadp"/></animateMotion><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.05;.45;.5;1" dur="8s" begin="' + b0 + 's" repeatCount="indefinite"/><g transform="translate(0,-5)">' + cubeS(5) + '</g></g>'); }
  if (delivN) P('<g class="win"><rect x="140" y="105" width="7" height="6" fill="#ffd27a" filter="url(#g2)"/><rect x="60" y="130" width="7" height="6" fill="#ffd27a" filter="url(#g2)"/><rect x="164" y="88" width="7" height="6" fill="#ffd27a" filter="url(#g2)"/></g>');
  if (stalled.length) P('<g transform="translate(300,275)"><circle r="9" fill="var(--st-block-1)"><animate attributeName="r" values="9;11;9" dur="1.1s" repeatCount="indefinite"/></circle><text y="3.5" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">' + stalled.length + '</text></g>');
  // тархины шийдвэр
  P('<rect x="' + (BRAIN.base[0] - 80) + '" y="' + (BRAIN.base[1] + 38) + '" width="160" height="' + (brainL2 ? 30 : 20) + '" rx="8" fill="var(--pc-bg)" stroke="var(--ln2)"/>'
    + '<text x="' + BRAIN.base[0] + '" y="' + (BRAIN.base[1] + 51) + '" text-anchor="middle" font-size="9.5" letter-spacing="2.2" font-weight="800" fill="var(--ink2)">' + esc(brainL1) + '</text>'
    + (brainL2 ? '<text x="' + BRAIN.base[0] + '" y="' + (BRAIN.base[1] + 62) + '" text-anchor="middle" font-size="7.2" fill="var(--mut)">' + esc(brainL2) + '</text>' : ''));
  // тавцан дээр дарах талбар + сонгосон цагираг
  Object.keys(LIVE).forEach((id) => { const a = LIVE[id];
    P('<ellipse class="hit" data-id="' + id + '" cx="' + a[0] + '" cy="' + (a[1] - 30) + '" rx="75" ry="60" fill="transparent"/>'
      + '<ellipse class="selr" data-id="' + id + '" cx="' + a[0] + '" cy="' + a[1] + '" rx="70" ry="28" fill="none" stroke="' + STC[stOf(id)] + '" stroke-width="2" opacity="0" stroke-dasharray="6 5"/>'); });
  P('</g></svg>');

  // картууд — зургийг халхлахгүй хоёр талд (зүүн: бараа · хүргэлт · баталгаа; баруун: креатив · чат · захиалга)
  const chip = (t, c) => '<span class="' + (c || '') + '">' + esc(t) + '</span>';
  const acOn = AC ? AC.ads.filter((a) => a.effective_status === 'ACTIVE').length : null;
  const acWait = AC ? AC.ads.filter((a) => a.pending).length : 0;
  const acRev = AC ? AC.ads.filter((a) => !a.pending && (a.effective_status === 'PENDING_REVIEW' || a.effective_status === 'IN_PROCESS')).length : 0;
  const CHIPS = {
    prod: chip(n(C.products) + ' амьд', 'on') + (lowStock.length ? chip(lowStock.length + ' нөөц бага', 'w') : chip('нөөц ✓')),
    crea: (acOn === null ? '' : chip(acOn + ' on', acOn ? 'on' : '')) + (acWait ? chip(acWait + ' 07:00', 'w') : '') + (acRev ? chip(acRev + ' review', 'w') : ''),
    chat: msgIn ? chip(msgIn + ' мессеж', 'on') + (has(PU.conv_24h) ? chip(n(PU.conv_24h) + ' яриа') : '') : chip('чимээгүй'),
    ordr: (n(C.needs_review) ? chip(n(C.needs_review) + ' шалгах', 'c') : '') + chip(ordNet + ' · 24ц', ordNet ? 'on' : '') + (ordCanc ? chip(ordCanc + ' цуцлагдсан', 'w') : ''),
    conf: (n(C.awaiting_confirm) ? chip(n(C.awaiting_confirm) + ' хүлээж', 'w') : '') + (toCall.length ? chip(toCall.length + ' залгах', 'c') : ''),
    delv: (stalled.length ? chip(stalled.length + ' гацсан', 'c') : '') + chip(has(DR.pct) ? 'бодит ' + DR.pct + '%' : 'хүргэсэн ' + n(PU.delivered))
  };
  const cardOf = (id) => { const o = pos.find((q) => q.p.id === id); if (!o) return ''; const p = o.p, cols = ST[p.st];
    let h = '<button type="button" class="pc" data-id="' + p.id + '" style="--st:' + cols[3] + '">'
      + '<div class="pct"><span class="pcd"></span>' + esc(p.t) + '</div><div class="pcv">' + esc(short(p.v)) + '<em>' + esc(p.u) + '</em></div>';
    p.rows.forEach((r) => { h += '<div class="pcr"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; });
    if (CHIPS[p.id]) h += '<div class="pcb">' + CHIPS[p.id] + '</div>';
    return h + '</button>'; };

  // EU (2026-11-04, эзэн): Зах зээлийн ханалт v2 — нүүрний 7 дахь карт + баруун цонх. Өгөгдөл d.sat = sat_board() (EU PASTE).
  const SATP = d.sat && Array.isArray(d.sat.products) ? d.sat.products : null;
  const SAT_ST = { new: ['Шинэ', 'шинэ', 0], growing: ['Өсөж байна', 'өсөж', 1], stable: ['Тогтвортой', 'тогтвор', 2], saturating: ['Ханаж байна', 'ханаж', 3], exhausted: ['Дууссан', 'дууссан', 4] };
  const SAT_CA = { reach: ['хүрээ нарийссан', 'w'], creative: ['бичлэг ядарсан', 'w'], audience: ['үзэгч ханасан', 'c'], economics: ['ашиггүй болсон', 'c'], data: ['өгөгдөл дутуу', ''], none: ['хэвийн', 'on'] };
  const SAT_FL = { budget: 'төсөв 50%+ өөрчлөгдсөн', price: 'үнэ өөрчлөгдсөн', restart: 'зогсоод дахин эхэлсэн', dr_guess: 'хүргэлтийн хувь таамаг' };
  const SAT_CONF = { high: 'итгэл өндөр', medium: 'итгэл дунд', low: 'итгэл бага' };
  const satName = (x) => String(x.name || x.slug || '').split(' · ')[0];
  const satSt = (x) => SAT_ST[x.stage] || SAT_ST.new;
  const satMult = (x) => '×' + (has(x.demand_mult) ? n(x.demand_mult).toFixed(2) : '1.00');
  const satHead = (x) => {
    if (x.stage === 'new' || x.cause === 'data') return ['—', 'өгөгдөл хүлээж буй'];
    if (has(x.margin_ratio) && n(x.margin_ratio) >= 1) return ['0', 'ашиггүй'];
    if (!has(x.headroom_weeks)) return ['∞', 'CPA өсөөгүй'];
    const h = n(x.headroom_weeks);
    return [h > 52 ? '52+' : '~' + Math.round(h), '7 хоног зай'];
  };
  const stSat = !SATP || !SATP.length ? 'idle' : SATP.some((x) => x.stage === 'exhausted') ? 'block'
    : SATP.some((x) => x.stage === 'saturating' || (has(x.demand_mult) && n(x.demand_mult) < 0.85)) ? 'wait' : 'flow';
  const satCard = () => {
    const cols = ST[stSat], main = SATP && SATP.length ? SATP[0] : null, hd = main ? satHead(main) : ['—', 'өгөгдөл алга'];
    let h = '<button type="button" class="pc" data-id="sat" style="--st:' + cols[3] + '">'
      + '<div class="pct"><span class="pcd"></span>ЗАХ ЗЭЭЛ · ХАНАЛТ</div><div class="pcv">' + esc(hd[0]) + '<em>' + esc(hd[1]) + '</em></div>';
    if (!SATP || !SATP.length) h += '<div class="pcr"><span>өдөр бүр 20:10</span><b>хүлээж буй</b></div>';
    else SATP.slice(0, 2).forEach((x) => { h += '<div class="pcr"><span>' + esc(satName(x)) + '</span><b>' + esc(satSt(x)[1] + ' ' + satMult(x)) + '</b></div>'; });
    const cz = {};
    (SATP || []).forEach((x) => { if (x.cause && x.cause !== 'none') cz[x.cause] = (cz[x.cause] || 0) + 1; });
    const cb = Object.keys(cz).map((k) => chip((SAT_CA[k] || [k, ''])[0], (SAT_CA[k] || ['', ''])[1])).join('');
    if (cb) h += '<div class="pcb">' + cb + '</div>';
    return h + '</button>';
  };
  // үйл явдлын тууз — байгаа цагийн тэмдгүүдээс (SQL нэмэлтгүй)
  const tkAt = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { timeZone: 'Asia/Ulaanbaatar', hour: '2-digit', minute: '2-digit' }) : '');
  const TKS = [];
  if (PU.last_order) TKS.push([tkAt(PU.last_order), 'сүүлийн захиалга · ' + n(PU.orders) + ' / 24 цаг']);
  if (PU.last_inbound) TKS.push([tkAt(PU.last_inbound), 'чат мессеж · ' + n(PU.msg_in) + ' (24ц)']);
  if (PU.last_spend) TKS.push([tkAt(PU.last_spend), 'зар ' + mnt(PU.spend_mnt) + ' (24ц)']);
  if (EN && EN.bank && EN.bank.last_sms_at) TKS.push([tkAt(EN.bank.last_sms_at), 'банкны SMS · бэлэн ' + (EN.cash && has(EN.cash.now) ? mnt(EN.cash.now) : '—')]);
  if (has(DR.pct)) TKS.push(['', 'бодит хүргэлт ' + DR.pct + '% · нийт ' + n(DR.delivered)]);
  if (EN && EN.plan && EN.plan.verdict) TKS.push(['', String(EN.plan.verdict).replace(/^[^\wА-Яа-яӨөҮү]+/, '').slice(0, 90)]);
  const tkHtml = TKS.map((t) => '<span>' + (t[0] ? '<i>' + esc(t[0]) + '</i>' : '') + esc(t[1]) + '</span>').join('');
  P('</div></div>');
  P('<div class="ticker"><b>СҮҮЛИЙН ҮЙЛ ЯВДАЛ</b><div class="tkw"><div class="tk">' + tkHtml + tkHtml + '</div></div></div>');
  P('<div class="pcards">' + ['prod', 'crea', 'chat', 'ordr', 'conf', 'delv'].map(cardOf).join('') + satCard() + '</div>');

  P('<div class="legend">');
  [['idle', STN.idle], ['flow', STN.flow], ['wait', STN.wait], ['block', STN.block]].forEach((L2) => {
    P('<span class="lg"><span class="sw" style="background:' + ST[L2[0]][0] + '"></span>' + esc(L2[1]) + '</span>');
  });
  P('<span class="lg"><span class="sw" style="background:var(--parcel)"></span>илгээмж = 1 захиалга (24ц) · радар = тархи · байрны гэрэл = хүргэгдлээ</span>');
  P('</div></div>');

  P('<div class="stack">');
  pos.forEach((o) => {
    const p = o.p, cols = ST[p.st];
    P('<button type="button" class="sp2" data-open="' + p.id + '">');
    P('<span class="d" style="background:' + cols[0] + '"></span><div class="tt">');
    P('<div class="n1">' + esc(p.t) + '</div><div class="n2">' + esc(p.u) + ' · '
      + esc(p.rows[0][0]) + ' ' + esc(p.rows[0][1]) + '</div></div>');
    P('<div class="vv">' + esc(short(p.v)) + '</div>');
    P('</button>');
  });
  { const m0 = SATP && SATP.length ? SATP[0] : null, hd0 = m0 ? satHead(m0) : ['—', ''];
    P('<button type="button" class="sp2" data-open="sat"><span class="d" style="background:' + ST[stSat][0] + '"></span><div class="tt"><div class="n1">Зах зээл · Ханалт</div><div class="n2">'
      + esc(m0 ? satName(m0) + ' · ' + satSt(m0)[1] + ' ' + satMult(m0) : 'өгөгдөл алга') + '</div></div><div class="vv">' + esc(hd0[0]) + '</div></button>'); }
  P('</div>');

  const ACTS = [
    ['📦', 'Бараа бүртгэх', 'тестлэх бараа', '/form/product'],
    ['🎬', 'Креатив бүртгэх', 'зарын ӨМӨНӨ', '/form/creative'],
    ['💸', 'Зарын зардал', 'өдөр бүр', '/form/spend'],
    ['🚚', 'Хүргэлтийн статус', 'утсаар', '/form/delivery'],
    ['📝', 'Гар захиалга', 'утсаар ирсэн', '/board/?view=new'],
    ['⚙️', 'Зардлын тохиргоо', 'хүргэлт, сав', '/form/costs']
  ];
  cur = B.work;
  P('<h2>Үйлдэл</h2><div class="rail r3">');
  ACTS.forEach((a) => {
    P('<a class="act"' + (a[3].indexOf('/board/') === 0 ? '' : ' target="_blank" rel="noopener"') + ' href="' + (a[3].indexOf('/board/') === 0 ? '' : BASE) + a[3] + '">');
    P('<div class="ic">' + a[0] + '</div><div class="nm">' + esc(a[1]) + '</div>');
    P('<div class="sb">' + esc(a[2]) + '</div></a>');
  });
  P('</div>');

  // Судалгаа: Монголын зар/reel нэг маягтад, гадаадын бараа тусдаа маягтад —
  // гадаадынх Монголын hook-ийн статистикийг бохирдуулахгүй. Ad Library-г MN-ээр
  // нээх холбоос нь зар хайх газраа шууд очих товч.
  const RES = [
    ['📊', 'Судалгааны самбар', 'категори · hook · зохиомж', '/board/?view=research' + (themeQ ? '&theme=' + themeQ : '')],
    ['🎞', 'Reel / зар бүртгэх', 'Монголд явж буй', BASE + '/form/reel'],
    ['🌍', 'Гадаад viral', 'Монголд хараахан байхгүй', BASE + '/form/global']
  ];
  P('<h2>Судалгаа</h2><div class="rail r3">');
  RES.forEach((a) => {
    P('<a class="act"' + (a[3].indexOf('/board/') === 0 ? '' : ' target="_blank" rel="noopener"') + ' href="' + a[3] + '">');
    P('<div class="ic">' + a[0] + '</div><div class="nm">' + esc(a[1]) + '</div>');
    P('<div class="sb">' + esc(a[2]) + '</div></a>');
  });
  P('</div>');

  cur = B.today;
  P('<h2>Өнөөдөр юу хийх вэ</h2>');
  if (!NEXT.length) {
    P('<div class="em">Хийх яаралтай зүйл алга.</div>');
  } else {
    P('<div class="todo">');
    NEXT.forEach((t) => {
      const act = t.action && t.action !== 'board' ? t.action : null;
      P('<div class="td"><span class="pri p' + n(t.p) + '"></span><div class="tx">' + esc(t.text) + '</div>');
      if (t.href && t.label) P('<a class="go" href="' + esc(t.href + (themeQ ? '&theme=' + themeQ : '')) + '">' + esc(t.label) + '</a>');
      else if (act && t.label) P('<a class="go" target="_blank" rel="noopener" href="' + BASE + '/form/' + esc(act) + '">' + esc(t.label) + '</a>');
      P('</div>');
    });
    P('</div>');
  }

  cur = B.work;
  if (duties.length) {
    const DS = { ok: ['ok', '✓ хийгдсэн'], warn: ['warn', '⚠ анхаар'],
                 crit: ['crit', '■ ЗААВАЛ'], auto: ['auto', '⚙ автомат'] };
    P('<h2>Гараар хийх ажил</h2><div class="sc"><table class="dut">');
    P('<tr><th>Ажил</th><th>Хэзээ</th><th>Одоо</th><th>Төлөв</th><th></th></tr>');
    duties.forEach((x) => {
      const st = DS[x.status] || DS.ok;
      P('<tr class="r-' + esc(x.status) + '"><td><b>' + esc(x.label) + '</b>');
      if (x.hint && (x.status === 'crit' || x.status === 'warn')) P('<div class="dh">' + esc(x.hint) + '</div>');
      P('</td><td class="wh">' + esc(x.when) + '</td>');
      P('<td class="nm">' + esc(x.value) + '</td>');
      P('<td><span class="ds ' + st[0] + '">' + st[1] + '</span></td>');
      P('<td>' + (x.action ? '<a class="go" target="_blank" rel="noopener" href="' + BASE + '/form/'
        + esc(x.action) + '">' + esc(x.btn || 'Нээх') + '</a>' : '') + '</td></tr>');
    });
    P('</table></div>');
  }

  cur = B.rep;   // Эцсийн тайлан — Мөнгө бүсэд (өмнө баруун талын хажуугийн багана)
  P('<div class="mgrid"><div class="side repcard">');
  const REP = d.rep_m && d.rep_m.orders ? d.rep_m : null;
  P('<div class="sh"><b>Эцсийн тайлан</b></div>');
  if (REP) {
    P('<div class="repf"><span class="seg" id="repSeg"><button type="button" class="pt on" data-m="m">Энэ сар</button><button type="button" class="pt" data-m="a">Нийт</button></span>'
      + '<input type="date" id="repDate" min="2026-01-01" aria-label="Өдөр сонгох"></div>');
    P('<div id="repBody"></div>');
    P('<script type="application/json" id="repData">' + JSON.stringify(REP).replace(/</g, '\\u003c') + '</script>');
    P(REP_JS);
  } else {
  const Pl = R.placed || {}, Dl = R.delivered || {}, Ec = R.economics || {};
  P('<div class="row hd2"><span>Өчигдөр · ' + esc(R.date || '') + '</span></div>');
  [['Өгөгдсөн захиалга', n(Pl.total)],
   ['чат / вэб', n(Pl.chat) + ' / ' + n(Pl.web)],
   ['давтан', n(Pl.repeat)],
   ['Өгөгдсөн орлого', mnt(Pl.revenue_mnt)],
   ['Хүргэгдсэн', n(Dl.total)],
   ['хүргэсэн орлого', mnt(Dl.revenue_mnt)],
   ['барааны өртөг', mnt(Dl.cogs_mnt)],
   ['хүргэлтийн зардал', mnt(Dl.delivery_mnt)],
   ['Цуцлагдсан', n(R.cancelled)],
   ['Буцаалт', mnt(R.refund_mnt)]
  ].forEach((r) => P('<div class="row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'));
  P('<div class="row hd2"><span>Жинхэнэ ашиг</span></div>');
  P('<div class="row"><span>хувь нэмэр</span><b>' + mnt(Dl.contribution_mnt) + '</b></div>');
  P('<div class="row"><span>зарын зардал</span><b>' + mnt(Ec.ad_spend_mnt) + '</b></div>');
  P('<div class="row"><span>Цэвэр</span><b class="' + (n(Ec.net_mnt) > 0 ? 'good' : (n(Ec.net_mnt) < 0 ? 'crit' : '')) + '">' + mnt(Ec.net_mnt) + '</b></div>');
  P('<div class="row"><span>системийн зардал</span><b>' + mnt(R.system_cost_mnt) + '</b></div>');
  }
  P('</div>');
  const wns = Array.isArray(E30.warnings) ? E30.warnings : [];
  P('<div class="k notes"><div class="kl">Тэмдэглэл</div>');
  if (wns.length) P('<div class="note">⚠️ ' + wns.map(esc).join('<br>⚠️ ') + '</div>');
  P('<div class="note">Сүүлийн мессеж '
    + esc(ago(PU.last_inbound)) + ' · захиалга ' + esc(ago(PU.last_order)) + ' өмнө.</div>');
  P('<div class="note">Орлого = мөнгө нь орж ирсэн захиалга. Хүргэгдсэн ч төлбөр бүртгэгдээгүй захиалга орлогод ороогүй — хүргэлтийн тооцоо ирмэгц «Төлсөн» болгоно.</div>');
  P('</div></div>');

  cur = B.tests;
  const tone = (a) => (a === 'ЗОГСОО' ? 'stop' : a === 'ӨРГӨТГӨ' ? 'go' : a === 'ХЭМЖИЛТ ЗАС' ? 'fix' : 'wait');
  const ico = (a) => (a === 'ЗОГСОО' ? '■' : a === 'ӨРГӨТГӨ' ? '▲' : a === 'ХЭМЖИЛТ ЗАС' ? '⚠' : '●');
  if (tests.length) {
    P('<h2>Шийдвэр</h2>');
    tests.forEach((t) => {
      const tn = tone(t.ACTION);
      const pc = has(t.spend_pct_of_cap) ? Math.min(100, n(t.spend_pct_of_cap)) : 0;
      const k90 = n(t.cap_mnt) ? Math.min(100, 100 * n(t.kill_90_mnt) / n(t.cap_mnt)) : 0;
      const k95 = n(t.cap_mnt) ? Math.min(100, 100 * n(t.kill_95_mnt) / n(t.cap_mnt)) : 0;
      P('<div class="t ' + tn + '"><div class="th"><div class="tn">' + esc(t.product || '—') + '</div>');
      P('<span class="b ' + tn + '">' + ico(t.ACTION) + ' ' + esc(t.ACTION) + '</span></div>');
      if (t.hypothesis) P('<div class="hy">«' + esc(t.hypothesis) + '»</div>');
      P('<div class="rs">' + esc(t.reason || '') + '</div>');
      P('<div class="track"><i style="width:' + pc + '%"></i><u style="left:' + k90 + '%"></u><u style="left:' + k95 + '%"></u></div>');
      P('<div class="tl"><span>' + mnt(t.spend_mnt) + '</span><span>зогсоох ' + mnt(t.kill_90_mnt) + ' · ' + mnt(t.kill_95_mnt) + '</span><span>таг ' + mnt(t.cap_mnt) + '</span></div>');
      P('<div class="mini">');
      [[n(t.days), 'хоног'], [n(t.conversations), 'яриа'], [n(t.placed), 'захиалга'],
       [n(t.delivered), 'хүргэсэн'], [mnt(t.cpa_delivered_mnt), 'CPA'],
       [mnt(t.breakeven_cpa_mnt), 'босго'], [mnt(t.net_mnt), 'цэвэр']]
        .forEach((m) => P('<div><b>' + esc(m[0]) + '</b>' + esc(m[1]) + '</div>'));
      P('</div></div>');
    });
  }

  cur = B.crea;
  if (creatives.length) {
    P('<div class="sc"><table><tr>');
    ['Креатив', 'Бараа', 'Зар ₮', 'Захиалга', 'Хүргэсэн', 'Захиалгын өртөг', 'Цэвэр (одоо)', 'Хүлээгдэх цэвэр', 'Дүгнэлт'].forEach((h) => P('<th>' + h + '</th>'));
    P('</tr>');
    creatives.forEach((c) => P('<tr><td>' + esc(c.creative_id) + '</td><td>' + esc(c.product || '—') + '</td><td class="nm">' + mnt(c.spend_mnt)
      + '</td><td class="nm">' + n(c.placed) + '</td><td class="nm">' + n(c.delivered) + '</td><td class="nm">' + mnt(c.cpa_mnt)
      + '</td><td class="nm">' + (has(c.net_mnt) ? MSG(c.net_mnt) : '—') + '</td><td class="nm">' + (has(c.expected_net_mnt) ? MSG(c.expected_net_mnt) : '—') + '</td><td>' + esc(c.verdict || '') + '</td></tr>'));
    P('<div class="foot">Зар ₮ = 30 хоногийн зардал. Цэвэр (одоо) = хүргэгдсэн захиалгын ашиг − зар − хүргэлт. Хүлээгдэх цэвэр = нээлттэй захиалгыг бодит хүргэгдэх хувиар тооцсон.</div>');
    P('</table></div>');
  }
  cur = B.prod;
  if (products.length) {
    P('<div class="sc"><table><tr>');
    ['Нэр', 'Үнэ', 'Нөөц', 'Категори'].forEach((h) => P('<th>' + h + '</th>'));
    P('</tr>');
    products.forEach((p) => P('<tr><td>' + esc(p.name) + '</td><td class="nm">' + mnt(p.price_mnt) + '</td><td>'
      + (p.in_stock ? 'байна' : 'ДУУССАН') + '</td><td>' + esc(p.category || '—') + '</td></tr>'));
    P('</table></div>');
  }

  // ── Нүүр v4 «Нэг дэлгэц» (2026-10-22, эзний баталсан mockup): зүүн «Өнөөдөр» · төв 3D зураглал (станц = товч) ·
  //    баруун дэлгэрэнгүй цонх (станц бүрт) · доод мөнгөний мөр · доошоо хураангуй хэсгүүд. Мэдээлэл нэгийг ч хасаагүй.
  cur = H;
  const fl = (href, label, ext) => '<a class="go4' + (ext ? '' : ' p') + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + ' href="' + href.replace(/&/g, '&amp;') + '">' + esc(label) + '</a>';
  const ordersQ = (extra) => '/board/?view=orders' + (extra || '') + tq0;
  const cntBad = CNT.filter((c) => c[1] > 0).length;

  // NY (2026-12-09, эзний баталсан mockup): «Таны оролцоо хэрэгтэй» — needs.js, owner_needs(). Хоосон бол юу ч зурахгүй.
  if (window.ssNeedsHTML) P(window.ssNeedsHTML(d.needs, themeQ));
  P('<div class="st4" id="st4">');
  // Зүүн: Өнөөдөр
  P('<aside class="rail4" aria-label="Өнөөдөр"><div class="ph"><b>Өнөөдөр</b><span class="n">' + (cntBad ? cntBad + ' анхаарах' : 'бүгд хэвийн') + '</span></div><ol class="todo4">');
  CNT.forEach((c) => {
    const cls = c[1] > 0 ? c[2] : '';
    P('<li><span class="cnt ' + cls + '">' + c[1] + '</span><span class="tt4">' + esc(c[0]) + '</span>' + (c[1] > 0 ? '<a class="go4" href="' + c[3].replace(/&/g, '&amp;') + '">Нээх</a>' : '<span></span>') + '</li>');
  });
  if (acOn !== null) P('<li><span class="cnt ' + (acOn ? 'ok' : '') + '">' + acOn + '</span><span class="tt4">Зар асаалттай<small>' + (acWait ? acWait + ' товлосон · ' : '') + 'зардал 24ц ' + mnt(PU.spend_mnt) + '</small></span><button type="button" class="go4" data-open="crea">Удирдах</button></li>');
  (BS || []).forEach((b) => {
    const ic = BSI[b.state] || ['·', '', ''];
    P('<li><span class="cnt ' + ic[1] + '">' + ic[0] + '</span><span class="tt4">Төсөв: ' + esc(b.title) + '<small>' + esc(b.why || '') + '</small></span><button type="button" class="go4" data-open="crea">Нээх</button></li>');
  });
  P('</ol>');
  P('<div class="ph sub"><b>Хийх ажил</b><span class="n">' + NEXT.length + '</span></div>');
  if (!NEXT.length) P('<div class="em4">Хийх яаралтай зүйл алга.</div>');
  else {
    P('<ol class="todo4 nx">');
    NEXT.forEach((t) => {
      const act = t.action && t.action !== 'board' ? t.action : null;
      P('<li><span class="pri p' + n(t.p) + '"></span><span class="tt4">' + esc(t.text) + '</span>' + (t.href && t.label ? fl(t.href + (themeQ ? '&theme=' + themeQ : ''), t.label) : act && t.label ? fl(BASE + '/form/' + esc(act), t.label, true) : '<span></span>') + '</li>');
    });
    P('</ol>');
  }
  P('<div class="foot">Дээд мөр = хамгийн яаралтай. Тоон дээр дарвал тухайн захиалгууд. Жагсаалт 2 минут тутам өөрөө шинэчлэгдэнэ.</div></aside>');

  // Төв: 3D зураглал
  P('<main class="map4"><span class="hint4">станц дээр дарвал баруун талд дэлгэрэнгүй</span><button class="reopen" type="button" id="reopen">Дэлгэрэнгүй ›</button>');
  H.push(...B.map);
  P('</main>');

  // Баруун: дэлгэрэнгүй цонх — станц бүрт нэг pane
  const PT = { prod: ['Бараа · Шүүр', n(C.products) + ' идэвхтэй бараа'], crea: ['Креатив · Зар', 'зар удирдах · үзүүлэлт'], chat: ['Чат · Сэтгэгдэл', msgIn + ' мессеж 24ц'],
    ordr: ['Захиалга', ordReal + ' бодит · ' + n(C.orders) + ' нийт бүртгэл'], conf: ['Баталгаажуулалт', n(C.awaiting_confirm) + ' хүлээгдэж буй'], delv: ['Хүргэлт', (stalled.length ? stalled.length + ' гацсан' : 'хэвийн')], sat: ['Зах зээл · Ханалт', SATP && SATP.length ? SATP.length + ' бараа · өдөр бүр 20:10' : 'өгөгдөл алга'], brain: ['Тархи', 'тест · шийдвэр · тайлан'] };
  const kv4 = (l, v, c) => '<div><span class="l">' + esc(l) + '</span><div class="v ' + (c || '') + '">' + esc(v) + '</div></div>';
  P('<aside class="drw4" id="drw" aria-label="Дэлгэрэнгүй"><div class="ph"><b id="dtitle">' + esc(PT.crea[0]) + '</b><span class="n" id="dsub">' + esc(PT.crea[1]) + '</span><button class="x" type="button" title="Хаах">×</button></div>');
  P('<script type="application/json" id="paneTitles">' + JSON.stringify(PT).replace(/</g, '\\u003c') + '</script>');
  // crea
  P('<section class="pane4" data-pane="crea">');
  H.push(...B.adsctl); H.push(...B.ads);
  P('<div class="acts4">' + fl(BASE + '/form/creative', 'Креатив бүртгэх', true) + fl(BASE + '/form/spend', 'Зарын зардал', true) + '</div>');
  if (creatives.length) { P('<h3 class="h4">Креатив · 30 хоног</h3>'); H.push(...B.crea); }
  P('</section>');
  // prod
  P('<section class="pane4" data-pane="prod"><div class="k4">' + kv4('идэвхтэй бараа', n(C.products)) + kv4('нөөц бага', lowStock.length, lowStock.length ? 'c' : 'g') + '</div>');
  if (lowStock.length) P('<div class="note4">Нөөц бага: ' + lowStock.map((x) => esc(x.name || x.slug || x.product || JSON.stringify(x))).join(' · ') + '</div>');
  P('<div class="acts4">' + fl(BASE + '/form/product', 'Бараа бүртгэх', true) + fl('/board/?view=ops' + tq0, 'Нөөц · PO хуудас') + '</div>');
  H.push(...B.prod);
  P('</section>');
  // chat
  P('<section class="pane4" data-pane="chat"><div class="k4">' + kv4('мессеж 24ц', msgIn) + kv4('яриа 24ц', has(PU.conv_24h) ? n(PU.conv_24h) : '—') + kv4(has(PU.msg_bot) ? 'бот · оператор' : 'бот хариу', botOp) + kv4('яриа 30 хоног', conv30) + kv4('операторын дараалал', n(C.operator_queue), n(C.operator_queue) ? 'c' : '') + '</div>');
  P('<div class="note4">Сүүлийн мессеж ' + esc(ago(PU.last_inbound)) + ' өмнө. Чат SendPulse → Supabase bot-ingest-ээр ирдэг; «хүнтэй ярих» гэвэл Telegram-д ирнэ.</div></section>');
  // ordr
  P('<section class="pane4" data-pane="ordr"><div class="k4">' + kv4('бодит захиалга 24ц', ordNet) + kv4('цуцлагдсан 24ц', ordCanc === null ? '—' : ordCanc, ordCanc ? 'w' : '') + kv4('шалгах', n(C.needs_review), n(C.needs_review) ? 'c' : '') + kv4('нийт бодит', ordReal) + kv4('цуцлагдсан нийт', has(C.orders_cancelled) ? n(C.orders_cancelled) : '—') + kv4('сүүлийн захиалга', ago(PU.last_order) + ' өмнө') + '</div>');
  P('<div class="acts4">' + fl(ordersQ(''), 'Захиалга хуудас') + fl(ordersQ('&tab=dsp'), 'Түгээлт · Nexpress') + fl('/board/?view=new', 'Гар захиалга') + '</div></section>');
  // conf
  P('<section class="pane4" data-pane="conf"><div class="k4">' + kv4('хүлээгдэж буй', n(C.awaiting_confirm), n(C.awaiting_confirm) ? 'w' : '') + kv4('утсаар залгах', toCall.length, toCall.length ? 'c' : '') + kv4('баталгаажсан %', has(CF.confirm_pct) ? CF.confirm_pct + '%' : '—') + kv4('хаяг дутуу', n(has(CF.leads_noaddr) ? CF.leads_noaddr : CF.to_call)) + '</div>');
  if (CF.verdict || CF.mode) P('<div class="note4">' + esc(CF.verdict || '') + (CF.mode ? '<br><span class="mut">' + esc(CF.mode) + '</span>' : '') + '</div>');
  if (toCall.length) P('<div class="note4">Залгах: ' + toCall.slice(0, 8).map((x) => esc(x.phone || x.customer || x.order_id || '')).filter(Boolean).join(' · ') + (toCall.length > 8 ? ' …' : '') + '</div>');
  P('<div class="acts4">' + fl(ordersQ('&stage=order'), 'Батлах захиалгууд') + fl(BASE + '/form/confirm', 'Утсаар баталгаажуулах', true) + '</div></section>');
  // delv
  P('<section class="pane4" data-pane="delv"><div class="k4">' + kv4('хүргэсэн 24ц', n(PU.delivered)) + kv4('гацсан 5+ хоног', stalled.length, stalled.length ? 'c' : 'g') + kv4('бодит хүргэлт', has(DR.pct) ? DR.pct + '%' : '—') + kv4('30 хоног', n(E30.delivered) + ' / ' + n(E30.placed)) + '</div>');
  if (WG.length) P('<div class="note4">Бараа хүлээж буй: ' + WG.map((x) => esc(String(x.product || '').split(' · ')[0]) + ' ' + n(x.orders) + ' захиалга (PO' + esc(x.po_id) + ', ирэх ' + esc(String(x.eta || '').slice(5).replace('-', '/')) + (n(x.late_days) > 0 ? ' · <b>' + n(x.late_days) + ' хоног хоцорсон</b>' : '') + ')').join(' · ') + ' — эдгээр нь «гацсан»-д тоологдохгүй.</div>');
  P('<div class="acts4">' + fl(ordersQ('&tab=dsp'), 'Маргаашийн түгээлт · Excel') + fl(ordersQ('&stage=confirmed'), 'Гацсан хүргэлт') + fl(BASE + '/form/delivery', 'Статус оруулах', true) + '</div></section>');
  // sat (EU): бараа бүрийн ханалт — үе шат, шалтгаан, зай, PO үржүүлэгч, өмнөх ↔ одоогийн цонх
  P('<section class="pane4" data-pane="sat">');
  // GQ (11-11): 7 хоногийн таамаг (график + бичлэг солих цэг) — эзэн «Зах зээл · Ханалт цонхонд оруул, хянахад амар»
  if (typeof ssOutlook === 'function') P(ssOutlook(d.outlook, 'full', themeQ));
  if (!SATP || !SATP.length) P('<div class="note4">Ханалтын өгөгдөл алга. EU PASTE суусны дараа өдөр бүр 20:10-д шинэчлэгдэнэ.</div>');
  else {
    const pc = (v) => (has(v) ? Math.round(n(v) * 100) + '%' : '—');
    const num = (v, dg) => (has(v) ? n(v).toLocaleString('en-US', { maximumFractionDigits: dg || 0 }) : '—');
    const ddm = (s) => String(s || '').slice(5).replace('-', '/');
    const todayUB = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
    SATP.forEach((x) => {
      const s = satSt(x), hd = satHead(x), c = x.cur || {}, p0 = x.prev || {}, ca = SAT_CA[x.cause] || ['—', ''];
      const mc = has(x.demand_mult) && n(x.demand_mult) < 0.9 ? 'w' : '';
      P('<div class="sat4"><div class="sath"><b>' + esc(satName(x)) + '</b><span class="satp s' + s[2] + '">' + esc(s[0]) + '</span></div>');
      P('<div class="satbar">' + [0, 1, 2, 3, 4].map((i) => '<i class="' + (i <= s[2] ? 'on s' + s[2] : '') + '"></i>').join('') + '</div>');
      P('<div class="satbl"><span>шинэ</span><span>өсөж</span><span>тогтвор</span><span>ханаж</span><span>дууссан</span></div>');
      P('<div class="k4">' + kv4(hd[1], hd[0], hd[0] === '0' ? 'c' : '') + kv4('PO эрэлт / 7 хоног', satMult(x), mc)
        + kv4('хүрсэн хүн', has(x.reach_total) ? num(x.reach_total) + (has(x.penetration) ? ' · ' + (n(x.penetration) * 100).toFixed(1) + '%' : '') : '—')
        + kv4('бодит CPA / ашиг', has(x.cpa_real) ? mnt(x.cpa_real) + (has(x.margin_ratio) ? ' · ' + Math.round(n(x.margin_ratio) * 100) + '%' : '') : '—', has(x.margin_ratio) && n(x.margin_ratio) >= 0.6 ? 'c' : '') + '</div>');
      P('<div class="satr"><span>Шалтгаан</span><b class="' + ca[1] + '">' + esc(ca[0]) + '</b><em>' + esc(SAT_CONF[x.confidence] || '') + '</em></div>');
      if (Array.isArray(x.drivers) && x.drivers.length) P('<ol class="satd">' + x.drivers.slice(0, 3).map((t) => '<li>' + esc(t) + '</li>').join('') + '</ol>');
      if (x.prev) {
        const rw = (l, a, b, good, f) => { const up = has(a) && has(b) && n(b) !== n(a) ? (n(b) > n(a)) : null, cls = up === null || good === null ? '' : (up === good ? 'g' : 'c');
          return '<tr><td>' + esc(l) + '</td><td class="r">' + esc(f(a)) + '</td><td class="r ' + cls + '">' + esc(f(b)) + (up === null ? '' : up ? ' ↑' : ' ↓') + '</td></tr>'; };
        const f2 = (v) => num(v, 2), fct = (v) => (has(v) ? n(v).toFixed(2) + '%' : '—');
        P('<div class="sc satt"><table><thead><tr><th>Цонх</th><th class="r">' + esc(ddm(p0.d0) + '–' + ddm(p0.d1)) + '</th><th class="r">' + esc(ddm(c.d0) + '–' + ddm(c.d1)) + '</th></tr></thead><tbody>'
          + rw('Шинэ хүнд хүрэх', p0.new_share, c.new_share, true, pc)
          + rw('1000 шинэ хүнд захиалга', p0.opr, c.opr, true, f2)
          + rw('Захиалга', p0.orders, c.orders, true, num)
          + rw('CPA (зар)', p0.cpa, c.cpa, false, mnt)
          + rw('CTR', p0.ctr, c.ctr, true, fct)
          + rw('Өдрийн зардал', p0.spend_day, c.spend_day, null, mnt)
          + '</tbody></table></div>');
      }
      const act = { economics: 'Бодит CPA ашгаас давсан — төсөв бууруулж, бичлэг ба үнийг шалга.',
        audience: 'Шинэ үзэгч ч хариу өгөхөө больж байна — жинхэнэ ханалт. Шинэ хувилбар эсвэл шинэ сегмент; PO-г бага захиал.',
        creative: 'Бичлэг ' + (x.worst_creative || '') + ' ядарсан — шинэ бичлэг нэм.',
        reach: 'Зах зээл биш, Meta-гийн хүрээ нарийссан — төсөв нэмэхээс өмнө шинэ бичлэг эсвэл шинэ бүс.',
        data: 'Харьцуулах өгөгдөл дутуу — 6+ идэвхтэй зарын өдөр хүлээнэ.', none: 'Хэвийн — үргэлжлүүл.' }[x.cause] || '';
      if (act) P('<div class="satdo"><b>Хийх:</b> ' + esc(act) + '</div>');
      const fl2 = (Array.isArray(x.flags) ? x.flags : []).map((f) => SAT_FL[f] || f);
      if (has(c.d1) && c.d1 < todayUB && (new Date(todayUB) - new Date(c.d1)) / 864e5 > 2) fl2.unshift('зар ' + ddm(c.d1) + '-нээс хойш зогссон');
      if (fl2.length) P('<div class="note4 satf">⚑ ' + esc(fl2.join(' · ')) + '</div>');
      P('</div>');
    });
    const m0 = SATP[0];
    P('<div class="note4">Шинэчилсэн ' + esc(String(m0.computed_at || '').replace('T', ' ').slice(5, 16)) + ' · reach ' + esc(ddm(m0.reach_as_of)) + ' (Да/Пү 19:47). '
      + 'Зай = CPA одоогийн хурдаар өсвөл бодит CPA нэг захиалгын ашигт хүрэх хүртэлх долоо хоног. PO эрэлт = Нөөц · PO төлөвлөгчид орох долоо хоногийн үржүүлэгч.</div>');
  }
  P('<div class="acts4">' + fl('/board/?view=ops' + tq0, 'Нөөц · PO хуудас') + '</div></section>');
  // brain
  P('<section class="pane4" data-pane="brain">');
  H.push(...B.tests);
  H.push(...B.rep);
  P('</section>');
  P('</aside></div>');

  // Доод: гаралтын мөр (FW) + мөнгөний мөр
  H.push(...B.output);
  H.push(...B.moneybar);

  // Доошоо: хураангуй хэсгүүд (бүгд хэвээр)
  P('<div class="more4"><h2 class="mh">Дэлгэрэнгүй — хэрэгтэй үедээ нээнэ</h2><div class="acc4">');
  const acc = (id, title, sub, buf) => { if (!buf.length) return; P('<details class="ac" data-keep="ac-' + id + '"><summary><b>' + esc(title) + '</b><span class="n">' + esc(sub) + '</span></summary><div class="acb">'); H.push(...buf); P('</div></details>'); };
  acc('money', 'Мөнгө', 'орлого · зардал · хөдөлгүүр · сангууд', B.money);
  acc('ops', 'Үйл ажиллагаа', 'хүргэлт · гинж · сизон · скан · маягт', B.ops);
  acc('work', 'Ажил · үйлдэл', 'маягтууд · судалгаа · гараар хийх ажил', B.work);
  P('</div></div>');

  // v4 харилцан үйлдэл: станц → цонх, хаах/нээх, 3D-г багтаах масштаб
  P('<script>(function(){'
    + 'var st=document.getElementById("st4"),drw=document.getElementById("drw");if(!st||!drw)return;var K="ss_home_pane",PT={};try{PT=JSON.parse(document.getElementById("paneTitles").textContent)}catch(e){}'
    + 'var box=st.querySelector(".sbox"),sc=st.querySelector(".scene");'
    + 'function fit(){if(!box||!sc)return;var pcs=st.querySelector(".pcards"),lg=st.querySelector(".map4 .legend"),tk=st.querySelector(".map4 .ticker"),w=box.clientWidth;if(pcs)pcs.classList.toggle("six",w>=940);var ch=(pcs?pcs.offsetHeight+10:0)+(lg?lg.offsetHeight+14:0)+(tk?tk.offsetHeight:0),h=Math.max(200,(box.parentElement.clientHeight||558)-ch-8),k=Math.min(1.3,Math.max(.45,Math.min(w/1000,h/558*1.12))),bh=Math.min(Math.round(558*k),h);sc.style.transform="scale("+k+")";box.style.height=bh+"px";sc.style.left=Math.max(0,Math.round((w-1000*k)/2))+"px";sc.style.top=Math.min(0,Math.round((bh-558*k)/2))+"px"}'
    + 'function open(id,save){st.classList.remove("closed");st.querySelectorAll(".pc").forEach(function(c){c.classList.toggle("sel",c.dataset.id===id)});'
    + 'drw.querySelectorAll(".pane4").forEach(function(p){p.classList.toggle("on",p.dataset.pane===id)});var t=PT[id]||["",""];document.getElementById("dtitle").textContent=t[0];document.getElementById("dsub").textContent=t[1];'
    + 'if(save){try{localStorage.setItem(K,id)}catch(e){}}drw.scrollTop=0;fit()}'
    + 'var cur="crea";try{cur=localStorage.getItem(K)||"crea"}catch(e){}if(cur==="closed"){st.classList.add("closed");drw.querySelectorAll(".pane4").forEach(function(p){p.classList.remove("on")})}else open(cur,false);'
    + 'st.addEventListener("click",function(e){var c=e.target.closest(".pc");if(c){open(c.dataset.id,true);return}var b=e.target.closest("[data-open]");if(b){open(b.dataset.open,true);return}'
    + 'if(e.target.closest(".drw4 .x")){st.classList.add("closed");try{localStorage.setItem(K,"closed")}catch(x){}fit();return}if(e.target.closest("#reopen")){open("crea",true)}});'
    + 'var svg=st.querySelector(".scene svg");if(svg){svg.addEventListener("click",function(e){var h=e.target.closest(".hit");if(h){open(h.dataset.id,true);return}var r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(Math.abs(x-.5)<.08&&Math.abs(y-.5)<.2)open("brain",true)});var fo=function(id){st.querySelectorAll(".pc").forEach(function(c){c.classList.toggle("hov",c.dataset.id===id)});svg.querySelectorAll(".selr").forEach(function(e){e.setAttribute("opacity",e.dataset.id===id?"1":"0")})};svg.querySelectorAll(".hit").forEach(function(h){h.addEventListener("mouseenter",function(){fo(h.dataset.id)});h.addEventListener("mouseleave",function(){fo(null)})});st.querySelectorAll(".pc").forEach(function(c){c.addEventListener("mouseenter",function(){fo(c.dataset.id)});c.addEventListener("mouseleave",function(){fo(null)})});document.addEventListener("visibilitychange",function(){st.classList.toggle("paused",document.hidden)})}'
    + 'window.addEventListener("resize",fit);fit();setTimeout(fit,80);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit)})();</script>');

  P('<footer>');
  [['Бараа', n(C.products)], ['Креатив', n(C.creatives)],
   ['Яриа', n(C.conversations)], ['Захиалга бодит', ordReal],
   ['Page', pages.length]].forEach((x) => P('<span>' + esc(x[0]) + ' ' + esc(x[1]) + '</span>'));
  P('<span>Хүргэлт бодит ' + (has(DR.pct) ? DR.pct + '%' : 'дата алга') + '</span>');
  P('</footer></div>');

  // theme товч: app.js (бүх хуудсанд нэг)
  P('</body></html>');

  return H.join('');


}

function renderResearch(DATA, QUERY) {
  // «Судалгааны хуудас» — /board/?view=research&tab=rank|pack(&c=)|cat|mn|global|lag
  // Самбартай нэг Загвар (өнгө, гэрэл/харанхуй) хэрэглэнэ. Табууд нь энгийн холбоос:
  // JS шаардахгүй, ?theme= хадгалагдана.
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const TAB = ['rank', 'pack', 'cat', 'mn', 'global', 'lag'].includes(Q.tab) ? Q.tab : 'rank';
  const BASE = 'https://starshopping.app.n8n.cloud';
  const HOME = '/board/' + (themeQ ? '?theme=' + themeQ : '');
  const link = (tab) => '/board/?view=research&tab=' + tab + (themeQ ? '&theme=' + themeQ : '');

  const A = (v) => (Array.isArray(v) ? v : []);
  const n = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '';
  const esc = (s) => String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mnt = (v) => (has(v) ? n(v).toLocaleString('en-US') + '₮' : '—');
  const big = (v) => { if (!has(v)) return '—'; const x = n(v);
    return x >= 1e6 ? (x / 1e6).toFixed(1).replace('.0', '') + 'сая' : x >= 1e3 ? Math.round(x / 1e3) + 'м' : String(x); };
  const url = (u) => (/^https?:\/\//i.test(String(u || '')) ? esc(u) : '');

  const H = d.health || {};
  const R = d.rules || {};
  const ENTRY = d.entry || null;
  const cats = A(d.categories);
  const reels = A(d.reels);
  const glob = A(d.global);
  const LAG = d.lag || {};
  const RANK = d.rank || {};
  const rankCats = A(RANK.categories);
  const PACK = d.pack || null;
  const VER = d.verify || {};

  const P = []; const o = (s) => P.push(s);
  o('<!doctype html><html lang="mn"' + (themeQ ? ' data-theme="' + themeQ + '"' : '') + '><head><meta charset="utf-8">');
  o('<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark">');
  o('<title>Starshopping · Судалгаа</title><style>');
  o('.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}');
  o('');
  // Энэ хуудсанд л хэрэгтэй нэмэлт — бүгд Загварын токен
  o('.tabs{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 4px}'
   + '.tabs a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}'
   + '.tabs a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
   + '.tabs a em{font-style:normal;opacity:.6;margin-left:5px}'
   + '.cc{background:var(--s1);border:1px solid var(--ln);border-radius:var(--r);margin:10px 0;overflow:hidden}'
   + '.cc>summary{list-style:none;cursor:pointer;padding:14px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}'
   + '.cc>summary::-webkit-details-marker{display:none}'
   + '.cc .cn{font-size:16px;font-weight:700;flex:1;min-width:140px}'
   + '.cc .cm{font-size:12px;color:var(--mut)}'
   + '.cc .cb{padding:4px 16px 16px;border-top:1px solid var(--ln3)}'
   + '.gt{font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap}'
   + '.gt.ok{background:var(--good-a);color:var(--good)}.gt.no{background:var(--s2);color:var(--mut)}.gt.wr{background:var(--warn-a);color:var(--warn)}.gt.bl{background:var(--blue-a);color:var(--blue)}'
   + '.h3{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);font-weight:700;margin:16px 0 8px}'
   + '.bar{display:grid;grid-template-columns:150px 1fr 34px;gap:10px;align-items:center;font-size:13px;margin:5px 0}'
   + '.bar i{display:block;height:8px;border-radius:4px;background:var(--f3)}.bar b{text-align:right;font-variant-numeric:tabular-nums}'
   + '.hk{display:grid;grid-template-columns:52px 1fr;gap:10px;padding:9px 0;border-bottom:1px solid var(--ln3);font-size:13px}'
   + '.hk:last-child{border-bottom:0}.hk .dd{font-weight:700;font-variant-numeric:tabular-nums}.hk .dd small{display:block;font-weight:400;color:var(--mut);font-size:10px}'
   + '.hk .tx{color:var(--ink)}.hk .mt{color:var(--mut);font-size:11px;margin-top:3px}'
   + '.card{background:var(--s1);border:1px solid var(--ln);border-radius:var(--r);padding:14px 16px;margin:10px 0}'
   + '.card .t1{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.card .pn{font-weight:700;font-size:15px;flex:1;min-width:160px}'
   + '.card .ln{font-size:13px;margin-top:8px;color:var(--ink)}.card .ln span{color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.06em;margin-right:6px}'
   + '.card .nt{font-size:12px;color:var(--ink2);background:var(--s2);border-radius:var(--r-s);padding:8px 10px;margin-top:10px}'
   + '.card .ft{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin-top:10px}.card .ft a{color:var(--blue)}'
   + '.bands{display:flex;gap:4px;flex-wrap:wrap}.bands span{font-size:11px;padding:4px 8px;border-radius:6px;background:var(--s2);color:var(--ink2)}.bands span.v{background:var(--good-a);color:var(--good)}'
   + '.lead{font-size:13px;color:var(--ink2);margin:6px 0 2px;max-width:760px;line-height:1.5}'
   + '.rk{font-size:18px;font-weight:800;min-width:38px;font-variant-numeric:tabular-nums}'
   + '.ax{display:grid;grid-template-columns:70px 1fr 34px;gap:4px 10px;align-items:center;font-size:13px;margin:8px 0}'
   + '.ax i{display:block;height:8px;border-radius:4px;background:var(--s2);overflow:hidden}.ax u{display:block;height:100%;background:var(--f3)}'
   + '.ax b{text-align:right;font-variant-numeric:tabular-nums}.ax small{grid-column:2/4;color:var(--mut);font-size:11px}'
   + '.ft a+a{margin-left:0}'
   + '@media(max-width:640px){.bar{grid-template-columns:110px 1fr 28px}}');
  o('</style></head><body><div class="w">');

  // ── толгой
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Судалгаа</div>');
  o('<div class="bs">зах зээл · hook · зохиомж · ' + esc(String(d.generated_at || '').replace('T', ' ').slice(0, 16)) + ' UTC</div></div>');
  o('<div class="sp"></div><a class="chip" target="_blank" rel="noopener" href="https://www.facebook.com/ads/library/?active_status=active&amp;ad_type=all&amp;country=MN&amp;media_type=all">Ad Library · MN ↗</a>');
  o('<a class="rf" href="">Шинэчлэх</a></div></header>');
  o(ssNav('research', themeQ));

  // ── KPI
  const VP = n(R.viable_price_mnt);
  o('<div class="kpi">');
  const kpi = (l, v, s, c) => o('<div class="k ' + (c || '') + '"><div class="kl">' + esc(l) + '</div><div class="kv">' + esc(v) + '</div>'
    + (s ? '<div class="ks">' + esc(s) + '</div>' : '') + '</div>');
  const COV0 = ((d.rank || {}).coverage || {});
  const SURE = n(COV0.pct) >= 80;
  kpi('Орох зах зээл', ENTRY ? ENTRY.category : '—', ENTRY ? (SURE ? 'хаалга давсан · ' : 'ТААМАГ · шалгалт ' + n(COV0.pct) + '% · ') + n(ENTRY.viable_pages_180) + ' хуудас' : 'хаалга давсан категори алга', ENTRY ? (SURE ? 'good' : 'warn') : '');
  kpi('Хаалга', VP ? mnt(VP) : '—', 'бараа+карго ' + Math.round(n(R.cost_ratio_assumed) * 100) + '% · ' + mnt(R.min_contribution_mnt) + ' үлдэнэ');
  kpi('Монгол reel', n(H.reels_usable) + ' / 15', 'ашиглагдах · нийт ' + n(H.reels), n(H.reels_usable) >= 15 ? 'good' : 'warn');
  kpi('Гадаад олдвор', String(has(d.global_total) ? d.global_total : glob.length), (has(d.global_screened) ? d.global_screened : glob.filter((g) => g.screened).length) + ' шүүгдсэн');
  const COV = (RANK.coverage || {});
  kpi('Шалгалт', n(COV.pct) + '%', n(COV.verified_180) + '/' + n(COV.ads_180) + ' зар (180+) · ' + n(VER.pending) + ' хүлээгдэж', n(COV.pct) >= 80 ? 'good' : 'warn');
  // Видео үйлдвэрийн бэлэн байдал (эзэнтэй тохирсон, 2026-09-24): 15 ашиглагдах reel + hook-ийн эрэмбэ,
  // эзэнтэй хамт хийсэн 3 креатив зар болж явсан, тэдний hook/hold медианаас доош биш. Гурвуулаа биелэхэд сануулна.
  const vReel = n(H.reels_usable) >= 15;
  kpi('Видео үйлдвэр', vReel ? '1/3 ✓' : '0/3', 'reel ' + n(H.reels_usable) + '/15 · 3 хамтын креатив · hook/hold ≥ медиан', vReel ? 'warn' : '');
  o('</div>');

  // ── табууд
  const TABS = [['rank', 'Ранк', rankCats.length], ['pack', 'Орох багц', PACK ? A(PACK.niches).length : 0], ['cat', 'Категори · hook', cats.length], ['mn', 'Монгол reel', reels.length],
                ['global', 'Гадаад viral', has(d.global_total) ? d.global_total : glob.length], ['lag', 'Хоцрогдол', n(LAG.products)]];
  o('<nav class="tabs">' + TABS.map((t) => '<a class="' + (t[0] === TAB ? 'on' : '') + '" href="' + link(t[0]) + '">'
    + esc(t[1]) + '<em>' + t[2] + '</em></a>').join('') + '</nav>');

  // ══ 0. РАНК — аль зах зээлд орох вэ (зөвхөн шалгасан зар тоологдоно)
  if (TAB === 'rank') {
    const cov = RANK.coverage || {};
    const W = (RANK.rules || {}).weights || {};
    o('<p class="lead">Категориудыг 5 тэнхлэгээр эрэмбэлнэ: Эрэлт ' + Math.round(n(W.demand) * 100) + '% · Ашиг ' + Math.round(n(W.profit) * 100)
      + '% · Цонх ' + Math.round(n(W.window) * 100) + '% · Хурд ' + Math.round(n(W.momentum) * 100) + '% · Чадвар ' + Math.round(n(W.fit) * 100)
      + '%. Зөвхөн Ad Library дээр шалгасан дропшип зар тоологдоно; оноо нь категориудын хоорондох харьцангуй (0–100).</p>');
    if (n(cov.pct) < 80) {
      o('<div class="card"><div class="t1"><span class="pn">Шалгалт дутуу · ' + n(cov.pct) + '%</span><span class="gt wr">'
        + n(VER.pending) + ' зар хүлээгдэж байна</span></div><div class="ln">180+ хоногийн ' + n(cov.ads_180) + ' зарын '
        + n(cov.verified_180) + ' нь шалгагдсан. 80% хүрэхээс өмнө ранк «таамаг» — Telegram «ОР» дохио өгөхгүй.</div></div>');
    }
    if (!rankCats.length) o('<div class="em">Ранк алга — блок AC ажиллаагүй эсвэл скан хоосон.</div>');
    const AX = [['demand', 'Эрэлт'], ['profit', 'Ашиг'], ['window', 'Цонх'], ['momentum', 'Хурд'], ['fit', 'Чадвар']];
    rankCats.forEach((c, i) => {
      const ax = c.axes || {};
      o('<details class="cc"' + (i === 0 ? ' open' : '') + '><summary>');
      o('<span class="rk">№' + n(c.rank) + '</span><span class="cn">' + esc(c.category) + '</span>');
      o('<span class="gt bl">' + n(c.total).toFixed(1) + '</span>');
      o(c.gate_ok ? '<span class="gt ok">хаалга ✓</span>' : '<span class="gt no">хаалга ' + n(c.viable_pages_180) + '/2</span>');
      if (n(c.pending)) o('<span class="gt wr">шалгаагүй ' + n(c.pending) + '</span>');
      o(c.our_page ? '<span class="gt ok">page бий</span>' : '<span class="gt no">page алга</span>');
      o('<span class="cm">' + n(c.pages_180) + ' хуудас 180+ · медиан ' + mnt(c.median_price) + '</span></summary><div class="cb">');
      AX.forEach((a) => {
        const x = ax[a[0]] || {};
        o('<div class="ax"><span>' + a[1] + '</span><i><u style="width:' + Math.max(0, Math.min(100, n(x.score))) + '%"></u></i><b>'
          + n(x.score) + '</b><small>' + esc(x.facts || '') + '</small></div>');
      });
      const ev = A(c.evidence);
      o('<div class="h3">Нотолгоо · шалгасан 180+ зар (нэг хуудас нэг мөр)</div>');
      if (!ev.length) o('<div class="cm">Шалгасан зар алга.</div>');
      ev.slice(0, 12).forEach((e) => o('<div class="hk"><div class="dd">' + n(e.days) + '<small>хоног</small></div><div><div class="tx">'
        + esc(e.product || '—') + (e.bundle ? ' <span class="gt ok">багц</span>' : '') + '</div><div class="mt">' + esc(e.niche || '') + ' · ' + esc(e.page)
        + (has(e.price) ? ' · ' + mnt(e.price) : '') + (e.library_id ? ' · <a href="https://www.facebook.com/ads/library/?id=' + esc(e.library_id)
        + '" target="_blank" rel="noopener">Ad Library</a>' : '') + '</div></div></div>'));
      o('<div class="ft"><a class="go" href="' + link('pack') + '&amp;c=' + encodeURIComponent(c.category) + '">Орох багц →</a></div>');
      o('</div></details>');
    });
  }

  // ══ 0b. ОРОХ БАГЦ — сонгосон категорийн дэд бүлэг, бараа, hook, page/сайт
  if (TAB === 'pack') {
    if (!PACK || !PACK.category) o('<div class="em">Багц алга.</div>');
    else {
      const rk = PACK.rank || {};
      o('<div class="card"><div class="t1"><span class="pn">' + esc(PACK.category) + '</span>'
        + (has(rk.rank) ? '<span class="gt bl">№' + n(rk.rank) + ' · ' + n(rk.total).toFixed(1) + '</span>' : '')
        + (rk.gate_ok ? '<span class="gt ok">хаалга ✓</span>' : '<span class="gt no">хаалга ' + n(rk.viable_pages_180) + '/2</span>') + '</div>');
      o('<div class="ln"><span>page</span>' + (PACK.our_page ? esc(PACK.our_page.name) + ' (' + esc(PACK.our_page.status) + ')' : 'алга — шинэ page хэрэгтэй') + '</div>');
      const st = PACK.site || {};
      o('<div class="ln"><span>сайт</span>' + (st.slug ? esc(st.label || st.slug) + ' · ' + n(st.products) + ' идэвхтэй бараа' : 'категори алга') + '</div>');
      const ns = A(PACK.next_steps);
      if (ns.length) o('<div class="nt">' + ns.map((s, j) => (j + 1) + '. ' + esc(s)).join('<br>') + '</div>');
      o('<div class="ft">' + rankCats.map((c) => '<a href="' + link('pack') + '&amp;c=' + encodeURIComponent(c.category) + '">'
        + esc(c.category) + '</a>').join('') + '</div></div>');

      const nc = A(PACK.niches);
      o('<div class="h3">Дэд бүлэг · эрэмбээр</div>');
      if (!nc.length) o('<div class="cm">Энэ категорид шалгасан зар алга — дэд бүлэг гарахгүй.</div>');
      const WC = { 'нээлттэй — батлагдсан': 'ok', 'хаагдаж байна': 'wr', 'ганц хуудас': 'no' };
      nc.forEach((x, i) => {
        o('<details class="cc"' + (i === 0 ? ' open' : '') + '><summary><span class="rk">' + (i + 1) + '</span><span class="cn">' + esc(x.niche) + '</span>');
        o('<span class="cm">' + n(x.pages_180) + ' хуудас 180+ · ' + n(x.pages_250) + ' нь 250+ · ≥' + mnt(VP) + ': ' + n(x.viable_pages_180)
          + ' · медиан ' + mnt(x.median_price) + (n(x.rising_products) ? ' · rising ' + n(x.rising_products) : '') + '</span></summary><div class="cb">');
        const pr = A(x.products);
        if (pr.length) {
          o('<div class="sc"><table><tr><th>Бараа</th><th>Хуудас</th><th>Хоног</th><th>Үнэ</th><th>Цонх</th></tr>');
          pr.forEach((p) => o('<tr><td>' + esc(p.product) + (p.bundle ? ' <span class="gt ok">багц</span>' : '') + '</td><td class="nm">' + n(p.pages)
            + '</td><td class="nm">' + n(p.max_days) + '</td><td class="nm">' + (has(p.min_price) ? (n(p.min_price) === n(p.max_price) ? mnt(p.min_price)
            : mnt(p.min_price) + '–' + mnt(p.max_price)) : '—') + '</td><td><span class="gt ' + (WC[p.window] || 'no') + '">' + esc(p.window) + '</span></td></tr>'));
          o('</table></div>');
        }
        const hk = A(x.hooks);
        if (hk.length) {
          o('<div class="h3">Hook · хамгийн удаан амьд</div>');
          hk.slice(0, 6).forEach((h) => o('<div class="hk"><div class="dd">' + n(h.days) + '<small>хоног</small></div><div><div class="tx">'
            + esc(h.hook) + '</div><div class="mt">' + esc(h.template || '') + ' · ' + esc(h.page) + '</div></div></div>'));
        }
        o('</div></details>');
      });

      const tm = A(PACK.templates);
      if (tm.length) {
        const mx = Math.max(1, ...tm.map((t) => n(t.pages)));
        o('<div class="h3">Hook загвар · шалгасан 180+ хуудсаар</div>');
        tm.slice(0, 8).forEach((t) => o('<div class="bar"><span>' + esc(t.template) + '</span><i style="width:'
          + Math.round(100 * n(t.pages) / mx) + '%"></i><b>' + n(t.pages) + '</b></div>'));
      }
      const rl = A(PACK.reels);
      o('<div class="h3">Бүртгэсэн reel · ' + rl.length + '</div>');
      if (!rl.length) o('<div class="cm">Энэ категорид reel алга — зохиомж судлахын тулд /form/reel-ээр 3–5 нэмнэ.</div>');
      rl.slice(0, 8).forEach((r) => o('<div class="hk"><div class="dd">' + (has(r.days) ? n(r.days) : '—') + '<small>хоног</small></div><div><div class="tx">'
        + esc(r.hook || '—') + '</div><div class="mt">' + esc(r.fmt || '') + (r.angle ? ' · ' + esc(r.angle) : '')
        + (url(r.url) ? ' · <a href="' + url(r.url) + '" target="_blank" rel="noopener">үзэх</a>' : '') + '</div></div></div>'));
      const gl = A(PACK.global);
      if (gl.length) {
        o('<div class="h3">Гадаадын олдвор · энэ категори</div>');
        gl.forEach((g) => o('<div class="hk"><div class="dd">' + (has(g.lag) ? n(g.lag) : '—') + '<small>хоцр.</small></div><div><div class="tx">'
          + esc(g.product) + '</div><div class="mt">' + (g.mn_first_ad_on ? 'Монголд ' + esc(g.mn_first_ad_on) : 'Монголд хараахан алга')
          + (url(g.url) ? ' · <a href="' + url(g.url) + '" target="_blank" rel="noopener">үзэх</a>' : '') + '</div></div></div>'));
      }
    }
  }

  // ══ 1. КАТЕГОРИ → HOOK + ЗОХИОМЖ
  if (TAB === 'cat') {
    o('<p class="lead">Категори бүрт: 180+ хоног амьд зарын hook-ийн загвар, хамгийн удаан амьд hook-ууд (хоногоор эрэмбэлсэн, '
      + 'нэг хуудас нэг мөр), үнийн бүс, бүртгэсэн reel-ийн зохиомж. '
      + esc(R.gate_note || '') + '</p>');
    if (!cats.length) o('<div class="em">Скан өгөгдөл алга.</div>');
    cats.forEach((c, i) => {
      const gate = c.gate_ok ? '<span class="gt ok">хаалга ✓</span>' : '<span class="gt no">хаалга ✗</span>';
      const isEntry = ENTRY && ENTRY.category === c.category;
      o('<details class="cc"' + (i === 0 || isEntry ? ' open' : '') + '><summary>');
      o('<span class="cn">' + esc(c.category) + '</span>' + gate + (isEntry ? '<span class="gt bl">ОРОХ</span>' : ''));
      o('<span class="cm">' + n(c.pages_180) + ' хуудас 180+ · медиан ' + mnt(c.median_price) + ' · ' + n(c.viable_pages_180)
        + ' хуудас ≥' + mnt(VP) + ' · клон ' + n(c.clone_groups) + '</span></summary><div class="cb">');

      const tm = A(c.templates);
      if (tm.length) {
        const mx = Math.max(1, ...tm.map((t) => n(t.pages)));
        o('<div class="h3">Hook загвар · 180+ хоног амьд хуудсаар</div>');
        tm.slice(0, 8).forEach((t) => o('<div class="bar"><span>' + esc(t.template) + '</span><i style="width:'
          + Math.round(100 * n(t.pages) / mx) + '%"></i><b>' + n(t.pages) + '</b></div>'));
      }
      const hk = A(c.hooks_top).slice(0, 10);
      if (hk.length) {
        o('<div class="h3">Хамгийн удаан амьд hook · хоногоор</div>');
        hk.forEach((h) => o('<div class="hk"><div class="dd">' + n(h.days) + '<small>хоног</small></div><div><div class="tx">'
          + esc(h.hook) + '</div><div class="mt">' + esc(h.template || '') + ' · ' + esc(h.page) + (has(h.price) ? ' · ' + mnt(h.price) : '')
          + (h.video ? ' · видео' : '') + '</div></div></div>'));
      }
      const b = c.price_bands || null;
      if (b) {
        const L = [['lt30k', '<30м', 0], ['30_60k', '30–60м', 30000], ['60_120k', '60–120м', 60000],
                   ['120_200k', '120–200м', 120000], ['200_300k', '200–300м', 200000]];
        o('<div class="h3">Үнийн бүс · 180+ хоног, үнэ бичсэн зар</div><div class="bands">');
        L.forEach((x) => o('<span class="' + (x[2] >= VP - 1000 && VP ? 'v' : '') + '">' + x[1] + ' · ' + n(b[x[0]]) + '</span>'));
        o('</div>');
      }
      const rl = A(c.reels);
      o('<div class="h3">Зохиомж · бүртгэсэн reel</div>');
      if (!rl.length) o('<div class="cm">Энэ категорид reel бүртгээгүй — зохиомж харагдахгүй. /form/reel-ээр нэмнэ.</div>');
      rl.forEach((r) => o('<div class="hk"><div class="dd">' + (has(r.days) ? n(r.days) : '—') + '<small>хоног</small></div><div><div class="tx">'
        + esc(r.hook || '—') + '</div><div class="mt">' + esc(r.fmt || '') + (r.angle ? ' · ' + esc(r.angle) : '')
        + (r.offer ? ' · санал: ' + esc(r.offer) : '') + (url(r.url) ? ' · <a href="' + url(r.url) + '" target="_blank" rel="noopener">үзэх</a>' : '')
        + '</div></div></div>'));
      o('</div></details>');
    });
  }

  // ══ 2. МОНГОЛ REEL
  if (TAB === 'mn') {
    o('<p class="lead">Монголд явж буй зар/органик. Дохио = амьд хоног (180+ ажиллаж байна, 250+ хүчтэй). '
      + esc(H.verdict || '') + '</p>');
    if (!reels.length) o('<div class="em">Reel бүртгээгүй. <a class="go" href="' + BASE + '/form/reel" target="_blank">Бүртгэх</a></div>');
    const VC = { 'хүчтэй ялагч': 'ok', 'ажиллаж байна': 'ok', 'ахиж байна': 'wr', 'залуу — батлагдаагүй': 'no', 'хоног алга': 'no' };
    reels.forEach((r) => {
      o('<div class="card"><div class="t1"><span class="pn">' + esc(r.product || '—') + '</span>');
      o('<span class="gt ' + (VC[r.verdict] || 'no') + '">' + (has(r.days_alive) ? n(r.days_alive) + ' хоног · ' : '') + esc(r.verdict) + '</span>');
      o('<span class="gt no">' + esc(r.kind === 'ad' ? 'зар' : 'органик') + ' · ' + esc(r.platform || '?') + '</span>');
      if (!r.usable) o('<span class="gt wr">ашиглагдахгүй</span>');
      o('</div>');
      if (r.hook) o('<div class="ln"><span>hook</span>' + esc(r.hook) + (r.template ? ' <span>· ' + esc(r.template) + '</span>' : '') + '</div>');
      if (r.angle) o('<div class="ln"><span>зохиомж</span>' + esc(r.angle) + (r.fmt ? ' <span>· ' + esc(r.fmt) + '</span>' : '') + '</div>');
      if (r.offer) o('<div class="ln"><span>санал</span>' + esc(r.offer) + '</div>');
      if (r.note) o('<div class="nt">' + esc(r.note) + '</div>');
      o('<div class="ft"><span>' + esc(r.category || '') + '</span><span>' + esc(r.page_ref || '') + '</span>'
        + (has(r.price_mnt) && n(r.price_mnt) > 0 ? '<span>' + mnt(r.price_mnt) + '</span>' : '')
        + '<span>♥ ' + big(r.likes) + ' · 💬 ' + big(r.comments) + (has(r.views) ? ' · ▶ ' + big(r.views) : '') + '</span>'
        + (r.library_id ? '<a href="https://www.facebook.com/ads/library/?id=' + esc(r.library_id) + '" target="_blank" rel="noopener">Ad Library</a>' : '')
        + (url(r.url) ? '<a href="' + url(r.url) + '" target="_blank" rel="noopener">үзэх</a>' : '') + '</div></div>');
    });
  }

  // ══ 3. ГАДААД VIRAL
  if (TAB === 'global') {
    o('<p class="lead">Гадаадад viral, Монголд хараахан байхгүй. «бараанаас» viral болсон нь Монголд дамжих магадлал өндөр; '
      + '«бүтээгчээс» болсон нь бага. Шүүгээгүй бол /form/sku дээр өртөг, жинг шалгана.</p>');
    o('<style>.card{min-width:0;overflow-wrap:anywhere}.card .ln,.card .nt,.card .pn{overflow-wrap:anywhere;min-width:0}</style>');
    if (n(d.global_total) > glob.length) o('<p class="lead">Үзэлтээр эхний ' + glob.length + '-г харуулж байна (нийт ' + n(d.global_total) + ').</p>');
    if (!glob.length) o('<div class="em">Гадаад олдвор алга.</div>');
    glob.forEach((g) => {
      o('<div class="card"><div class="t1"><span class="pn">' + esc(g.product || '—') + '</span>');
      o('<span class="gt ' + (g.viral_driver === 'product' ? 'ok' : g.viral_driver === 'creator' ? 'wr' : 'no') + '">'
        + esc(g.viral_driver === 'product' ? 'бараанаас' : g.viral_driver === 'creator' ? 'бүтээгчээс' : 'тодорхойгүй') + '</span>');
      o('<span class="gt no">' + esc(g.country || '?') + ' · ' + esc(g.platform || '?') + '</span>');
      o(g.screened ? '<span class="gt ok">шүүгдсэн</span>' : '<span class="gt wr">шүүгээгүй</span>');
      o('</div>');
      if (g.hook) o('<div class="ln"><span>hook</span>' + esc(g.hook) + '</div>');
      if (g.angle) o('<div class="ln"><span>зохиомж</span>' + esc(g.angle) + '</div>');
      if (g.price_note) o('<div class="ln"><span>үнэ</span>' + esc(g.price_note) + '</div>');
      if (g.note) o('<div class="nt">' + esc(g.note) + '</div>');
      o('<div class="ft"><span>' + esc(g.category || '') + '</span><span>▶ ' + big(g.views) + ' · ♥ ' + big(g.likes) + ' · 💬 ' + big(g.comments)
        + (has(g.engagement_pct) ? ' · ' + g.engagement_pct + '%' : '') + '</span>'
        + (url(g.url) ? '<a href="' + url(g.url) + '" target="_blank" rel="noopener">үзэх</a>' : '')
        + (!g.screened ? '<a href="' + BASE + '/form/sku" target="_blank" rel="noopener">шүүх →</a>' : '') + '</div></div>');
    });
  }

  // ══ 4. ХОЦРОГДОЛ
  if (TAB === 'lag') {
    o('<p class="lead">' + esc(LAG.lead || '') + ' ' + esc(LAG.note || '') + '</p>');
    const RD = LAG.radar || {};
    if (RD.lead) {
      const st = RD.status || {};
      o('<div class="h3">Viral радар · АНУ / Солонгос</div><p class="lead">' + esc(RD.lead) + '</p>');
      o('<div class="cm">Сүүлийн скан: ' + esc(RD.last_scan ? String(RD.last_scan).slice(0, 10) : '—') + ' · шинэ зар (≤30 хоног): ' + n(RD.fresh_ads)
        + ' · дэвшсэн ' + n(st.promoted) + ' · шалгах ' + n(st.new) + ' · хянаж буй ' + n(st.watch)
        + ' · татгалзсан ' + (n(st.rejected) + n(st.generic) + n(st.brand) + n(st.dupe)) + '</div>');
      const PR = A(RD.promoted);
      if (PR.length) {
        const MS = { confirmed: 'гарсан', already: 'аль хэдийн байсан', candidate: 'шалгагдаж буй', generic: 'үг ерөнхий', page: 'page', watching: 'олдоогүй — цонх нээлттэй' };
        o('<div class="sc"><table><tr><th>Бараа</th><th>Хуудас</th><th>Гадаадад эхэлсэн</th><th>1688</th><th>Монголд</th><th></th></tr>');
        PR.forEach((r) => o('<tr><td><b>' + esc(r.product) + '</b><div class="cm">' + esc(A(r.countries).join('/')) + '</div></td><td class="nm">' + n(r.pages)
          + (n(r.growth) > 0 ? ' <span class="gt ok">+' + n(r.growth) + '</span>' : '') + '</td><td class="nm">' + esc(r.first_started || '—')
          + (has(r.days) ? '<div class="cm">' + n(r.days) + ' хоногийн өмнө</div>' : '')
          + '</td><td class="nm">' + (has(r.cn_price) ? '¥' + esc(r.cn_price) : '—') + (r.cn_sold ? '<div class="cm">' + esc(r.cn_sold) + '</div>' : '')
          + '</td><td>' + esc(MS[r.mn_status] || r.mn_status || '—') + (r.mn_first_ad_on ? '<div class="cm">' + esc(r.mn_first_ad_on) + '</div>' : '')
          + '</td><td>' + (url(r.url) ? '<a class="go" href="' + url(r.url) + '" target="_blank" rel="noopener">зар</a>' : '') + '</td></tr>'));
        o('</table></div>');
      }
      const OP = A(RD.open);
      if (OP.length) {
        o('<div class="cm" style="margin-top:8px">Шалгагдаж буй нэр дэвшигч (Claude шалгана):</div><div class="sc"><table><tr><th>Хэллэг</th><th>Төрөл</th><th>Хуудас</th><th>Хоног</th><th></th></tr>');
        OP.forEach((r) => o('<tr><td>' + esc(r.label || '—') + '</td><td>' + esc(r.kind === 'scale' ? 'олон хувилбар ×' + n(r.variants) : 'хуулбарлагчид') + '</td><td class="nm">' + n(r.pages)
          + '</td><td class="nm">' + (has(r.days) ? n(r.days) : '—') + '</td><td>' + (url(r.url) ? '<a class="go" href="' + url(r.url) + '" target="_blank" rel="noopener">зар</a>' : '') + '</td></tr>'));
        o('</table></div>');
      }
    }
    const SE = A(LAG.seasons);
    if (SE.length) {
      o('<div class="h3">Баярын сэрүүлэг · 60 / 45 / 30 хоног</div><div class="sc"><table><tr><th>Баяр</th><th>Үлдсэн</th><th>Одоогийн алхам</th><th>Бараа · Монгол дахь нотолгоо</th></tr>');
      SE.forEach((s) => o('<tr><td><b>' + esc(s.name) + '</b><div class="cm">' + esc(s.event_date) + '</div></td><td class="nm">' + n(s.days_left) + ' хоног</td><td>'
        + esc(s.step) + '<div class="cm">T−60 ' + esc(s.t60) + ' · T−45 ' + esc(s.t45) + ' · T−30 ' + esc(s.t30) + '</div></td><td>'
        + (A(s.products).length ? A(s.products).map((p) => esc(p.product) + '<div class="cm">' + esc((p.evidence && p.evidence.fact) || '') + '</div>').join('')
                                : '<span class="cm">бараа бүртгээгүй</span>') + '</td></tr>'));
      o('</table></div>');
    }
    const bm = A(LAG.by_market);
    const MK = { TT: 'TikTok', US: 'АНУ', KR: 'Солонгос', CN: 'Хятад', '?': 'тодорхойгүй' };
    if (!bm.length) o('<div class="em">Хэмжилт хараахан эхлээгүй.</div>');
    else {
      o('<div class="sc"><table><tr><th>Гадаад зах зээл</th><th>Хянаж буй</th><th>Монголд гарсан</th><th>Медиан хоцрогдол</th><th>25–75%</th></tr>');
      bm.forEach((m) => o('<tr><td><b>' + esc(MK[m.market] || m.market) + '</b></td><td class="nm">' + n(m.n) + '</td><td class="nm">' + n(m.found)
        + '</td><td class="nm">' + (has(m.median_lag) ? Math.round(m.median_lag) + ' хоног' : '—') + '</td><td class="nm">'
        + (has(m.p25) ? Math.round(m.p25) + '…' + Math.round(m.p75) : '—') + '</td></tr>'));
      o('</table></div>');
      o('<div class="h3">Бараа бүрээр' + (n(LAG.rows_total) > A(LAG.rows).length ? ' — эхний ' + A(LAG.rows).length + ' (нийт ' + n(LAG.rows_total) + ')' : '') + '</div><div class="sc"><table><tr><th>Бараа · хайх үг</th><th>Зах зээл</th><th>Гадаадад анх</th><th>Монголд анхны зар</th><th>Хоцрогдол</th><th></th></tr>');
      A(LAG.rows).forEach((r) => o('<tr><td>' + esc(r.product) + '<div class="cm">' + esc(A(r.terms).join(', ')) + '</div></td><td>' + esc(MK[r.market] || r.market) + '</td><td class="nm">' + esc(r.first_seen_on || '—')
        + '</td><td class="nm">' + esc(r.mn_started_on || 'хүлээгдэж буй') + '</td><td class="nm">' + (has(r.lag_days) ? n(r.lag_days) + 'х' : '—')
        + '</td><td>' + (url(r.found_url) ? '<a class="go" href="' + url(r.found_url) + '" target="_blank" rel="noopener">үзэх</a>' : '') + '</td></tr>'));
      o('</table></div>');
    }
  }

  o('<footer><span>Hook-ийг сайхан уншигдсанаар биш, амьд явсан хоногоор эрэмбэлнэ.</span></footer></div></body></html>');
  return P.join('');

}
