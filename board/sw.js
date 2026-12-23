/* SP1 (2026-12-16) · Самбарын файлын сан — хуудас солих бүрд 28 файлыг сүлжээгээр дахин татахгүй.
   Зөвхөн /board/ доторх ӨӨРИЙН кодын файлууд (js, css, зураг, 3D). Өгөгдөл (Supabase, n8n) энд ХЭЗЭЭ Ч хадгалагдахгүй.
   Шинэ хувилбар: 20 секундэд нэгээс олонгүй index.html-ийн Last-Modified-ийг асууна (GitHub Pages push бүрд бүх файлд нэг ижил огноо тавьдаг).
   Өөрчлөгдсөн бол БҮХ файлыг шинээр татаж, бүгд ирсний дараа НЭГ дор солино → хуучин, шинэ файл холилдохгүй; нээлттэй табд мэдэгдэнэ.
   Унтраах: /board/?nosw=1 (энэ төхөөрөмжид), буцааж асаах ?nosw=0. */
var C = 'ssb-2', MARK = '/board/__ver', IDX = '/board/index.html', last = 0, busy = null;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return /^ssb-/.test(k) && k !== C ? caches.delete(k) : null; })); }).then(function () { return self.clients.claim(); }));
});
function stamp(r) { return r && r.ok ? r.headers.get('last-modified') || r.headers.get('etag') || '' : ''; }
/* 12/23: GitHub Pages нэг push-ийн файлуудад 1–2 секунд зөрүүтэй огноо тавьдаг (09:37:02, 09:37:04). «Яг тэнцүү» гэж шалгаснаас шинэчлэлт дуусахгүй, хуучин самбар үлддэг байв.
   20 секундын дотор бол нэг push (хоёр push-ийн хооронд үүнээс урт). */
function when(s) { return Date.parse(s || '') || 0; }
function same(a, b) { return a === b || (when(a) > 0 && when(b) > 0 && Math.abs(when(a) - when(b)) <= 20000); }
function net(path, v) { return fetch(path + '?v=' + encodeURIComponent(v || Date.now()), { cache: 'no-store' }); }
function check() {
  if (busy || Date.now() - last < 20000) return busy || Promise.resolve();
  last = Date.now();
  busy = caches.open(C).then(function (c) {
    return Promise.all([fetch(IDX + '?c=' + Date.now(), { method: 'HEAD', cache: 'no-store' }), c.match(MARK).then(function (m) { return m ? m.text() : ''; })]).then(function (a) {
      var now = stamp(a[0]), had = a[1]; if (!now || same(now, had)) return;
      return c.keys().then(function (ks) {
        var ps = ks.map(function (k) { return new URL(k.url).pathname; }).filter(function (p) { return p !== MARK; });
        return Promise.all(ps.map(function (p) { return net(p, now).then(function (r) {
          if (r.status === 404) return [p, null];
          if (!same(stamp(r), now)) throw new Error('хараахан тархаагүй: ' + p);   /* сервер хагас шинэчлэгдсэн үе — дараагийн удаа */
          return r.blob().then(function (b) { return [p, new Response(b, { status: 200, headers: { 'content-type': r.headers.get('content-type') || '', 'last-modified': now } })]; });
        }); })).then(function (L) {
          return Promise.all(L.map(function (x) { return x[1] ? c.put(x[0], x[1]) : c.delete(x[0]); }));
        }).then(function () { return c.put(MARK, new Response(now)); }).then(function () {
          if (had) return self.clients.matchAll().then(function (cl) { cl.forEach(function (w) { w.postMessage('ssb-new'); }); });
        });
      });
    });
  }).catch(function () { /* сүлжээ алга — хуучин хувилбараараа ажиллана */ }).then(function () { busy = null; });
  return busy;
}
self.addEventListener('fetch', function (e) {
  var q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || u.pathname.indexOf('/board/') !== 0 || u.pathname === '/board/sw.js' || q.headers.has('range') || /[?&]nosw=/.test(u.search)) return;
  var nav = q.mode === 'navigate', p = nav && u.pathname === '/board/' ? IDX : u.pathname;
  if (nav && p !== IDX) return;
  if (!nav && !/\.(js|css|jpg|png|webp|svg|glb|woff2)$/.test(p)) return;
  e.respondWith(caches.open(C).then(function (c) {
    return c.match(p).then(function (hit) {
      if (hit) return hit;
      return fetch(q).then(function (r) { if (r.ok && r.type === 'basic') { var k = r.clone(); e.waitUntil(c.put(p, k)); } return r; });
    });
  }).catch(function () { return fetch(q); }));
  if (nav) e.waitUntil(check());
});
