/* Самбар · WIN PRODUCT → «Хайлт» таб (блок WF1, 2026-12-14 — эзэн 15:29: «хуудас бүр автоматжуулалттайгаа зохицсон, орход юу хийсэн, юу дуусаагүй нь мэдэгдэх»).
   Өгөгдөл: ?view=mine → board_read 'wf' → wf_board(). Зөвхөн УНШИНА.
   Урсгал: Хайгч (TikTok, 90 хоног) → Судлаач-МН (1 зарагч = OK, 2+ = хасна) → Судлаач-Гүн (1688 зургаар, үнэ, хүсэл) → Win менежер → Шийдвэр. */
function renderWf(DATA, QUERY) {
  const d = DATA || {};
  const Q = QUERY || {};
  const themeQ = Q.theme === 'dark' || Q.theme === 'light' ? Q.theme : '';
  const A = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
  const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  const has = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ub = (s) => { if (!s) return '—'; const t = new Date(new Date(s).getTime() + 8 * 3600e3).toISOString(); return t.slice(5, 10).replace('-', '/') + ' ' + t.slice(11, 16); };
  const kf = (v) => (!has(v) ? '—' : n(v) >= 1e6 ? (n(v) / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n(v) >= 1000 ? Math.round(n(v) / 1000) + 'K' : String(n(v)));
  const mnt = (v) => (has(v) ? Math.round(n(v)).toLocaleString('en-US') + '₮' : '—');
  const url = (s) => (typeof s === 'string' && /^https:\/\//.test(s) ? s : '');
  const ago = (s) => { if (!s) return null; return (Date.now() - new Date(s).getTime()) / 36e5; };
  const C = d.counts || {}, R = d.rules || {}, AG = A(d.agents);
  const out = []; const o = (s) => out.push(s);
  const SRC = { fyp: 'For You', tag: 'хэштэг', echotik: 'EchoTik', search: 'хайлт', owner: 'та' };

  const CSS = '.w{max-width:1200px;margin:0 auto;padding:14px 16px 60px}'
    + '.nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 6px}.nav a{padding:8px 14px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);text-decoration:none;font-size:13px;font-weight:600}.nav a.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
    + '.hf{display:flex;flex-direction:column;gap:14px;margin-top:6px}'
    + '.hf .vd{background:var(--s1);border:1px solid var(--ln);border-left:4px solid var(--gold);border-radius:12px;padding:13px 16px;font-size:15px;line-height:1.45}.hf .vd.bad{border-left-color:var(--crit)}'
    + '.hf .krow{margin:0}@media(max-width:620px){.hf .krow{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.hf .ags{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}@media(max-width:980px){.hf .ags{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.hf .ags{grid-template-columns:1fr}}'
    + '.hf .ag{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;min-width:0}'
    + '.hf .ag .h{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.hf .ag b{font-size:14px}.hf .ag .st{font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}'
    + '.hf .ag .rl{font-size:12px;color:var(--mut);line-height:1.4}.hf .ag .sm{font-size:12.5px;line-height:1.45;color:var(--ink2)}'
    + '.hf .cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}@media(max-width:980px){.hf .cols{grid-template-columns:1fr}}'
    + '.hf .col{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:12px 14px;min-width:0;display:flex;flex-direction:column;gap:8px}'
    + '.hf .col h3{margin:0;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink2);display:flex;justify-content:space-between}.hf .col h3 span{color:var(--gold)}'
    + '.hf .it{display:grid;grid-template-columns:44px 1fr;gap:9px;align-items:start;padding:7px 0;border-top:1px solid var(--ln)}.hf .it:first-of-type{border-top:0}'
    + '.hf .it img,.hf .it .ph{width:44px;height:44px;object-fit:cover;border-radius:7px;border:1px solid var(--ln);background:var(--s2)}'
    + '.hf .it .nm{font-size:13px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}.hf .it .nm a{color:inherit;text-decoration:none}.hf .it .mt{font-size:11.5px;color:var(--mut);line-height:1.4;margin-top:2px}'
    + '.hf .it .busy{color:var(--gold);font-weight:700}.hf .em{font-size:12.5px;color:var(--mut);padding:10px 0}'
    + '.hf details{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:11px 14px}.hf details summary{font-weight:600;font-size:13.5px;cursor:pointer}'
    + '.hf .rj{font-size:12.5px;padding:6px 0;border-top:1px solid var(--ln);line-height:1.4}.hf .rj small{color:var(--mut)}'
    + '.hf .rule{font-size:12px;color:var(--mut);line-height:1.5}';

  o('<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Starshopping · Хайлт</title><style>' + CSS + '</style></head><body><div class="w">');
  o('<header><div class="hd"><div class="bm">S</div><div><div class="bt">Starshopping</div><div class="bs">win product · хайлт · ' + esc(ub(d.as_of)) + '</div></div><div class="sp"></div><a class="rf" href="">Шинэчлэх</a></div></header>');
  o(typeof ssNav === 'function' ? ssNav('mine', themeQ) : '');
  o('<div class="hf">');

  // 0 · нэг мөрийн дүгнэлт — юу дутуу байна
  const never = AG.filter((a) => a.key !== 'win_stock' && !a.at);
  const late = AG.filter((a) => a.key !== 'win_stock' && a.at && ago(a.at) > 26);
  const early = (a) => a.key !== 'win_stock' && a.end && n(a.min) < 20 && (a.left_at_end == null || n(a.left_at_end) > 0); // WF10: дараалал хоосон болж дууссан бол эрт зогссон биш
  const short = AG.filter((a) => a.at && early(a));
  const flow = n(C.found) + n(C.mn_ok) + n(C.ready);
  let line, bad = false;
  if (!AG.some((a) => a.at && a.key !== 'win_stock')) { line = '<b>Шинэ урсгал хараахан ажиллаагүй.</b> Хайгч, Судлаач-МН, Судлаач-Гүн анхны ажиллагаагаа хийсний дараа энд бараа гарна.'; }
  else if (never.length) { line = '<b>' + never.map((a) => esc(a.label)).join(', ') + ' хараахан ажиллаагүй.</b> Анхны ажиллагааны дараа энд гарна.'; }
  else if (late.length) { bad = true; line = '<b>' + late.map((a) => esc(a.label)).join(', ') + ' 26 цагаас дээш ажиллаагүй.</b> IT засварчин 2 цаг тутам шалгаж дахин асаана.'; }
  else if (short.length) { bad = true; line = '<b>' + short.map((a) => esc(a.label) + ' ' + n(a.min) + ' мин').join(', ') + ' — эрт зогссон</b> (шаардлага ≥45 мин).'; }
  else line = '<b>Урсгал ажиллаж байна.</b> 24 цагт ' + n(C.found_24h) + ' бараа олдсон · одоо дараалалд ' + flow + ' · Шийдвэр хуудсанд ' + n(C.verdict) + '.';
  o('<div class="vd' + (bad ? ' bad' : '') + '">' + line + '</div>');

  // 1 · KPI
  const k = (l, v, s) => '<div class="k"><div class="kl">' + l + '</div><div class="kv">' + v + '</div><div class="ks">' + s + '</div></div>';
  o('<div class="krow krow4">' + k('Олдсон · 24 цаг', n(C.found_24h), 'хасагдсан ' + n(C.rejected_24h))
    + k('МН шалгалт хүлээж', n(C.found), 'Судлаач-МН-ийн дараалал') + k('Гүн судалгаа хүлээж', n(C.mn_ok), 'Монголд ≤' + n(R.mn_max) + ' зарагч')
    + k('Бэлэн → Шийдвэр', n(C.ready) + ' / ' + n(C.verdict), 'Win менежер шүүнэ / таны хуудсанд') + '</div>');

  // 2 · агентууд — сүүлд хэзээ, юу хийсэн, юу дутуу
  const stc = (a) => { if (!a.at) return ['хараахан ажиллаагүй', 'var(--mut)']; if (!a.end) return ['ажиллаж байна', 'var(--gold)']; if (a.status === 'fail') return ['унасан', 'var(--crit)'];
    if (early(a)) return ['эрт зогссон', 'var(--crit)']; if (a.key !== 'win_stock' && n(a.min) < 20) return ['дараалал дууссан', 'var(--good)']; if (ago(a.at) > 26) return ['хоцорсон', 'var(--warn)']; return ['хэвийн', 'var(--good)']; };
  o('<div class="ags">' + AG.map((a) => { const s = stc(a), ot = a.out || {};
    const KN = { found: 'олсон', added: 'шинэ', dup: 'давхардсан', checked: 'шалгасан', passed: 'давсан', rejected: 'хасагдсан', ready: 'бэлэн', verdicts: 'шийдвэр', items: 'бараа' };
    const outs = Object.keys(ot).filter((x) => typeof ot[x] === 'number').map((x) => (KN[x] || x) + ' ' + ot[x]).join(' · ');
    return '<div class="ag"><div class="h"><b>' + esc(a.label) + '</b><span class="st" style="color:' + s[1] + '">' + s[0] + '</span></div><div class="rl">' + esc(a.role) + '</div>'
      + '<div class="sm">' + (a.at ? 'Сүүлд ' + esc(ub(a.at)) + (a.end ? ' · ' + n(a.min) + ' мин' : '') + (outs ? '<br>' + esc(outs) : '') + (a.summary ? '<br>' + esc(a.summary) : '') : '—') + '</div></div>'; }).join('') + '</div>');

  // 3 · гурван багана
  const item = (x, meta) => '<div class="it">' + (url(x.img) ? '<img src="' + esc(url(x.img)) + '" alt="" loading="lazy">' : '<div class="ph"></div>')
    + '<div><div class="nm">' + (url(x.url) ? '<a href="' + esc(url(x.url)) + '" target="_blank" rel="noopener">' + esc(x.name) + ' ↗</a>' : esc(x.name)) + '</div><div class="mt">' + meta + '</div></div></div>';
  const F = A(d.found), M = A(d.mn), RD = A(d.ready);
  o('<div class="cols">');
  o('<div class="col"><h3>1 · Хайгч олсон <span>' + n(C.found) + '</span></h3>' + (F.length ? F.slice(0, 25).map((x) => item(x,
      (x.busy ? '<span class="busy">МН шалгаж байна · </span>' : '') + (has(x.sig) ? '<b style="color:' + (n(x.sig) >= n(R.sig_need || 2) ? 'var(--good)' : 'var(--warn)') + '">дохио ' + n(x.sig) + '/3</b> · ' : '') + esc(SRC[x.src] || x.src || '') + ' · ' + kf(x.views) + ' үзэлт' + (has(x.sold_7d) ? ' · 7 хоногт ' + kf(x.sold_7d) + ' зарагдсан' : '')
      + (has(x.creators) ? ' · ' + n(x.creators) + ' креатор' : '') + (x.posted ? ' · ' + esc(String(x.posted).slice(5).replace('-', '/')) : '') + (has(x.usd) ? ' · $' + n(x.usd) : ''))).join('')
      : '<div class="em">Хоосон — Хайгчийн дараагийн ажиллагаанд дүүрнэ.</div>') + '</div>');
  o('<div class="col"><h3>2 · МН шалгалт давсан <span>' + n(C.mn_ok) + '</span></h3>' + (M.length ? M.slice(0, 25).map((x) => item(x,
      (x.busy ? '<span class="busy">Гүн судалж байна · </span>' : '') + (x.first ? '<b style="color:var(--good)">Монголд анхдагч (0 зарагч)</b>' : 'Монголд ' + esc(x.sellers) + ' зарагч') + (has(x.sig) ? ' · дохио ' + n(x.sig) + '/3' + (n(x.sig) < n(R.sig_need || 2) ? ' (хайгч баяжуулна)' : '') : '') + ' · Ad Library ' + esc(({ checked: 'шалгасан', down: 'унтарсан' })[x.adlib] || '—')
      + (A(x.missing).length ? '<br>Дутуу: ' + A(x.missing).map(esc).join(', ') : ''))).join('')
      : '<div class="em">Хоосон.</div>') + '</div>');
  o('<div class="col"><h3>3 · Гүн судалсан → Шийдвэр <span>' + n(C.ready) + '</span></h3>' + (RD.length ? RD.slice(0, 25).map((x) => item(x,
      ({ ready: 'Win менежер шүүх ээлжинд', verdict: '<b style="color:var(--gold)">Шийдвэр хуудсанд</b>', test: '<b style="color:var(--good)">Тест №' + esc(x.test_id) + '</b>' })[x.stage]
      + ' · доод үнэ ' + mnt(x.floor) + ' · өртөг ' + mnt(x.landed) + (has(x.desire) ? ' · хүсэл ' + n(x.desire) + '/10' : ''))).join('')
      : '<div class="em">Хоосон.</div>') + '</div>');
  o('</div>');

  // 4 · хасагдсан (хураасан) ба дүрэм
  const RJ = A(d.rejected), ST = { hunt: 'Хайгчийн хаалга', mn: 'Монголд олон зарагч', deep: 'Гүн судалгаа', verdict: 'Win менежер' };
  o('<details><summary>Хасагдсан ' + RJ.length + ' — шалтгаантай</summary>' + (RJ.length ? RJ.map((x) => '<div class="rj"><b>' + esc(x.name) + '</b> — ' + esc(x.why || '') + ' <small>' + esc(ST[x.at_stage] || x.at_stage || '') + ' · ' + esc(ub(x.at)) + '</small></div>').join('') : '<div class="em">Алга.</div>') + '</details>');
  o('<details><summary>Дүрэм (нэг эх сурвалж: cost_settings)</summary><div class="rule">Хайгч: зөвхөн TikTok · сүүлийн ' + n(R.days) + ' хоног · эрэлтийн 3 дохионоос ≥' + n(R.sig_need || 2) + ' (≥' + kf(R.min_views) + ' үзэлт · 7 хоногт ≥' + n(R.sold7 || 100) + ' зарагдсан · ≥' + n(R.creators || 3) + ' креатор) · үнэ ≥$' + n(R.min_usd) + ' · систем ≥' + n(R.hunt_min || 45) + ' мин ажиллуулна'
    + '<br>Судлаач-МН: Ad Library + FB (пост, пэйж, групп, marketplace) — ' + n(R.mn_max) + ' зарагч = OK (1 зарагчтай бол хүсэл ≥' + n(R.desire_1 || 7) + '), 0 = анхдагч (давуу тал), ' + (n(R.mn_max) + 1) + '+ = хасна, зарагч бүрт нотолгоо'
    + '<br>Судлаач-Гүн: 1688 ЗУРГААР · доод үнэ = буух өртөг + 7,000 + ' + mnt(R.profit_floor) + ' ашиг · үнэ цэнийн тааз · хүсэл 0–10 · бодит бичлэг ≥2 · Монголын зах зээлийн тааз ≥' + n(R.cap_min || 100) + ' ш/45 хоног · улирал'
    + '<br>Шийдвэр хуудсанд зөвхөн бүх зүйл бүрэн бараа гарна.</div></details>');
  o('</div></div></body></html>');
  return out.join('');
}
