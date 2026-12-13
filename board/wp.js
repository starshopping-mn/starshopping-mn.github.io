/* Самбар · БАРАА ХАЙЛТ v6 (блок MA, 2026-11-30 — эзэн загвар ба зургийг 13:34-д баталсан)
   Өгөгдөл: ?view=mine → board_read "wp" → wp_page() (карт, нотолгоо, юүлүүр, тохируулга, ажиллагаа).
   Бичих үйлдэл (шууд Supabase RPC, түлхүүрийг DB шалгана, n8n ажиллагаа зарцуулахгүй):
     «Хадгалах» → wp_eye_save (70+ → эцсийн шалгалт) · «Мөн / Биш» → wp_proof_save · зарах үнэ → wp_price_save (блок MF) · «Түргэн харц» → wp_peek_list / wp_peek_save (блок MG, wpPeekMount) · нотолгооны зураг → wp_proof_img (хойшлуулж ачаална).
   Бүтэц (самбарын стандарт): 7 алхмын тууз → 1 мөр дүгнэлт → 4 KPI → чиний нүд + Монголын нотолгоо | юүлүүр, тохируулга, ажиллагаа → дэлгэрэнгүй.
   Классууд бүгд wp- угтвартай (board.css-ийн нийтийн класстай мөргөлдөхгүй). Хуучин хуудас: ?view=mine_old. */
