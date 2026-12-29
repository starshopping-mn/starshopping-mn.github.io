/* Самбар · WIN PRODUCT → «Хайлт» таб (блок WP4, 2026-12-29 — эзэн 13:11: «хамгийн чухал нь win pro хуудас»; 12/28: «нэг харсан бараагаа дахиад харж байх юм»).
   Өгөгдөл: ?view=mine → board_read 'wf2' → wf_search(). Бүх тоо DB-ийн мөрөөс (wf_item, wf_cat, agent_runs, win_verdict). Зөвхөн УНШИНА.
   Дараалал: дүгнэлт → 4 тоо → юүлүүр ба «яагаад унасан» → ангиллын газрын зураг → сүүлд үзсэн бараа → ажилтнууд → дүрэм (хураасан). */
function renderWf(DATA, QUERY) {
  const d = DATA || {}, Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const A = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const url = (s) => (typeof s === 'string' && /^https:\/\//.test(s) ? s : '');
  const iso = (s) => new Date(new Date(s).getTime() + 8 * 3600e3).toISOString();
  const ub = (s) => { if (!s) return '—'; const t = iso(s); return t.slice(5, 10).replace('-', '/') + ' ' + t.slice(11, 16); };
  const when = (s) => { if (!s) return '—'; const t = iso(s), now = iso(Date.now()), tm = iso(Date.now() + 864e5), ys = iso(Date.now() - 864e5), k = t.slice(0, 10), h = t.slice(11, 16);
    return k === now.slice(0, 10) ? h : k === tm.slice(0, 10) ? 'маргааш ' + h : k === ys.slice(0, 10) ? 'өчигдөр ' + h : t.slice(5, 10).replace('-', '/') + ' ' + h; };
  const mnt = (v) => Math.round(n(v)).toLocaleString('en-US') + '₮';
  const cut = (s, m) => { s = String(s || '').trim(); if (s.length <= m) return s; const c = s.slice(0, m), i = c.lastIndexOf(' '); return (i > m * 0.6 ? c.slice(0, i) : c).replace(/[\s,;:(·—-]+$/, '') + '…'; };
  const out = [], o = (s) => out.push(s);
  const C = d.cur || {}, P = d.prev || {}, M = d.cats || {}, R = d.rules || {}, F = A(d.fails), AG = A(d.agents), RC = A(d.recent), days = n(d.days) || 7;

  const CSS = '.w{max-width:1200px;margin:0 auto;padding:14px 16px 60px}'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.hw{display:flex;flex-direction:column;gap:14px;margin-top:6px;--hb:var(--f3);--ha:color-mix(in srgb,var(--mut) 36%,var(--s1))}'
    + '.hw .hvd{background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--good);border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.45}.hw .hvd.warn{border-left-color:var(--warn)}.hw .hvd.crit{border-left-color:var(--crit)}.hw .hvd small{display:block;font-size:13.5px;color:var(--mut);margin-top:3px}'
    + '.hw .krow4{--c:4;margin:0}@media(max-width:620px){.hw .krow4{--c:2}}'
    + '.hw .hg2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}@media(max-width:900px){.hw .hg2{grid-template-columns:minmax(0,1fr)}}'
    + '.hw .hcd{background:var(--s1);border:1px solid var(--ln);border-radius:14px;padding:16px 18px;min-width:0}.hw .hcd h3{margin:0;font-size:14.5px;line-height:1.35}.hw .hcd p{margin:3px 0 0;font-size:13px;line-height:1.45;color:var(--mut)}'
    + '.hw .hbs{margin-top:12px;display:grid;gap:11px}.hw .hbr{display:grid;grid-template-columns:148px minmax(0,1fr) 34px;gap:2px 12px;align-items:center;font-size:13.5px;line-height:1.3}.hw .hbr b{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}'
    + '.hw .hbr .hbt{display:grid;gap:3px}.hw .hbr i{display:block;height:12px;border-radius:0 4px 4px 0;background:var(--hb);min-width:2px}.hw .hbr i.pv{height:5px;background:var(--ha)}.hw .hbr.one i{height:12px}.hw .hbr.oth i{background:var(--ha)}'
    + '.hw .hlg{display:flex;gap:4px 16px;flex-wrap:wrap;font-size:12.5px;color:var(--mut);margin-top:12px}.hw .hlg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px;background:var(--hb)}.hw .hlg i.pv,.hw .hlg i.s0{background:var(--ha)}'
    + '.hw .hmp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px 26px;margin-top:14px}@media(max-width:980px){.hw .hmp{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.hw .hmp{grid-template-columns:minmax(0,1fr)}}'
    + '.hw .hmr{display:flex;justify-content:space-between;gap:12px;align-items:center;font-size:13px;line-height:1.3;padding-bottom:8px;border-bottom:1px solid var(--ln3)}.hw .hcl{display:flex;flex-wrap:wrap;gap:3px;justify-content:flex-end;flex:none;max-width:135px}'
    + '.hw .hcl i{width:12px;height:12px;border-radius:3px;background:var(--ha);opacity:.62}.hw .hcl i.s2{background:var(--hb);opacity:1}.hw .hcl i.s1,.hw .hlg i.s1{background:linear-gradient(135deg,var(--hb) 50%,var(--ha) 50%);opacity:1}'
    + '.hw details{border-top:1px solid var(--ln3);margin-top:13px;padding-top:11px}.hw summary{cursor:pointer;font-weight:650;font-size:13px}.hw .hnm{font-size:13px;line-height:1.55;margin-top:9px;display:grid;gap:7px}.hw .hnm b{font-weight:650}.hw .hnm em{font-style:normal;color:var(--mut)}'
    + '.hw .hls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}@media(max-width:980px){.hw .hls{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.hw .hls{grid-template-columns:minmax(0,1fr)}}'
    + '.hw .hit{display:grid;grid-template-columns:72px minmax(0,1fr);gap:11px;align-items:start;border:1px solid var(--ln);border-radius:11px;padding:9px;min-width:0;color:inherit;text-decoration:none;background:var(--s1)}.hw a.hit:hover{border-color:var(--gold)}'
    + '.hw .hit img,.hw .hph{width:72px;height:72px;box-sizing:border-box;object-fit:cover;border-radius:8px;border:1px solid var(--ln);background:var(--s2);display:block}.hw .hph{display:grid;place-items:center;color:var(--mut);font-size:11px;text-align:center;line-height:1.25}'
    + '.hw .hit b{font-size:13.5px;font-weight:650;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.hw .hit small{display:block;font-size:12.5px;line-height:1.4;color:var(--mut);margin-top:4px}'
    + '.hw .hch{display:inline-block;font-size:11.5px;font-weight:700;line-height:1.35;padding:2px 9px;border-radius:999px;margin-top:5px;background:var(--s2);color:var(--ink2);white-space:nowrap}.hw .hch.g{background:var(--good-a);color:var(--good)}.hw .hch.i{background:var(--blue-a);color:var(--f3)}.hw .hch.y{background:var(--warn-a);color:var(--warn)}.hw .hch.r{background:var(--crit-a);color:var(--crit)}'
    + '.hw .hag{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1.2fr) minmax(0,.8fr);gap:3px 18px;align-items:center;padding:11px 0;border-bottom:1px solid var(--ln3);font-size:13.5px;line-height:1.4}.hw .hag:first-of-type{margin-top:6px}.hw .hag:last-of-type{border-bottom:0;padding-bottom:0}.hw .hag b{font-weight:650}.hw .hag small{display:block;font-size:12.5px;color:var(--mut)}.hw .hag .htm{text-align:right;font-variant-numeric:tabular-nums}'
    + '@media(max-width:620px){.hw .hag{grid-template-columns:minmax(0,1fr);gap:5px}.hw .hag .htm{text-align:left}.hw .hbr{grid-template-columns:118px minmax(0,1fr) 30px}.hw .hcd{padding:14px 14px}}'
    + '.hw ul.hru{margin:9px 0 0;padding-left:18px;font-size:13px;line-height:1.55}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Хайлт</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Starshopping</div><div class="bs">win product · хайлт · ' + esc(ub(d.as_of)) + '</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('mine', themeQ) : '');
  o('<div class="hw">');
  if (!d.cur) { o('<div class="hvd warn"><b>Хайлтын өгөгдөл ирсэнгүй.</b><small>«Шинэчлэх» дарж дахин үзнэ үү.</small></div></div></div></body></html>'); return out.join(''); }

  // 1 · дүгнэлт ба 4 тоо
  o('<div class="hvd ' + (d.level === 'crit' ? 'crit' : d.level === 'warn' ? 'warn' : '') + '"><b>' + esc(d.head) + '</b><small>' + esc(d.sub) + '</small></div>');
  const k = (l, v, s) => '<div class="k"><div class="kl">' + l + '</div><div class="kv">' + v + '</div><div class="ks">' + s + '</div></div>', was = (v) => 'өмнөх ' + days + ' хоногт ' + n(v);
  o('<div class="krow krow4">' + k('Шинэ бараа үзсэн', n(C.seen), was(P.seen)) + k('Монголд ≤' + n(R.mn_max) + ' зарагчтай', n(C.mn_ok), was(P.mn_ok))
    + k('Судалгаа давсан', n(C.ready), was(P.ready)) + k('Тестэд бэлэн', n(d.next_n), 'нөөцөд ' + n(d.reserve_n) + ', «Шийдвэр» табд') + '</div>');

  // 2 · юүлүүр ба шалтгаан
  const ST = [['Шинэ бараа үзсэн', 'seen'], ['Монголын шалгалт давсан', 'mn_ok'], ['Гүн судалгаа давсан', 'ready'], ['Нэр дэвшсэн', 'cand']];
  const mx = Math.max(1, ...ST.map((s) => Math.max(n(C[s[1]]), n(P[s[1]])))), pc = (v, m) => Math.max(0, Math.round(1000 * n(v) / m) / 10);
  o('<div class="hg2"><div class="hcd"><h3>Хэдэн бараа хаана хүрсэн</h3><p>' + (n(C.seen) ? '100 бараанаас ' + Math.round(100 * n(C.ready) / n(C.seen)) + ' нь судалгаа давж байна' + (n(P.seen) ? ', өмнөх ' + days + ' хоногт ' + Math.round(100 * n(P.ready) / n(P.seen)) + ' байсан.' : '.') : 'Энэ хугацаанд шинэ бараа үзээгүй.') + '</p><div class="hbs">'
    + ST.map((s) => '<div class="hbr" title="' + esc(s[0]) + ': ' + n(C[s[1]]) + ', өмнөх ' + days + ' хоногт ' + n(P[s[1]]) + '"><span>' + s[0] + '</span><span class="hbt"><i style="width:' + pc(C[s[1]], mx) + '%"></i><i class="pv" style="width:' + pc(P[s[1]], mx) + '%"></i></span><b>' + n(C[s[1]]) + '</b></div>').join('')
    + '</div><div class="hlg"><span><i></i>Сүүлийн ' + days + ' хоног</span><span><i class="pv"></i>Өмнөх ' + days + ' хоног</span></div></div>');
  const main = F.filter((x) => x.k !== 'other').slice(0, 6), rest = F.filter((x) => main.indexOf(x) < 0).reduce((s, x) => s + n(x.n), 0), all = F.reduce((s, x) => s + n(x.n), 0), fm = Math.max(1, rest, ...main.map((x) => n(x.n)));
  o('<div class="hcd"><h3>Яагаад унасан</h3><p>' + (all ? 'Сүүлийн ' + days + ' хоногт ' + all + ' бараа хасагдсан.' : 'Энэ хугацаанд хасагдсан бараа алга.') + '</p><div class="hbs">'
    + main.map((x) => '<div class="hbr one"><span>' + esc(x.label) + '</span><span class="hbt"><i style="width:' + pc(x.n, fm) + '%"></i></span><b>' + n(x.n) + '</b></div>').join('')
    + (rest ? '<div class="hbr one oth"><span>Бусад шалтгаан</span><span class="hbt"><i style="width:' + pc(rest, fm) + '%"></i></span><b>' + rest + '</b></div>' : '') + '</div></div></div>');

  // 3 · ангиллын газрын зураг
  const G = A(M.groups);
  if (G.length) {
    const sn = ['ээлжээ хүлээж байна', 'уншиж байна', 'уншсан'];
    o('<div class="hcd"><h3>АНУ-ын ' + n(M.all) + ' ангиллаас ' + n(M.done) + '-ыг уншиж дууссан' + (n(M.part) ? ', ' + n(M.part) + '-ийг уншиж байна' : '') + '</h3><p>Нэг ангиллыг нэг л удаа уншдаг тул үзсэн бараа дахин орж ирэхгүй.' + (n(d.dups) ? ' Сүүлийн ' + days + ' хоногт давхардсан ' + n(d.dups) + ' барааг шууд алгассан.' : '') + (M.eta ? ' Одоогийн хурдаар бүгдийг ' + esc(M.eta) + ' гэхэд уншина.' : '') + '</p>'
      + '<div class="hmp">' + G.map((g) => '<div class="hmr"><span>' + esc(g.g) + '</span><span class="hcl">' + A(g.c).map((c) => '<i class="s' + n(c.s) + '" title="' + esc(c.n) + ', ' + sn[n(c.s)] + '"></i>').join('') + '</span></div>').join('') + '</div>'
      + '<div class="hlg"><span><i></i>Уншсан</span><span><i class="s1"></i>Уншиж байна</span><span><i class="s0"></i>Ээлжээ хүлээж байна</span></div>'
      + '<details data-keep="hcat"><summary>Ангиллын нэрс</summary><div class="hnm">' + G.map((g) => '<div><b>' + esc(g.g) + ':</b> ' + A(g.c).map((c) => (n(c.s) === 2 ? '✓ ' + esc(c.n) : '<em>' + esc(c.n) + (n(c.s) === 1 ? ' (уншиж байна)' : '') + '</em>')).join(', ') + '</div>').join('') + '</div></details></div>');
  }

  // 4 · сүүлд үзсэн бараа
  const CH = { rej: ['', 'Унасан'], cand: ['g', 'Нэр дэвшигч'], keep: ['i', 'Нөөцөд'], watch: ['y', 'Ажиглалтад'], judge: ['i', 'Шүүгч дээр'], deep: ['i', 'Судалж байна'], mn: ['i', 'Монголд шалгаж байна'], test: ['g', 'Тестэд'] };
  const item = (x) => { const c = CH[x.s] || ['', '—'], u = url(x.u), nm = String(x.n || '').replace(/\s*\([^)]*\)\s*$/, '') || String(x.n || '');
    return '<' + (u ? 'a href="' + esc(u) + '" target="_blank" rel="noopener"' : 'div') + ' class="hit" title="' + esc(x.n) + '">' + (url(x.img) ? '<img src="' + esc(url(x.img)) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="hph">зураг<br>алга</span>')
      + '<span><b>' + esc(cut(nm, 80)) + '</b><span class="hch ' + c[0] + '">' + c[1] + '</span><small>' + esc(cut(x.w, 105)) + '</small></span></' + (u ? 'a' : 'div') + '>'; };
  if (RC.length) o('<div class="hcd"><h3>Сүүлд үзсэн ' + RC.length + ' бараа</h3><p>Дээр нь дарвал эх бичлэг нээгдэнэ.</p><div class="hls">' + RC.slice(0, 9).map(item).join('') + '</div>'
    + (RC.length > 9 ? '<details data-keep="hrec"><summary>Үлдсэн ' + (RC.length - 9) + '-ийг харах</summary><div class="hls">' + RC.slice(9).map(item).join('') + '</div></details>' : '') + '</div>');

  // 5 · ажилтнууд
  if (AG.length) o('<div class="hcd"><h3>Хайж, шалгадаг ' + AG.length + ' ажилтан</h3><p>Сүүлийн 24 цагт хийсэн ажил.</p>' + AG.map((a) => '<div class="hag"><span><b>' + esc(a.n) + '</b><small>' + esc(a.what) + '</small></span><span>' + esc(a.line) + '</span><span class="htm">'
    + (a.late ? '<span class="hch r">Цагтаа ажиллаагүй</span>' : '') + '<small>Сүүлд ' + esc(when(a.at)) + '</small><small>Дараа ' + esc(when(a.next)) + '</small></span></div>').join('') + '</div>');

  // 6 · дүрэм
  o('<div class="hcd" style="padding:4px 18px 14px"><details data-keep="hrule" style="border:0;margin-top:0"><summary>Барааг ямар үед хасдаг вэ</summary><ul class="hru">'
    + '<li>Монголд ' + n(R.mn_max) + '-ээс олон дэлгүүр яг ижлийг нь зарж байвал.</li><li>Ширхэгээс ' + mnt(R.profit) + '-өөс бага ашиг үлдэх бол.</li><li>45 хоногт ' + n(R.units) + ' ширхэг зарагдах хүрээ байхгүй бол.</li>'
    + '<li>Уудаг, залгидаг, суурилуулах шаардлагатай эсвэл хэрэглэхэд аюултай бол.</li><li>Бичлэг, зурагт хямдхан харагдаж байвал, эсвэл жинхэнэ хүний бичлэг олдохгүй бол.</li></ul><p style="margin-top:8px">Уншиж дууссан ангиллыг ' + n(R.cat_days) + ' хоногийн дараа шинэ бараа гарсан эсэхээр л дахин шалгана.</p></details></div>');

  o('</div></div>');
  o('<script>(function(){function ph(i){var s=document.createElement("span");s.className="hph";s.innerHTML="зураг<br>алга";if(i.parentNode)i.replaceWith(s)}function bad(i){return i.complete&&!i.naturalWidth}var L=[].slice.call(document.querySelectorAll(".hw .hit img"));L.forEach(function(i){i.addEventListener("error",function(){ph(i)},{once:true})});setTimeout(function(){L.forEach(function(i){if(i.parentNode&&bad(i)&&i.getBoundingClientRect().top<innerHeight*2)ph(i)})},2500)})();</script>');
  o('</body></html>');
  return out.join('');
}
