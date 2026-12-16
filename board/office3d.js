/* Starshopping · 3D Агент Оффис v4 (блок OF4, 2026-12-16) — дүр зураг ба хөдөлгөөн.
   Энгийн скрипт: бүтээх (build) алхамгүй. Хөдөлгүүр = /board/vendor/three-ss.js (window.ssTHREE). Дэлгэцийн зураг, хуудасны логик = /board/office3d-ui.js.
   Хууль 12: төлөв ЗӨВХӨН DB-ээс (office_live). working = өөрийн ширээндээ, idle = сэлгүүцнэ, alert = ширээнийхээ дэргэд зогсоно, offline = харагдахгүй.
   Хөдөлгөөний сонголт санамсаргүй ч төлөвийг хэзээ ч зохиохгүй.
   OF4-ийн гол засвар (хуучин алдаа → шийдэл):
     · секундэд 30 кадрын хязгаар, сүүдэр 2 кадр тутамд → дэлгэцийн давтамжаар (60), чанар нь компьютерийн хүчинд өөрөө тохирно
     · буланд огцом эргэх, хажуугаар явах, хөл гулсах → саадыг тойрох зам (A*), хурдсах/удаашрах, алхааны хурд = хөлний бодит алхам
     · сандлын нурууг нэвтэлж суух, «үсрэлттэй» босох → сандал эргэж гарна, хөл нь газартаа үлдэж суугаад ширээ рүү эргэнэ; босохдоо эсрэгээр
     · bloom давхарга зураг, дэлгэцийг бүдгэрүүлдэг байсан → хассан, ирмэгийн зөөлрүүлэлт (MSAA) шууд ажиллана */
(function () {
'use strict';
const T = window.ssTHREE;
if (!T) return;
const ST = { working: '#2fb344', idle: '#4dabf7', alert: '#ff5a4f', offline: '#495057' };
const CHAR_H = 1.5;
const FEMALE = new Set(['win_stock', 'product_hunter', 'morning_brief', 'chatbot', 'claude_chat', 'chat_manager']);
const X0 = -16, X1 = 16, Z0 = -11, Z1 = 11, CZ0 = -3.6, CZ1 = 3.6; // шал, коридор
const DEPTS = [
  { id: 'lead', name: 'УДИРДЛАГА', x0: -16, x1: -10.5, back: true, keys: ['manager', 'morning_brief'], tint: '#e6b84a' },
  { id: 'research', name: 'БАРАА СУДАЛГАА', x0: -10.5, x1: -2, back: true, keys: ['researcher', 'product_hunter', 'win_stock', 'wf_mn'], tint: '#b197fc' },
  { id: 'sales', name: 'БОРЛУУЛАЛТ · ЧАТ', x0: -2, x1: 6.5, back: true, keys: ['chatbot', 'chat_manager', 'claude_chat'], tint: '#3bc9db' },
  { id: 'deliv', name: 'ХҮРГЭЛТ', x0: -16, x1: -9.5, back: false, keys: ['nexpress', 'nx_statement'], tint: '#38d9a9' },
  { id: 'sys', name: 'СИСТЕМ', x0: -9.5, x1: -1, back: false, keys: ['watchman', 'heartbeat', 'system', 'openjarvis'], tint: '#adb5bd' },
];
const MEET = { x0: 6.5, x1: 16, z0: Z0, z1: CZ0 };
const KITCHEN = { x0: 7.5, x1: 16, z0: CZ1, z1: Z1 };
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
const R = rng(20261213);
const rr = (a, b) => a + (b - a) * Math.random();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const PI = Math.PI;

// ---------- бүтэц (бүгд код, татах файлгүй) ----------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texOf(c, rep, srgb) { const t = new T.CanvasTexture(c); if (srgb !== false) t.colorSpace = T.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 8; return t; }
function parquet() {
  // ёлкан (chevron) паркет: багана бүрт налуу банз, налуу нь багана ээлжлэн солигдоно
  const c = cv(1024, 1024), g = c.getContext('2d'); const cw = 128, ph = 46, sl = 64;
  g.fillStyle = '#5c3e26'; g.fillRect(0, 0, 1024, 1024);
  for (let col = 0; col < 8; col++) {
    const x = col * cw, dir = col % 2 ? 1 : -1;
    for (let y = -2 * ph; y < 1024 + 2 * ph; y += ph) {
      const l = 40 + R() * 9, sat = 34 + R() * 8, hue = 26 + R() * 6;
      g.fillStyle = 'hsl(' + hue + ',' + sat + '%,' + l + '%)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + cw, y + dir * sl); g.lineTo(x + cw, y + dir * sl + ph); g.lineTo(x, y + ph); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(35,20,10,0.35)'; g.lineWidth = 1.1; g.stroke();
      g.save(); g.clip(); g.globalAlpha = 0.13;
      for (let k = 0; k < 7; k++) { g.fillStyle = R() > 0.5 ? '#2e1b0d' : '#f3cf9c'; const yy = y + R() * ph; g.fillRect(x, yy + dir * sl * 0.5 - 1, cw, 1 + R() * 1.5); }
      g.restore();
    }
  }
  return c;
}
function marble(w, h) {
  const c = cv(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#c9c1b4'); gr.addColorStop(1, '#b9b0a2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.filter = 'blur(1.4px)';
  for (let v = 0; v < 26; v++) {
    g.strokeStyle = 'rgba(' + (120 + R() * 40) + ',' + (115 + R() * 35) + ',' + (110 + R() * 30) + ',' + (0.12 + R() * 0.22) + ')'; g.lineWidth = 0.6 + R() * 2.4;
    g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { const x2 = x + (R() - 0.3) * w * 0.25, y2 = y + (R() - 0.5) * h * 0.4; g.quadraticCurveTo((x + x2) / 2 + (R() - 0.5) * 80, (y + y2) / 2 + (R() - 0.5) * 80, x2, y2); x = x2; y = y2; }
    g.stroke();
  }
  g.filter = 'none'; g.strokeStyle = 'rgba(160,150,140,0.35)'; g.lineWidth = 1;
  for (let x = 0; x < w; x += w / 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y < h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  return c;
}
function carpet(col) {
  const c = cv(256, 256), g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  const im = g.getImageData(0, 0, 256, 256); for (let i = 0; i < im.data.length; i += 4) { const n = (R() - 0.5) * 26; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; }
  g.putImageData(im, 0, 0); return c;
}
function tiles() {
  const c = cv(512, 512), g = c.getContext('2d'); g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const l = 58 + R() * 5; g.fillStyle = 'hsl(36,7%,' + l + '%)'; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); }
  return c;
}
function slats() {
  const c = cv(512, 512), g = c.getContext('2d'); g.fillStyle = '#2a1c12'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = 'hsl(28,' + (36 + R() * 10) + '%,' + (30 + R() * 8) + '%)'; g.fillRect(x + 4, 0, 24, 512); }
  return c;
}
function rug() {
  const c = cv(512, 320), g = c.getContext('2d'); g.fillStyle = '#a89a86'; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = '#6e5a40'; g.lineWidth = 10; g.strokeRect(22, 22, 468, 276); g.lineWidth = 3; g.strokeRect(44, 44, 424, 232);
  const im = g.getImageData(0, 0, 512, 320); for (let i = 0; i < im.data.length; i += 4) { const n = (R() - 0.5) * 18; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; } g.putImageData(im, 0, 0);
  return c;
}
function glowTex() {
  const c = cv(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}
function skyline(w, h, seed) { // шөнийн хот: дээд, доод ирмэг нь дэвсгэр рүү уусна
  const r = rng(seed), c = cv(w, h), g = c.getContext('2d'), s = h / 480;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b0d14'); gr.addColorStop(0.35, '#101a34'); gr.addColorStop(0.62, '#2a2850'); gr.addColorStop(0.78, '#53374a'); gr.addColorStop(1, '#0b0d14');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,' + r() * 0.7 + ')'; g.fillRect(r() * w, r() * h * 0.42, 1.4 * s, 1.4 * s); }
  g.fillStyle = '#12162a'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 90 * s) g.lineTo(x, h * (0.5 + r() * 0.08)); g.lineTo(w, h); g.fill();
  for (let layer = 0; layer < 3; layer++) {
    let x = -20; const base = h * (0.86 + layer * 0.05);
    while (x < w) {
      const bw = (34 + r() * (64 - layer * 8)) * s, bh = h * (0.16 + r() * (0.36 - layer * 0.04)), q = 15 + layer * 5;
      g.fillStyle = 'rgb(' + q + ',' + (q + 5) + ',' + (q + 18) + ')'; g.fillRect(x, base - bh, bw, h);
      for (let yy = base - bh + 8 * s; yy < base; yy += 9 * s) for (let xx = x + 5 * s; xx < x + bw - 6 * s; xx += 8 * s) if (r() < 0.36 - layer * 0.05) {
        g.fillStyle = r() < 0.72 ? 'rgba(255,' + (190 + r() * 40 | 0) + ',120,' + (0.5 + r() * 0.5) + ')' : 'rgba(170,215,255,' + (0.45 + r() * 0.45) + ')'; g.fillRect(xx, yy, 4 * s, 5 * s);
      }
      if (r() < 0.22) { g.fillStyle = '#ff4a3d'; g.fillRect(x + bw / 2 - 2 * s, base - bh - 4 * s, 4 * s, 4 * s); }
      x += bw + (2 + r() * 12) * s;
    }
  }
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(11,13,20,1)'); f.addColorStop(0.14, 'rgba(11,13,20,0)'); f.addColorStop(0.8, 'rgba(11,13,20,0)'); f.addColorStop(1, 'rgba(11,13,20,1)'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  return c;
}

// ---------- саадын тор ба зам хайлт ----------
const CELL = 0.2, GX = Math.round((X1 - X0) / CELL), GZ = Math.round((Z1 - Z0) / CELL);
function makeNav() {
  const hard = new Uint8Array(GX * GZ), soft = new Float32Array(GX * GZ);
  const obs = [];
  const rect = (x, z, w, d, ry) => obs.push({ x, z, w: w / 2, d: d / 2, c: Math.cos(ry || 0), s: Math.sin(ry || 0) });
  const circ = (x, z, r) => obs.push({ x, z, r });
  function dist(o, x, z) {
    const dx = x - o.x, dz = z - o.z; if (o.r != null) return Math.hypot(dx, dz) - o.r;
    const lx = Math.abs(dx * o.c - dz * o.s) - o.w, lz = Math.abs(dx * o.s + dz * o.c) - o.d;
    return lx > 0 && lz > 0 ? Math.hypot(lx, lz) : Math.max(lx, lz);
  }
  function bake() {
    for (let k = 0; k < GX * GZ; k++) {
      const x = X0 + (k % GX + 0.5) * CELL, z = Z0 + ((k / GX | 0) + 0.5) * CELL; let d = Math.min(x - X0, X1 - x, z - Z0, Z1 - z);
      for (let i = 0; i < obs.length; i++) d = Math.min(d, dist(obs[i], x, z));
      hard[k] = d < 0.27 ? 1 : 0; soft[k] = d < 0.6 ? (0.6 - d) * 5 : 0;
    }
  }
  const idx = (x, z) => clamp((x - X0) / CELL | 0, 0, GX - 1) + clamp((z - Z0) / CELL | 0, 0, GZ - 1) * GX;
  function near(x, z) { // хамгийн ойр чөлөөт нүд
    const k0 = idx(x, z); if (!hard[k0]) return k0; let best = -1, bd = 1e9; const cx = k0 % GX, cz = k0 / GX | 0;
    for (let r = 1; r < 12 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const i = cx + a, j = cz + b; if (i < 0 || j < 0 || i >= GX || j >= GZ) continue; const k = i + j * GX; if (!hard[k]) { const d = a * a + b * b; if (d < bd) { bd = d; best = k; } } }
    return best;
  }
  const px = (k) => X0 + (k % GX + 0.5) * CELL, pz = (k) => Z0 + ((k / GX | 0) + 0.5) * CELL;
  const gs = new Float32Array(GX * GZ), from = new Int32Array(GX * GZ), seen = new Uint8Array(GX * GZ);
  function los(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.09); for (let i = 1; i < n; i++) if (hard[idx(ax + (bx - ax) * i / n, az + (bz - az) * i / n)]) return false; return true; }
  function path(ax, az, bx, bz, others) { // [[x,z],…] — эхлэл орохгүй
    const s = near(ax, az), e = near(bx, bz); if (s < 0 || e < 0) return [[bx, bz]];
    gs.fill(1e9); seen.fill(0); const heap = [], ex = e % GX, ez = e / GX | 0;
    const h = (k) => { const dx = Math.abs(k % GX - ex), dz = Math.abs((k / GX | 0) - ez); return dx + dz - 0.586 * Math.min(dx, dz); };
    const push = (k, f) => { let i = heap.length; heap.push([f, k]); while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; heap[i] = [f, k]; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; heap[0] = last; for (;;) { let l = 2 * i + 1; if (l >= heap.length) break; if (l + 1 < heap.length && heap[l + 1][0] < heap[l][0]) l++; if (heap[l][0] >= last[0]) break; heap[i] = heap[l]; i = l; heap[i] = last; } } return top[1]; };
    const oc = (others || []).map((o) => [o[0], o[1]]);
    gs[s] = 0; from[s] = -1; push(s, h(s)); let ok = false;
    while (heap.length) {
      const k = pop(); if (seen[k]) continue; seen[k] = 1; if (k === e) { ok = true; break; }
      const cx = k % GX, cz = k / GX | 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const i = cx + a, j = cz + b; if (i < 0 || j < 0 || i >= GX || j >= GZ) continue; const m = i + j * GX;
        if (hard[m] || seen[m] || (a && b && (hard[cx + a + cz * GX] || hard[cx + (cz + b) * GX]))) continue;
        let c = (a && b ? 1.414 : 1) * (1 + soft[m]); for (let q = 0; q < oc.length; q++) { const d = Math.hypot(px(m) - oc[q][0], pz(m) - oc[q][1]); if (d < 0.75) c += (0.75 - d) * 14; }
        const ng = gs[k] + c; if (ng < gs[m]) { gs[m] = ng; from[m] = k; push(m, ng + h(m)); }
      }
    }
    if (!ok) return [[bx, bz]];
    const raw = []; for (let k = e; k !== -1; k = from[k]) raw.unshift([px(k), pz(k)]);
    // шулуутгах: харагдах хамгийн хол цэг рүү (хүн тойрсон үед шулуутгахгүй)
    const busy = (a, b) => oc.some((o) => { const vx = b[0] - a[0], vz = b[1] - a[1], l = vx * vx + vz * vz || 1, u = clamp(((o[0] - a[0]) * vx + (o[1] - a[1]) * vz) / l, 0, 1); return Math.hypot(a[0] + vx * u - o[0], a[1] + vz * u - o[1]) < 0.55; });
    const out = []; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && (!los(raw[i][0], raw[i][1], raw[j][0], raw[j][1]) || busy(raw[i], raw[j]))) j--; out.push(raw[j]); i = j; }
    const en = out[out.length - 1]; if (!en || Math.hypot(en[0] - bx, en[1] - bz) > 0.02) { if (en && Math.hypot(en[0] - bx, en[1] - bz) < 0.12) out.pop(); out.push([bx, bz]); }
    return out;
  }
  return { rect, circ, bake, path, hard, idx, los };
}