function renderWp(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const A = (v) => (Array.isArray(v) ? v : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '';
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = (v) => n(v).toLocaleString('en-US');
  const ub = (iso) => (iso ? new Date(new Date(iso).getTime() + 8 * 3600000).toISOString() : '');
  const mdhm = (iso) => (iso ? ub(iso).slice(5, 10).replace('-', '/') + ' ' + ub(iso).slice(11, 16) : '—');
  const http = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '');
  const out = [];
  const o = (s) => out.push(s);
  const P = d.pipe || {};
  const cards = A(d.cards), finals = A(d.finals), calib = A(d.calib), runs = A(d.runs), closed = A(d.closed);
  const lastRun = runs[0] || null;

  const CSS = '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.wp{display:flex;flex-direction:column;gap:14px}'
    + '.wp-pipe{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}'
    + '.wp-st{background:var(--s1);border:1px solid var(--ln);border-radius:11px;padding:9px 10px 8px;min-width:0;opacity:.55;display:block}.wp-st.on{opacity:1;border-color:var(--gold-ln);background:var(--gold-a)}'
    + '.wp-st u{text-decoration:none;display:block;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.wp-st b{display:block;font-size:19px;font-weight:700;margin-top:3px;font-variant-numeric:tabular-nums;line-height:1.1}'
    + '.wp-st i{font-style:normal;display:block;font-size:10.5px;color:var(--ink2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '@media(max-width:900px){.wp-pipe{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:520px){.wp-pipe{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.wp-hero{display:flex;gap:14px;align-items:center;flex-wrap:wrap;background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--hc);border-radius:14px;padding:16px 18px}'
    + '.wp-hero .wp-t1{font-size:17px;font-weight:700;line-height:1.35}.wp-hero .wp-t2{font-size:12.5px;color:var(--ink2);margin-top:3px;line-height:1.5}'
    + '.wp-hero .wp-hx{flex:1 1 320px;min-width:0}.wp-hero .wp-hw{font-size:11px;color:var(--mut);text-align:right;line-height:1.5}'
    + '.wp .krow{margin:0}'
    + '.wp-g2{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px}@media(max-width:980px){.wp-g2{grid-template-columns:minmax(0,1fr)}}'
    + '.wp-col{display:flex;flex-direction:column;gap:14px;min-width:0}'
    + '.wp-cd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:15px 16px 14px;min-width:0;display:flex;flex-direction:column;gap:11px}'
    + '.wp-ch{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.wp-ch b{font-size:13.5px;font-weight:700}.wp-ch span{font-size:11.5px;color:var(--mut)}'
    + '.wp-it{border:1px solid var(--ln);border-radius:12px;padding:13px 14px;display:flex;flex-direction:column;gap:10px;background:var(--bg);min-width:0}'
    + '.wp-ih{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.wp-in{font-size:14.5px;font-weight:700;line-height:1.35;overflow-wrap:anywhere}'
    + '.wp-th{width:74px;height:74px;border-radius:10px;object-fit:cover;flex:none;background:var(--s2);border:1px solid var(--ln)}.wp-ih .wp-in{flex:1 1 auto;min-width:0}'
    + '.wp-is{font-size:22px;font-weight:750;font-variant-numeric:tabular-nums;line-height:1;white-space:nowrap;color:var(--ink)}.wp-is small{font-size:11px;color:var(--mut);font-weight:600}.wp-is.hi{color:var(--good)}'
    + '.wp-job{font-size:12.5px;color:var(--ink2);line-height:1.5;border-left:2px solid var(--ln2);padding-left:9px;overflow-wrap:anywhere}'
    + '.wp-tg{display:flex;flex-wrap:wrap;gap:6px}.wp-tg i{font-style:normal;font-size:11px;font-weight:650;padding:3px 9px;border-radius:999px;background:var(--s2);color:var(--ink2);overflow-wrap:anywhere}'
    + '.wp-tg i.g{background:var(--good-a);color:var(--good)}.wp-tg i.y{background:var(--warn-a);color:var(--warn)}.wp-tg i.r{background:var(--crit-a);color:var(--crit)}'
    + '.wp-crit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 14px}@media(max-width:620px){.wp-crit{grid-template-columns:minmax(0,1fr)}}'
    + '.wp-gr{display:flex;flex-direction:column;gap:5px;min-width:0}.wp-gr>u{text-decoration:none;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);font-weight:700}'
    + '.wp-br{display:grid;grid-template-columns:minmax(0,1fr) 54px 20px;gap:7px;align-items:center;font-size:11.5px}.wp-br span{color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.wp-br .wp-tr{height:7px;background:var(--s2);border-radius:999px;overflow:hidden}.wp-br .wp-tr i{display:block;height:100%;border-radius:999px;background:var(--f3)}'
    + '.wp-br.lo .wp-tr i{background:var(--crit)}.wp-br em{font-style:normal;font-weight:700;text-align:right;font-variant-numeric:tabular-nums}.wp-br.ne span::after{content:" ○";color:var(--warn)}'
    + '.wp-val{font-size:12px;color:var(--ink2);line-height:1.5;overflow-wrap:anywhere}.wp-val b{color:var(--ink);font-weight:700;font-variant-numeric:tabular-nums}'
    + '.wp-ac{display:flex;gap:8px;align-items:center;flex-wrap:wrap}'
    + '.wp-ac a{padding:8px 13px;border-radius:9px;background:var(--ink);color:var(--bg);font-size:12.5px;font-weight:650;white-space:nowrap;text-decoration:none}.wp-ac a.wp-a2{background:var(--s1);color:var(--ink);border:1px solid var(--ln2)}'
    + '.wp-ac input{box-sizing:border-box;padding:7px 8px;border:1px solid var(--ln2);border-radius:9px;background:var(--s1);color:var(--ink);font:500 13px system-ui,sans-serif;min-width:0}'
    + '.wp-ac input.wp-why{flex:1 1 150px}.wp-ac input.wp-pc{width:62px;flex:none;text-align:right;font-weight:600}'
    + '.wp-ac button,.wp-pf button{padding:8px 13px;border-radius:9px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);font:650 12.5px system-ui,sans-serif;cursor:pointer;flex:none}'
    + '.wp-ac button:disabled,.wp-pf button:disabled,.wp-pq button:disabled{opacity:.55;cursor:default}'
    + '.wp-k{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:11px}@media(max-width:520px){.wp-k{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}}'
    + '.wp-kt{display:flex;flex-direction:column;border:1px solid var(--ln2);border-radius:12px;background:var(--bg);overflow:hidden;min-width:0;transition:opacity .25s}.wp-kt.out{opacity:.25;pointer-events:none}'
    + '.wp-ki{aspect-ratio:1/1;background:var(--s2);display:grid;place-items:center;color:var(--mut);font-size:11.5px;overflow:hidden}.wp-ki img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.wp-kb{display:flex;flex-direction:column;gap:5px;padding:9px 10px 10px;flex:1}.wp-kn{font-size:13px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}.wp-kh{font-size:12px;color:var(--ink2);line-height:1.4;overflow-wrap:anywhere}'
    + '.wp-kf{font-size:11px;color:var(--mut);line-height:1.4;font-variant-numeric:tabular-nums}.wp-kf a{color:var(--gold);font-weight:650;text-decoration:none}'
    + '.wp-ka{display:grid;grid-template-columns:1.5fr 1fr;gap:5px;margin-top:auto;padding-top:4px}.wp-ka button{padding:9px 2px;white-space:nowrap;border-radius:9px;border:1px solid var(--ln2);background:var(--s1);color:var(--ink);font:650 12.5px system-ui,sans-serif;cursor:pointer;min-width:0}'
    + '.wp-ka button.wp-ky{background:var(--good);border-color:var(--good);color:#fff}.wp-ka button:disabled{opacity:.55;cursor:default}@media(max-width:520px){.wp-ka{grid-template-columns:minmax(0,1fr)}}.wp-km{font-size:11.5px;color:var(--crit);line-height:1.4}'
    + '.wp-pr{display:flex;flex-direction:column;gap:8px;padding:11px 12px;border:1px solid var(--ln2);border-left:3px solid var(--gold);border-radius:11px;background:var(--s2)}'
    + '.wp-pl{font-size:12px;color:var(--ink2);line-height:1.5;overflow-wrap:anywhere}.wp-pl b{color:var(--ink);font-weight:700;font-variant-numeric:tabular-nums}.wp-pl a{color:var(--gold);font-weight:650;text-decoration:none}'
    + '.wp-pq{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.wp-pq label{font-size:12.5px;font-weight:650}.wp-pq span{font-size:13px;color:var(--ink2)}'
    + '.wp-pq input{box-sizing:border-box;width:118px;padding:8px 9px;border:1px solid var(--ln2);border-radius:9px;background:var(--s1);color:var(--ink);font:700 15px system-ui,sans-serif;text-align:right;font-variant-numeric:tabular-nums}'
    + '.wp-pq button{padding:8px 13px;border-radius:9px;border:0;background:var(--ink);color:var(--bg);font:650 12.5px system-ui,sans-serif;cursor:pointer;flex:none}'
    + '.wp-pq .wp-pp{font-size:13.5px;font-weight:700;color:var(--ink2);font-variant-numeric:tabular-nums;margin-left:auto}'
    + '.wp-cn{font-size:11.5px;color:var(--ink2);line-height:1.5;overflow-wrap:anywhere}.wp-cn summary{cursor:pointer;font-weight:650;color:var(--ink2)}'
    + '.wp-of{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) minmax(0,1.3fr) auto;gap:8px;margin:4px 0 8px}.wp-of input{font:inherit;font-size:13px;padding:8px 10px;border:1px solid var(--ln2);border-radius:9px;background:var(--bg);color:var(--ink);min-width:0}.wp-of button{font:inherit;font-size:13px;font-weight:600;padding:8px 16px;border-radius:9px;border:1px solid var(--ink);background:var(--ink);color:var(--bg);cursor:pointer}@media(max-width:760px){.wp-of{grid-template-columns:minmax(0,1fr)}}'   /* MV */
    + '.wp-ot{display:none;font-size:12px;line-height:1.45;padding:7px 10px;border-radius:9px;background:var(--good-a);color:var(--ink)}.wp-ot.on{display:block}.wp-ot.bad{background:var(--warn-a)}'
    + '.wp-pfs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}'
    + '.wp-pf{border:1px solid var(--ln);border-radius:11px;background:var(--s1);overflow:hidden;display:flex;flex-direction:column;min-width:0}'
    + '.wp-pf .wp-im{aspect-ratio:1/1;background:var(--s2);display:grid;place-items:center;color:var(--mut);font-size:11.5px;text-align:center;padding:0;overflow:hidden}.wp-pf .wp-im img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.wp-pf .wp-pb{padding:9px 10px 10px;display:flex;flex-direction:column;gap:6px;min-width:0}.wp-pf .wp-pn{font-size:12.5px;font-weight:700;overflow-wrap:anywhere}'
    + '.wp-pf .wp-px{font-size:11.5px;color:var(--ink2);line-height:1.45;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}'
    + '.wp-pf .wp-pa{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.wp-pf .wp-pa a{font-size:11.5px;color:var(--gold);font-weight:650}'
    + '.wp-pf button.wp-y{background:var(--good);border-color:var(--good);color:#fff}.wp-pf .wp-vd{font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px}'
    + '.wp-pf .wp-vd.s{background:var(--crit-a);color:var(--crit)}.wp-pf .wp-vd.n{background:var(--good-a);color:var(--good)}'
    + '.wp-fn{display:flex;flex-direction:column;gap:7px}.wp-fr{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr) 52px;gap:9px;align-items:center;font-size:12px}'
    + '.wp-fr span{color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wp-fr .wp-tr{height:10px;background:var(--s2);border-radius:999px;overflow:hidden}.wp-fr .wp-tr i{display:block;height:100%;border-radius:999px;background:var(--f3)}'
    + '.wp-fr em{font-style:normal;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}'
    + '.wp-lr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:8px 0;border-bottom:1px solid var(--ln3);font-size:12.5px;align-items:baseline}.wp-lr:last-child{border-bottom:0}'
    + '.wp-lr span{color:var(--ink2);min-width:0;overflow-wrap:anywhere}.wp-lr b{font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}.wp-lr b.g{color:var(--good)}.wp-lr b.r{color:var(--crit)}.wp-lr b.y{color:var(--warn)}'
    + '.wp-wait{font-size:12.5px;font-weight:600;padding:7px 10px;border-radius:9px;border-left:3px solid var(--f3);background:var(--s2);line-height:1.45;color:var(--ink)}.wp-wait.me{border-left-color:var(--gold)}.wp-wait.ok{border-left-color:var(--good)}.wp-wait span{font-weight:400;color:var(--mut)}'
    + '.wp-sm{font-size:11.5px;color:var(--mut);line-height:1.5}.wp-emp{font-size:12.5px;color:var(--mut);padding:10px 2px;line-height:1.5}'
    + '.wp-dt{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:12px 16px;font-size:12.5px;color:var(--ink2)}.wp-dt summary{cursor:pointer;font-weight:650;color:var(--ink)}.wp-dt p{margin:8px 0 0;line-height:1.55}'
    + '.wp-sv{display:block;width:100%;height:auto}';

  const LAB = { pain: 'Зовлон шийддэг', pride: 'Бахархал · таашаал', use: 'Жинхэнэ хэрэглээ', breadth: 'Авах хүний хүрээ', wow: '3 секундийн wow', ba: 'Өмнө / дараа', special: 'Монголд онцгой', value: 'Үнэ ба үнэ цэнэ' };
  const LANE = { pond: 'гол цөөрөм', open: 'нээлттэй эгнээ', video: 'TikTok бичлэгээс', tiktok: 'TikTok шууд' };
  const FLAG = { looks_cheap: 'хямдхан харагдана', short_use: 'богино хэрэглээ', narrow: 'нарийн хүрээ', seen_ad: 'Монголд зар харагдсан', bulky: 'овортой карго', fit_risk: 'тохирох эсэх асуулт', seasonal: 'улирлын', needs_excuse: 'шалтаг хэрэгтэй' };

  const bars = (c) => {
    const s = c.scores || {}, cap = A(c.capped);
    const b = (k) => '<div class="wp-br' + (n(s[k]) < 6 ? ' lo' : '') + (cap.indexOf(k) >= 0 ? ' ne' : '') + '"><span>' + LAB[k] + '</span><div class="wp-tr"><i style="width:' + n(s[k]) * 10 + '%"></i></div><em>' + n(s[k]) + '</em></div>';
    const g = (t, ks) => '<div class="wp-gr"><u>' + t + '</u>' + ks.map(b).join('') + '</div>';
    return '<div class="wp-crit">' + g('Сэдэл — яагаад авах вэ', ['pain', 'pride', 'use', 'breadth']) + g('Анхаарал — зар ажиллах уу', ['wow', 'ba']) + g('Үнэ цэнэ — манай үнээр авах уу', ['special', 'value']) + '</div>';
  };
  const tags = (c) => {
    const t = [];
    t.push('<i class="' + (n(c.motive) >= 8 ? 'g' : 'y') + '">сэдэл ' + n(c.motive) + (n((c.scores || {}).pride) > n((c.scores || {}).pain) ? ' · бахархал' : ' · зовлон') + '</i>');
    t.push('<i class="' + (c.line_ok ? 'g' : 'y') + '">' + (c.line_ok ? 'түр шугам давсан' : 'түр шугамаас доош') + '</i>');
    if (has(c.breadth_n)) t.push('<i>хүрээ: ' + esc(c.breadth_n) + '</i>');
    if (has(c.moat)) t.push('<i>хуулахад хэцүү: ' + esc(c.moat) + '</i>');
    t.push('<i>' + (LANE[c.lane] || esc(c.lane)) + '</i>');
    A(c.flags).forEach((f) => t.push('<i class="y">' + (FLAG[f] || esc(f)) + '</i>'));
    return '<div class="wp-tg">' + t.join('') + '</div>';
  };
  const val = (c) => {
    const v = c.val || {};
    if (!has(v.sub) && !has(v.our_mnt) && !has(v.note)) return '';
    return '<div class="wp-val">' + (has(v.sub) ? 'Монгол дахь орлуулагч: ' + esc(v.sub) + (has(v.sub_mnt) ? ' <b>~' + num(v.sub_mnt) + '₮</b>' : '') : '')
      + (has(v.our_mnt) ? ' → манай үнэ цэнэ <b>' + num(v.our_mnt) + '₮</b>' : '') + (has(v.note) ? ' · ' + esc(v.note) : '') + '</div>';
  };
  /* NB (12/04, эзэн «юу хүлээж байгааг карт бүр дээр хэл»): нэг мөрөнд дараагийн алхам, хэн, хэзээ. Судлаач 13:07 ба 21:07, ажиллагаанд ~5 карт. */
  const NEXT = (() => { const u = new Date(Date.now() + 8 * 3600000), hm = u.getUTCHours() * 60 + u.getUTCMinutes();
    return hm < 787 ? ['өнөөдөр 13:07', 'өнөөдөр 21:07', 'маргааш 13:07', 'маргааш 21:07'] : hm < 1267 ? ['өнөөдөр 21:07', 'маргааш 13:07', 'маргааш 21:07', 'нөгөөдөр 13:07'] : ['маргааш 13:07', 'маргааш 21:07', 'нөгөөдөр 13:07', 'нөгөөдөр 21:07']; })();
  const needDeep = (c) => { const f = c.fin || {}; if (has(f.hold) || has(f.test_id)) return false;
    return !has(f.landed_mnt) || (has(f.sell_mnt) && !f.mn_checked) || (f.mn_checked && !has((c.eval || {}).p)); };
  const DQ = finals.filter(needDeep).sort((x, y) => (x.lane === 'owner' ? 0 : 1) - (y.lane === 'owner' ? 0 : 1) || n(x.id) - n(y.id)).map((c) => n(c.id));
  const when = (c) => { const i = DQ.indexOf(n(c.id)); if (i < 0) return ''; const k = Math.floor(i / 5);
    return ' <span>· Судлаач ' + (k < NEXT.length ? NEXT[k] : 'хэдэн өдрийн дараа') + ' · дараалалд ' + (i + 1) + '/' + DQ.length + '</span>'; };
  const waitLine = (c) => {
    const f = c.fin || {}, ev = c.eval || {}, wp = A(c.proofs).filter((x) => !has(x.v)).length;
    if (c.status !== 'owner_ok' || has(f.hold)) return '';
    if (has(f.test_id)) return '<div class="wp-wait ok">✅ Тестэд орсон — «Тест» хуудаст</div>';
    if ((c.sim || {}).state === 'need_owner') return '<div class="wp-wait me">✍️ Таны алхам: систем барааг зөв ойлгосон эсэхийг шалга — доорх «Хиймэл хэрэглэгчид» хэсэгт «Зөв / Буруу»</div>';   /* SIM 12/08 */
    if (!has(f.landed_mnt)) return '<div class="wp-wait">⏳ Хүлээж байна: 1688-ийн өртөг (үнэ бичих талбар өртөг олдсоны дараа гарна)' + when(c) + '</div>';
    if (!has(f.sell_mnt)) return '<div class="wp-wait me">✍️ Таны алхам: доор зарах үнээ бич</div>';
    if (has(f.mn_redo)) return '<div class="wp-wait">⏳ Хүлээж байна: Монголын зарагчийн постын зураг' + when(c) + '</div>';
    if (!f.mn_checked) return '<div class="wp-wait">⏳ Хүлээж байна: Монголын шалгалт (үнэ хадгалагдсан ✓)' + when(c) + '</div>';
    if (wp) return '<div class="wp-wait me">✍️ Таны алхам: ' + wp + ' постыг «Мөн / Биш» дар</div>';
    if (!has(ev.p)) return '<div class="wp-wait">⏳ Хүлээж байна: ялах магадлалын үнэлгээ' + when(c) + '</div>';
    if (f.ready) return '<div class="wp-wait me">✍️ Таны алхам: «Тест» хуудсанд шийдвэр гарга (ялах магадлал ' + n(ev.p) + '%)</div>';
    return '';
  };
  const fin = (c) => {
    const f = c.fin || {};
    let h = waitLine(c);
    if (has(f.hold)) h += '<div class="wp-val">⏸ Хүлээлгэнд: ' + esc(f.hold) + '</div>';
    if (has(f.landed_mnt)) {
      const land = n(f.landed_mnt), min = has(f.min_sell_mnt) ? n(f.min_sell_mnt) : land + 42000;
      h += '<div class="wp-pr" data-land="' + land + '"><div class="wp-pl">1688: <b>¥' + num(f.cny) + '</b>' + (n(f.ship_cny) ? ' + хүргэлт ¥' + num(f.ship_cny) : '') + ' · ' + num(f.weight_g) + ' г → буусан өртөг <b>' + num(land) + '₮</b> + хүргэлт 7,000₮'
        + (http(f.offer_url) ? ' · <a href="' + esc(http(f.offer_url)) + '" target="_blank" rel="noopener">1688 ↗</a>' : '') + '</div>'
        + '<div class="wp-pq"><label>Зарах үнэ</label><input class="wp-sell" inputmode="numeric" maxlength="9" placeholder="' + num(min) + '" value="' + (has(f.sell_mnt) ? num(f.sell_mnt) : '') + '"><span>₮</span>'
        + '<button data-price="' + n(c.id) + '">' + (has(f.sell_mnt) ? 'Өөрчлөх' : 'Хадгалах') + '</button>'
        + '<span class="wp-pp"' + (has(f.profit_mnt) ? ' style="color:var(--' + (f.profit_ok ? 'good' : 'crit') + ')">ашиг ' + num(f.profit_mnt) + '₮' + (f.profit_ok ? ' ✓' : ' — шалнаас доош') : '>ашиг —') + '</span></div>'
        + '<div class="wp-sm">35,000₮ ашиг гарах доод үнэ <b>' + num(min) + '₮</b> · үнээ бичихэд ашиг шууд бодогдоно</div>'
        + (has(f.cost_note) ? '<details class="wp-cn"><summary>1688-ийн тэмдэглэл</summary>' + esc(f.cost_note) + '</details>' : '')
        + '<div class="wp-ot"></div></div>';
    } /* NB: «хараахан шалгаагүй» мөрийг waitLine орлосон */
    const npf = A(c.proofs).length; /* MS 11/30: «Мөн / Биш» товч яагаад алга вэ гэдгийг карт бүрт тод хэлнэ */
    if (has(f.mn_redo)) h += '<div class="wp-val">Монголын шалгалт: зарагч олдсон, гэхдээ постын зураг хараахан нэмэгдээгүй — <b>дараагийн ажиллагаанд</b> (өдөр бүр 15:07) зураг нэмэгдэж, энд «Мөн / Биш» товч гарна. Одоо чамаас хүлээх зүйлгүй.</div>';
    else if (f.mn && f.mn_checked) h += '<div class="wp-val">Монголын шалгалт: ' + A(f.mn.queries).length + ' хайлт хийсэн · '
      + (npf ? npf + ' пост доор — «Мөн / Биш» дар' : '<b>Монголд ижил бараа олдоогүй</b> — батлах пост алга') + (f.test_id ? ' · <b>тестэд орсон</b> — «Тест» хуудаст' : f.ready ? ' · <b style="color:var(--good)">тестэд бэлэн</b> — Telegram-аар мэдэгдсэн, тест эхлүүлэх эсэхийг чи шийднэ' : '') + '</div>';
    /* NB: «Монголын шалгалт: хараахан» мөрийг waitLine орлосон */
    /* MZ (12/01): судлаачийн үнэлгээ Хайлт хуудсанд ч харагдана + «Тест» хуудсанд орохын тулд юу дутуу байгааг хэлнэ */
    const ev = c.eval || {}, waitP = A(c.proofs).filter((x) => !has(x.v)).length;
    if (has(ev.p)) {
      const miss = [];
      if (!has(f.sell_mnt)) miss.push('<b>зарах үнээ оруул</b>');
      if (waitP) miss.push('<b>' + waitP + ' постыг «Мөн / Биш» дар</b>');
      h += '<div class="wp-val">📊 Судлаачийн үнэлгээ: ялах магадлал <b>' + n(ev.p) + '%</b> (' + n(ev.lo) + '–' + n(ev.hi) + '%)'
        + (f.ready ? ' · «Тест» хуудсанд шийдвэр хүлээж байна' : miss.length ? ' · «Тест» хуудсанд орохын тулд: ' + miss.join(', ') : '')
        + (has(ev.question) ? '<br><span class="wp-sm">Гол асуулт: ' + esc(ev.question) + '</span>' : '') + '</div>';
    } else if (has(ev.gate)) h += '<div class="wp-val">📊 Магадлал тооцоогүй: ' + esc(ev.gate) + '</div>';
    else if (c.status === 'owner_ok' && f.mn_checked && has(f.landed_mnt)) h += '<div class="wp-val">📊 Ялах магадлал: Судлаач (өдөр бүр 13:07) тооцно.</div>';
    return h;
  };
  const proofs = (c) => {
    const ps = A(c.proofs);
    if (!ps.length) return '';
    const m = c.mn || {};
    let h = '<div class="wp-ch"><b>Монголд зарагдаж байгаа юу</b><span>баталсан зарагч ' + n(m.same) + ' · биш ' + n(m.diff) + ' · чамайг хүлээж буй ' + n(m.wait) + '</span></div><div class="wp-pfs">';
    ps.forEach((p) => {
      h += '<div class="wp-pf"><div class="wp-im">' + (p.has_img ? '<img alt="" data-pimg="' + n(p.id) + '">' : 'зураггүй — постыг нээж харна уу') + '</div><div class="wp-pb">'
        + '<div class="wp-pn">' + esc(p.page) + (has(p.price) ? ' · ' + num(p.price) + '₮' : '') + '</div>'
        + (has(p.txt) ? '<div class="wp-px">' + esc(p.txt) + '</div>' : '')
        + '<div class="wp-pa">' + (http(p.url) ? '<a href="' + esc(http(p.url)) + '" target="_blank" rel="noopener">' + (/facebook\.com\/(profile\.php(\?id=\d+)?|[A-Za-z0-9.\-_]+|\d+|groups\/\d+(\/user\/\d+)?|search\/.*)\/?$/i.test(p.url) || /google\.[a-z.]+\/search/i.test(p.url) ? 'Хуудас нээх ↗ (постын холбоос алга)' : 'Пост нээх ↗') + '</a>' : '')
        + (p.v === 'same' ? '<span class="wp-vd s">Мөн — ижил бараа</span>' : p.v === 'diff' ? '<span class="wp-vd n">Биш — өөр бараа</span>'
          : '<button class="wp-y" data-pv="same" data-pid="' + n(p.id) + '">Мөн</button><button data-pv="diff" data-pid="' + n(p.id) + '">Биш</button>')
        + '</div><div class="wp-ot"></div></div></div>';
    });
    return h + '</div>';
  };
  const card = (c, rate) => {
    const v = http(c.video), s = http(c.src);
    const im = http((c.val || {}).img), pk = c.lane === 'peek' || c.lane === 'owner' /* MV */, own = c.lane === 'owner', kid = n((c.val || {}).peek_id);
    const kf = (f) => { f = f || {}; const a = []; if (has(f.price_usd)) a.push('АНУ-д $' + esc(f.price_usd)); if (has(f.sold_7d)) a.push('7 хоногт ' + esc(f.sold_7d) + ' ш'); if (has(f.sold_total)) a.push('нийт ' + esc(f.sold_total) + ' ш'); if (has(f.listed_days)) a.push(esc(f.listed_days) + ' хоногийн өмнө гарсан'); return a.join(' · '); };
    let h = '<div class="wp-it"><div class="wp-ih">' + (im ? '<img class="wp-th" alt="" referrerpolicy="no-referrer" loading="lazy" src="' + esc(im) + '">' : pk && kid ? '<img class="wp-th" alt="" data-kimg="' + kid + '">' : '') + '<div class="wp-in">' + esc(c.product) + '</div>' + (pk ? '<div class="wp-is"><small>' + (own ? 'чиний олсон' : 'түргэн харц') + '</small></div>' : '<div class="wp-is' + (c.line_ok ? ' hi' : '') + '">' + n(c.total) + '<small> / 80</small></div>') + '</div>';
    if (has(c.job)) h += '<div class="wp-job">' + esc(c.job) + '</div>';
    h += (pk ? (kf((c.val || {}).facts) ? '<div class="wp-val">' + kf((c.val || {}).facts) + '</div>' : '') : tags(c) + bars(c) + val(c)) + fin(c) + proofs(c);
    if (typeof ssSimBlock === 'function') h += ssSimBlock(c);   /* SIM 12/08: 1000 хүний самбар — эцсийн шалгалтын карт бүрт */
    h += '<div class="wp-ac">' + (v ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">▶ Бичлэг</a>' : '') + (s ? '<a class="wp-a2" href="' + esc(s) + '" target="_blank" rel="noopener">Эх сурвалж</a>' : '');
    if (rate) h += '<input class="wp-why" placeholder="Шалтгаан (заавал биш)" maxlength="300"><input class="wp-pc" inputmode="numeric" placeholder="%" maxlength="3"><button data-save="' + n(c.id) + '">Хадгалах</button>';
    else if (own) h += '<span class="wp-sm">чиний оруулсан бараа</span>';
    else if (pk) h += '<span class="wp-sm">чи «Сонирхолтой» гэсэн' + (has(c.owner_why) ? ' · ' + esc(c.owner_why) : '') + '</span>';
    else h += '<span class="wp-sm">чиний үнэлгээ ' + n(c.owner_pct) + '%' + (has(c.owner_why) ? ' · ' + esc(c.owner_why) : '') + '</span>';
    return h + '</div><div class="wp-ot"></div></div>';
  };

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Бараа хайлт</title><style>' + CSS + '</style></head><body><div class="w">');
  if (typeof ssSimCss === 'function') o(ssSimCss());   /* SIM 12/08 */
  o(typeof ssNav === 'function' ? ssNav('mine', themeQ) : '');
  o('<div class="wp">');

  // ── 7 алхмын тууз (хоёр хуудсанд ижил; энд 1–4 тодорно)
  const tq = themeQ ? '&theme=' + themeQ : '';
  o(typeof ssFlow === 'function' ? ssFlow(P, finals, 'mine', themeQ) : '');   /* MV: Хайлт ↔ Тест нэг 7 алхмын тууз (eval.js) */

  // ── дүгнэлт
  const runBad = lastRun && lastRun.ok === false;
  let t1, t2, hc = 'var(--good)';
  if (n(P.owner_wait) > 0) { t1 = num(P.owner_wait) + ' бараа чиний нүдийг хүлээж байна'; t2 = 'Бичлэгийг үзээд «би худалдагч биш байсан бол авах байсан уу» гэдэг хувиа өг. 70+ бол эцсийн шалгалт руу орно.'; }
  else if (n(P.proofs_wait) > 0) { t1 = num(P.proofs_wait) + ' нотолгоо «Мөн / Биш» хүлээж байна'; t2 = 'Монголд зарагдаж буй гэх пост бүрийн зургийг манай бараатай харьцуулаад нэг товч дар.'; }
  else if (A(finals).some((c) => (c.fin || {}).ready && !(c.fin || {}).test_id)) { const rd = A(finals).filter((c) => (c.fin || {}).ready && !(c.fin || {}).test_id);  /* MU */ t1 = rd.length + ' бараа тестэд бэлэн: ' + rd.map((c) => esc(c.product)).join(', '); t2 = 'Ашиг ба Монголын шалгалт давсан. Ялах магадлал ба 3 мэргэжилтний дүгнэлттэйгээ «Тест» хуудсанд шийдвэр хүлээж байна.'; }  /* MS */
  else if (A(finals).some((c) => has((c.eval || {}).p) && !(c.fin || {}).ready && !has((c.fin || {}).sell_mnt))) { const pr = A(finals).filter((c) => has((c.eval || {}).p) && !(c.fin || {}).ready && !has((c.fin || {}).sell_mnt));  /* MZ */
    t1 = pr.length + ' бараа чиний зарах үнийг хүлээж байна'; t2 = 'Судлаач үнэлсэн: ' + pr.map((c) => esc(c.product) + ' ' + n(c.eval.p) + '%').join(', ') + '. Доорх «Эцсийн шалгалтад» хэсэгт үнээ бичвэл ашиг бодогдож, «Тест» хуудсанд шийдвэрт орно.'; }
  else if (n(P.final) > 0) { t1 = num(P.final) + ' бараа эцсийн шалгалтад байна'; t2 = '1688-ийн өртөг ба Монголын шалгалт хийгдэж байна. Бэлэн болмогц Telegram-аар мэдэгдэж, энд «тестэд бэлэн» гэж гарна — тест эхлүүлэх эсэхийг чи шийднэ, тэгээд «Тест» хуудсанд орно.'; hc = 'var(--f3)'; }
  else { t1 = 'Одоогоор чамаас хүлээж буй зүйл алга'; t2 = 'Гол цөөрөмд ' + num(P.pond_left) + ' бараа карт хийлгэхээр хүлээж байна. Дараагийн ажиллагааны дараа энд гарна.'; hc = 'var(--ln2)'; }
  if (runBad) hc = 'var(--warn)';
  o('<div class="wp-hero" style="--hc:' + hc + '"><div class="wp-hx"><div class="wp-t1">' + t1 + '</div><div class="wp-t2">' + t2 + (runBad ? ' <b style="color:var(--warn)">Сүүлийн ажиллагаа: ' + esc(lastRun.why) + '</b>' : '') + '</div></div>'
    + '<div class="wp-hw">шинэчилсэн ' + mdhm(d.generated_at) + '<br>сүүлийн ажиллагаа ' + (lastRun ? mdhm(lastRun.at) : 'алга') + '</div></div>');

  // ── KPI
  o('<div class="krow krow4">'
    + '<div class="k' + (n(P.owner_wait) > 0 ? ' good' : '') + '"><div class="kl">Чиний нүд хүлээж буй</div><div class="kv">' + num(P.owner_wait) + '</div><div class="ks">нэг дор хамгийн ихдээ 5 харагдана</div></div>'
    + '<div class="k"><div class="kl">Эцсийн шалгалтад</div><div class="kv">' + num(P.final) + '</div><div class="ks">чиний 70+ · нотолгоо хүлээж буй ' + num(P.proofs_wait) + '</div></div>'
    + '<div class="k' + (has(d.mae) && n(d.mae) > 15 ? ' warn' : '') + '"><div class="kl">Карт ба чиний зөрүү</div><div class="kv">' + (has(d.mae) ? '±' + num(d.mae) : '—') + '</div><div class="ks">' + (calib.length ? calib.length + ' үнэлгээ · хуучин загвар ±18' : 'үнэлгээ хараахан алга · хуучин загвар ±18') + '</div></div>'
    + '<div class="k' + (runBad ? ' warn' : '') + '"><div class="kl">Сүүлийн ажиллагаа</div><div class="kv">' + (lastRun ? num(lastRun.min) + ' мин' : '—') + '</div><div class="ks">' + (lastRun ? num(lastRun.calls) + ' дуудлага · төсөв ' + num(lastRun.budget) + ' мин' : 'шинэ урсгал хараахан ажиллаагүй') + '</div></div></div>');

  o('<div class="wp-cd" id="wp-peek" style="display:none"></div>');
  /* MV: эзний өөрөө олсон бараа → шууд эцсийн шалгалт (1688 · Монгол) → үнэлгээ → «Тест» хуудас */
  o('<div class="wp-cd wp-own"><div class="wp-ch"><b>➕ Өөрийн олсон бараа</b><span>FB, IG, TikTok-оос олсон барааны холбоосыг оруул — систем 1688, Монголын шалгалт, ялах магадлалыг гаргана</span></div>'
    + '<div class="wp-of"><input class="wp-on" maxlength="120" placeholder="Барааны нэр (жишээ: USB халаадаг нөмрөг)"><input class="wp-ou" maxlength="400" placeholder="Холбоос — https://…"><input class="wp-onote" maxlength="300" placeholder="Яагаад сонирхсон бэ (заавал биш)"><button data-oadd="1">Нэмэх</button></div>'
    + '<div class="wp-ot"></div></div>');
  /* PF (2026-12-10): «Мөн / Биш» хүлээж буй нотолгоо — карт аль ч шатанд (Тест рүү шилжсэн ч) энд харагдана.
     Өмнө нь «Тест» руу шилжсэн картын пост харагддаггүй тул эзэн «юу ч харагдахгүй» гэж хэлсэн. */
  const pendP = finals.filter((c) => A(c.proofs).some((p) => !has(p.v)));
  if (pendP.length) {
    o('<div class="wp-cd" id="proofs"><div class="wp-ch"><b>«Мөн / Биш» — таны шийдвэр хүлээж байна</b><span>Монголд зарж буй пост манай бараатай ижил бол «Мөн», өөр бол «Биш»</span></div>');
    pendP.forEach((c) => o('<div class="wp-it"><div class="wp-ih"><div class="wp-in">' + esc(c.product) + '</div></div>' + proofs(c) + '</div>'));
    o('</div>');
  }
  o('<div class="wp-g2"><div class="wp-col">');
  // ── чиний нүд
  o('<div class="wp-cd"><div class="wp-ch"><b>Чиний нүд хэрэгтэй</b><span>бичлэгийг үзээд хувиа өг · 70+ бол эцсийн шалгалт</span></div>');
  if (cards.length) cards.forEach((c) => o(card(c, true)));
  else o('<div class="wp-emp">Одоогоор карт алга.</div>');
  o('<div class="wp-sm">○ = нотолгооны холбоосгүй шалгуур, 5-аас дээш оноо авч чадахгүй. Улаан зураас = 6-аас доош. Түр шугам (сэдэл ≥ 8 · хэрэглээ ≥ 6 · онцгой ≥ 6 · үнэ цэнэ ≥ 7) одоохондоо зөвхөн тэмдэг — бараа хаахгүй.</div></div>');
  // ── эцсийн шалгалт + Монголын нотолгоо
  if (finals.length) {
    o('<div class="wp-cd"><div class="wp-ch"><b>Эцсийн шалгалтад</b><span>чиний 70+ · зарах үнээ тогтоо · Монголын постын зураг гарвал «Мөн / Биш» дар</span></div>');
    const STG = (c) => (typeof ssStage === 'function' ? ssStage(c) : 'check');   /* MV */
    finals.filter((c) => STG(c) === 'check').forEach((c) => o(card(c, false)));
    const moved = finals.filter((c) => STG(c) !== 'check');
    if (moved.length) o('<div class="wp-sm" style="margin-top:10px"><b>«Тест» хуудас руу шилжсэн</b></div>' + moved.map((c) => { const e = c.eval || {}, st = STG(c);
      return '<a class="wp-lr" style="color:inherit;text-decoration:none" href="/board/?view=tests' + tq + '"><span>' + esc(c.product) + '</span><b>'
        + (st === 'test' ? 'тестэд орсон' : st === 'evalwait' ? 'үнэлгээ хийгдэж байна' : has(e.p) ? 'ялах магадлал ' + n(e.p) + '% · шийдвэр хүлээж байна' : esc(e.gate || 'шийдвэр')) + ' →</b></a>'; }).join(''));
    o('<div class="wp-sm">Зөвхөн чиний «Мөн» гэсэн пост зарагчийн тоонд орно. 5-аас олон «Мөн» бол бараа ханасанд тооцогдоно.</div></div>');
  }
  o('</div><div class="wp-col">');
  // ── юүлүүр
  const fmax = Math.max(n(P.backlog), 1);
  const frow = (l, v) => '<div class="wp-fr"><span>' + l + '</span><div class="wp-tr"><i style="width:' + Math.max(2, Math.round(n(v) / fmax * 100)) + '%"></i></div><em>' + num(v) + '</em></div>';
  o('<div class="wp-cd"><div class="wp-ch"><b>Юүлүүр</b><span>одоо хаана хэд байна</span></div><div class="wp-fn">'
    + frow('Шинэ, уншаагүй', P.backlog) + frow('Гол цөөрөмд (шүүлтүүр давсан)', P.pond_left) + frow('Карт (7 хоног)', P.cards_7d) + frow('Чиний нүд хүлээж буй', P.owner_wait) + frow('Эцсийн шалгалтад', P.final)
    + '</div><div class="wp-sm">Шүүлтүүр нь SQL — token зарцуулахгүй. Хэрэглээний гоо сайхан, хувцас, хүүхдийн бараа, тоглоом, нарийн хобби «нээлттэй эгнээ»-нд (20%) орно.</div></div>');
  // ── тохируулга
  o('<div class="wp-cd"><div class="wp-ch"><b>Карт чиний нүдтэй таарч байна уу</b><span>цэг бүр = чиний үнэлсэн бараа</span></div>');
  if (calib.length) {
    let sv = '<svg class="wp-sv" viewBox="0 0 420 190" role="img" aria-label="Картын оноо ба эзний үнэлгээ"><line x1="44" y1="150" x2="404" y2="150" stroke="var(--ln2)"/><line x1="44" y1="14" x2="44" y2="150" stroke="var(--ln2)"/>'
      + '<line x1="44" y1="150" x2="404" y2="14" stroke="var(--gold-ln)" stroke-dasharray="4 4"/><text x="224" y="182" text-anchor="middle" font-size="11.5" fill="var(--mut)">Картын оноо (0–80)</text>'
      + '<text x="12" y="84" font-size="11.5" fill="var(--mut)" transform="rotate(-90 12 84)" text-anchor="middle">Чиний %</text><text x="44" y="164" text-anchor="middle" font-size="11" fill="var(--mut)">0</text>'
      + '<text x="404" y="164" text-anchor="middle" font-size="11" fill="var(--mut)">80</text><text x="38" y="18" text-anchor="end" font-size="11" fill="var(--mut)">100</text>';
    calib.forEach((p) => { sv += '<circle cx="' + Math.round(44 + Math.min(80, n(p[0])) / 80 * 360) + '" cy="' + Math.round(150 - Math.min(100, n(p[1])) / 100 * 136) + '" r="4.5" fill="var(--f3)" opacity=".85"><title>' + esc(p[2]) + '</title></circle>'; });
    o(sv + '</svg><div class="wp-sm">Тасархай шугам дээр байвал таарч байна. Хуучин загварын холбоо 0.34 байсан.</div>');
  } else o('<div class="wp-emp">Чи эхний картуудыг үнэлмэгц энд цэгүүд гарна. Карт нь чиний үнэлгээнээс ӨМНӨ хадгалагддаг тул шударга харьцуулалт болно.</div>');
  o('</div>');
  // ── ажиллагаа
  o('<div class="wp-cd"><div class="wp-ch"><b>Ажиллагаа</b><span>төсөвт хугацаандаа хүрсэн эсэх</span></div>');
  if (runs.length) runs.forEach((r) => o('<div class="wp-lr"><span>' + mdhm(r.at) + ' · ' + esc(r.task) + ' · ' + num(r.calls) + ' дуудлага' + (r.ok === false ? ' · ' + esc(r.why) : '') + '</span><b class="' + (r.ok === false ? 'r' : 'g') + '">' + num(r.min) + ' / ' + num(r.budget) + ' мин</b></div>'));
  else o('<div class="wp-emp">Шинэ урсгалын ажиллагаа хараахан бүртгэгдээгүй. Хуваарьт хайлт унтраалттай.</div>');
  o('<div class="wp-sm">Төсвийн 70%-д хүрээгүй зогссон ажиллагаа улаанаар гарна (цөөрөм үнэхээр хоосон бол тооцохгүй — үүнийг DB шалгана).</div></div>');
  o('</div></div>');

  // ── дэлгэрэнгүй
  o('<details class="wp-dt"><summary>Дэлгэрэнгүй — хаагдсан бараа шалтгаантайгаа (' + closed.length + '), шалгуурын тайлбар</summary>');
  closed.forEach((c) => o('<div class="wp-lr"><span>' + esc(c.product) + (has(c.why) ? ' — ' + esc(c.why) : '') + '</span><b>' + (has(c.pct) ? 'чи ' + n(c.pct) + '% · ' : '') + 'карт ' + n(c.total) + '</b></div>'));
  o('<p>Winning бараа = эхлэхээс өмнө бичсэн шугамтай зарын тестэд ялж, 10 дахь өдөр ч зарагдаж буй бараа. Карт нь зөвхөн таамаглана: 8 шалгуур, 0–10, шалгуур бүр нотолгооны холбоостой. Улаан туг (уудаг, суурилуулалт, зөвхөн AI бичлэг, аюулгүй байдал, баяр ойртсон) → шууд хаагдана. Монголын шалгалт зөвхөн чиний 70+ өгсөн бараанд хийгдэнэ, ашгийн шал 35,000₮.</p>'
    + '<p>Хуучин хуудас: <a href="/board/?view=mine_old' + tq + '" style="color:var(--gold)">?view=mine_old</a></p></details>');

  o('</div>');
  // ── үйлдэл
  o('<script>(function(){var root=document.querySelector(".wp");if(!root)return;'
    + 'function say(el,msg,bad){if(!el)return;el.className="wp-ot on"+(bad?" bad":"");el.textContent=(bad?"⚠️ ":"✅ ")+msg}'
    + 'function fresh(){setTimeout(function(){if(window.ssRefresh)window.ssRefresh();else location.reload()},1600)}'
    + 'root.querySelectorAll("button[data-save]").forEach(function(b){b.addEventListener("click",function(){'
    + 'var card=b.closest(".wp-it"),inp=card.querySelector("input.wp-pc"),wy=card.querySelector("input.wp-why"),out=card.lastElementChild,v=(inp.value||"").trim();'
    + 'if(!/^[0-9]{1,3}$/.test(v)||+v>100){say(out,"0–100 хооронд бүхэл тоо оруул",true);inp.focus();return}'
    + 'if(!window.ssRpc){say(out,"Хуудсаа дахин ачаална уу",true);return}'
    + 'b.disabled=true;var tx=b.textContent;b.textContent="…";'
    + 'window.ssRpc("wp_eye_save",{id:b.getAttribute("data-save"),pct:v,why:wy?wy.value:""}).then(function(j){if(!j||j.ok===false)throw new Error((j&&j.error)||"алдаа");'
    + 'b.textContent="✓";inp.disabled=true;if(wy)wy.disabled=true;say(out,j.msg||"Хадгаллаа");fresh()})'
    + '.catch(function(x){b.disabled=false;b.textContent=tx;say(out,x.message,true)})})});'
    + 'root.querySelectorAll("button[data-pv]").forEach(function(b){b.addEventListener("click",function(){'
    + 'var box=b.closest(".wp-pf"),out=box.querySelector(".wp-ot"),bs=box.querySelectorAll("button[data-pv]");'
    + 'if(!window.ssRpc){say(out,"Хуудсаа дахин ачаална уу",true);return}'
    + 'bs.forEach(function(x){x.disabled=true});'
    + 'window.ssRpc("wp_proof_save",{id:b.getAttribute("data-pid"),v:b.getAttribute("data-pv")}).then(function(j){if(!j||j.ok===false)throw new Error((j&&j.error)||"алдаа");say(out,j.msg||"Хадгаллаа");fresh()})'
    + '.catch(function(x){bs.forEach(function(y){y.disabled=false});say(out,x.message,true)})})});'
    + 'function fmt(x){return String(Math.round(x)).replace(/\\B(?=(\\d{3})+(?!\\d))/g,",")}'
    + 'root.querySelectorAll(".wp-pr").forEach(function(box){var inp=box.querySelector("input.wp-sell"),pp=box.querySelector(".wp-pp"),bt=box.querySelector("button[data-price]"),out=box.querySelector(".wp-ot"),land=+box.getAttribute("data-land");'
    + 'if(!inp||!bt)return;function raw(){return(inp.value||"").replace(/[^0-9]/g,"")}'
    + 'inp.addEventListener("input",function(){var v=raw();inp.value=v?fmt(+v):"";if(v.length<4){pp.textContent="ашиг —";pp.style.color="";return}'
    + 'var p=+v-land-7000;pp.textContent="ашиг "+fmt(p)+"₮"+(p>=35000?" ✓":" — шалнаас доош");pp.style.color=p>=35000?"var(--good)":"var(--crit)"});'
    + 'bt.addEventListener("click",function(){var v=raw();if(!/^[0-9]{4,7}$/.test(v)){say(out,"Үнээ бүхэл тоогоор оруул (жишээ 89,000)",true);inp.focus();return}'
    + 'if(!window.ssRpc){say(out,"Хуудсаа дахин ачаална уу",true);return}'
    + 'bt.disabled=true;var tx=bt.textContent;bt.textContent="…";'
    + 'window.ssRpc("wp_price_save",{id:bt.getAttribute("data-price"),sell_mnt:v}).then(function(j){if(!j||j.ok===false)throw new Error((j&&j.error)||"алдаа");bt.textContent="✓";say(out,j.msg||"Хадгаллаа");fresh()})'
    + '.catch(function(x){bt.disabled=false;bt.textContent=tx;say(out,x.message,true)})})});'
    + 'root.querySelectorAll("button[data-oadd]").forEach(function(b){b.addEventListener("click",function(){var c=b.closest(".wp-own"),ot=c.querySelector(".wp-ot"),nm=c.querySelector(".wp-on").value.trim(),u=c.querySelector(".wp-ou").value.trim(),nt=c.querySelector(".wp-onote").value.trim();if(!nm&&!u){say(ot,"Нэр эсвэл холбоос оруул",true);return}if(u&&!/^https?:\\/\\//i.test(u)){say(ot,"Холбоос https://-ээр эхлэх ёстой",true);return}b.disabled=true;window.ssRpc("wp_owner_add",{product:nm,url:u,note:nt}).then(function(j){if(!j||j.ok===false)throw new Error((j&&j.error)||"алдаа");say(ot,"Нэмэгдлээ — дараагийн ажиллагаа (өдөр бүр 15:07) эсвэл Claude шалгана, Telegram мэдэгдэл ирнэ");fresh()}).catch(function(x){b.disabled=false;say(ot,String(x.message||x),true)})})});'
    + 'if(window.ssSimBind)window.ssSimBind(root,function(){fresh()});'   /* SIM 12/08 */
    + 'if(window.wpPeekMount)window.wpPeekMount(root);'
    + 'if(window.ssRpc)root.querySelectorAll("img[data-kimg]").forEach(function(im){window.ssRpc("wp_peek_img",{id:im.getAttribute("data-kimg")}).then(function(j){if(j&&typeof j.img==="string"&&(j.img.indexOf("data:image/")===0||j.img.indexOf("https://")===0))im.src=j.img;else im.style.display="none"}).catch(function(){im.style.display="none"})});'
    + 'if(window.ssRpc)root.querySelectorAll("img[data-pimg]").forEach(function(im){window.ssRpc("wp_proof_img",{id:im.getAttribute("data-pimg")}).then(function(j){'
    + 'if(j&&typeof j.img==="string"&&(j.img.indexOf("data:image/")===0||j.img.indexOf("https://")===0))im.src=j.img;else im.parentNode.textContent="зураг ачаалагдсангүй"}).catch(function(){im.parentNode.textContent="зураг ачаалагдсангүй"})});'
    + '})();</scr' + 'ipt>');
  o('</div></body></html>');
  return out.join('');
}

/* 7 алхмын тууз — «Тест» хуудсанд (блок MA2, 2026-11-30). Өгөгдөл: tests view-ийн extra «wp» → wp_page().pipe. «Хайлт» хуудас өөрийн туузаа зурна (1–4 тод), энд 5–7 тод. */
function ssPipe(P, themeQ) {
  if (!P) return '';
  var n = function (v) { return (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v)).toLocaleString('en-US'); };
  var m = '/board/?view=mine' + (themeQ ? '&theme=' + themeQ : '');
  var S = [['1 · Цөөрөм', n(P.backlog), 'шинэ, уншаагүй бараа', 0, m], ['2 · Шүүлтүүр', n(P.pond_left), 'гол цөөрөмд · 0 token', 0, m], ['3 · Карт', n(P.cards_7d), 'сүүлийн 7 хоногт', 0, m],
    ['4 · Чиний нүд', n(P.owner_wait), 'хүлээж байна', 0, m], ['5 · Эцсийн шалгалт', n(P.final), '1688 өртөг · Монгол', 1, m], ['6 · Тест', n(P.testing), 'явж байгаа', 1, ''], ['7 · Дүн', n(P.won) + ' / ' + n(P.tested), 'ялсан / туршсан', 1, '']];
  return '<style>.wp-pipe{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:0 0 14px}'
    + '.wp-st{background:var(--s1);border:1px solid var(--ln);border-radius:11px;padding:9px 10px 8px;min-width:0;opacity:.55;display:block}.wp-st.on{opacity:1;border-color:var(--gold-ln);background:var(--gold-a)}'
    + '.wp-st u{text-decoration:none;display:block;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.wp-st b{display:block;font-size:19px;font-weight:700;margin-top:3px;font-variant-numeric:tabular-nums;line-height:1.1}'
    + '.wp-st i{font-style:normal;display:block;font-size:10.5px;color:var(--ink2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '@media(max-width:900px){.wp-pipe{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:520px){.wp-pipe{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>'
    + '<div class="wp-pipe">' + S.map(function (s) { return (s[4] ? '<a href="' + s[4] + '" ' : '<div ') + 'class="wp-st' + (s[3] ? ' on' : '') + '"><u>' + s[0] + '</u><b>' + s[1] + '</b><i>' + s[2] + '</i>' + (s[4] ? '</a>' : '</div>'); }).join('') + '</div>';
}

/* «Түргэн харц» (блок MG, 2026-11-30). Хайгч өргөн тороор авчирсан нэр дэвшигчийг эзэн зургаар нь 2 секундэд шийднэ.
   Өгөгдөл: wp_peek_list (зурагтайгаа, хуудас ачаалсны дараа) · «Сонирхолтой / Үгүй» → wp_peek_save. «Сонирхолтой» = эцсийн шалгалтад (wp_card, lane peek). */
function wpPeekMount(root) {
  var box = root && root.querySelector('#wp-peek');
  if (!box || !window.ssRpc) return;
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var http = function (u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; };
  var has = function (v) { return v !== null && v !== undefined && v !== ''; };
  var facts = function (f) {
    f = f || {}; var a = [];
    if (has(f.price_usd)) a.push('$' + esc(f.price_usd));
    if (has(f.sold_7d)) a.push('7 хоногт ' + esc(f.sold_7d));
    if (has(f.sold_total)) a.push('нийт ' + esc(f.sold_total));
    if (has(f.listed_days)) a.push(esc(f.listed_days) + ' хоногийн');
    return a.join(' · ');
  };
  var left = 0, yes = 0, no = 0;
  var head = function () {
    return '<div class="wp-ch"><b>Түргэн харц</b><span>зургийг хараад шийд · «Сонирхолтой» гэсэнд л 1688 ба Монголын шалгалт хийгдэнэ · хүлээж буй <b id="wp-kw">' + left + '</b> · 7 хоногт сонгосон ' + yes + ' / хассан ' + no + '</span></div>';
  };
  var draw = function (d) {
    var it = Array.isArray(d.items) ? d.items : [], st = d.stats || {};
    left = it.length; yes = Number(st.yes_7d) || 0; no = Number(st.no_7d) || 0;
    if (!left && !yes && !no) { box.style.display = 'none'; return; }
    var h = head();
    if (!left) h += '<div class="wp-emp">Шинэ харц алга — дараагийн ажиллагаа (өдөр бүр 15:07) авчирна.</div>';
    else {
      h += '<div class="wp-k">';
      it.forEach(function (p) {
        var im = typeof p.img === 'string' && p.img.indexOf('data:image/') === 0 ? p.img : '', f = facts(p.facts), s = http(p.src), v = http(p.video);
        h += '<div class="wp-kt" data-kid="' + (Number(p.id) || 0) + '"><div class="wp-ki">' + (im ? '<img alt="" src="' + esc(im) + '">' : 'зураггүй') + '</div><div class="wp-kb">'
          + '<div class="wp-kn">' + esc(p.product) + '</div>' + (has(p.hook) ? '<div class="wp-kh">' + esc(p.hook) + '</div>' : '')
          + '<div class="wp-kf">' + f + (f ? ' · ' : '') + esc(p.cat) + (v ? ' · <a href="' + esc(v) + '" target="_blank" rel="noopener">▶ бичлэг</a>' : '') + (s ? ' · <a href="' + esc(s) + '" target="_blank" rel="noopener">эх ↗</a>' : '') + '</div>'
          + '<div class="wp-ka"><button class="wp-ky" data-kv="yes">Сонирхолтой</button><button data-kv="no">Үгүй</button></div><div class="wp-km"></div></div></div>';
      });
      h += '</div><div class="wp-sm">Эргэлзвэл «Үгүй». «Сонирхолтой» гэсэн бараа доорх «Эцсийн шалгалтад» жагсаалтад орж, дараагийн ажиллагаа өртөг ба Монголын зарагчдыг шалгана.</div>';
    }
    box.innerHTML = h; box.style.display = '';
    box.querySelectorAll('button[data-kv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.closest('.wp-kt'), bs = t.querySelectorAll('button'), msg = t.querySelector('.wp-km');
        bs.forEach(function (x) { x.disabled = true; });
        window.ssRpc('wp_peek_save', { id: t.getAttribute('data-kid'), v: b.getAttribute('data-kv') }).then(function (j) {
          if (!j || j.ok === false) throw new Error((j && j.error) || 'алдаа');
          t.classList.add('out'); left -= 1;
          var w = box.querySelector('#wp-kw'); if (w) w.textContent = left;
          setTimeout(function () {
            t.remove();
            if (left <= 0) { if (window.ssRefresh) window.ssRefresh(); else location.reload(); }
          }, 350);
        }).catch(function (x) { bs.forEach(function (y) { y.disabled = false; }); msg.textContent = '⚠️ ' + x.message; });
      });
    });
  };
  window.ssRpc('wp_peek_list', {}).then(function (j) { if (j && j.ok) draw(j); }).catch(function () {});
}
