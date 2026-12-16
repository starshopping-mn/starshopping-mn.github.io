/* Starshopping · 3D Агент Оффис v4 (блок OF4, 2026-12-16) — LED дэлгэцүүдийн зураг ба хуудасны логик (төлөв татах, жагсаалт, мэдэгдэл).
   Өгөгдөл: office_live (60 сек) = ажилтнууд, үйл явдал · office_kpi (5 мин) = эзний үзүүлэлт. Хоёулаа Supabase RPC, түлхүүрээ өөрсдөө шалгадаг, n8n ажиллагаа 0.
   Тоо ирээгүй бол «—» гарна, хэзээ ч зохиохгүй. */
(function () {
'use strict';
const INK = '#fff6ec', MUT = 'rgba(255,246,236,.6)', DIM = 'rgba(255,246,236,.4)', ACC = '#ff9d66', GOOD = '#7ee2a0', WARN = '#ffc65c', CRIT = '#ff7a6b', BLUE = '#8fc4ff';
const ST = { working: { c: '#2fb344', l: GOOD, mn: 'Ажиллаж байна' }, idle: { c: '#4dabf7', l: BLUE, mn: 'Сул' }, alert: { c: '#ff5a4f', l: CRIT, mn: 'Анхаар' }, offline: { c: '#868e96', l: DIM, mn: 'Унтарсан' } };
const FONT = 'Manrope,system-ui,-apple-system,"Segoe UI",sans-serif';
const f = (w, s) => w + ' ' + s + 'px ' + FONT;
const n0 = (v) => Number(v) || 0, has = (v) => v !== null && v !== undefined && v !== '';
const com = (v) => Math.round(n0(v)).toLocaleString('en-US');
const mny = (v) => { if (!has(v)) return ['—', '']; v = n0(v); const a = Math.abs(v); return a >= 1e6 ? [(v / 1e6).toFixed(a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2), 'сая₮'] : [com(v), '₮']; };
const ub = (iso) => (iso ? new Date(new Date(iso).getTime() + 8 * 3600000) : null);
const hm = (iso) => { const d = ub(iso); return d ? d.toISOString().slice(11, 16) : '—'; };
const md = (s) => (s ? +String(s).slice(5, 7) + '/' + +String(s).slice(8, 10) : '');
const ago = (iso) => { if (!iso) return 'ул мөр алга'; const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); if (m < 1) return 'дөнгөж сая'; if (m < 60) return m + ' мин өмнө'; if (m < 1440) return Math.round(m / 60) + ' цагийн өмнө'; return Math.round(m / 1440) + ' хоногийн өмнө'; };
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KIND = { cost_1688: '1688 өртөг', video_real: 'бодит бичлэг', fit_abs: 'таарах хүрээ', cn_sales: 'Хятадын борлуулалт', global_2nd: 'гадаад өсөлт', mn_demand: 'Монголын эрэлт', mn_gap: 'нээлхий', proof_img: 'нотолгооны зураг', leader_check: 'тэргүүлэгч', page_read: 'хуудас унших', reel_open: 'reel нээх', signal_echotik: 'EchoTik дохио', signal_tiktok: 'TikTok дохио', peek_1688: '1688 харц', pack: 'тестийн багц' };
const doingMn = (s) => { if (!s) return ''; const i = s.indexOf(' · '), k = i > 0 ? s.slice(0, i) : s; return (KIND[k] || k) + (i > 0 ? s.slice(i) : ''); };
function alertReason(last) {
  const s = String(last || ''); if (!s) return 'анхаар';
  const m = s.match(/ЭРТ ЗОГССОН:\s*([\d.]+)\s*\/\s*(\d+)/), why = /browser|pane|хөтөч/i.test(s) ? 'хөтөч ачаалагдсангүй' : /echotik|нэвтр|login/i.test(s) ? 'нэвтрэлт хэрэгтэй' : /captcha/i.test(s) ? 'CAPTCHA' : /pages_due хоосон|хоосон|reels_to_open/i.test(s) ? 'хийх ажил олдсонгүй' : /blocked|javascript/i.test(s) ? 'хэрэгсэл хаагдсан' : '';
  return m ? 'эрт зогссон ' + m[1] + '/' + m[2] + ' мин' + (why ? ' · ' + why : '') : why || s.slice(0, 46);
}

// ---------- зурах туслахууд ----------
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function bg(g, W, H) { const a = g.createLinearGradient(0, 0, W, H); a.addColorStop(0, '#1b1411'); a.addColorStop(0.55, '#120e0d'); a.addColorStop(1, '#1a120f'); g.fillStyle = a; g.fillRect(0, 0, W, H); }
function card(g, x, y, w, h, r, hot) { rr(g, x, y, w, h, r); const a = g.createLinearGradient(x, y, x, y + h); a.addColorStop(0, hot ? 'rgba(255,157,102,.2)' : 'rgba(255,246,236,.1)'); a.addColorStop(1, hot ? 'rgba(255,157,102,.07)' : 'rgba(255,246,236,.045)'); g.fillStyle = a; g.fill(); g.lineWidth = 3; g.strokeStyle = hot ? 'rgba(255,157,102,.45)' : 'rgba(255,246,236,.14)'; g.stroke(); }
function tx(g, s, x, y, font, col, al, max) { g.font = font; g.fillStyle = col; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; s = String(s); if (max) { while (s.length > 2 && g.measureText(s).width > max) s = s.slice(0, -2) + '…'; } g.fillText(s, x, y); return g.measureText(s).width; }
function num(g, v, x, y, size, col, small) { const w = tx(g, v[0], x, y, f(800, size), col); if (v[1]) tx(g, v[1], x + w + size * 0.12, y, f(700, small || size * 0.42), MUT); return w; }
function fitNum(g, v, x, y, size, col, max) { for (; size > 40; size -= 6) { g.font = f(800, size); let w = g.measureText(v[0]).width; if (v[1]) { g.font = f(700, size * 0.42); w += size * 0.12 + g.measureText(v[1]).width; } if (w <= max) break; } num(g, v, x, y, size, col); }
function wrapT(g, s, x, y, font, col, max, lh, lines) { g.font = font; const w = String(s).split(' '); let l = '', k = 0; for (let i = 0; i < w.length; i++) { const t = l ? l + ' ' + w[i] : w[i]; if (g.measureText(t).width > max && l) { if (++k >= lines) { tx(g, l + '…', x, y, font, col, 'left', max); return; } tx(g, l, x, y, font, col); y += lh; l = w[i]; } else l = t; } if (l) tx(g, l, x, y, font, col, 'left', max); }
function dlt(a, b, inv) { if (!(n0(b) > 0) || !has(a)) return null; const p = Math.round((a - b) / b * 100); return { t: (p > 0 ? '↗ ' : p < 0 ? '↘ ' : '') + Math.abs(p) + '%', c: p === 0 ? MUT : (p > 0) === !inv ? GOOD : CRIT }; }
function pill(g, s, x, y, size, col) { g.font = f(800, size); const w = g.measureText(s).width + size * 1.1; rr(g, x, y - size * 1.12, w, size * 1.56, size * 0.78); g.fillStyle = 'rgba(255,246,236,.1)'; g.fill(); tx(g, s, x + size * 0.55, y, f(800, size), col); return w; }
const counts = (s) => { const n = { working: 0, idle: 0, alert: 0, offline: 0 }; ((s && s.agents) || []).forEach((a) => { n[a.anim] = (n[a.anim] || 0) + 1; }); return n; };

const draw = {
  // ҮЗҮҮЛЭЛТИЙН ХАНА — эзний хамгийн их хардаг тоонууд
  hero(g, W, H, s, k) {
    bg(g, W, H); const T = (k && k.today) || {}, lt = (s && s.today) || {}, M = 60, h = H - M * 2, cw = 1010; card(g, M, M, cw, h, 60, true);
    tx(g, 'ӨНӨӨДӨР ЗАХИАЛГА', M + 60, M + 130, f(800, 76), INK, 'left', cw - 110); const nn = has(T.n) ? T.n : null;
    const w = tx(g, nn == null ? '—' : nn, M + 46, M + 660, f(800, nn > 9 ? 500 : 600), nn ? ACC : INK), x2 = Math.max(M + 46 + w + 50, M + 520);
    if (nn != null && has(T.usual)) { const u = n0(T.usual), d = nn - u; tx(g, 'энэ цагт', x2, M + 340, f(600, 66), MUT); tx(g, 'ердийнхөөр', x2, M + 420, f(600, 66), MUT, 'left', cw - x2 + M - 30); num(g, [u.toFixed(1).replace('.0', ''), 'ш'], x2, M + 580, 150, Math.abs(d) < 0.75 ? INK : d > 0 ? GOOD : WARN); }
    g.fillStyle = 'rgba(255,246,236,.16)'; g.fillRect(M + 60, M + 780, cw - 120, 3); tx(g, 'Борлуулалт', M + 60, M + 900, f(600, 70), MUT); fitNum(g, nn == null ? ['—', ''] : [com(T.v), '₮'], M + 58, M + 1090, 200, INK, cw - 116);
    tx(g, n0(T.leads) ? '+ ' + T.leads + ' хүн сонирхсон' : 'утас үлдээсэн сонирхол алга', M + 60, M + 1270, f(700, 64), n0(T.leads) ? BLUE : DIM, 'left', cw - 110);
    const D = (k && k.dlv) || {}, C = (k && k.cod) || {}, A = (k && k.ads) || {}, Mo = (k && k.month) || {}, road = D.road || {}, g1 = (v, u) => (has(v) ? [com(v), u || 'ш'] : ['—', '']);
    const tiles = [
      ['ЗАЛГАХ', g1(k && k.call, 'хүн'), k ? (k.call ? 'батлах захиалга' : 'залгах хүн алга') : '', k && k.call ? WARN : INK],
      ['ЗАМД ЯВАА', g1(road.n), has(road.gross) ? mny(road.gross).join(' ') + ' авна' : '', INK],
      ['ХҮРГЭСЭН', g1(has(D.today) ? D.today : lt.delivered), has(D.w1) ? 'дундаж ' + (n0(D.w1) / 7).toFixed(0) + ' / өдөр' : 'өнөөдөр', n0(D.today) ? GOOD : INK],
      ['ЭНЭ САР', mny(Mo.v), has(Mo.n) ? Mo.n + ' захиалга' : '', GOOD],
      ['NEXPRESS ӨГНӨ', mny(C.net), has(C.n) ? md(C.day) + '-нд · ' + C.n + ' ш' : '', INK],
      ['ЗАР / ЗАХИАЛГА', has(A.per1) ? [com(A.per1), '₮'] : ['—', ''], has(A.per2) ? 'өмнө ' + com(A.per2) + '₮' : '', INK, dlt(A.per1, A.per2, true)]];
    const tw = 650, gp = 36, x0 = M + cw + gp, th = (h - gp) / 2;
    tiles.forEach((t, i) => { const x = x0 + (i % 3) * (tw + gp), y = M + (i / 3 | 0) * (th + gp); card(g, x, y, tw, th, 52); tx(g, t[0], x + 44, y + 122, f(800, 66), MUT, 'left', tw - 76); fitNum(g, t[1], x + 40, y + 420, 260, t[3], tw - 80); tx(g, t[2], x + 44, y + 570, f(600, 64), MUT, 'left', tw - 76); if (t[4]) pill(g, t[4].t, x + 44, y + 216, 50, t[4].c); });
    const cx = x0 + 3 * (tw + gp), cx1 = W - M, pw = cx1 - cx; card(g, cx, M, pw, h, 52); const all = (k && k.days) || [], dd = all.slice(-14), l7 = all.slice(-8, -1), p7 = all.slice(-15, -8), sum = (a) => a.reduce((q, x) => q + n0(x.n), 0);
    tx(g, 'СҮҮЛИЙН 7 ӨДӨР', cx + 44, M + 122, f(800, 66), MUT, 'left', pw - 80); if (!dd.length) { tx(g, 'өгөгдөл ирээгүй', cx + pw / 2, M + h / 2, f(600, 60), DIM, 'center'); return; }
    const d7 = p7.length === 7 ? dlt(sum(l7), sum(p7)) : null, w7 = num(g, [sum(l7), 'ш'], cx + 42, M + 320, 190, INK); if (d7) pill(g, d7.t, cx + 42 + w7 + 150, M + 300, 56, d7.c);
    const mx = Math.max(1, ...dd.map((x) => n0(x.n))), by = M + h - 110, bh = h - 590, bw = (pw - 64) / dd.length;
    dd.forEach((x, i) => { const td = i === dd.length - 1, b = Math.max(8, n0(x.n) / mx * bh), X = cx + 32 + i * bw; rr(g, X + bw * 0.12, by - b, bw * 0.76, b, 12); g.fillStyle = td ? ACC : 'rgba(255,246,236,.34)'; g.fill(); if (n0(x.n) || td) tx(g, x.n, X + bw / 2, by - b - 18, f(800, 44), td ? ACC : INK, 'center'); if (td || (i % 4 === 0 && i < 12)) tx(g, td ? 'өнөөдөр' : md(x.d), td ? cx1 - 40 : X + bw / 2, by + 66, f(600, 46), td ? ACC : MUT, td ? 'right' : 'center'); });
  },
  // ажилтнууд — яг одоо
  led(g, W, H, s) {
    bg(g, W, H); const A = (s && s.agents) || [], n = counts(s); tx(g, 'АЖИЛТНУУД · ШУУД', 56, 96, f(800, 54), INK); tx(g, s && s.as_of ? hm(s.as_of) : '', W - 56, 96, f(700, 48), MUT, 'right');
    [['working', 'ажиллаж'], ['idle', 'сул'], ['alert', 'анхаар']].forEach((q, i) => { const x = 56 + i * 330; card(g, x, 136, 306, 190, 34, q[0] === 'alert' && n.alert); tx(g, n[q[0]] || 0, x + 32, 262, f(800, 112), ST[q[0]].l); tx(g, q[1], x + 34, 306, f(600, 36), MUT); });
    const R = A.filter((a) => a.anim === 'alert').concat(A.filter((a) => a.anim === 'working')).slice(0, 5); tx(g, R.length ? 'ЯГ ОДОО' : 'Одоо хэн ч ажиллахгүй байна', 56, 396, f(700, 36), DIM);
    R.forEach((a, i) => { const y = 458 + i * 74; g.beginPath(); g.arc(70, y - 13, 12, 0, 7); g.fillStyle = ST[a.anim].l; g.fill(); const w = tx(g, a.name, 102, y, f(700, 42), INK, 'left', 400); tx(g, a.anim === 'alert' ? alertReason(a.last) : doingMn(a.doing) || 'ажиллаж байна', 102 + w + 22, y, f(500, 38), MUT, 'left', 860 - w); });
    const x = 1080; g.fillStyle = 'rgba(255,246,236,.12)'; g.fillRect(x - 36, 136, 3, H - 190); tx(g, 'СҮҮЛИЙН ҮЙЛ ЯВДАЛ', x, 176, f(700, 36), DIM); const ev = ((s && s.events) || []).slice(0, 8); if (!ev.length) tx(g, '24 цагт үйл явдал алга', x, 250, f(600, 40), MUT);
    ev.forEach((e, i) => { const y = 246 + i * 70; tx(g, hm(e.at), x, y, f(700, 36), MUT); tx(g, doingMn(e.txt), x + 128, y, f(600, 38), e.lvl === 'warn' ? CRIT : e.lvl === 'ok' ? INK : MUT, 'left', W - x - 180); });
  },
  // хурлын өрөө — бараа
  tv(g, W, H, s, k) {
    bg(g, W, H); tx(g, 'БАРАА · 7 ХОНОГ', 80, 130, f(800, 72), INK); const L = (k && k.top) || []; if (!L.length) tx(g, k ? '7 хоногт захиалга алга' : 'өгөгдөл ирээгүй', 80, 320, f(600, 60), MUT);
    const mx = Math.max(1, ...L.map((x) => Math.max(n0(x.n), n0(x.p))));
    L.slice(0, 4).forEach((x, i) => { const y = 250 + i * 168, d = n0(x.n) - n0(x.p); tx(g, x.name, 80, y, f(700, 56), INK, 'left', 1380); tx(g, x.n + ' ш', W - 330, y, f(800, 72), INK, 'right'); tx(g, (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d), W - 80, y, f(800, 56), d > 0 ? GOOD : d < 0 ? CRIT : MUT, 'right'); rr(g, 80, y + 30, W - 160, 30, 15); g.fillStyle = 'rgba(255,246,236,.09)'; g.fill(); rr(g, 80, y + 30, Math.max(30, (W - 160) * n0(x.n) / mx), 30, 15); g.fillStyle = i ? 'rgba(255,157,102,.65)' : ACC; g.fill(); });
    const lo = (k && k.low) || [], y = H - 96; g.fillStyle = 'rgba(255,246,236,.14)'; g.fillRect(80, y - 92, W - 160, 3); if (k) { g.beginPath(); g.arc(100, y - 18, 16, 0, 7); g.fillStyle = lo.length ? CRIT : GOOD; g.fill(); tx(g, lo.length ? 'Нөөц дуусаж байна: ' + lo.map((q) => q.name + ' ' + q.sku + ' (' + q.q + ')').join(', ') : 'Нөөц хэвийн — дуусах дөхсөн бараа алга', 140, y, f(600, 50), lo.length ? CRIT : INK, 'left', W - 230); }
  },
  // хэлтсийн самбар
  sign(g, W, H, s, k, d) {
    rr(g, 4, 4, W - 8, H - 8, 40); g.fillStyle = 'rgba(17,13,12,.95)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,246,236,.16)'; g.stroke(); rr(g, 40, 52, 14, H - 104, 7); g.fillStyle = d.tint; g.fill(); tx(g, d.name, 88, 126, f(800, 78), INK, 'left', W - 130);
    const A = ((s && s.agents) || []).filter((a) => d.keys.indexOf(a.key) >= 0), bad = A.filter((a) => a.anim === 'alert').length, wk = A.filter((a) => a.anim === 'working').length, t = (s && s.today) || {}; let m = '', c = d.tint;
    if (d.id === 'sales' && k) m = '24 цагт ' + n0(k.chat && k.chat.conv) + ' чат · залгах ' + n0(k.call); else if (d.id === 'deliv' && k) m = 'замд ' + n0(k.dlv && k.dlv.road && k.dlv.road.n) + ' · бүртгэсэн ' + n0(t.nx_registered);
    else if (d.id === 'research') m = 'өнөөдөр ' + n0(t.tasks_ok) + ' ажил' + (wk ? ' · ' + wk + ' ажиллаж' : ''); else if (d.id === 'lead' && k && k.ai && has(k.ai.pct)) m = 'AI хэрэглээ ' + k.ai.pct + '%'; else m = wk ? wk + ' ажиллаж байна' : 'хэвийн';
    if (bad) { m = bad + ' анхаарах' + (d.id === 'sys' || d.id === 'lead' ? '' : ' · ' + m); c = CRIT; } tx(g, m, 88, 220, f(700, 62), c, 'left', W - 130);
  },
  // ширээний дэлгэц: 0 = ажил, 1 = мэдээлэл
  desk(g, W, H, a, j, d) {
    if (a.anim === 'offline') { g.fillStyle = '#060708'; g.fillRect(0, 0, W, H); return; } const on = a.anim === 'working', S = ST[a.anim] || ST.idle; g.fillStyle = on ? '#17110e' : a.anim === 'alert' ? '#2a100d' : '#0f0e10'; g.fillRect(0, 0, W, H); const tc = a.color || d.tint;
    g.globalAlpha = on ? 1 : a.anim === 'alert' ? 0.95 : 0.6;
    if (!j) { g.fillStyle = on ? tc : 'rgba(255,246,236,.12)'; g.fillRect(0, 0, W, 54); tx(g, a.name, 20, 38, f(800, 28), on ? '#140f0c' : INK, 'left', W - 40); if (on) { tx(g, 'ОДОО', 20, 98, f(800, 20), MUT); wrapT(g, doingMn(a.doing) || 'ажиллаж байна', 20, 140, f(700, 34), INK, W - 40, 42, 3); if (has(a.run_ok)) { tx(g, a.run_ok + ' ✓', 20, 278, f(800, 36), GOOD); if (a.run_wall) tx(g, a.run_wall + ' хана', 150, 278, f(700, 28), WARN); } } else { tx(g, S.mn, 20, 124, f(800, 44), S.l); wrapT(g, a.anim === 'alert' ? alertReason(a.last) : 'сүүлд ' + ago(a.last_at), 20, 174, f(600, 28), INK, W - 40, 36, 3); } }
    else { tx(g, 'СҮҮЛД', 22, 44, f(800, 20), MUT); tx(g, hm(a.last_at), 22, 96, f(800, 50), INK); if (a.schedule) { tx(g, 'ХУВААРЬ', 22, 140, f(800, 20), MUT); tx(g, a.schedule, 22, 176, f(700, 28), INK, 'left', W - 44); } if (has(a.pass_pct)) { tx(g, '7 ХОНОГИЙН ШАЛГАЛТ', 22, 222, f(800, 20), MUT); rr(g, 22, 240, W - 150, 26, 13); g.fillStyle = 'rgba(255,246,236,.14)'; g.fill(); rr(g, 22, 240, Math.max(26, (W - 150) * n0(a.pass_pct) / 100), 26, 13); g.fillStyle = a.pass_pct >= 80 ? GOOD : a.pass_pct >= 50 ? WARN : CRIT; g.fill(); tx(g, a.pass_pct + '%', W - 22, 264, f(800, 34), INK, 'right'); } else { const b = tc; g.fillStyle = b; g.globalAlpha *= 0.5; g.fillRect(22, 238, W - 44, 5); } }
    g.globalAlpha = 1;
  },
};
const label = (a) => { const S = ST[a.anim] || ST.idle, sub = a.anim === 'working' ? a.doing_mn || doingMn(a.doing) || 'ажиллаж байна' : a.anim === 'alert' ? alertReason(a.last) : S.mn; return '<span class="o3n"><i style="background:' + S.c + '"></i>' + esc(a.name) + '</span><span class="o3s" style="--c:' + S.c + '">' + esc(sub) + '</span>'; };

// ---------- хуудас ----------
function boot(opt) {
  opt = opt || {}; const $ = (id) => document.getElementById(id), stage = $('o3d'), chips = $('o3chips'), toasts = $('o3toasts'), list = $('o3list'), panel = $('o3panel'), when = $('o3when'), bell = $('o3bell'), ld = $('o3load');
  let prev = null, office = null, st = null, t1 = 0, kAt = 0; const base = document.title;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  function toast(html, color) { const d = document.createElement('div'); d.className = 'o3t'; d.style.borderLeftColor = color || '#94a3b8'; d.innerHTML = html; toasts.appendChild(d); setTimeout(() => d.classList.add('on'), 10); setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }, 9000); while (toasts.children.length > 4) toasts.firstChild.remove(); }
  const okN = () => window.Notification && Notification.permission === 'granted' && ls('ss_o3_notify') === '1';
  function notify(t, b) { try { if (document.hidden && okN()) new Notification(t, { body: b, tag: 'ss-office', silent: false }); } catch (e) { /* хаалттай */ } }
  if (bell) {
    const p = () => { const on = okN(); bell.textContent = on ? 'Мэдэгдэл асаалттай' : 'Мэдэгдэл'; bell.dataset.on = on ? '1' : ''; };
    bell.onclick = () => { if (!window.Notification) { toast('Энэ хөтөч мэдэгдэл дэмждэггүй. Хуудсан дээрх мэдээлэл хэвээр ажиллана.'); return; } if (bell.dataset.on) { ls('ss_o3_notify', '0'); p(); return; } Notification.requestPermission().then((q) => { ls('ss_o3_notify', q === 'granted' ? '1' : '0'); p(); if (q === 'granted') toast('Мэдэгдэл аслаа. Энэ табыг нуусан үед ажилтан ажиллаж эхлэх, сул болох бүрд мэдэгдэнэ.', '#2fb344'); }); }; p();
  }
  function render(s) {
    const A = (s && s.agents) || [], n = counts(s); chips.innerHTML = '<span class="o3c">' + ['working', 'idle', 'alert'].filter((k) => n[k] || k !== 'alert').map((k) => '<i style="--c:' + ST[k].c + '"></i><b>' + n[k] + '</b> ' + { working: 'ажиллаж', idle: 'сул', alert: 'анхаар' }[k]).join('<u></u>') + '</span>';
    when.textContent = 'шинэчилсэн ' + hm(s && s.as_of) + ' · 60 сек тутам'; document.title = (n.working ? '▶' + n.working + ' ' : '') + (n.alert ? '⚠' + n.alert + ' ' : '') + base;
    const od = { working: 0, alert: 1, idle: 2, offline: 3 };
    list.innerHTML = A.slice().sort((x, y) => (od[x.anim] - od[y.anim]) || ((x.slot | 0) - (y.slot | 0))).map((a) => { const S = ST[a.anim] || ST.idle, sub = a.anim === 'working' ? (doingMn(a.doing) || 'ажиллаж байна') + (has(a.run_ok) ? ' · энэ ээлжинд ' + a.run_ok + ' амжилттай' + (a.run_wall ? ', ' + a.run_wall + ' хана' : '') : '') : 'сүүлд ' + ago(a.last_at) + (a.schedule ? ' · хуваарь ' + a.schedule : ''); return '<button class="o3r" data-k="' + esc(a.key) + '"><i style="background:' + S.c + '"></i><span><b>' + esc(a.name) + '</b><small>' + esc(sub) + '</small></span><em style="color:' + S.c + '">' + S.mn + (has(a.pass_pct) ? ' · ' + a.pass_pct + '%' : '') + '</em></button>'; }).join('');
    const feed = $('o3feed'); if (feed) { const by = (k) => A.find((x) => x.key === k) || {}, E = (s && s.events) || []; feed.innerHTML = E.length ? E.map((e) => '<div class="o3e o3e-' + esc(e.lvl) + '"><time>' + hm(e.at) + '</time><b style="--c:' + esc(by(e.agent).color || '#94a3b8') + '">' + esc(by(e.agent).name || e.agent) + '</b><span>' + esc(doingMn(e.txt)) + '</span></div>').join('') : '<div class="o3e"><span>Сүүлийн 24 цагт үйл явдал алга</span></div>'; }
  }
  list.onclick = (e) => { const b = e.target.closest('.o3r'); if (!b) return; show(((st && st.agents) || []).find((x) => x.key === b.dataset.k)); if (office) office.focus(b.dataset.k); };
  function show(a) {
    if (!a) return; const S = ST[a.anim] || ST.idle;
    panel.innerHTML = '<button class="o3x" aria-label="хаах">×</button><div class="o3ph"><i style="background:' + esc(a.color) + '"></i><b>' + esc(a.name) + '</b><em style="background:' + S.c + '">' + S.mn + '</em></div><p>' + esc(a.role || '') + '</p>' + (a.anim === 'working' && a.doing ? '<p><b>Одоо:</b> ' + esc(doingMn(a.doing)) + '</p>' : '') + '<dl><dt>Сүүлд</dt><dd>' + esc(ago(a.last_at)) + (a.last ? ' — ' + esc(String(a.last).slice(0, 220)) : '') + '</dd>' + (a.schedule ? '<dt>Хуваарь</dt><dd>' + esc(a.schedule) + '</dd>' : '') + (has(a.pass_pct) ? '<dt>7 хоногийн шалгалт</dt><dd>' + a.pass_pct + '% тэнцсэн</dd>' : '') + (a.outcome ? '<dt>Бодит үр дүн</dt><dd>' + (a.outcome === 'ok' ? 'хэвийн' : a.outcome === 'silent_fail' ? 'дэмий ажиллагаа их' : esc(a.outcome)) + '</dd>' : '') + (a.open_tasks ? '<dt>Нээлттэй ажил</dt><dd>' + esc(a.open_tasks) + '</dd>' : '') + '</dl><a href="/board/?view=agents">Ажилтнуудын дэлгэрэнгүй →</a>';
    panel.classList.add('on'); panel.querySelector('.o3x').onclick = () => panel.classList.remove('on');
  }
  function diff(s) {
    if (!prev) return; const P = {}; (prev.agents || []).forEach((a) => { P[a.key] = a.anim; });
    (s.agents || []).forEach((a) => { const w = P[a.key]; if (!w || w === a.anim) return; const m = a.anim === 'working' ? a.name + ' ажиллаж эхэллээ' + (a.doing ? ' — ' + doingMn(a.doing) : '') : w === 'working' && a.anim === 'idle' ? a.name + ' ажлаа дуусгаж сул боллоо' : a.anim === 'alert' ? a.name + ' — анхаарах шаардлагатай' : a.anim === 'offline' ? a.name + ' унтарлаа' : w === 'alert' && a.anim === 'idle' ? a.name + ' хэвийн боллоо' : ''; if (m) { toast(esc(m), (ST[a.anim] || ST.idle).c); notify('Starshopping · Оффис', m); } });
    const n = counts(s), p = counts(prev), act = (s.agents || []).length - n.offline; if (act && n.working === act && p.working !== n.working) toast('Бүх ажилтан ажиллаж байна', '#2fb344'); if (!n.working && p.working) toast('Бүх ажилтан сул байна — дараагийн хуваарь хүртэл', '#94a3b8');
  }
  function kpi(force) { if (!window.ssRpc || (!force && Date.now() - kAt < 290000)) return; kAt = Date.now(); window.ssRpc('office_kpi', {}).then((k) => { if (k && k.days) { if (office) office.kpi(k); boot.k = k; } }).catch(() => { kAt = Date.now() - 230000; /* 1 минутын дараа дахин */ }); }
  function poll() {
    if (!window.ssRpc) { when.textContent = 'өгөгдлийн холбоос алга'; return; } t1 = Date.now(); kpi();
    window.ssRpc('office_live', {}).then((s) => { if (!s || !s.agents) throw new Error('хоосон хариу'); s.agents.forEach((a) => { if (!ST[a.anim]) a.anim = 'offline'; /* төлөв мэдэгдэхгүй бол зохиохгүй */ a.doing_mn = doingMn(a.doing); }); st = s; diff(s); prev = s; render(s); if (office) office.update(s); }).catch((e) => { when.textContent = 'шинэчилж чадсангүй (' + ((e && e.message) || 'сүлжээ') + ') — 60 сек дараа дахин'; });
  }
  let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { gl = false; }
  const fail = (m) => { if (ld) ld.remove(); stage.insertAdjacentHTML('beforeend', '<div class="o3err">' + esc(m) + ' Жагсаалт доор бүрэн байна.</div>'); };
  const start = () => {
    try {
      office = window.ssOffice3D.mount(stage, { base: opt.base, models: opt.models || {}, draw, label, onPick: (a) => show(((st && st.agents) || []).find((x) => x.key === a.key) || a), onScreen: () => panel.classList.remove('on'), onError: () => fail('3D дүр ачаалагдсангүй.'),
        onProgress: (a, b) => { if (!ld) return; ld.querySelector('i').style.width = Math.round(a / b * 100) + '%'; if (a >= b) { ld.classList.add('off'); setTimeout(() => ld.remove(), 600); } },
        onRestore: () => { if (office) office.destroy(); start(); if (office && st) office.update(st); if (office && boot.k) office.kpi(boot.k); window.__ssOffice = office; } });
    } catch (e) { fail('3D ажиллахгүй байна (' + e.message + ').'); if (window.console) console.error(e); }
  };
  if (gl && window.ssOffice3D.mount) start(); else fail('Энэ хөтөч 3D (WebGL) дэмждэггүй.');
  const go = (id, fn) => { const b = $(id); if (b) b.onclick = () => { panel.classList.remove('on'); fn(); }; };
  go('o3home', () => office && office.overview()); go('o3kpi', () => office && office.screen('hero')); go('o3full', () => { if (document.fullscreenElement) document.exitFullscreen(); else if (stage.requestFullscreen) stage.requestFullscreen(); });
  const fb = $('o3full'); if (fb && !stage.requestFullscreen) fb.remove();
  poll(); const iv = setInterval(() => { if (!document.body.contains(stage)) { clearInterval(iv); if (office) office.destroy(); return; } if (!document.hidden || okN()) poll(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - t1 > 20000) poll(); });
  window.ssOfficePoll = () => { if (Date.now() - t1 > 8000) { poll(); } }; window.__ssOffice = office; return { poll, get office() { return office; } };
}
window.ssOffice3D = Object.assign(window.ssOffice3D || {}, { boot: boot, draw: draw });
})();