function mount(el, opt) {
  opt = opt || {};
  const base = opt.base || '/board/vendor/', draw = opt.draw || {};
  const mobile = Math.min(window.innerWidth, window.innerHeight) < 600 || /Mobi|Android/i.test(navigator.userAgent);
  let VW = el.clientWidth || 800, VH = el.clientHeight || 500;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'display:block;touch-action:none;width:100%;height:100%;outline:none';

  // ---------- чанар: компьютерийн хүчинд өөрөө тохирно (гацвал нэг шат буурна) ----------
  const QL = mobile ? [1.6, 1.25, 1] : [2, 1.6, 1.25, 1];
  let ql = 0; try { ql = clamp(+sessionStorage.getItem('ss_o3_q') || 0, 0, QL.length - 1); } catch (e) { /* хаалттай */ }
  const applyQ = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QL[ql]));
  applyQ(); renderer.setSize(VW, VH, false);
  const MAXA = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  const BG = 0x0b0d14, scene = new T.Scene(); scene.background = new T.Color(BG);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.62; pmrem.dispose();
  const camera = new T.PerspectiveCamera(30, VW / VH, 0.4, 260);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, minPolarAngle: 0.2, maxPolarAngle: 1.45, minDistance: 2.5, maxDistance: 90, screenSpacePanning: false, panSpeed: 0.8, zoomSpeed: 0.8 });

  // ---------- гэрэл: дулаан дотоод, хүйтэн шөнийн цонх. Өрөө бүрийн гэрлийн толбо нь доор «pool» (цэгэн гэрэл 8 → 0: зураглал хөнгөн) ----------
  scene.add(new T.HemisphereLight(0xfff0dc, 0x3a2f38, 0.95));
  const key = new T.DirectionalLight(0xffdfb8, 2.05); key.position.set(-9, 24, 14); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 4, far: 52 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 3.2; scene.add(key);
  const moon = new T.DirectionalLight(0x8fb4ff, 0.6); moon.position.set(18, 10, -20); scene.add(moon);

  const nav = makeNav();
  // ---------- материал ба instanced угсралт ----------
  const MAT = {};
  const std = (k, o) => (MAT[k] = MAT[k] || new T.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0 }, o)));
  const box1 = new T.BoxGeometry(1, 1, 1), cyl1 = new T.CylinderGeometry(0.5, 0.5, 1, 24), sph1 = new T.SphereGeometry(0.5, 18, 12);
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler();
  const lists = {};
  function put(kind, geo, mat, x, y, z, sx, sy, sz, ry, color, opts) {
    if (!lists[kind]) lists[kind] = { geo, mat, items: [], opts: opts || {} };
    lists[kind].items.push([x, y, z, sx, sy, sz, ry || 0, color, opts && opts.rx || 0, opts && opts.rz || 0]);
  }
  function build(only) {
    Object.keys(lists).forEach((k) => {
      const L = lists[k]; if (L.mesh || (only && !only.includes(k))) return;
      const im = new T.InstancedMesh(L.geo, L.mat, L.items.length);
      L.items.forEach((it, i) => {
        M4.compose(P.set(it[0], it[1], it[2]), Q.setFromEuler(E.set(it[8], it[6], it[9], 'YXZ')), S.set(it[3], it[4], it[5])); im.setMatrixAt(i, M4);
        if (it[7] != null) im.setColorAt(i, new T.Color(it[7]));
      });
      im.castShadow = L.opts.cast !== false; im.receiveShadow = L.opts.receive !== false;
      if (L.opts.order) im.renderOrder = L.opts.order;
      scene.add(im); L.mesh = im;
    });
  }
  const rbox = (w, h, d, r) => new T.RoundedBoxGeometry(w, h, d, 3, r);

  // ---------- LED дэлгэцүүд (зурагч нь office3d-ui.js) ----------
  const SCR = {};
  function screenMesh(id, w, h, mw, mh, bg) {
    const k = mobile ? 0.5 : 1, c = cv(Math.round(w * k), Math.round(h * k)), g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#' + (bg || 0x0b0e13).toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h);
    const t = texOf(c); t.anisotropy = MAXA; const m = new T.Mesh(new T.PlaneGeometry(mw, mh), new T.MeshBasicMaterial({ map: t, toneMapped: false, transparent: id.indexOf('sign') === 0 }));
    m.userData.screen = id; SCR[id] = { id, c, g, t, m, w, h, mw, mh }; return m;
  }
  // ---------- шал ----------
  function plane(w, d, mat, x, z, y) { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0, z); m.receiveShadow = true; scene.add(m); return m; }
  const slab = new T.Mesh(new T.BoxGeometry(X1 - X0 + 0.6, 0.4, Z1 - Z0 + 0.6), std('slab', { color: 0x1a1612, roughness: 0.9 })); slab.position.y = -0.201; slab.receiveShadow = true; scene.add(slab);
  const parq = texOf(parquet(), [11, 7.5]);
  plane(X1 - X0, Z1 - Z0, new T.MeshStandardMaterial({ map: parq, roughness: 0.42, metalness: 0, envMapIntensity: 0.9 }), 0, 0, 0);
  plane(X1 - X0, CZ1 - CZ0, new T.MeshStandardMaterial({ map: texOf(marble(2048, 460)), roughness: 0.22, metalness: 0, envMapIntensity: 0.8 }), 0, 0, 0.004);
  plane(MEET.x1 - MEET.x0 - 0.2, MEET.z1 - MEET.z0 - 0.2, new T.MeshStandardMaterial({ map: texOf(carpet('#2b3442'), [4, 3]), roughness: 0.95 }), (MEET.x0 + MEET.x1) / 2, (MEET.z0 + MEET.z1) / 2, 0.006);
  plane(KITCHEN.x1 - KITCHEN.x0, KITCHEN.z1 - KITCHEN.z0, new T.MeshStandardMaterial({ map: texOf(tiles(), [4, 3.5]), roughness: 0.3, envMapIntensity: 1 }), (KITCHEN.x0 + KITCHEN.x1) / 2, (KITCHEN.z0 + KITCHEN.z1) / 2, 0.006);
  plane(6.2, 4.2, new T.MeshStandardMaterial({ map: texOf(rug()), roughness: 1 }), 3.2, 7.2, 0.012);

  // ---------- гадна: шөнийн хот ----------
  const skyM = (c) => new T.MeshBasicMaterial({ map: texOf(c), color: 0xc8cede, toneMapped: false, fog: false });
  const skyB = new T.Mesh(new T.PlaneGeometry(124, 25), skyM(skyline(mobile ? 2048 : 4096, mobile ? 420 : 826, 7))); skyB.position.set(2, 1.5, Z0 - 13); scene.add(skyB);
  const skyR = new T.Mesh(new T.PlaneGeometry(70, 18), skyM(skyline(2048, 520, 19))); skyR.position.set(X1 + 12, 0.6, 4); skyR.rotation.y = -PI / 2; scene.add(skyR);

  // ---------- хана, цонх, шил ----------
  const glassM = new T.MeshStandardMaterial({ color: 0xcfe8f5, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.4, depthWrite: false, side: T.DoubleSide });
  const frostM = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, roughness: 0.9, depthWrite: false });
  const frameM = std('frame', { color: 0x15181d, roughness: 0.35, metalness: 0.6 });
  const WH = 3.0; // гадна цонхны өндөр
  function glassWall(x1, z1, x2, z2, h, opt2) {
    opt2 = opt2 || {};
    if (Math.hypot(x2 - x1, z2 - z1) < 0.05) return;
    const len = Math.hypot(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, ry = -Math.atan2(z2 - z1, x2 - x1);
    nav.rect(cx, cz, len, 0.08, ry);
    put('glass', box1, glassM, cx, h / 2, cz, len, h, 0.02, ry, null, { cast: false, receive: false, order: 3 });
    put('frame', box1, frameM, cx, h - 0.025, cz, len, 0.05, 0.07, ry); put('frame', box1, frameM, cx, 0.03, cz, len, 0.06, 0.08, ry);
    const n = Math.max(1, Math.round(len / (opt2.step || 1.6)));
    for (let k = 0; k <= n; k++) { const t = k / n; put('frame', box1, frameM, x1 + (x2 - x1) * t, h / 2, z1 + (z2 - z1) * t, 0.05, h, 0.07, ry); }
    if (opt2.frost) put('frost', box1, frostM, cx, 1.25, cz, len, 0.5, 0.025, ry, null, { cast: false, receive: false, order: 4 });
  }
  // гадна: ар тал, баруун тал — шалнаас тааз хүртэл цонх
  glassWall(X0, Z0, X1, Z0, WH, { step: 2.2 }); glassWall(X1, Z0, X1, Z1, WH, { step: 2.2 });
  // зүүн хана: модон хавтан
  const slatM = new T.MeshStandardMaterial({ map: texOf(slats(), [8, 1]), roughness: 0.55 });
  const lw = new T.Mesh(new T.BoxGeometry(0.2, WH, Z1 - Z0), slatM); lw.position.set(X0 - 0.1, WH / 2, 0); lw.receiveShadow = true; scene.add(lw);
  // урд ирмэг (камерын тал) — намхан тавцан
  put('ledge', box1, std('ledge', { color: 0x1c1a17, roughness: 0.6 }), 0, 0.06, Z1 + 0.05, X1 - X0, 0.12, 0.1);
  // хэлтсийн өрөөнүүд
  const doors = {};
  DEPTS.forEach((d) => {
    const h = d.back ? 2.7 : 1.15, zc = d.back ? CZ0 : CZ1, zo = d.back ? Z0 : Z1;
    const doorX = d.x0 + 1.15;
    glassWall(d.x0, zc, doorX - 0.6, zc, h, { frost: d.back }); glassWall(doorX + 0.6, zc, d.x1, zc, h, { frost: d.back });
    put('frame', box1, frameM, doorX, h - 0.025, zc, 1.2, 0.05, 0.07); // хаалганы дээд
    if (d.x0 > X0 + 0.01) glassWall(d.x0, zc, d.x0, zo, h, { frost: d.back });
    const sgn = d.back ? -1 : 1;
    doors[d.id] = { inn: new T.Vector3(doorX, 0, zc + sgn * 0.8), out: new T.Vector3(doorX, 0, zc - sgn * 0.8) };
    const sg = screenMesh('sign:' + d.id, 1024, 288, 2.7, 0.76, 0x0b0e13); sg.position.set(d.x0 + 0.2 + 1.35, d.back ? 2.2 : 1.56, zc + (d.back ? 0.05 : 0)); if (!d.back) sg.rotation.x = -0.35; scene.add(sg);
  });
  glassWall(-1, CZ1, -1, Z1, 1.15);
  // хурлын өрөө ба гал тогооны хана
  glassWall(MEET.x0, CZ0, MEET.x0 + 1.4, CZ0, 2.7, { frost: true });
  put('panel', box1, std('walnutP', { color: 0x4a3020, roughness: 0.5 }), (MEET.x0 + 2.6 + MEET.x1) / 2, 1.35, CZ0, MEET.x1 - MEET.x0 - 2.6, 2.7, 0.12);
  doors.meet = { inn: new T.Vector3(MEET.x0 + 2.0, 0, CZ0 - 0.8), out: new T.Vector3(MEET.x0 + 2.0, 0, CZ0 + 0.8) };
  put('wallS', box1, std('wallS', { color: 0xe9e4dc, roughness: 0.8 }), MEET.x0, 1.35, (Z0 + CZ0) / 2, 0.14, 2.7, CZ0 - Z0);
  glassWall(KITCHEN.x0, CZ1, KITCHEN.x0, Z1, 1.15);
  nav.rect((MEET.x0 + 2.6 + MEET.x1) / 2, CZ0, MEET.x1 - MEET.x0 - 2.6, 0.14); nav.rect(MEET.x0, (Z0 + CZ0) / 2, 0.16, CZ0 - Z0);
  // ---------- ширээ, сандал (дүрийн хүйсээр өндөр тохирно) ----------
  const deskTopM = std('deskTop', { color: 0x9a7350, roughness: 0.42 });
  const blackM = std('black', { color: 0x16181c, roughness: 0.45, metalness: 0.4 });
  const monM = std('mon', { color: 0x0d0f13, roughness: 0.3, metalness: 0.3 });
  const kbdM = std('kbd', { color: 0x2c2f35, roughness: 0.5 });
  const fabricM = std('fabric', { color: 0x262a31, roughness: 0.85 });
  const mugM = std('mug', { color: 0xf5f2ea, roughness: 0.35 });
  const geoTop = rbox(1.5, 0.045, 0.78, 0.015), geoMon = rbox(0.62, 0.38, 0.03, 0.012), geoKbd = rbox(0.44, 0.018, 0.14, 0.006);
  const geoSeat = rbox(0.5, 0.08, 0.48, 0.035), geoBack = rbox(0.46, 0.58, 0.06, 0.03), geoMouse = rbox(0.06, 0.02, 0.1, 0.009);
  const desks = []; // {key, dept, x, z, face(+1 => person faces +z), seat:Vector3, ry}
  DEPTS.forEach((d) => {
    const n = d.keys.length, w = d.x1 - d.x0, sp = w / n;
    d.keys.forEach((key, i) => {
      const x = d.x0 + sp * (i + 0.5) + (d.back ? 0.25 : 0.1);
      const face = d.back ? -1 : 1; // ар өрөө: цонх руу харна (дэлгэц камер руу), урд өрөө: камер руу харна
      const dz = d.back ? Z0 + 2.7 : Z1 - 2.7;
      desks.push({ key, dept: d, x, z: dz, face, ry: face > 0 ? 0 : Math.PI, seat: new T.Vector3(x, 0, dz - face * 0.7), female: FEMALE.has(key) });
    });
  });
  desks.forEach((dk) => {
    const f = dk.face;
    nav.rect(dk.x, dk.z, 1.5, 0.78);
    put('deskTop', geoTop, deskTopM, dk.x, 0.74, dk.z, 1, 1, 1);
    put('dleg', box1, blackM, dk.x - 0.7, 0.36, dk.z, 0.05, 0.72, 0.66); put('dleg', box1, blackM, dk.x + 0.7, 0.36, dk.z, 0.05, 0.72, 0.66);
    put('dleg', box1, blackM, dk.x, 0.6, dk.z + f * 0.32, 1.36, 0.22, 0.02); put('lampB', cyl1, blackM, dk.x + 0.62, 0.77, dk.z + f * 0.2, 0.13, 0.015, 0.13); put('lampB', cyl1, blackM, dk.x + 0.62, 0.93, dk.z + f * 0.2, 0.015, 0.32, 0.015); put('lampH', box1, new T.MeshBasicMaterial({ color: 0xffdca8, toneMapped: false }), dk.x + 0.56, 1.09, dk.z + f * 0.14, 0.2, 0.02, 0.07, 0, null, { cast: false });
    [-0.33, 0.33].forEach((ox, j) => {
      const tw = j ? -0.25 : 0.25;
      put('mon', geoMon, monM, dk.x + ox, 1.06, dk.z + f * 0.2, 1, 1, 1, dk.ry + tw * 0.6);
      put('monStand', box1, blackM, dk.x + ox, 0.87, dk.z + f * 0.24, 0.04, 0.24, 0.04); put('monStand', box1, blackM, dk.x + ox, 0.77, dk.z + f * 0.22, 0.22, 0.012, 0.16);
    });
    put('kbd', geoKbd, kbdM, dk.x, 0.772, dk.z - f * 0.12, 1, 1, 1, dk.ry); put('mouse', geoMouse, kbdM, dk.x - f * 0.33, 0.772, dk.z - f * 0.12, 1, 1, 1);
    put('mat', box1, std('deskmat', { color: 0x2a2d33, roughness: 0.9 }), dk.x + 0.05, 0.765, dk.z - f * 0.12, 0.9, 0.004, 0.36, 0, null, { cast: false });
    put('mug', cyl1, mugM, dk.x - 0.56, 0.81, dk.z - f * 0.1, 0.08, 0.1, 0.08);
  });

  // ширээний дэлгэц бүр эзнийхээ БОДИТ ажлыг харуулна: бүх дэлгэц нэг том зурагт (атлас), нэг л зураглалын дуудлага
  const AC = 4, AR = Math.ceil(desks.length * 2 / AC), AW = 512, AH = 300;
  const atl = cv(AC * AW, AR * AH), atlG = atl.getContext('2d'), atlT = texOf(atl); atlT.anisotropy = MAXA; atlG.fillStyle = '#0b0e13'; atlG.fillRect(0, 0, atl.width, atl.height);
  {
    const pos = [], uv = [], ix = [], nor = [], v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
    desks.forEach((dk, i) => [-0.33, 0.33].forEach((ox, j) => {
      const tw = j ? -0.25 : 0.25, n = i * 2 + j, u0 = (n % AC) / AC, v1 = 1 - (n / AC | 0) / AR; q.setFromEuler(e.set(0, (dk.face > 0 ? PI : 0) + tw * 0.6, 0));
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { v.set(a * 0.295, b * 0.173, 0).applyQuaternion(q); pos.push(dk.x + ox + v.x, 1.06 + v.y, dk.z + dk.face * 0.183 + v.z); v.set(0, 0, 1).applyQuaternion(q); nor.push(v.x, v.y, v.z); uv.push(u0 + (a + 1) / 2 / AC, v1 - (1 - b) / 2 / AR); });
      const o = n * 4; ix.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
    }));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: atlT, toneMapped: false })));
  }
  // ширээн дээрх дэлгэцийн туяа, таазны гэрлийн толбо
  const gTex = texOf(glowTex());
  const add = (o) => new T.MeshBasicMaterial(Object.assign({ map: gTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }, o));
  const deskGlow = new T.InstancedMesh(new T.PlaneGeometry(1.7, 1.2), add({ opacity: 0.5 }), desks.length);
  desks.forEach((dk, i) => { M4.compose(P.set(dk.x, 0.772, dk.z - dk.face * 0.05), Q.setFromEuler(E.set(-PI / 2, 0, 0)), S.set(1, 1, 1)); deskGlow.setMatrixAt(i, M4); deskGlow.setColorAt(i, new T.Color(0)); });
  deskGlow.renderOrder = 5; scene.add(deskGlow);
  const PL = []; DEPTS.forEach((d) => { const n = Math.round((d.x1 - d.x0) / 3), w = (d.x1 - d.x0) / n; for (let i = 0; i < n; i++) PL.push([d.x0 + w * (i + 0.5), d.back ? -7.3 : 7.3, 6.4, 0.17]); });
  [[-12, 0], [-6, 0], [0, 0], [6, 0], [12, 0]].forEach((p) => PL.push([p[0], p[1], 7, 0.1])); [[9.4, -7.4], [13.4, -7.4], [1.4, 7.4], [5, 7.4], [10.4, 7.4], [13.4, 7.4]].forEach((p) => PL.push([p[0], p[1], 6.4, 0.16]));
  const pool = new T.InstancedMesh(new T.PlaneGeometry(1, 1), add({ color: 0xffc98a }), PL.length);
  PL.forEach((p, i) => { M4.compose(P.set(p[0], 0.02, p[1]), Q.setFromEuler(E.set(-PI / 2, 0, 0)), S.set(p[2], p[2], 1)); pool.setMatrixAt(i, M4); pool.setColorAt(i, new T.Color(p[3], p[3], p[3])); });
  pool.renderOrder = 2; scene.add(pool);

  const CH = {}; const nD = desks.length;
  [['cSeat', geoSeat, fabricM, 1], ['cBack', geoBack, fabricM, 1], ['cPost', cyl1, blackM, 1], ['cStar', box1, blackM, 5], ['cWheel', sph1, blackM, 5], ['cArm', box1, blackM, 2], ['cArmP', box1, blackM, 2]].forEach(([k, g, m, per]) => {
    const im = new T.InstancedMesh(g, m, nD * per); im.castShadow = true; im.receiveShadow = true; scene.add(im); CH[k] = { im, per };
  });
  const setM = (k, i, x, y, z, sx, sy, sz, ry, rx) => { M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, 0, 'YXZ')), S.set(sx, sy, sz)); CH[k].im.setMatrixAt(i, M4); CH[k].im.instanceMatrix.needsUpdate = true; };
  // сандал = хөдөлдөг биет: u = 0 ширээндээ, u = 1 гарч эргэсэн (суух, босох зай гарна)
  const CH_OUT = 0.46, CH_YAW = 1.3;
  function chairPose(dk, u, out) { const a = dk.ry + CH_YAW * u, b = CH_OUT * u; out.x = dk.seat.x - Math.sin(dk.ry) * b; out.z = dk.seat.z - Math.cos(dk.ry) * b; out.ry = a; return out; }
  const cpo = { x: 0, z: 0, ry: 0 };
  function setChair(di, u, h) {
    const dk = desks[di]; dk.u = u; if (h != null) dk.seatH = h; h = dk.seatH; chairPose(dk, u, cpo);
    const s = Math.sin(cpo.ry), c = Math.cos(cpo.ry), x = cpo.x - s * 0.04, z = cpo.z - c * 0.04;
    setM('cSeat', di, x, h, z, 1, 1, 1, cpo.ry); setM('cBack', di, x - s * 0.27, h + 0.38, z - c * 0.27, 1, 1, 1, cpo.ry, 0.12); setM('cPost', di, x, h / 2, z, 0.06, h, 0.06);
    for (let k = 0; k < 5; k++) { const a = k * PI * 2 / 5 + dk.x + u * 0.9; setM('cStar', di * 5 + k, x + Math.cos(a) * 0.18, 0.07, z + Math.sin(a) * 0.18, 0.36, 0.035, 0.05, -a); setM('cWheel', di * 5 + k, x + Math.cos(a) * 0.34, 0.035, z + Math.sin(a) * 0.34, 0.06, 0.06, 0.06); }
    [-1, 1].forEach((sd, k) => { const ax = x + c * sd * 0.27, az = z - s * sd * 0.27; setM('cArm', di * 2 + k, ax, h + 0.17, az, 0.04, 0.03, 0.32, cpo.ry); setM('cArmP', di * 2 + k, ax, h + 0.08, az, 0.03, 0.17, 0.03); });
  }
  desks.forEach((dk, i) => { setChair(i, 0, dk.female ? 0.5 : 0.44); nav.circ(dk.seat.x - Math.sin(dk.ry) * 0.3, dk.seat.z - Math.cos(dk.ry) * 0.3, 0.42); });

  // ---------- өрөө бүрийн жижиг зүйл ----------
  const potM = std('pot', { color: 0x2b2b2b, roughness: 0.5 }), potW = std('potW', { color: 0xd9c7ad, roughness: 0.7 });
  const leafM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const leafGeo = new T.IcosahedronGeometry(0.5, 1);
  function plant(x, z, s, white) {
    s = s || 1; nav.circ(x, z, 0.26 * s);
    put(white ? 'potW' : 'pot', cyl1, white ? potW : potM, x, 0.24 * s, z, 0.44 * s, 0.48 * s, 0.44 * s);
    put('stem', cyl1, std('stem', { color: 0x4b3621 }), x, 0.75 * s, z, 0.03 * s, 0.6 * s, 0.03 * s);
    const n = 7 + Math.round(R() * 4);
    for (let k = 0; k < n; k++) { const a = R() * 6.28, rr2 = R() * 0.3 * s, y = 0.7 * s + R() * 0.9 * s; const g = 0.3 + R() * 0.25; put('leaf', leafGeo, leafM, x + Math.cos(a) * rr2, y, z + Math.sin(a) * rr2, 0.42 * s * g * 1.6, 0.3 * s * g * 1.6, 0.42 * s * g * 1.6, a, 'hsl(' + (110 + R() * 30) + ',' + (40 + R() * 20) + '%,' + (24 + R() * 12) + '%)'); }
  }
  const bookCols = ['#c92a2a', '#1864ab', '#2b8a3e', '#e67700', '#5f3dc4', '#495057', '#f1f3f5'];
  function shelf(x, z, w, ry) {
    nav.rect(x, z, w, 0.44, ry);
    put('cab', rbox(w, 0.9, 0.42, 0.02), std('cab', { color: 0xf3efe8, roughness: 0.4 }), x, 0.45, z, 1, 1, 1, ry);
    let cx = -w / 2 + 0.12;
    while (cx < w / 2 - 0.1) { const bw = 0.04 + R() * 0.05, bh = 0.2 + R() * 0.1; const ox = Math.cos(ry) * cx, oz = -Math.sin(ry) * cx; put('book', box1, std('book', { color: 0xffffff, roughness: 0.7 }), x + ox, 0.9 + bh / 2, z + oz, bw, bh, 0.26, ry, bookCols[(R() * bookCols.length) | 0]); cx += bw + 0.01; }
  }
  DEPTS.forEach((d) => {
    const cz = d.back ? -5.0 : 5.0;
    plant(d.x1 - 0.5, d.back ? Z0 + 0.6 : Z1 - 0.6, 1.1, R() > 0.5);
    shelf(d.x1 - 1.3, cz, 1.6, 0);
    if (d.back) put('board', rbox(1.6, 1.0, 0.03, 0.01), std('wb', { color: 0xfbfbf8, roughness: 0.25 }), d.x0 + 0.08 + (d.x0 > X0 + 0.01 ? 0.05 : 0.12), 1.5, -7.3, 1, 1, 1, Math.PI / 2);
  });

  // ---------- хурлын өрөө ----------
  const walnut = std('walnut', { color: 0x5a3a24, roughness: 0.35 });
  nav.rect(11.6, -7.4, 4.7, 2.9);
  put('mTable', rbox(4.6, 0.07, 1.4, 0.03), walnut, 11.6, 0.75, -7.4, 1, 1, 1);
  put('mLeg', box1, blackM, 10.0, 0.37, -7.4, 0.1, 0.72, 1.0); put('mLeg', box1, blackM, 13.2, 0.37, -7.4, 0.1, 0.72, 1.0);
  for (let k = 0; k < 4; k++) [-1, 1].forEach((s) => {
    const x = 9.9 + k * 1.15, z = -7.4 + s * 1.05, ry = s > 0 ? 0 : Math.PI;
    put('mSeat', geoSeat, std('ochre', { color: 0xc8692c, roughness: 0.75 }), x, 0.47, z, 1, 1, 1, ry);
    put('mBack', geoBack, std('ochre'), x, 0.82, z + s * 0.26, 1, 1, 1, ry);
    put('cPost2', cyl1, blackM, x, 0.23, z, 0.05, 0.46, 0.05);
  });
  // хурлын өрөөний дэлгэц: хуучин байрлал (хажуу хана) камераас бараг харагддаггүй байсан → цонхны талд, камер руу харав
  const tv = screenMesh('tv', 2048, 1152, 4.0, 2.25); tv.position.set(11.6, 1.72, Z0 + 0.36); scene.add(tv);
  put('tvB', box1, monM, 11.6, 1.72, Z0 + 0.32, 4.14, 2.39, 0.06); put('tvB', box1, blackM, 11.6, 0.28, Z0 + 0.32, 1.5, 0.56, 0.05); nav.rect(11.6, Z0 + 0.32, 4.2, 0.3);
  plant(15.3, -10.4, 1.3, true); plant(7.2, -10.4, 1.0, false);

  // ---------- амралтын бүс ----------
  const velvet = std('velvet', { color: 0x1f4d4a, roughness: 0.92 });
  const sofaSeats = [];
  function sofa(x, z, n, faceZ) {
    const w = n * 0.9; nav.rect(x, z, w + 0.3, 1);
    put('sofa', rbox(w, 0.3, 0.95, 0.08), velvet, x, 0.2, z, 1, 1, 1);
    put('sofa', rbox(w, 0.7, 0.24, 0.1), velvet, x, 0.5, z - faceZ * 0.38, 1, 1, 1);
    put('sofa', rbox(0.22, 0.6, 0.95, 0.08), velvet, x - w / 2 - 0.05, 0.36, z, 1, 1, 1); put('sofa', rbox(0.22, 0.6, 0.95, 0.08), velvet, x + w / 2 + 0.05, 0.36, z, 1, 1, 1);
    for (let k = 0; k < n; k++) { put('cushion', rbox(0.82, 0.14, 0.7, 0.06), velvet, x - w / 2 + 0.45 + k * 0.9, 0.39, z + faceZ * 0.06, 1, 1, 1); sofaSeats.push({ p: new T.Vector3(x - w / 2 + 0.45 + k * 0.9, 0, z + faceZ * 0.24), ry: faceZ > 0 ? 0 : Math.PI, h: 0.46 }); }
  }
  sofa(3.2, 9.7, 4, -1);
  [[0.4, 1.29], [6.0, -1.29]].forEach(([ax, ary]) => {
    nav.rect(ax, 6.9, 0.95, 0.95, ary);
    put('arm', rbox(0.9, 0.42, 0.85, 0.1), std('mustard', { color: 0xb8862b, roughness: 0.9 }), ax, 0.25, 6.9, 1, 1, 1, ary);
    put('arm', rbox(0.9, 0.55, 0.2, 0.08), std('mustard'), ax - Math.sin(ary) * 0.36, 0.6, 6.9 - Math.cos(ary) * 0.36, 1, 1, 1, ary);
    sofaSeats.push({ p: new T.Vector3(ax + Math.sin(ary) * 0.2, 0, 6.9 + Math.cos(ary) * 0.2), ry: ary, h: 0.46 });
  });
  nav.circ(3.2, 7.6, 0.75); nav.circ(-0.4, 9.8, 0.2);
  put('ctop', cyl1, std('marbleTop', { color: 0xf2eee8, roughness: 0.15 }), 3.2, 0.42, 7.6, 1.5, 0.04, 1.5); put('cleg', cyl1, blackM, 3.2, 0.2, 7.6, 0.1, 0.4, 0.1);
  put('lampPole', cyl1, std('brass', { color: 0xb08d57, roughness: 0.3, metalness: 0.9 }), -0.4, 0.8, 9.8, 0.03, 1.6, 0.03);
  put('lampShade', cyl1, new T.MeshBasicMaterial({ color: 0xffe0b0, toneMapped: false }), -0.4, 1.65, 9.8, 0.42, 0.3, 0.42, 0, null, { cast: false });
  plant(-0.5, 4.4, 1.4, true); plant(7.0, 10.2, 1.5, false); plant(7.0, 4.4, 1.1, true);

  // ---------- гал тогоо ----------
  const lacq = std('lacq', { color: 0xf4f2ee, roughness: 0.25 }), stone = std('stone', { color: 0x2d2f33, roughness: 0.2, metalness: 0.1 });
  nav.rect(X1 - 0.4, 7.3, 0.75, 6.3); nav.rect(X1 - 0.45, 4.55, 0.8, 0.9); nav.rect(11.4, 7.4, 3.4, 1.25); nav.rect(8.2, 10.5, 0.45, 0.45); for (let k = 0; k < 3; k++) nav.circ(10.4 + k, 8.35, 0.2);
  put('kCab', rbox(0.65, 0.9, 6.2, 0.02), lacq, X1 - 0.4, 0.45, 7.3, 1, 1, 1); put('kTop', box1, stone, X1 - 0.4, 0.92, 7.3, 0.7, 0.04, 6.25);
  put('kUp', rbox(0.38, 0.8, 6.2, 0.02), std('oakUp', { color: 0x8a6240, roughness: 0.5 }), X1 - 0.25, 2.05, 7.3, 1, 1, 1);
  put('fridge', rbox(0.75, 2.0, 0.8, 0.03), std('steel', { color: 0xb9bec4, roughness: 0.25, metalness: 0.8 }), X1 - 0.45, 1.0, 3.95 + 0.6, 1, 1, 1);
  put('coffee', rbox(0.34, 0.42, 0.4, 0.03), blackM, X1 - 0.45, 1.15, 6.0, 1, 1, 1); put('cLight', box1, new T.MeshBasicMaterial({ color: 0x51cf66, toneMapped: false }), X1 - 0.81, 1.25, 6.0, 0.01, 0.04, 0.04, 0, null, { cast: false });
  put('island', rbox(3.2, 0.9, 1.1, 0.03), lacq, 11.4, 0.45, 7.4, 1, 1, 1); put('iTop', rbox(3.4, 0.05, 1.25, 0.02), std('marbleTop'), 11.4, 0.92, 7.4, 1, 1, 1);
  for (let k = 0; k < 3; k++) { put('stool', cyl1, std('brass'), 10.4 + k * 1.0, 0.33, 8.35, 0.05, 0.66, 0.05); put('stoolT', cyl1, std('leather', { color: 0x3b2a20, roughness: 0.6 }), 10.4 + k * 1.0, 0.68, 8.35, 0.38, 0.06, 0.38); }
  for (let k = 0; k < 3; k++) { put('pCord', cyl1, blackM, 10.4 + k * 1.0, 2.6, 7.4, 0.01, 0.8, 0.01, 0, null, { cast: false }); put('pLamp', sph1, new T.MeshBasicMaterial({ color: 0xffd8a0, toneMapped: false }), 10.4 + k * 1.0, 2.15, 7.4, 0.22, 0.18, 0.22, 0, null, { cast: false }); }
  put('cooler', cyl1, std('water', { color: 0x9fd3ff, transparent: true, opacity: 0.7, roughness: 0.1 }), 8.2, 1.3, 10.5, 0.3, 0.42, 0.3); put('cBase', rbox(0.4, 1.05, 0.4, 0.02), lacq, 8.2, 0.53, 10.5, 1, 1, 1);
  plant(15.4, 10.4, 1.2, true);

  // ---------- коридор: хүлээлгэ, ургамал ----------
  nav.rect(-6.0, -2.75, 3.0, 0.7); nav.rect(2.5, 2.85, 3.0, 0.6);
  put('bench', rbox(3.0, 0.42, 0.7, 0.06), std('oakBench', { color: 0x9c7048, roughness: 0.45 }), -6.0, 0.21, -2.75, 1, 1, 1);
  put('planter', rbox(3.0, 0.5, 0.5, 0.04), potM, 2.5, 0.25, 2.85, 1, 1, 1);
  for (let k = 0; k < 4; k++) plant(1.4 + k * 0.75, 2.85, 0.8, false);
  plant(-15.3, -0.6, 1.4, true); plant(-15.3, 3.0, 1.4, true); plant(15.3, 3.0, 1.3, false);


  // ---------- гол дэлгэцүүд ----------
  const bigX = (MEET.x0 + 2.6 + MEET.x1) / 2, bigW = 6.4, bigH = bigW * 820 / 2048;
  const led = screenMesh('led', 2048, 820, bigW, bigH); led.position.set(bigX, 1.5, CZ0 + 0.1); scene.add(led);
  put('tvB', box1, monM, bigX, 1.5, CZ0 + 0.07, bigW + 0.14, bigH + 0.14, 0.05);
  // ҮЗҮҮЛЭЛТИЙН ХАНА: оффисын ар талын дээр, камер руу налсан — бүтэн харагдацад ч тоо нь уншигдана
  const HW = 31.4, HH = HW * 1536 / 4096, HT = -0.42, hero = screenMesh('hero', 4096, 1536, HW, HH);
  const hy = 3.35 + HH / 2 * Math.cos(HT), hz = Z0 - 0.55 + HH / 2 * Math.sin(HT); hero.position.set(0, hy, hz); hero.rotation.x = HT; scene.add(hero);
  const hf = new T.Mesh(box1, monM); hf.scale.set(HW + 0.4, HH + 0.4, 0.22); hf.position.set(0, hy - Math.sin(-HT) * 0.14, hz - Math.cos(HT) * 0.14); hf.rotation.x = HT; scene.add(hf);
  [-12, -4, 4, 12].forEach((x) => put('truss', box1, frameM, x, 2.6, Z0 - 2.6, 0.16, 5.6, 0.16)); 
  const halo = new T.Mesh(new T.PlaneGeometry(HW * 1.5, HH * 2.3), add({ color: 0x3a4a78, opacity: 0.55 })); halo.position.set(0, hy, hz - 1.2); halo.rotation.x = HT; scene.add(halo);
  const spill = new T.Mesh(new T.PlaneGeometry(HW, 9), add({ color: 0x6a7fb8, opacity: 0.16 })); spill.rotation.x = -PI / 2; spill.position.set(0, 0.03, Z0 + 2.4); spill.renderOrder = 2; scene.add(spill);
  build();
  nav.bake();

  // ---------- төлөвийн цагираг ----------
  const NR = 20, ringGeo = new T.RingGeometry(0.31, 0.4, 48); ringGeo.rotateX(-PI / 2);
  const rings = new T.InstancedMesh(ringGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false }), NR);
  rings.renderOrder = 6; rings.frustumCulled = false; scene.add(rings);
  for (let i = 0; i < NR; i++) { M4.makeTranslation(0, -50, 0); rings.setMatrixAt(i, M4); rings.setColorAt(i, new T.Color(0xffffff)); }
  const STC = {}; Object.keys(ST).forEach((k) => { STC[k] = new T.Color(ST[k]); });

  // ---------- сул үеийн цэгүүд ----------
  const spots = {
    kitchen: [[11.4, 6.4, 0], [12.7, 6.4, 0], [10.1, 6.4, 0], [14.75, 6.0, PI / 2], [8.2, 9.75, 0]],
    window: [[15.2, -1.9, PI / 2], [15.2, 0.2, PI / 2], [15.2, 2.0, PI / 2]],
    chat: [[-7.0, -0.9], [-1.2, 1.2], [8.5, -1.0], [1.4, 5.3], [-12.5, 1.0], [4.6, 0.2]],
    phone: [[-10, -1.6], [-4, 1.6], [0.5, -1.8], [6.4, 1.4], [12.2, -1.6], [-13.6, -0.6], [9.6, 1.8]],
  };

  // ---------- дүр ачаалах ----------
  const agents = new Map(), MODELS = opt.models || {}, CL = {};
  let SRC = null, lastState = null, kpiState = null, time = 0, loaded = 0, wanted = 0;
  const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(T.MeshoptDecoder);
  const load = (u) => new Promise((res, rej) => loader.load(u, res, undefined, rej));
  const cache = new Map();
  function getModel(file) {
    if (!cache.has(file)) cache.set(file, load(base + file).then((g) => {
      const maps = [];
      g.scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = false; if (o.material) { o.material.envMapIntensity = 0.7; if (o.material.map) { o.material.map.anisotropy = Math.min(8, MAXA); maps.push(o.material.map); } } } });
      const tmp = T.cloneSkinned(g.scene), mx = new T.AnimationMixer(tmp); if (g.animations[0]) { mx.clipAction(g.animations[0]).play(); mx.update(0.01); }
      tmp.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(tmp, true), h = bb.max.y - bb.min.y;
      return { scene: g.scene, maps, scale: h > 0 ? CHAR_H / h : 1 };
    }));
    return cache.get(file);
  }

  // ---------- ретаргет: клипийг дүр бүрийн өөрийн тайван байрлал руу шилжүүлнэ (тогтмолыг урьдчилж бодсон, кадр бүрт шинэ объект үүсгэхгүй) ----------
  function relRest(root, node, out) { const ch = []; let n = node; while (n && n !== root) { ch.unshift(n); n = n.parent; } out.identity(); ch.forEach((c) => out.multiply(c.quaternion)); return out; }
  function makeSource(gc) {
    let arm = null; gc.scene.traverse((o) => { if (!arm && o.name === 'Armature') arm = o; });
    const root = new T.Group(), tpl = arm.clone(true); root.add(tpl);
    const names = [], par = {}, rest = {};
    tpl.traverse((o) => { if (o === tpl) return; names.push(o.name); par[o.name] = o.parent === tpl ? null : o.parent.name; rest[o.name] = relRest(root, o, new T.Quaternion()); });
    const hips = tpl.getObjectByName('Hips');
    const pr = root.clone(true), pm = new T.AnimationMixer(pr), pw = new T.Vector3(); pm.clipAction(CL.look).play(); pm.setTime(0.01); pr.updateMatrixWorld(true); pr.getObjectByName('Hips').getWorldPosition(pw);
    SRC = { hipW: pw.y, root, names, par, rest, armRel: relRest(root, tpl, new T.Quaternion()), hip: hips ? hips.position.clone() : new T.Vector3(0, 85, 0) };
  }
  function makeRig(obj, srcRoot) {
    let arm = null; obj.traverse((o) => { if (!arm && o.name === 'Armature') arm = o; });
    const src = {}; srcRoot.traverse((o) => { if (o.name) src[o.name] = o; });
    const at = {}, list = [];
    SRC.names.forEach((n) => {
      const tb = arm.getObjectByName(n), sb = src[n]; if (!tb || !sb) return;
      at[n] = list.length; const pn = SRC.par[n];
      list.push({ n, sb, tb, p: pn != null && at[pn] != null ? at[pn] : -1, c: SRC.rest[n].clone().invert().multiply(relRest(obj, tb, new T.Quaternion())), s: new T.Quaternion(), t: new T.Quaternion() });
    });
    const hb = arm.getObjectByName('Hips');
    return { list, armRel: relRest(obj, arm, new T.Quaternion()), hb, hs: src.Hips, hipRest: hb.position.clone(), k: hb.position.y / (SRC.hip.y || 1) };
  }
  function retarget(g) {
    const L = g.list;
    for (let i = 0; i < L.length; i++) {
      const b = L[i], p = b.p >= 0 ? L[b.p] : null;
      b.s.multiplyQuaternions(p ? p.s : SRC.armRel, b.sb.quaternion); b.t.multiplyQuaternions(b.s, b.c);
      b.tb.quaternion.copy(p ? p.t : g.armRel).invert().multiply(b.t);
    }
    // аарцгийн хажуу, урагш хөдөлгөөнийг ч авна — эс бөгөөс тулж буй хөл нь шалан дээр гулсдаг
    g.hb.position.set(g.hipRest.x + g.hs.position.x * g.k, g.hs.position.y * g.k, g.hipRest.z + g.hs.position.z * g.k);
  }

  // walkW = эрч хүчтэй энгийн алхалт, walk = тайван алхалт, walkP = утсаар ярингаа алхах
  const WC = {}, V0 = {}; // клип бүрийн жинхэнэ алхах хурд (эх араг ясаар, м/с)
  function walkSpeed(name) { // тулж буй (доод) хөлийн ухрах хурдны медиан = биеийн явах хурд
    const root = SRC.root.clone(true), mx = new T.AnimationMixer(root), a = mx.clipAction(CL[name]), N = 160, d = CL[name].duration, v = []; a.play();
    const lf = root.getObjectByName('LeftFoot'), rf = root.getObjectByName('RightFoot'), A = new T.Vector3(), B = new T.Vector3(); let pl = null;
    for (let i = 0; i <= N; i++) { mx.setTime(d * 0.999 * i / N); root.updateMatrixWorld(true); lf.getWorldPosition(A); rf.getWorldPosition(B); if (pl) { const low = A.y < B.y ? (pl[0] - A.z) : (pl[1] - B.z); v.push(low / (d / N)); } pl = [A.z, B.z]; }
    v.sort((x, y) => x - y); return Math.max(0.3, v[v.length >> 1]);
  }

  const clipsP = load(base + 'agent-clips.glb').then((gc) => {
    gc.animations.forEach((a) => { a.tracks.forEach((tr) => { tr.name = tr.name.replace(/^([^.]*?)_\d+\.(position|quaternion|scale)$/, '$1.$2'); }); CL[a.name] = a; });
    makeSource(gc); ['walk', 'walkW', 'walkT', 'walkP'].forEach((n) => { V0[n] = walkSpeed(n); });
    if (lastState) update(lastState); if (opt.onReady) opt.onReady();
  }).catch((e) => { if (opt.onError) opt.onError(e); });

  const BN = ['Hips', 'Spine', 'Spine01', 'Spine02', 'neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'];
  function ensureAgent(a) {
    const r0 = agents.get(a.key); if (r0) return r0; if (!SRC) return null;
    const rnd = rng(hash(a.key)), female = FEMALE.has(a.key), di = desks.findIndex((d) => d.key === a.key);
    const r = {
      key: a.key, female, obj: null, di, dk: di >= 0 ? desks[di] : null, anim: null, x: 0, y: 0, z: 0, yaw: 0, yv: 0, v: 0, loco: 0, step: 0,
      tempo: 0.9 + rnd() * 0.18, walk: 'walkW', calm: rnd() * 0.4, sit: female ? 'sitF' : 'sitM', typeHz: 7 + rnd() * 4, fidget: 0.5 + rnd(), ph: rnd() * 10,
      pref: { desk: 2.5 + rnd() * 3, kitchen: 0.8 + rnd() * 1.5, window: 0.4 + rnd() * 1.4, chat: 0.8 + rnd() * 1.6, sofa: 0.6 + rnd() * 1.6, phone: 0.2 + rnd() * 0.8, stand: 0.2 + rnd() * 0.6 },
      layers: [], cur: null, seat: null, trans: null, sub: null, claim: null, invite: null, partner: null, ik: 0, lean: 0, lookW: 0, lookYaw: 0, lookPitch: 0, job: null, hx: 0, hz: 0, hy: CHAR_H,
    };
    agents.set(a.key, r); wanted++;
    getModel(MODELS[a.key] || 'agent.glb').catch(() => getModel('agent.glb')).then((m) => {
      const obj = T.cloneSkinned(m.scene); obj.scale.setScalar(m.scale);
      const sr = SRC.root.clone(true); r.mixer = new T.AnimationMixer(sr); r.rig = makeRig(obj, sr); r.acts = {};
      r.b = {}; BN.forEach((n) => { r.b[n] = obj.getObjectByName(n); });
      obj.visible = false; obj.matrixAutoUpdate = true; scene.add(obj); r.obj = obj;
      r.st = measure(r, 'look'); r.leg = r.st.hip / SRC.hipW; /* эх араг яс → энэ дүрийн хөлийн урт */ r.si = measure(r, r.sit);
      r.seatTop = clamp(r.si.hip - 0.075, 0.4, 0.56); if (di >= 0) setChair(di, 0, r.seatTop - 0.03);
      m.maps.forEach((t) => renderer.initTexture(t));
      const fin = () => { r.ready = true; loaded++; if (opt.onProgress) opt.onProgress(loaded, wanted); if (lastState) { const s = (lastState.agents || []).find((x) => x.key === r.key); if (s) applyState(r, s); } };
      obj.visible = true; const p = renderer.compileAsync ? renderer.compileAsync(obj, camera, scene) : Promise.resolve(); obj.visible = false; p.then(fin, fin);
    }).catch(() => { loaded++; if (opt.onProgress) opt.onProgress(loaded, wanted); });
    return r;
  }
  const mA = new T.Vector3(), mB = new T.Vector3();
  function measure(r, name) { // поз дахь хөлний дундаж (урагш), аарцгийн өндөр, шагайн өндөр — дүрийн өөрийн хэмжээгээр
    const a = r.mixer.clipAction(CL[name]); a.play(); r.mixer.setTime(0.01); retarget(r.rig); r.obj.position.set(0, 0, 0); r.obj.rotation.y = 0; r.obj.updateMatrixWorld(true);
    r.b.LeftFoot.getWorldPosition(mA); r.b.RightFoot.getWorldPosition(mB); const o = { fx: (mA.x + mB.x) / 2, fz: (mA.z + mB.z) / 2, ank: Math.min(mA.y, mB.y), hip: 0 };
    r.b.Hips.getWorldPosition(mA); o.hip = mA.y; a.stop(); return o;
  }

  // ---------- клипийн холимог: жин бүрийг өөрсдөө удирдана (тасарсан уусалт «үсэрдэг» алдаа байхгүй) ----------
  function act(r, n) { return r.acts[n] || (r.acts[n] = r.mixer.clipAction(CL[n])); }
  function pose(r, n, fade) {
    if (!CL[n]) n = 'look'; r.fade = fade == null ? 0.45 : fade; if (r.cur === n) return; r.cur = n;
    let l = r.layers.find((q) => q.n === n); if (!l) { const a = act(r, n); a.reset(); a.time = Math.random() * a.getClip().duration; a.timeScale = r.tempo * 0.92; a.play(); l = { n, a, w: r.layers.length ? 0 : 1 }; r.layers.push(l); }
  }
  function blend(r, dt) {
    const st = dt / Math.max(0.05, r.fade || 0.45); let sum = 0;
    for (let i = r.layers.length - 1; i >= 0; i--) { const l = r.layers[i]; l.w = clamp(l.w + (l.n === r.cur ? st : -st), 0, 1); if (l.w <= 0 && l.n !== r.cur) { l.a.stop(); r.layers.splice(i, 1); } else sum += (l.e = l.w * l.w * (3 - 2 * l.w)); }
    const wa = r.wa || (r.wa = (() => { const a = r.mixer.clipAction(WC[r.walk] || (WC[r.walk] = CL[r.walk].clone())); a.time = Math.random() * CL[r.walk].duration; a.play(); return a; })());
    const L = r.loco; wa.setEffectiveWeight(L); for (let i = 0; i < r.layers.length; i++) { const l = r.layers[i]; l.a.setEffectiveWeight(sum > 0 ? l.e / sum * (1 - L) : 0); }
  }

  // ---------- шилжилт: хурдсах, удаашрах, эргэх ----------
  function smoothYaw(r, to, tm, mx, dt) { // шүргэлттэй пүрш (эргэлт огцом эхэлж, огцом зогсохгүй)
    const o = 2 / tm, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x); let c = clamp(-wrap(to - r.yaw), -mx * tm, mx * tm); const tg = r.yaw - c, tp = (r.yv + o * c) * dt;
    r.yv = (r.yv - o * tp) * e; r.yaw = tg + (c + tp) * e;
  }
  const others = (r) => { const o = []; agents.forEach((q) => { if (q !== r && q.obj && q.obj.visible && q.v < 0.05 && !q.seat) o.push([q.x, q.z]); }); return o; };
  function* turnTo(r, yaw, st) { let n = 0; while (Math.abs(wrap(yaw - r.yaw)) > 0.02 && n < 4) { const dt = yield; n += dt; smoothYaw(r, yaw, 0.28, 3.4, dt); r.step = Math.max(r.step, clamp(Math.abs(r.yv) / 2.2, 0, 1)); if (st && r.anim !== st) break; } r.yv = 0; }
  function* walkTo(r, x, z, yaw) { // true = хүрсэн; төлөв солигдвол замаасаа зогсоно
    const st = r.anim, pts = [[r.x, r.z]].concat(nav.path(r.x, r.z, x, z, others(r))), cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1]; if (len > 0.04) {
      const at = (s, o) => { s = clamp(s, 0, len); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const u = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); o.x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u; o.z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u; return o; };
      if (r.loco < 0.05) { const q = Math.random(), w = st !== 'idle' || len > 14 ? 'walkW' : q < 0.1 ? 'walkP' : q < 0.1 + r.calm ? 'walk' : 'walkW'; if (w !== r.walk) { r.walk = w; if (r.wa) r.wa.stop(); r.wa = null; } }
      const c = { x: 0, z: 0 }, vmax = V0[r.walk] * r.leg * r.tempo; let s = 0, side = 0, stuck = 0; pose(r, 'look', 0.5);
      at(0.5, c); const a0 = Math.atan2(c.x - r.x, c.z - r.z); if (Math.abs(wrap(a0 - r.yaw)) > 0.9) { r.v = 0; yield* turnTo(r, a0 - clamp(wrap(a0 - r.yaw), -0.35, 0.35)); }
      while (true) {
        const dt = yield; let best = s, bd = 1e9; for (let q = 0; q <= 8; q++) { const u = s + q * 0.06; at(u, c); const d = (c.x - r.x) ** 2 + (c.z - r.z) ** 2; if (d < bd) { bd = d; best = u; } } s = Math.min(len, Math.max(s, best));
        const left = len - s, dEnd = Math.hypot(x - r.x, z - r.z); if (left < 0.5 && dEnd < 0.004) break;
        // өөдөөс ирж буй хүнийг баруун талаар нь тойрно
        let slow = 1, want = 0; agents.forEach((o) => { if (o === r || !o.obj || !o.obj.visible || o.seat) return; const dx = o.x - r.x, dz = o.z - r.z, d = Math.hypot(dx, dz); if (d > 1.5 || d < 1e-3) return; const f = (dx * Math.sin(r.yaw) + dz * Math.cos(r.yaw)) / d; if (f < 0.45) return; if (d < 1.4) want = 0.42; if (d < 0.62 && o.v > 0.1) slow = Math.min(slow, r.key < o.key ? 0.15 : 1); });
        side += ((left > 0.9 ? want : 0) - side) * Math.min(1, dt * 3);
        at(s + Math.min(0.55, Math.max(0.3, left)), c); const a = Math.atan2(c.x - r.x, c.z - r.z), tx = c.x - Math.cos(a) * side, tz = c.z + Math.sin(a) * side, des = Math.atan2(tx - r.x, tz - r.z), err = Math.abs(wrap(des - r.yaw));
        if (dEnd > 0.12) smoothYaw(r, des, 0.2, 4.2, dt);
        const vt = vmax * slow * clamp(1.25 - err * 0.9, 0.12, 1) * clamp(dEnd / 0.6, 0.16, 1);
        r.v += clamp(vt - r.v, -2.6 * dt, 1.7 * dt); const mv = Math.min(r.v * dt, dEnd), k = dEnd < 0.35 ? 1 : 0, dir = k ? Math.atan2(x - r.x, z - r.z) : r.yaw; r.x += Math.sin(dir) * mv; r.z += Math.cos(dir) * mv;
        stuck = r.v < 0.1 ? stuck + dt : 0; if (stuck > 2.5) { side = 0; stuck = 0; r.v = 0.3; }
        if (r.anim !== st) break;
      }
    }
    const same = r.anim === st; if (!same) { return false; }
    r.v = 0; r.yv *= 0.3; r.x = x; r.z = z; if (yaw != null) yield* turnTo(r, yaw, st); return r.anim === st;
  }
  function* wait(r, s) { const st = r.anim; while (s > 0 && r.anim === st && !r.invite) s -= yield; return r.anim === st && !r.invite; }

  // ---------- суух, босох: хөл газартаа, бие нь доошилно ----------
  const ease = (k) => k * k * (3 - 2 * k), tmpC = { x: 0, z: 0, ry: 0 };
  function feet(r, o) { r.b.LeftFoot.getWorldPosition(mA); r.b.RightFoot.getWorldPosition(mB); o.x = (mA.x + mB.x) / 2; o.z = (mA.z + mB.z) / 2; return o; }
  function seatFront(r, c) { const s = Math.sin(c.ry), k = Math.cos(c.ry), d = r.si.fz - r.st.fz; return { x: c.x + s * d, z: c.z + k * d }; }
  function* sitDown(r, c, top) {
    const f0 = feet(r, { x: 0, z: 0 }), s = Math.sin(c.ry), k = Math.cos(c.ry), f1 = { x: c.x + k * r.si.fx + s * r.si.fz, z: c.z - s * r.si.fx + k * r.si.fz };
    r.top = top; r.trans = { k: 0, f0, f1, sx: c.x, sz: c.z }; r.loco = 0; pose(r, r.sit, 0.95);
    for (let u = 0; u < 1;) { const dt = yield; u = Math.min(1, u + dt / 1.15); r.trans.k = ease(u); r.lean = Math.sin(PI * Math.min(1, u * 1.1)) * 0.42; r.yaw += wrap(c.ry - r.yaw) * Math.min(1, dt * 8); }
    r.trans = null; r.lean = 0; r.x = c.x; r.z = c.z; r.yaw = c.ry; r.yv = 0; r.seat = { top };
  }
  function* standUp(r) {
    if (!r.seat) return; const c = { x: r.x, z: r.z, ry: r.yaw }, f1 = feet(r, { x: 0, z: 0 }); r.top = r.seat.top; r.seat = null; r.ik = 0; r.sub = null;
    r.trans = { k: 1, f0: f1, f1, sx: c.x, sz: c.z }; pose(r, 'look', 0.95);
    for (let u = 0; u < 1;) { const dt = yield; u = Math.min(1, u + dt / 1.0); r.trans.k = 1 - ease(u); r.lean = Math.sin(PI * Math.min(1, u * 1.05)) * 0.5; }
    r.trans = null; r.lean = 0;
  }
  function* roll(r, u0, u1, sec) { const dk = r.dk; for (let t = 0; t < 1;) { const dt = yield; t = Math.min(1, t + dt / sec); const u = u0 + (u1 - u0) * ease(t); setChair(r.di, u); chairPose(dk, u, tmpC); r.x = tmpC.x; r.z = tmpC.z; r.yaw = tmpC.ry; } }
  function* deskSit(r) { // сандал гарсан байрлалд: урд нь очиж, нуруугаа харуулж, сууж, ширээ рүүгээ эргэнэ
    const dk = r.dk, c = chairPose(dk, 1, { x: 0, z: 0, ry: 0 }), p = seatFront(r, c);
    if (dk.u < 0.99) { const u0 = dk.u; r.job2 = (function* () { for (let t = 0; t < 1;) { const dt = yield; t = Math.min(1, t + dt / 0.9); setChair(r.di, u0 + (1 - u0) * ease(t)); } })(); }
    if (!(yield* walkTo(r, p.x, p.z, c.ry))) return false; yield* sitDown(r, c, r.seatTop); r.seat.desk = true; yield* wait(r, 0.12); yield* roll(r, 1, 0, 1.0); return true;
  }
  function* leave(r) { if (!r.seat) return; if (r.seat.desk) yield* roll(r, r.dk.u || 0, 1, 0.9); yield* standUp(r); }
  function seatNow(r) { const dk = r.dk; setChair(r.di, 0); r.x = dk.seat.x; r.z = dk.seat.z; r.yaw = dk.ry; r.v = r.loco = 0; r.seat = { top: r.seatTop, desk: true }; r.layers.forEach((l) => l.a.stop()); r.layers.length = 0; r.cur = null; pose(r, r.sit, 0.3); r.snap = true; }

  // ---------- зан төрх (төлөв бүр өөрийн «зохиол»-той) ----------
  const busy = new Set();
  const claim = (r, kind, list) => { const fr = []; list.forEach((s, i) => { if (!busy.has(kind + i)) fr.push(i); }); if (!fr.length) return null; const i = fr[(Math.random() * fr.length) | 0]; release(r); r.claim = kind + i; busy.add(r.claim); return list[i]; };
  const release = (r) => { if (r.claim) { busy.delete(r.claim); r.claim = null; } };
  const unpair = (r) => { if (r.partner) { r.partner.partner = null; r.partner = null; } };
  function* work(r) {
    if (!r.dk) { const s = claim(r, 'p', spots.phone); if (s) yield* walkTo(r, s[0], s[1], 0); pose(r, 'phone'); while (r.anim === 'working') yield; return; }
    if (!(r.seat && r.seat.desk)) { yield* leave(r); if (!(yield* deskSit(r))) return; }
    while (r.anim === 'working') {
      const x = Math.random() * (1 + r.fidget);
      if (x < 1) { r.sub = 'type'; pose(r, r.sit, 0.5); yield* wait(r, rr(12, 30)); }
      else if (x < 1.25) { r.sub = 'think'; pose(r, r.sit, 0.5); yield* wait(r, rr(5, 10)); }
      else if (x < 1.45) { r.sub = 'drink'; pose(r, 'sitDrink', 0.8); yield* wait(r, rr(5, 9)); }
      else { r.sub = 'peek'; pose(r, r.sit, 0.5); yield* wait(r, rr(2.5, 5)); }
      r.invite = null;
    }
    r.sub = null;
  }
  function* alarm(r) {
    yield* leave(r); const dk = r.dk; release(r);
    if (dk) { const sd = -Math.sign(Math.sin(dk.ry + CH_YAW)) || 1; if (!(yield* walkTo(r, dk.seat.x + sd * 0.92, dk.seat.z - Math.sin(dk.ry + PI / 2) * 0.35, 0.25 * -sd))) return; }
    while (r.anim === 'alert') { pose(r, 'scratch', 0.6); yield* wait(r, rr(7, 12)); r.invite = null; pose(r, 'look', 0.6); yield* wait(r, rr(4, 8)); r.invite = null; }
  }
  function* idle(r) {
    if (r.first) { r.first = false; pose(r, 'look'); yield* wait(r, rr(1, 9)); }
    while (r.anim === 'idle') {
      if (r.invite) { const v = r.invite; r.invite = null; yield* leave(r); release(r); if (!(yield* walkTo(r, v.x, v.z, v.yaw))) { unpair(r); return; } pose(r, 'listen'); const st = r.anim; while (r.partner && r.anim === st) yield; continue; }
      const w = r.pref; let x = Math.random() * (w.desk + w.kitchen + w.window + w.chat + w.sofa + w.phone + w.stand); const pick = (k) => { x -= w[k]; return x < 0; };
      if (pick('desk') && r.dk) { if (!(r.seat && r.seat.desk)) { yield* leave(r); release(r); if (!(yield* deskSit(r))) return; } const T0 = rr(50, 150); for (let t = 0; t < T0 && r.anim === 'idle' && !r.invite;) { const q = Math.random(), n = rr(9, 22); r.sub = q < 0.6 ? 'rest' : 'drink'; pose(r, q < 0.6 ? r.sit : 'sitDrink', 0.8); yield* wait(r, n); t += n; } r.sub = null; continue; }
      yield* leave(r); release(r); if (r.anim !== 'idle') return;
      if (pick('kitchen')) { const s = claim(r, 'k', spots.kitchen); if (s && (yield* walkTo(r, s[0], s[1], s[2]))) { pose(r, 'standDrink', 0.7); yield* wait(r, rr(30, 70)); } continue; }
      if (pick('window')) { const s = claim(r, 'w', spots.window); if (s && (yield* walkTo(r, s[0], s[1], s[2]))) { pose(r, 'look'); yield* wait(r, rr(25, 60)); } continue; }
      if (pick('chat')) {
        const s = claim(r, 'c', spots.chat); if (!s) { yield* wait(r, 2); continue; } let m = null; agents.forEach((o) => { if (!m && o !== r && o.ready && o.anim === 'idle' && !o.partner && !o.invite && !(o.seat && o.seat.desk && Math.random() < 0.7) && Math.random() < 0.5) m = o; });
        if (m) { m.partner = r; r.partner = m; m.invite = { x: s[0] + 0.46, z: s[1], yaw: -PI / 2 }; }
        if (!(yield* walkTo(r, s[0] - 0.46, s[1], PI / 2))) { unpair(r); return; }
        if (!m) { pose(r, 'phone'); yield* wait(r, rr(20, 40)); continue; }
        let t = 0; while (r.partner && r.anim === 'idle' && t < 14 && (m.v > 0.02 || Math.hypot(m.x - s[0] - 0.46, m.z - s[1]) > 0.12)) { pose(r, 'look'); t += yield; }
        const T1 = rr(28, 60); let u = 0, sw = 0, me = true; while (r.partner && r.anim === 'idle' && u < T1) { if (sw <= 0) { sw = rr(7, 13); pose(r, me ? 'chat' : 'listen', 0.6); pose(m, me ? (Math.random() < 0.4 ? 'agree' : 'listen') : 'chat', 0.6); me = !me; } const dt = yield; u += dt; sw -= dt; }
        unpair(r); continue;
      }
      if (pick('sofa')) { const s = claim(r, 's', sofaSeats); if (s) { const c = { x: s.p.x, z: s.p.z, ry: s.ry }, p = seatFront(r, c); if (yield* walkTo(r, p.x, p.z, s.ry)) { yield* sitDown(r, c, s.h); r.sub = 'rest'; yield* wait(r, rr(40, 120)); } } continue; }
      if (pick('phone')) { const s = claim(r, 'p', spots.phone); if (s && (yield* walkTo(r, s[0], s[1], rr(-0.8, 0.8)))) { pose(r, 'phone'); yield* wait(r, rr(20, 45)); } continue; }
      const p = home0(r); if (yield* walkTo(r, p.x, p.z, rr(-1, 1))) { pose(r, Math.random() < 0.5 ? 'idle2' : 'look'); yield* wait(r, rr(15, 30)); }
    }
  }
  function home0(r) { const dk = r.dk; return dk ? { x: dk.seat.x + rr(-0.5, 0.5), z: dk.seat.z - dk.face * rr(1.35, 1.9) } : { x: rr(-9, 11), z: rr(-1.8, 1.8) }; }
  function* life(r) { for (;;) { const a = r.anim; r.invite = null; if (a === 'working') yield* work(r); else if (a === 'alert') yield* alarm(r); else yield* idle(r); if (r.anim === a) yield; } }
  function applyState(r, a) {
    r.name = a.name; r.last = a.last; const was = r.anim; if (!r.ready) return; r.anim = a.anim;
    if (a.anim === 'offline') { release(r); unpair(r); r.obj.visible = false; r.job = null; r.seat = null; r.trans = null; if (r.dk) setChair(r.di, 0); return; }
    if (was === a.anim && r.job) return; unpair(r); if (a.anim !== 'idle') release(r);
    if (!r.job) { // анх гарч ирэх: төлөвтөө тохирсон байрандаа шууд
      r.obj.visible = true; r.v = 0; r.yv = 0; if (a.anim === 'working' && r.dk) seatNow(r); else { if (r.dk) setChair(r.di, 0.96); const p = home0(r); r.x = p.x; r.z = p.z; r.yaw = rr(-1.2, 1.2); r.seat = null; pose(r, 'look', 0.2); r.first = true; }
      r.job = life(r); r.job.next();
    }
  }

  // ---------- давхар хөдөлгөөн: шивэх гар (IK), толгой, нуруу ----------
  const vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3(), vD = new T.Vector3(), vN = new T.Vector3(), vP = new T.Vector3(), vE = new T.Vector3(), vT = new T.Vector3();
  const qW = new T.Quaternion(), qP = new T.Quaternion(), qR = new T.Quaternion(), qS = new T.Quaternion(), fwd = new T.Vector3(), side = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function rotW(bone, axis, ang) { if (!bone || Math.abs(ang) < 1e-4) return; qR.setFromAxisAngle(axis, ang); bone.getWorldQuaternion(qW); bone.parent.getWorldQuaternion(qP); bone.quaternion.copy(qP.invert().multiply(qR.multiply(qW))); bone.updateMatrixWorld(true); }
  function aim(bone, child, target, w) { bone.getWorldPosition(vA); child.getWorldPosition(vB); vB.sub(vA).normalize(); vE.copy(target).sub(vA).normalize(); qR.setFromUnitVectors(vB, vE); if (w < 1) qR.slerp(qS.identity(), 1 - w); bone.getWorldQuaternion(qW); bone.parent.getWorldQuaternion(qP); bone.quaternion.copy(qP.invert().multiply(qR.multiply(qW))); bone.updateMatrixWorld(true); }
  function reach(up, lo, hand, target, pole, w) {
    up.getWorldPosition(vA); lo.getWorldPosition(vB); hand.getWorldPosition(vC); const l1 = vA.distanceTo(vB), l2 = vB.distanceTo(vC);
    vD.copy(target).sub(vA); const d = clamp(vD.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.995); vD.normalize(); const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    vN.copy(pole).sub(vA); vN.addScaledVector(vD, -vN.dot(vD)).normalize(); const tx = vA.x + vD.x * d, ty = vA.y + vD.y * d, tz = vA.z + vD.z * d;
    vP.copy(vA).addScaledVector(vD, ca * l1).addScaledVector(vN, sa * l1); aim(up, lo, vP, w); vP.set(tx, ty, tz); aim(lo, hand, vP, w);
  }
  function overlay(r, dt) {
    const b = r.b; fwd.set(Math.sin(r.yaw), 0, Math.cos(r.yaw)); side.set(fwd.z, 0, -fwd.x);
    if (r.lean > 0.005) { rotW(b.Spine, side, r.lean * 0.6); rotW(b.Spine02, side, r.lean * 0.4); }
    const atDesk = r.seat && r.seat.desk && r.dk.u < 0.02, type = atDesk && (r.sub === 'type' || r.sub === 'rest') && r.cur === r.sit ? 1 : 0; r.ik += (type - r.ik) * Math.min(1, dt * 3.4);
    if (r.ik > 0.01) {
      const dk = r.dk, e = r.ik, t = time * r.typeHz + r.ph, burst = sstep(-0.35, 0.1, Math.sin(time * 0.9 + r.ph) + Math.sin(time * 0.37 + r.ph * 2) * 0.6) * (r.sub === 'type' ? 1 : 0); // шивээд түр зогсдог; амарч байвал гараа ширээн дээр тавина
      if (!r.female) rotW(b.Spine02, side, -0.3 * e); else rotW(b.Spine02, side, -0.06 * e);
      for (let j = 0; j < 2; j++) {
        const s = j ? -1 : 1, u = j ? b.RightArm : b.LeftArm, l = j ? b.RightForeArm : b.LeftForeArm, h = j ? b.RightHand : b.LeftHand, bob = Math.max(0, Math.sin(t + j * 2.1)) * 0.02 * burst, dx = Math.sin(t * 0.31 + j * 2) * 0.025 * burst;
        vT.set(dk.x, 0.835 + bob, dk.z - dk.face * 0.12).addScaledVector(fwd, -0.1).addScaledVector(side, s * 0.12 + dx);
        u.getWorldPosition(vA); vC.copy(vA).addScaledVector(side, s * 0.3).addScaledVector(fwd, -0.2); vC.y -= 0.4; const pole = j ? r.p1 || (r.p1 = new T.Vector3()) : r.p0 || (r.p0 = new T.Vector3()); pole.copy(vC); reach(u, l, h, vT, pole, e);
      }
    }
    if (!r.seat && !r.trans) { // зогсох/алхах: гар биедээ ойр, хөлтэйгээ эсрэг савлана
      b.LeftFoot.getWorldPosition(vA); b.RightFoot.getWorldPosition(vB); const ph = clamp(vB.sub(vA).dot(fwd) / (0.34 * r.leg + 0.06), -1, 1) * r.loco; r.sw = (r.sw || 0) + (ph - (r.sw || 0)) * Math.min(1, dt * 16);
      const n = 0.26; rotW(b.LeftArm, fwd, -n); rotW(b.RightArm, fwd, n); const sw = r.walk === 'walkP' ? 0 : r.walk === 'walk' ? 0.3 : 0.1; if (r.loco > 0.02 && sw) { rotW(b.LeftArm, side, sw * r.sw); rotW(b.RightArm, side, -sw * r.sw); }
    }
    // толгой: дэлгэц, ярилцагч, эргэх тийшээ, хааяа эргэн тойрноо харна
    let ty = 0, tp = 0; const look = (x, y, z) => { const dx = x - r.x, dz = z - r.z; ty = clamp(wrap(Math.atan2(dx, dz) - r.yaw), -0.95, 0.95); tp = clamp(Math.atan2(y - r.hy + 0.25, Math.hypot(dx, dz)), -0.4, 0.3); };
    if (r.trans) tp = -0.12; else if (atDesk && (r.sub === 'type' || r.sub === 'think' || r.sub === 'rest')) { ty = Math.sin(time * 0.23 + r.ph) > 0.35 ? 0.26 : -0.26; tp = r.sub === 'think' ? 0.1 : -0.06; }
    else if (r.partner && !r.seat) look(r.partner.x, 1.2, r.partner.z);
    else if (r.v > 0.1) ty = clamp(r.yv * 0.34, -0.6, 0.6);
    else { if (time > (r.gz || 0)) { r.gz = time + rr(1.6, 4.8); r.gy = Math.random() < 0.4 ? 0 : rr(-0.75, 0.75); r.gp = rr(-0.12, 0.08); r.go = null; if (Math.random() < 0.55) agents.forEach((o) => { if (o !== r && o.obj && o.obj.visible && Math.hypot(o.x - r.x, o.z - r.z) < 3.6 && Math.random() < 0.6) r.go = o; }); } if (r.go && r.go.obj.visible) look(r.go.x, r.go.hy, r.go.z); else { ty = r.gy; tp = r.gp; } }
    const f = Math.min(1, dt * 4.5); r.lookYaw += (ty - r.lookYaw) * f; r.lookPitch += (tp - r.lookPitch) * f;
    rotW(b.neck, UP, r.lookYaw * 0.4); rotW(b.Head, UP, r.lookYaw * 0.6); vT.set(Math.cos(r.yaw + r.lookYaw), 0, -Math.sin(r.yaw + r.lookYaw)); rotW(b.Head, vT, -r.lookPitch);
  }
  // гарт нь барих аяга, утас (аль гар ам/чих рүүгээ ойртдогийг клипээс нь мэднэ)
  const mugG = new T.CylinderGeometry(0.034, 0.029, 0.075, 18), telG = new T.BoxGeometry(0.022, 0.12, 0.062);
  const mugs = new T.InstancedMesh(mugG, new T.MeshStandardMaterial({ color: 0xf6f1ea, roughness: 0.45 }), NR), tels = new T.InstancedMesh(telG, new T.MeshStandardMaterial({ color: 0x15171c, roughness: 0.3, metalness: 0.2 }), NR);
  [mugs, tels].forEach((m) => { m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < NR; i++) { M4.makeScale(0, 0, 0); m.setMatrixAt(i, M4); } scene.add(m); });
  const handOf = {}; function whichHand(n) { if (handOf[n]) return handOf[n]; const root = SRC.root.clone(true), mx = new T.AnimationMixer(root); mx.clipAction(CL[n]).play(); let l = 0, q = 0; for (let i = 0; i < 24; i++) { mx.setTime(CL[n].duration * i / 24); root.updateMatrixWorld(true); l = Math.max(l, root.getObjectByName('LeftHand').getWorldPosition(vA).y); q = Math.max(q, root.getObjectByName('RightHand').getWorldPosition(vB).y); } return (handOf[n] = l > q ? 'Left' : 'Right'); }
  const S3 = new T.Vector3(), Q0 = new T.Quaternion();
  function props(r, i, dt) {
    const on = r.obj.visible, drink = on && (r.cur === 'standDrink' || r.cur === 'sitDrink') && !r.trans && r.loco < 0.3, walkTel = r.loco > 0.3 && r.walk === 'walkP', tel = on && !r.trans && (walkTel || (r.cur === 'phone' && r.loco < 0.3));
    r.mug = clamp((r.mug || 0) + (drink ? dt : -dt) * 3, 0, 1); r.tel = clamp((r.tel || 0) + (tel ? dt : -dt) * 3, 0, 1); if (drink) r.mh = whichHand(r.cur); if (tel) r.th = whichHand(walkTel ? 'walkP' : 'phone');
    for (let j = 0; j < 2; j++) { const s = on ? (j ? r.tel : r.mug) : 0, h = j ? r.th : r.mh, m = j ? tels : mugs; if (s > 0.01 && h) { r.b[h + 'Hand'].getWorldPosition(vA); r.b[h + 'ForeArm'].getWorldPosition(vB); vC.copy(vA).sub(vB).normalize(); vA.addScaledVector(vC, 0.085 * r.leg); if (j) qR.setFromAxisAngle(UP, r.yaw); else qR.copy(Q0); M4.compose(vA, qR, S3.setScalar(s)); } else M4.makeScale(0, 0, 0); m.setMatrixAt(i, M4); }
  }
  const FT = { x: 0, z: 0 };
  function tick(r, dt) {
    r.step = 0; if (r.job2 && r.job2.next(dt).done) r.job2 = null; if (r.job) r.job.next(dt); if (!r.obj.visible) return;
    const L = Math.max(sstep(0.03, 0.45, r.v), r.step * 0.5); r.loco += (L - r.loco) * Math.min(1, dt * 9); if (r.loco < 0.002) r.loco = 0; blend(r, dt);
    r.wa.timeScale = r.loco ? clamp(Math.max(r.v / (V0[r.walk] * r.leg * Math.max(0.4, r.loco)), r.step * 0.8), 0.3, 1.7) : 0;
    r.mixer.update(dt); retarget(r.rig); const o = r.obj; o.position.set(r.x, 0, r.z); o.rotation.y = r.yaw; o.updateMatrixWorld(true);
    let y = 0; if (r.trans || r.seat) {
      r.b.Hips.getWorldPosition(vA); const top = r.seat ? r.seat.top : r.top, yh = top + 0.075 - vA.y;
      if (r.trans) {
        const q = r.trans, k = q.k; r.b.LeftFoot.getWorldPosition(vA); r.b.RightFoot.getWorldPosition(vB); const yf = Math.max(0, r.st.ank - Math.min(vA.y, vB.y)) * (1 - k); feet(r, FT);
        const tx = q.f0.x + (q.f1.x - q.f0.x) * k, tz = q.f0.z + (q.f1.z - q.f0.z) * k, e = k * k * k; r.x += (tx - FT.x) * (1 - e) + (q.sx - r.x) * e; r.z += (tz - FT.z) * (1 - e) + (q.sz - r.z) * e; y = yf + (yh - yf) * sstep(0.55, 1, k); r.y = y;
      } else { if (r.snap) { r.y = yh; r.snap = false; } r.y += (yh - r.y) * Math.min(1, dt * 8); y = r.y; }
    } else { r.y += (0 - r.y) * Math.min(1, dt * 10); y = r.y; }
    o.position.set(r.x, y, r.z); o.updateMatrixWorld(true); overlay(r, dt);
    r.b.Head.getWorldPosition(vA); r.hx = vA.x; r.hz = vA.z; r.hy += (vA.y + 0.16 - r.hy) * Math.min(1, dt * 10);
  }

  // ---------- шошго ----------
  const layer = document.createElement('div'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.appendChild(layer);
  const labels = new Map();
  function label(a) {
    let l = labels.get(a.key); if (!l) { const d = document.createElement('div'); d.className = 'o3l'; d.style.display = 'none'; layer.appendChild(d); l = { d, m: '', on: false, hold: 0 }; labels.set(a.key, l); }
    const h = (opt.label || ((x) => x.name))(a); if (l.h !== h) { l.h = h; l.d.innerHTML = h; } l.anim = a.anim; l.d.dataset.anim = a.anim;
  }
  const pv = new T.Vector3(), boxes = [], order = [];
  function placeLabels(slow) {
    order.length = 0; labels.forEach((l, key) => {
      const r = agents.get(key); let ok = !atScr && r && r.ready && r.obj.visible; if (ok) { pv.set(r.hx, r.hy + 0.34, r.hz).project(camera); ok = pv.z < 1 && Math.abs(pv.x) < 1.1 && Math.abs(pv.y) < 1.1; }
      if (!ok) { if (l.on) { l.on = false; l.d.style.display = 'none'; } return; } l.x = (pv.x + 1) / 2 * VW; l.y = (1 - pv.y) / 2 * VH; l.z = pv.z; l.pri = (key === focusKey ? -5 : 0) + (l.anim === 'alert' ? 0 : l.anim === 'working' ? 1 : 2); order.push(l);
    });
    if (slow) { // шошгоны горим (бүтэн / богино / нуусан) секундэд 5 удаа л солигдоно — анивчихгүй
      order.sort((a, b) => a.pri - b.pri || a.z - b.z); boxes.length = 0; const hit = (x0, x1, y0, y1) => boxes.some((o) => x0 < o[1] && x1 > o[0] && y0 < o[3] && y1 > o[2]);
      order.forEach((l) => { let m = ''; const p = l.m === 'full' ? 0 : 6; if (l.pri < 2 && !hit(l.x - 70 - p, l.x + 70 + p, l.y - 42 - p, l.y + p)) { m = 'full'; boxes.push([l.x - 70, l.x + 70, l.y - 42, l.y]); } else if (!hit(l.x - 44, l.x + 44, l.y - 20, l.y)) { m = 'mini'; boxes.push([l.x - 44, l.x + 44, l.y - 20, l.y]); } if (l.pri < -2) m = 'full'; if (m !== l.m) { l.m = m; l.d.dataset.m = m; } });
    }
    for (let i = 0; i < order.length; i++) { const l = order[i], on = !!l.m; if (on !== l.on) { l.on = on; l.d.style.display = on ? '' : 'none'; } if (on) { l.d.style.transform = 'translate3d(' + l.x.toFixed(2) + 'px,' + l.y.toFixed(2) + 'px,0) translate(-50%,-100%)'; const zi = 1000 - Math.round(l.z * 1000) + (l.pri < -2 ? 2000 : 0); if (zi !== l.zi) l.d.style.zIndex = l.zi = zi; } }
  }

  // ---------- төлөв, дэлгэц ----------
  const tintC = new T.Color(), zero = new T.Color(0);
  function paint(id, fn) { const s = SCR[id]; if (!s || !fn) return; s.g.save(); s.g.clearRect(0, 0, s.w, s.h); try { fn(s.g, s.w, s.h, lastState || {}, kpiState, id); } catch (e) { if (window.console) console.error('office screen', id, e); } s.g.restore(); s.t.needsUpdate = true; }
  function paintAll() { paint('hero', draw.hero); paint('led', draw.led); paint('tv', draw.tv); DEPTS.forEach((d) => { const s = SCR['sign:' + d.id]; s.dept = d; paint('sign:' + d.id, draw.sign && ((g, w, h, st, k) => draw.sign(g, w, h, st, k, d))); }); }
  function paintDesks(list) {
    let any = false; desks.forEach((dk, i) => {
      const a = list.find((x) => x.key === dk.key) || { anim: 'offline' }, sig = [a.anim, a.name, a.doing, a.run_ok, a.run_wall, a.last_at].join('|'); if (dk.sig === sig) return; dk.sig = sig; any = true;
      for (let j = 0; j < 2; j++) { const n = i * 2 + j; atlG.save(); atlG.translate((n % AC) * AW, (n / AC | 0) * AH); atlG.beginPath(); atlG.rect(0, 0, AW, AH); atlG.clip(); if (draw.desk) draw.desk(atlG, AW, AH, a, j, dk.dept, lastState || {}); atlG.restore(); }
      tintC.set(a.anim === 'alert' ? '#ff5040' : a.color || '#7fb2ff'); deskGlow.setColorAt(i, a.anim === 'offline' ? zero : tintC.multiplyScalar(a.anim === 'idle' ? 0.16 : 0.5));
    });
    if (any) { atlT.needsUpdate = true; deskGlow.instanceColor.needsUpdate = true; }
  }
  function update(state) {
    lastState = state; const list = (state && state.agents) || [];
    list.forEach((a) => { label(a); const r = ensureAgent(a); if (r) applyState(r, a); });
    agents.forEach((r, k) => { if (r.ready && r.anim !== 'offline' && !list.some((a) => a.key === k)) applyState(r, { anim: 'offline', name: r.name }); });
    paintDesks(list); paintAll();
  }
  function kpi(k) { kpiState = k; paintAll(); }

  // ---------- камер ----------
  const home = { pos: new T.Vector3(), target: new T.Vector3() }; let fly = null, focusKey = null, atHome = true, atScr = false;
  function fit() {
    const w = el.clientWidth || 800, h = el.clientHeight || 500; if (w === VW && h === VH && home.ok) return; VW = w; VH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const dir = new T.Vector3(0, clamp(1.25 - w / h * 0.3, 0.72, 1.05), 1).normalize(), keep = [camera.position.clone(), camera.quaternion.clone()];
    const bar = clamp(116 / h, 0, 0.4), want = (0.04 - bar) / 2, span = 2 - bar - 0.04; // дээд талын товчнуудын зай
    const pts = []; [X0 - 0.3, X1 + 0.3].forEach((x) => { pts.push(new T.Vector3(x, 0, Z1 + 0.3)); pts.push(new T.Vector3(x, 14.2, Z0 - 5.3)); pts.push(new T.Vector3(x, 0, Z0)); }); const cy = { lo: 0, hi: 0 }; home.target.set(0, 1.5, 0); let dist = 50;
    for (let k = 0; k < 40; k++) {
      camera.position.copy(home.target).addScaledVector(dir, dist); camera.lookAt(home.target); camera.updateMatrixWorld(); let mx = 0; cy.lo = 9; cy.hi = -9; pts.forEach((p) => { pv.copy(p).project(camera); mx = Math.max(mx, Math.abs(pv.x)); cy.lo = Math.min(cy.lo, pv.y); cy.hi = Math.max(cy.hi, pv.y); });
      home.target.z -= ((cy.hi + cy.lo) / 2 - want) * dist * 0.2; dist *= Math.max(mx / 0.965, (cy.hi - cy.lo) / span);
    }
    home.pos.copy(home.target).addScaledVector(dir, dist); home.ok = true; controls.maxDistance = dist * 1.35;
    if (atHome) { camera.position.copy(home.pos); controls.target.copy(home.target); } else { camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]); } controls.update();
  }
  fit(); const ro = new ResizeObserver(() => fit()); ro.observe(el);
  function flyTo(p, t, sec) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: p, t1: t, u: 0, sec: sec || 1.3 }; controls.enabled = false; wake(); }
  function focus(key) { const r = agents.get(key); if (!r || !r.ready || !r.obj.visible) return false; focusKey = key; atScr = false; atHome = false; const t = new T.Vector3(r.x, 0.85, r.z); const desk = r.seat && r.seat.desk, sd = r.x > 0 ? -1 : 1, fz = desk ? Math.cos(r.yaw) : 0; /* ширээндээ бол хажуу талаас: нүүр, гар, дэлгэц гурвуулаа харагдана */ flyTo(desk ? new T.Vector3(r.x + sd * 3.0, 2.0, r.z - fz * 1.15) : new T.Vector3(r.x + 1.5, 2.2, r.z + 3.6), t); r.fx = r.x; r.fz = r.z; return true; }
  function overview() { atScr = false; focusKey = null; atHome = true; flyTo(home.pos.clone(), home.target.clone()); }
  function screen(id) { // дэлгэцийн яг урд нь очиж, нүүр тулж харна
    const s = SCR[id]; if (!s) return false; focusKey = null; atHome = false; atScr = id.slice(0, 5) !== 'sign:'; if (!atScr) { const ks = desks.filter((q) => 'sign:' + q.dept.id === id); let x = 0, z = 0; ks.forEach((q) => { x += q.x / ks.length; z += q.z / ks.length; }); flyTo(new T.Vector3(x, 6.4, z + 8.2 * Math.max(1, 1.15 / camera.aspect)), new T.Vector3(x, 0.5, z)); return true; } const n = new T.Vector3(0, 0, 1).applyQuaternion(s.m.getWorldQuaternion(new T.Quaternion())), f = Math.tan(camera.fov * PI / 360); if (id !== 'hero') { n.y += 0.5; n.normalize(); } /* бага зэрэг дээрээс: шилэн хана, ургамал халхлахгүй */ const d = Math.max(s.mh / 2 / f, s.mw / 2 / (f * camera.aspect)) * 1.07; const t = s.m.getWorldPosition(new T.Vector3()); flyTo(t.clone().addScaledVector(n, d), t); return true;
  }
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) renderer.domElement.style.touchAction = 'pan-y'; // утсан дээр босоо гүйлгэлт хуудсаа гүйлгэнэ, хажуу тийш шудрахад оффис эргэнэ
  controls.addEventListener('start', () => { fly = null; atHome = atScr = false; wake(); });
  const ray = new T.Raycaster(), ndc = new T.Vector2(), scr = Object.keys(SCR).map((k) => SCR[k].m); let down = null;
  function pickAt(e) {
    const c = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - c.left) / c.width * 2 - 1, 1 - (e.clientY - c.top) / c.height * 2); ray.setFromCamera(ndc, camera); let best = null, bd = 1e9;
    agents.forEach((r) => { if (!r.ready || !r.obj.visible) return; vA.set(r.hx, r.hy - 0.5, r.hz); const d = ray.ray.distanceToPoint(vA); if (d < 0.5 && d < bd) { bd = d; best = r; } }); if (best) return { agent: best };
    const h = ray.intersectObjects(scr, false)[0]; return h ? { screen: h.object.userData.screen } : null;
  }
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('click', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const p = pickAt(e); if (!p) return; if (p.agent) { const a = ((lastState && lastState.agents) || []).find((x) => x.key === p.agent.key); focus(p.agent.key); if (a && opt.onPick) opt.onPick(a); } else { screen(p.screen); if (opt.onScreen) opt.onScreen(p.screen); } });
  let hov = 0; renderer.domElement.addEventListener('pointermove', (e) => { wake(); if (e.buttons || e.timeStamp - hov < 80) return; hov = e.timeStamp; renderer.domElement.style.cursor = pickAt(e) ? 'pointer' : 'grab'; });

  // ---------- давталт ----------
  let frames = 0, last = 0, running = true, onScreen = true, focused = document.hasFocus ? document.hasFocus() : true, act1 = performance.now(), lab = 0;
  function wake() { act1 = performance.now(); }
  function sim(dt) {
    time += dt; let ri = 0;
    agents.forEach((r) => { if (!r.ready) return; try { tick(r, dt); } catch (e) { if (!r.err) { r.err = 1; if (window.console) console.error('office', r.key, e); } r.trans = r.seat = r.job2 = null; r.x = r.x || 0; r.z = r.z || 0; r.y = r.yv = r.v = r.lean = r.ik = 0; r.yaw = r.yaw || 0; r.job = life(r); r.job.next(); } /* нэг дүрийн алдаа бүх оффисыг зогсоохгүй */ if (ri < NR) { const on = r.obj.visible, s = r.anim === 'alert' ? 1 + 0.14 * Math.sin(time * 4.5) : 1; M4.makeScale(s, 1, s); M4.setPosition(r.seat ? r.x : r.hx, on ? 0.022 : -50, r.seat ? r.z : r.hz); rings.setMatrixAt(ri, M4); rings.setColorAt(ri, STC[r.anim] || STC.idle); props(r, ri, dt); ri++; } });
    mugs.instanceMatrix.needsUpdate = tels.instanceMatrix.needsUpdate = true; rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true;
    if (fly) { fly.u = Math.min(1, fly.u + dt / fly.sec); const u = fly.u, k = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; camera.position.lerpVectors(fly.p0, fly.p1, k); controls.target.lerpVectors(fly.t0, fly.t1, k); if (u >= 1) { fly = null; controls.enabled = true; } }
    else if (focusKey) { const r = agents.get(focusKey); if (r && r.obj.visible) { const k = 1 - Math.exp(-dt * 3), dx = (r.x - r.fx) * k, dz = (r.z - r.fz) * k; r.fx += dx; r.fz += dz; camera.position.x += dx; camera.position.z += dz; controls.target.x += dx; controls.target.z += dz; } }
    if (fly && focusKey) { const r = agents.get(focusKey); if (r) { r.fx = fly.t1.x; r.fz = fly.t1.z; } }
    controls.update(); if (!controls.enabled) camera.lookAt(controls.target);
    DEPTS.forEach((d) => { const m = SCR['sign:' + d.id].m; m.material.opacity = sstep(2.6, 5.5, camera.position.distanceTo(m.position)); m.visible = m.material.opacity > 0.02; });
  }
  function frame(dt) { sim(dt); renderer.render(scene, camera); lab += dt; const slow = lab > 0.2; if (slow) lab = 0; placeLabels(slow); frames++; }
  // Хурд: дэлгэцийн давтамжаар 60 хүртэл. Цонх идэвхгүй эсвэл 10 минут хөдөлгөөнгүй бол 30; нуугдсан, дэлгэцээс гарсан бол бүр зогсоно (компьютер халаахгүй).
  let gN = 0, gT = 0;
  const loop = (now) => {
    if (!onScreen) { last = now; return; } const cap = focused && now - act1 < 600000 ? 60 : 30, d = now - last; if (d < 1000 / cap - 4) return; last = now; if (d > 400) { frame(1 / 60); return; } frame(Math.min(d / 1000, 0.1));
    if (cap === 60 && loaded >= wanted && wanted) { gN++; gT += d; if (gN >= 90) { const ms = gT / gN; gN = gT = 0; if (ms > 21.5 && ql < QL.length - 1) { ql++; applyQ(); try { sessionStorage.setItem('ss_o3_q', ql); } catch (e) { /* хаалттай */ } } } }
  };
  const onF = () => { focused = true; wake(); }, onB = () => { focused = false; gN = gT = 0; }, onV = () => { const on = !document.hidden; if (on !== running) { running = on; last = performance.now(); renderer.setAnimationLoop(on ? loop : null); } };
  window.addEventListener('focus', onF); window.addEventListener('blur', onB); document.addEventListener('visibilitychange', onV);
  try { new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; }).observe(el); } catch (e) { /* хуучин хөтөч */ }
  // видео карт салаад сэргэвэл (унтаад сэрэх, драйвер) зурсан зургууд нь хоосорсон байдаг тул оффисыг шинээр босгоно
  renderer.domElement.addEventListener('webglcontextrestored', () => { if (opt.onRestore) setTimeout(opt.onRestore, 60); });
  paintAll(); if (document.fonts && document.fonts.load) Promise.all(['800 60px Manrope', '600 30px Manrope'].map((f) => document.fonts.load(f, 'Өнөөдөр ₮ 123').catch(() => 0))).then(() => { desks.forEach((d) => { d.sig = null; }); if (lastState) paintDesks(lastState.agents || []); paintAll(); });
  renderer.setAnimationLoop(loop);

  return {
    update, kpi, fit, focus, overview, screen, agents, nav, desks, camera, controls, renderer, scene, SCR, V0,
    step(n, dt) { renderer.setAnimationLoop(null); running = false; for (let i = 0; i < n - 1; i++) sim(dt || 1 / 60); frame(dt || 1 / 60); placeLabels(true); },
    resume() { running = true; last = performance.now(); renderer.setAnimationLoop(loop); },
    stats() { renderer.info.autoReset = true; renderer.render(scene, camera); return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, frames, loaded, wanted, ql, modes: [...agents.values()].map((r) => r.key + ':' + r.anim + '/' + (r.seat ? 'seat' : 'up') + '/' + r.cur + '/' + (r.sub || '') + '/' + r.v.toFixed(2)) }; },
    destroy() { renderer.setAnimationLoop(null); ro.disconnect(); window.removeEventListener('focus', onF); window.removeEventListener('blur', onB); document.removeEventListener('visibilitychange', onV); renderer.dispose(); renderer.domElement.remove(); layer.remove(); },
  };
}
window.ssOffice3D = Object.assign(window.ssOffice3D || {}, { mount: mount, DEPTS: DEPTS });
})();
