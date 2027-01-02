/* A reload normally restores the previous scroll position, before the goods
   that give the page its height have been drawn. Positions are kept and put
   back by `route` below, once there is something to scroll to. */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

/* An instant scroll to a height, whatever html { scroll-behavior: smooth }
   says. Overriding that property inline and scrolling at once was not enough:
   the browser picks smooth or not from the style it has already computed, and
   setting the property does not recompute it — measured: the scroll stayed
   the smooth kind, and a page the browser is not drawing (a tab in the
   background, a link opened behind the app that sent it) never finishes a
   smooth scroll, so a category page opened 245px down with its title above
   the screen. Reading the property back forces the recomputation; asking for
   "instant" by name settles it where that word is understood (an older
   WebKit rejects it, hence the fallback). Layout is settled first so a page
   that has just become shorter is clamped before, not after, the jump. */
const jumpTo = (top) => {
  const root = document.documentElement;
  const had = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  void root.offsetHeight;
  void getComputedStyle(root).scrollBehavior;
  try {
    window.scrollTo({ top, left: 0, behavior: "instant" });
  } catch (e) {
    window.scrollTo(0, top);
  }
  root.style.scrollBehavior = had;
};

/* An ad link ends in ?ref=<creative id>, and that id is the only thing tying an
   order back to the advert that earned it. It is read once, on arrival, and
   kept: someone who looks today and orders next week still belongs to the same
   advert, and so does their second order, so nothing here ever clears it. A
   later visit through a different advert overwrites it. Storage can be refused
   outright in a private window, which must not stop the shop from loading. */
try {
  const ref = new URLSearchParams(location.search).get("ref");
  if (ref) localStorage.setItem("ss_ref", ref.trim().slice(0, 80));
} catch (e) { /* unattributed is better than broken */ }
const creativeId = () => {
  try { return localStorage.getItem("ss_ref") || ""; } catch (e) { return ""; }
};

/* ========================================================================
   DATA
   The products — name, price, photos, stock — come from the owner's Supabase,
   the very database the order intake prices from, so what a customer is shown
   and what they are charged can no longer drift apart. A product is registered
   once, in the n8n form "13 · Бараа бүртгэх", and is on the shelf here on the
   next load; nothing is copied into the sheet any more.

   `web_products` is a read-only function opened to the anon key. That key is
   public by design — it sits in every visitor's browser — and can read nothing
   but this. The service_role key never comes near this file, and orders,
   customers, costs and ad spend are not readable from here at all.

   The sheet (Apps Script feed) keeps what it still owns: bank details, delivery
   options, categories, bundles, reviews. Until Supabase carries colours, sizes
   and lead times, those ride along from the sheet row of the same slug
   (`fromSupabase`). The bundled JSON stays as the offline copy of both: if
   either backend is slow or mid-update, the shop still renders.
   ===================================================================== */
const SUPABASE_URL = "https://tdnjnqftxschbliumwwm.supabase.co";
const SUPABASE_ANON =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkbmpucWZ0eHNjaGJsaXVtd3dtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzNzExNTgsImV4cCI6MjEwNDk0NzE1OH0.lND_YBbjyCNT-yIa27OZ3V-1_fn76i9JUYrOfrXbC1w";
const CATALOG_SOURCE = `${SUPABASE_URL}/rest/v1/rpc/web_products`;
const DATA_SOURCE =
  "https://script.google.com/macros/s/AKfycbzZK-I4L3Cow5KAlLbW0pud0766XduXHzuTys9FIEwXWDTQL36VPywm7bNsk3E6NMqORQ/exec";
const DATA_FALLBACK = "data/catalog.json";
/* Block BE (2026-10-01). The advert that brings people here is a video; the page
   met them with three still photos, and of 189 who arrived from it only 7 pressed
   «Захиалах». The same video now leads the gallery, muted, looping, sound on a
   tap. One file per slug, compressed to ~1.4MB (720×1280, h264), so it costs
   less than one of the old Drive photos. Keyed by slug, not by catalogue field,
   so nothing in the database has to change to add or drop one. */
const PRODUCT_VIDEOS = {
  "Gar-halaagch": { src: "/assets/video/gar-halaagch-r2-720.mp4", poster: "/assets/video/gar-halaagch-r2-poster.jpg" },
};
/* Districts and khoroos for the address picker, spelled exactly as the courier
   (Гялс хүргэлт) spells them. Their system files a parcel by these very
   strings — "Хан уул 4-р хороо", not "Хан-Уул, 4" — so they are never typed or
   assembled here: they are picked from the list the database hands out
   (`web_districts`) and sent on untouched as `district_full`. A value the list
   does not hold does not lose the order; the intake marks it for review.

   The database is asked first and given two seconds; a copy on our own domain
   (`data/districts.json`) covers a slow answer, so the form does not fall back
   to a typed address merely because a request was late. Fetched once a product
   page is open — someone there may order — and never on the front door. */
const DISTRICT_SOURCE = `${SUPABASE_URL}/rest/v1/rpc/web_districts`;
const DISTRICT_FALLBACK = "data/districts.json";
const COUNTRYSIDE = "Орон нутаг"; // the courier's own name for everything outside the city
let addressData = null;
let addressLoad = null;
const shapeDistricts = (groups) => {
  if (!Array.isArray(groups)) return null;
  const clean = groups
    .map((g) => ({
      district: String((g && g.district) || "").trim(),
      khoroos: ((g && g.khoroos) || []).filter((k) => k && k.full && k.khoroo),
    }))
    .filter((g) => g.district && g.khoroos.length);
  const ub = clean.filter((g) => g.district !== COUNTRYSIDE);
  const mn = (clean.find((g) => g.district === COUNTRYSIDE) || {}).khoroos || [];
  return ub.length ? { ub, mn } : null;
};
/* Read-only functions are asked with a plain GET and the public key in the
   address (`?apikey=`), which Supabase accepts. A POST with the key in a
   header is a "non-simple" request, and the browser first sends an OPTIONS
   preflight and waits for its answer before the real one may go — one full
   round trip, measured at 150–300ms per call from here and more from a phone
   in Mongolia, on every cold visit. A GET with no custom headers needs none.
   The writing calls (orders, checkout log) keep their POST. */
const rpcGet = (fn) => `${SUPABASE_URL}/rest/v1/rpc/${fn}?apikey=${encodeURIComponent(SUPABASE_ANON)}`;
/* Requests index.html started from its <head>, before this file arrived. */
const early = (name) => (window.__ss && window.__ss[name]) || null;
const loadAddressData = () => {
  if (!addressLoad) {
    const live = fetch(rpcGet("web_districts"))
      .then((r) => (r.ok ? r.json() : null))
      .then(shapeDistricts)
      .catch(() => null);
    const copy = (early("districts") || fetch(DISTRICT_FALLBACK))
      .then((r) => (r.ok ? r.json() : null))
      .then(shapeDistricts)
      .catch(() => null);
    const patience = new Promise((r) => setTimeout(() => r(null), 2000));
    addressLoad = Promise.race([live, patience])
      .then((d) => d || copy)
      .then((d) => d || live)
      .then((d) => (addressData = d));
  }
  return addressLoad;
};
/* Orders no longer go to the sheet. They are handed to the owner's intake,
   which prices them, checks stock and catches duplicates on its side; the shop
   sends who and what, shows the answer, and works nothing out itself. */
const ORDER_INTAKE = `${SUPABASE_URL}/rest/v1/rpc/order_intake`; /* NE13 (2026-12-28): n8n-гүй, сангийн order_intake */

/* Checkout telemetry (2026-09-24). In three days 231 visitors pressed
   «Захиалах» and none sent a phone number — and nothing said where they
   stopped. Each step of the order form now leaves one anonymous line
   (a random id per page load, never the number itself), so the board can name
   the step that leaks. Fire-and-forget: a failed log never touches the order.
   Complements tell(): that one reports refusals to the pixel, this one the
   whole funnel to Supabase (checkout_events → checkout_funnel on the board). */
const CHECKOUT_LOG = `${SUPABASE_URL}/rest/v1/rpc/log_checkout`;
const CK_SID = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const CK_UA = navigator.userAgent || "";
const CK_APP = /Messenger|Orca-Android/i.test(CK_UA) ? "msgr" : /FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(CK_UA) ? "fb" : /Instagram/i.test(CK_UA) ? "ig" : "none";
const CK_DEV = /iPhone|iPad|iPod/i.test(CK_UA) ? "ios" : /Android/i.test(CK_UA) ? "android" : "desktop";
/* Where the visitor came from (block BC, 2026-10-01). On 2026-10-01 half the
   week's orders carried no advert code and nothing said why: the chatbot's
   product link had no mark on it, so everyone who talked first and ordered on
   the web looked like a stranger. Now every arrival is classed once, kept the
   same way the ad code is (a person who looks today and orders next week keeps
   the source), and sent with each form step and with the order itself:
     ad     — the address carried ?ref=<creative>
     chat   — the bot's link (?src=chat; the creative rides along as ref if the
              conversation knew it)
     msgr   — Messenger's own browser, no mark (an old bot link, a shared link)
     fb/ig  — came from facebook/instagram without a mark (page button, post)
     web    — some other site sent them · direct — nothing known at all
   `entry` keeps the referrer host and the NAMES of the address parameters (never
   their values) for diagnosis. The /p/<slug>/ hop forwards its own referrer as
   ?from=, because a same-origin redirect would otherwise erase it. */
try {
  const q = new URLSearchParams(location.search);
  const explicit = (q.get("src") || "").trim().toLowerCase().replace(/[^a-z]/g, "").slice(0, 12);
  let host = "";
  try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) { /* opaque referrer */ }
  if (host === location.hostname) host = "";
  const origin = host || (q.get("from") || "").replace(/[^a-z0-9.-]/gi, "").slice(0, 60);
  const src = explicit ? explicit
    : q.get("ref") ? "ad"
    : CK_APP === "msgr" ? "msgr"
    : /facebook|fb\.com|fbcdn|messenger/i.test(origin) ? "fb"
    : /instagram/i.test(origin) ? "ig"
    : origin ? "web" : "";
  if (src) localStorage.setItem("ss_src", src);
  const keys = Array.from(new Set(Array.from(q.keys()).filter((k) => k !== "from"))).join(",");
  const entry = [origin, keys ? "?" + keys : ""].filter(Boolean).join(" ").slice(0, 120);
  if (entry) localStorage.setItem("ss_entry", entry);
} catch (e) { /* unattributed is better than broken */ }
const entrySrc = () => { try { return localStorage.getItem("ss_src") || "direct"; } catch (e) { return "direct"; } };
const entryRaw = () => { try { return localStorage.getItem("ss_entry") || ""; } catch (e) { return ""; } };
const ckSeen = new Set();
let ckSlug = null;
let ckDone = false;
function ck(step, detail) {
  if (step !== "invalid" && step !== "error" && ckSeen.has(step)) return;
  ckSeen.add(step);
  let cr = null;
  try { cr = creativeId(); } catch (e) { /* no ad in the address */ }
  try {
    fetch(CHECKOUT_LOG, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
      body: JSON.stringify({ p: { sid: CK_SID, slug: ckSlug, step, detail: detail ? String(detail).slice(0, 200) : null,
                                  in_app: CK_APP, device: CK_DEV, creative: cr,
                                  src: entrySrc(), entry: entryRaw() } }),
    }).catch(() => {});
  } catch (e) { /* telemetry must never break the shop */ }
}
/* NI (2026-12-16): сайтын өөрийн кодын алдаа reel-ээс орсон утсан дээр гарвал энд мөр болж үлдэнэ.
   Апп доторх хөтчийн шургуулдаг гадны скриптийн алдааг тоолохгүй; нэг ачаалалд 3-аас илүүг бичихгүй. */
let ckJs = 0;
window.addEventListener("error", (e) => {
  if (!e || !/\/(script|word3d)\.js/.test(String(e.filename || "")) || ckJs >= 3) return;
  ckJs++;
  ck("error", "js: " + String(e.message || "").slice(0, 140) + " @" + (e.lineno || 0));
});
const ckLeave = () => { if (ckSeen.has("open") && !ckDone && !ckSeen.has("leave")) ck("leave", location.hash); };
window.addEventListener("pagehide", ckLeave);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") ckLeave(); });

/* Who to ring about what. The courier changed again on 2026-10-30: deliveries are
   carried by Nexpress (delivery.nexpress.mn), and "where is my parcel" is theirs to answer
   — or the customer reads it on /track/ (order_track RPC). What
   was ordered, changing or cancelling it, is the shop's own order line. The
   header pop-up in index.html names the same two numbers — change both. */
/* Урьдчилгаа хүлээн авах данс (эзэн 2026-10-22-нд ХХБ-наас Хаан банк руу шилжүүлсэн). IBAN-ы шалгах
   цифр 63 нь 10 оронтой 5916140034 дансанд л таардаг (mod-97 шалгасан). Солих бол энд + Supabase
   `app_text.prepay_account` (самбарын «Төлбөрийн SMS») хоёуланг зэрэг. Sheet-ийн `shop.account`-ыг сайт уншихаа больсон. */
const PREPAY_BANK = {
  bank: "Хаан банк",
  account: "5916140034",
  iban: "MN630005005916140034",
  holder: "Аюурзана Ариунболд",
};

const COURIER = { name: "Nexpress хүргэлт", tel: "72001991", text: "7200-1991" };   // CZ (2026-10-30): Гялс → Nexpress; явцыг /track/ хуудаснаас
const ORDER_LINE = { tel: "95505717", text: "9550-5717" };
/* Numbers whose orders are the owner testing the shop, never a customer. */
const OWNER_TEST_PHONES = ["95505717"];

/* The second half of the two-step order (W8, 2026-09-23). The first step goes
   to the intake with a phone and nothing else; the address, if the visitor
   gives it, is attached to that order afterwards by the database's own
   `set_order_address` — callable with the public key, and it only ever touches
   an order that has not been handed to the courier yet. */
const SET_ADDRESS = `${SUPABASE_URL}/rest/v1/rpc/set_order_address`;

/* Блок CA (2026-10-22) · Meta Conversions API. Пиксель iPhone / апп доторх хөтөч дээр
   захиалгын ~40%-ийг алддаг (10/22: 9 захиалгаас Meta 5-ыг л харсан). Сервер нь захиалгыг
   өөрөө Meta руу явуулна (event_id = order_id → пикселийн Purchase-тэй давхар тоологдохгүй);
   Meta тэр хүнийг танихад хөтчийн _fbp/_fbc cookie, user agent хэрэгтэй — алхам 1 амжилттай
   болмогц энд нэг удаа хадгална. Утас, нэр илгээхгүй (серверт аль хэдийн бий). Унавал юу ч
   болохгүй — захиалга, пиксель хэвээр. */
const CAPI_CTX = `${SUPABASE_URL}/rest/v1/rpc/capi_ctx_set`;
const cookieVal = (n) => {
  try {
    const m = document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : null;
  } catch (e) { return null; }
};
try {
  const fbclidM = (location.search + location.hash).match(/[?&]fbclid=([^&#]+)/);
  if (fbclidM) sessionStorage.setItem("ss_fbclid", fbclidM[1]);
} catch (e) { /* private window */ }
function capiCtx(orderId) {
  if (!orderId) return;
  let fbc = cookieVal("_fbc");
  if (!fbc) {
    try { const id = sessionStorage.getItem("ss_fbclid"); if (id) fbc = "fb.1." + Date.now() + "." + id; } catch (e) { /* none */ }
  }
  try {
    fetch(CAPI_CTX, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
      body: JSON.stringify({ p: { order_id: orderId, fbp: cookieVal("_fbp"), fbc, ua: navigator.userAgent, url: location.origin + location.pathname + location.search } }),
    }).catch(() => {});
  } catch (e) { /* never blocks the order */ }
}

/* Ordering by chat. In Mongolia people order by talking far more than by
   filling in forms: 159 opened the form in 62 hours and none sent it. The ref
   rides along so the bot knows which advert brought them — the same value the
   web order carries as creative_id. */
const MESSENGER_PAGE = "1300692469783051";
/* Машины хаалганы гэрэл (тест #5) нь «Starshopping Auto Tools» page-ийн бараа — чат тэр page руу орно. */
const AUTO_PAGE = "1253449267863040";
/* PC6 (2026-12-12): CarPlay ч Auto Tools page-ийн бараа — өмнө нь Official (хантааз) page руу орж бот хантааз санал болгосон. */
const AUTO_SLUGS = ["mashiny-haalganii-gerel", "utasgui-carplay-adapter"];
/* PG2 (2026-12-21): StarElectro, Family page-ийн бараа Official руу орж байсан — чат барааныхаа page руу орно. */
const PAGE_OF = {
  "rs5-togloomyn-konsol": "1571396346047658", "rgb-bulangiin-gerel": "1571396346047658",
  "galyn-doltei-chiigshuulegch": "1571396346047658", "khulnii-massazher": "1364836396707725",
};
const pageFor = (slug) => { const s = String(slug || "").toLowerCase(); return AUTO_SLUGS.includes(s) ? AUTO_PAGE : (PAGE_OF[s] || MESSENGER_PAGE); };
/* On a phone `m.me` hands straight to the Messenger app, where the visitor is
   already signed in. On a desktop it redirects to messenger.com, which keeps a
   session of its own: measured on 2026-09-23, someone signed in to facebook.com
   was still shown messenger.com/login.php and asked to sign in again — a login
   wall on the one button that costs nothing to press. facebook.com/messages/t/
   opens the same conversation inside the session the desktop visitor already
   has. It carries no `ref`, so a desktop chat arrives unattributed; a chat that
   opens beats a chat that is refused. */
const onPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
/* The chat opens with a first message already typed: the product's name, so
   the bot answers about the right thing, and the advert code in brackets.
   An m.me `ref` alone arrives from Meta as a separate referral event with no
   text, which bridge 29 skips (it only forwards messages that carry text), so
   the code also rides in the text, where 29 reads it back out as the referral. */
/* ===== Барааны хуудас v4 (2026-10-22, эзний баталсан mockup) — туслахууд =====
   Тайлбарын мөрүүдийг картуудад хуваана: «Гарчиг — тайлбар» хэлбэртэй эхний 4 мөр = онцлогийн карт,
   үлдсэн нь «Дэлгэрэнгүй» задаргаанд. Бүтэцгүй тайлбар бол хуучин descBlock хэвээр. */
function descLines(desc) {
  let lines = String(desc || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 1) lines = emojiBullets(lines[0]) || lines;
  return lines;
}
const FEAT_ICONS = [
  [/mah|power ?bank|батерей|цэнэг/i, "🔋"], [/шатлал|°|градус|халуун|температур/i, "🌡"], [/халаа|бүс|дулаа/i, "🧥"],
  [/угаа|усанд|цэвэрл/i, "🫧"], [/өнгө/i, "🎨"], [/хэмжээ|размер|тойрог|урт/i, "📏"], [/жин|хөнгөн/i, "🪶"],
  [/хугацаа|цаг|минут/i, "⏱"], [/материал|даавуу|торго|хөвөн/i, "🧵"], [/аюулгүй|хамгаалал/i, "🛡"], [/бэлэг|хайрцаг|багц/i, "🎁"],
];
const featIcon = (t) => (FEAT_ICONS.find(([re]) => re.test(t)) || [null, "✔︎"])[1];
function splitFeatures(desc) {
  const lines = descLines(desc);
  if (lines.length < 3) return null;
  const head = lines[0].length <= 30 && !/[.!?…]$/.test(lines[0]) ? lines[0] : "";
  const body = head ? lines.slice(1) : lines;
  const items = body.map((raw) => {
    /* MA (11/23): «★ » эхэлбэл онцлох өргөн карт; эхэнд emoji байвал картын дүрс болно (бусад бараа хөндөгдөхгүй) */
    let l = raw, hero = false, ic = "";
    if (/^★\s*/.test(l)) { hero = true; l = l.replace(/^★\s*/, ""); }
    const em = l.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*/u);
    if (em) { ic = em[1]; l = l.slice(em[0].length); }
    const it = featItem(l);
    return Object.assign(it, { hero, ic });
  });
  function featItem(l) {
    const dash = l.split(/\s+—\s+/);
    if (dash.length > 1) return { t: dash[0], d: dash.slice(1).join(" — ") };
    const colon = l.match(/^(.{4,48}?):\s+(.+)$/);
    if (colon) return { t: colon[1], d: colon[2] };
    return { t: "", d: l };
  }
  const titled = items.filter((x) => x.t);
  if (titled.length < 2) return null;
  /* нэртэй давхцсан эхний мөрийг («Халаагчтай хантааз · Power bank дагалдана») хасна */
  const cards = titled.filter((x) => !/дагалдана$/.test(x.t) || x.d).slice(0, titled.filter((x) => x.hero).length + 4);   // MA: онцлох (1+) + 4 жижиг карт — 12/03 RS5: 2 онцлох
  const rest = items.filter((x) => !cards.includes(x));
  return { head, cards, rest };
}
/* Өнгөний нэр → дөрвөлжин дээж. Мэдэхгүй нэр бол нэрээ л харуулна. */
const SWATCH = [
  [/хар хөх|navy|тэнгис/i, "#1f2f5c"], [/хар|black/i, "#1b1b1d"], [/цагаан|white/i, "#ffffff"], [/улаан|red/i, "#c0392b"],
  [/цэнхэр|хөх|blue/i, "#2f6fc0"], [/ногоон|green/i, "#2e7d4f"], [/саарал|grey|gray/i, "#8a8a86"], [/бор|brown|шоколад/i, "#6b4a2b"],
  [/шар|yellow|алт/i, "#e0b43a"], [/ягаан|pink/i, "#e98bb6"], [/нил|violet|purple/i, "#7a5bc4"], [/улбар|orange/i, "#e8762b"],
  [/бэж|beige|элс/i, "#d8c7a8"], [/мөнгө|silver/i, "#c9ccd1"],
];
const swatchOf = (name) => (SWATCH.find(([re]) => re.test(String(name))) || [null, ""])[1];
/* Хэмжээний чип доорх нөөцийн шошго (data-st → CSS ::after; textContent-д орохгүй — liveGuard чипийн текстийг уншдаг). */
function paintSizeStock(p, color) {
  if (!p) return;
  const on = liveIsOn(p);
  document.querySelectorAll('.opt__row[data-opt="size"] .chip').forEach((ch) => {
    if (!on) { ch.removeAttribute("data-st"); return; }
    const a = skuAvail(p.slug, color, ch.textContent.trim());
    /* WF (2026-12-11, эзэн): нөөц 10 ба түүнээс доош болоход бодит тоог харуулна (өмнө 5) */
    ch.dataset.st = a === null ? "" : a <= 0 ? "дууссан" : a <= 10 ? `${a} үлдсэн` : "бэлэн";
    ch.classList.toggle("is-low", a !== null && a > 0 && a <= 10);
  });
}

/* ===== Хэмжээ сонгогч — өндөр + жин (2026-11-17, эзэн: «өндөр, жингээр нь нарийн; манайх жижигдүү») =====
   Жингийн хил = чатын `bot_size_rules` (JI, 2026-11-16): нийлүүлэгчийн хүснэгтээс НЭГ размер том, учир нь
   загвар жижигдүү — 10/23–11/13-ны 7 солилт бүгд томруу (L→2XL ×3, S→2XL, M→L, 2XL→3XL). ЧАТ, САЙТ ИЖИЛ байх ёстой:
   нэгийг өөрчилбөл нөгөөг нь зэрэг. Өндөр: хантаазны урт (нийлүүлэгч 青亦 10/28: S63 … 2XL71 см) хүрэлцэх эсэх —
   урт ≈ 0.39×өндөр (хятад 号型 хантааз), 2 см богино байхыг зөвшөөрнө. Өндөр нь жингийн размерыг ДЭЭД ТАЛ НЬ 1-ээр өсгөнө.
   Мөр: [размер, жин < кг, өндөр ≤ см, урт, цээж, ойролцоо хэмжээ эсэх]. 3XL/4XL урт/цээж: 1688 安舒 (PO11) ба 岩兹 (PO17) хүснэгт (2026-12-10, ижил: 3XL 73/122, 4XL 75/126); чатын bot_size_rules 3XL 90–100, 4XL 100–115 кг. */
const SIZE_GUIDE = {
  "Halaaguurtai-hantaaz": {
    rows: [
      ["S", 50, 167, 63, 102],
      ["M", 60, 172, 65, 106],
      ["L", 70, 177, 67, 110],
      ["XL", 80, 182, 69, 114],
      ["2XL", 90, 187, 71, 118],
      ["3XL", 100, 192, 73, 122],
      ["4XL", 115, 999, 75, 126],
    ],
  },
};
function sizeAdvice(G, cm, kg) {
  const R = G.rows, last = R.length - 1;
  let wi = R.findIndex((r) => kg < r[1]); if (wi < 0) wi = last;
  let hi = -1;
  if (cm) { hi = R.findIndex((r) => cm <= r[2]); if (hi < 0) hi = last; }
  /* өндөр размерыг жингийнхээс ДЭЭД ТАЛ НЬ 1-ээр өсгөнө: 65 кг, 190 см хүнд 3XL хэт өргөн — L→XL, урт нь арай богино гэж хэлнэ */
  const i = Math.max(wi, Math.min(hi, wi + 1));
  return { i, wi, hi, size: R[i][0], short: hi > i, over: kg >= R[last][1], edge: wi === i && i < last && kg >= R[i][1] - 2 };
}
function sizeGuideHtml(G) {
  const R = G.rows, n = R.length - 1;
  const rows = R.map((r, i) => {
    const kg = i === 0 ? `${r[1]} хүртэл` : i === n ? `${R[i - 1][1]}–${r[1]}` : `${R[i - 1][1]}–${r[1] - 1}`;
    const cm = i === 0 ? `${r[2]} хүртэл` : i === n ? `${R[i - 1][2] + 1}+` : `${R[i - 1][2] + 1}–${r[2]}`;
    const a = r[5] ? "≈" : "";
    return `<tr data-s="${esc(r[0])}"><th>${esc(r[0])}</th><td>${kg}</td><td>${cm}</td><td>${a}${r[3]} / ${a}${r[4]}</td></tr>`;
  }).join("");
  return `<div class="szg" id="szg">
      <p class="szg__q">Размераа мэдэхгүй бол өндөр, жингээ бичээрэй</p>
      <div class="szg__in">
        <label><span>Өндөр</span><input id="szgCm" type="text" inputmode="numeric" maxlength="3" placeholder="175" autocomplete="off"><i>см</i></label>
        <label><span>Жин</span><input id="szgKg" type="text" inputmode="decimal" maxlength="5" placeholder="75" autocomplete="off"><i>кг</i></label>
      </div>
      <p class="szg__out" id="szgOut" aria-live="polite" hidden></p>
      <details class="szg__t"><summary>Хэмжээний хүснэгт</summary>
        <table><thead><tr><th>Размер</th><th>Жин, кг</th><th>Өндөр, см</th><th>Урт / цээж, см</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="szg__note">Размерыг голчлон <b>жингээр</b> сонгоно. Өндрийн багана таны жингийн размераас том гарвал <b>нэг</b> размер том авна. Манай хантааз жижигдүү загвартай — хүснэгт үүнийг аль хэдийн тооцсон тул ердийн өмсдөг размераасаа нэг том гарвал хэвийн. Хантааз хувцасны дээгүүр өмсөхөд зориулагдсан.</p>
      </details>
    </div>`;
}
function bindSizeGuide(root, G) {
  const cmI = root.querySelector("#szgCm"), kgI = root.querySelector("#szgKg"), out = root.querySelector("#szgOut");
  if (!cmI || !kgI || !out) return;
  const num = (el) => Number(String(el.value).replace(",", ".").replace(/[^\d.]/g, ""));
  const say = (html) => { out.innerHTML = html; out.hidden = !html; };
  let t = 0;
  const run = () => {
    const cm = num(cmI), kg = num(kgI);
    const okCm = cm >= 120 && cm <= 230, okKg = kg >= 25 && kg <= 200;
    root.querySelectorAll(".szg__t tr.is-me").forEach((r) => r.classList.remove("is-me"));
    if (!kgI.value && !cmI.value) return say("");
    if ((cmI.value && !okCm) || (kgI.value && !okKg)) return say(`<span class="szg__warn">Өндрийг см-ээр (жишээ нь 175), жинг кг-аар (жишээ нь 75) бичнэ үү.</span>`);
    if (!okKg) return say(`<span>Жингээ бичээрэй — размер голчлон жингээс хамаарна.</span>`);
    const a = sizeAdvice(G, okCm ? cm : 0, kg);
    const R = G.rows, S = (i) => R[i][0], k = String(kg).replace(".", ",");
    const chips = [...root.querySelectorAll('.opt__row[data-opt="size"] .chip')];
    const chip = chips.find((c) => c.textContent.trim() === a.size);
    const why = a.i > a.wi
      ? `${k} кг-д ${S(a.wi)} хүрэлцэх ч ${cm} см өндөрт урт нь богино байж магадгүй тул <b>${a.size}</b>.`
      : `${k} кг${okCm ? ` · ${cm} см` : ""} → <b>${a.size}</b>. Манай хантааз жижигдүү тул энэ нь таны ердийн размераас нэг том байж болно — хэвийн.`;
    say(`<span class="szg__res">Танд <b>${a.size}</b> тохирно${chip ? ` <em>· сонгогдлоо ✓</em>` : ""}</span>
         <span>${why}</span>
         ${a.short ? `<span>Өндөр тул хантааз бага зэрэг богино санагдаж болно — өргөн нь тань дээр том болох тул үүнээс томыг санал болгохгүй.</span>` : ""}
         ${a.edge ? `<span>Зузаан ноосон цамц дээгүүр өмсөх бол ${S(a.i + 1)}.</span>` : ""}
         ${a.over ? `<span class="szg__warn">${R[R.length - 1][1]} кг-аас дээш бол ${a.size} ч арай бариу байж магадгүй.</span>` : ""}
         ${okCm ? "" : `<span>Өндрөө бичвэл урт нь хүрэлцэх эсэхийг шалгана.</span>`}`);
    const tr = root.querySelector(`.szg__t tr[data-s="${a.size}"]`);
    if (tr) tr.classList.add("is-me");
    if (chip && !chip.classList.contains("is-active")) chip.click();
  };
  [cmI, kgI].forEach((el) => el.addEventListener("input", () => { clearTimeout(t); t = setTimeout(run, 400); }));
}

const messengerLink = (productName, slug) => {
  const PAGE = pageFor(slug);
  const ref = creativeId();
  const intro = productName ? `Сайн байна уу! «${productName}» сонирхож байна.` : "Сайн байна уу!";
  const text = intro + (ref ? ` [${ref}]` : "");
  if (!onPhone()) return `https://www.facebook.com/messages/t/${PAGE}`;
  const qs = [ref ? `ref=${encodeURIComponent(ref)}` : "", `text=${encodeURIComponent(text)}`].filter(Boolean).join("&");
  return `https://m.me/${PAGE}?${qs}`;
};
const chatButton = (productName, slug) =>
  `<a class="chatbuy" href="${esc(messengerLink(productName, slug))}" target="_blank" rel="noopener" data-chat>💬 Чатаар захиалах</a>`;
/* One listener for every chat button, wherever it is drawn. `Contact` is the
   standard event for it, so the ad report can count chat starts next to orders. */
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a[data-chat]");
  if (a && window.fbq) fbq("track", "Contact", { content_name: "messenger" });
});

/* Meta's Pixel does not accept MNT: measured on 2026-09-23 against the live
   fbevents.js, a Purchase with currency "MNT" logs "Parameter 'currency' is
   invalid" and one with "USD" logs nothing. So every value is sent in dollars
   at a fixed rate (Mongolbank ~3,599₮ on 2026-09-23), and the tugrik figure
   rides beside it as value_mnt. Change the rate here only; all three events
   read it. */
const MNT_PER_USD = 3600;
const pixelValue = (mnt) => ({
  value: Math.round(((Number(mnt) || 0) / MNT_PER_USD) * 100) / 100,
  currency: "USD",
  value_mnt: Number(mnt) || 0,
});

let DB = { shop: {}, categories: [], products: [], bundles: [], reviews: [], stock: {} };

/* Units left for a SKU, or null when no limit is configured. A product with
   no stock row stays orderable on purpose: losing sales because inventory was
   never filled in is worse than the sheet simply not knowing. The backend
   re-checks every order anyway, so nothing here can oversell. */
/* The most of one product a single order may carry: what is left on the shelf,
   and what the intake accepts per order (`max_per_order`, from the database).
   The intake enforces both; stopping the stepper here only spares the visitor
   a refusal after they have typed their address. */
function orderCeiling(slug, fallback) {
  const left = availableOf(slug);
  const p = productBy(slug);
  const cap = p && Number(p.maxPerOrder) > 0 ? Number(p.maxPerOrder) : Infinity;
  const most = Math.min(left === null ? Infinity : Math.max(1, left), cap);
  return Number.isFinite(most) ? most : fallback;
}

function availableOf(slug) {
  const v = DB.stock ? DB.stock[slug] : undefined;
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}
/* How soon this one arrives, in the owner's own words: same day for something
   sitting in the warehouse, weeks for something still being brought in. A
   product being trialled before it is stocked simply says so here and leaves
   its stock row empty, which is what keeps it orderable. */
const DEFAULT_LEAD_TIME = "Өглөөний 08:00–12:00";
const DEFAULT_LEAD_NOTE = "Захиалга баталгаажсаны дараа хүргэнэ.";
/* Two parts because a wait needs both: the figure someone scans for, and the
   sentence explaining it. Kept apart so a long explanation cannot swallow the
   line the eye actually lands on. */
/* A product that is not in the warehouse yet is sold as what it is: an order
   placed ahead, delivered in about `ships_in_days`. The shop once showed
   "26 left" for goods that had not been bought — a number nobody could keep.
   For these the database's own figure replaces whatever the sheet said about
   timing, and no count is shown at all. "test" is handled the same way. */
const isPreorder = (p) => !!p && (p.fulfillment === "preorder" || p.fulfillment === "test");
/* A product on TRIAL (W9, 2026-09-25) is not bought yet. Before the order no
   delivery time is promised at all — not a fast one that would be untrue, and
   not the long wait that kept people from leaving a number. The wait is told
   plainly the moment the phone number is in, and nothing is ever paid for it.
   Only goods counted into the warehouse ("live" with stock) promise 24 hours. */
/* M1 (2026-10-16, эзэн): «нөөцөд ирээгүй / хангалттай захиалга цугларвал» гэж ХЭЗЭЭ Ч хэлэхгүй.
   Тест бараа ч зочинд урьдчилсан захиалгатай ЯГ ижил харагдана: «нөөц дууссан, 7–14 хоногт ирнэ». */
const isTest = (p) => false;
/* Блок BJ: хүлээлтийг барааны хуудсан дээр хэлэхгүй (эзэн 10/01) — хуудас зөвхөн нэр, утас асууна.
   Хугацааг 2-р алхамд (хаяг) тухайн барааны үнэнээр хэлнэ. */
const showsWait = () => false;
const FAST_LINE = "Улаанбаатар дотор 24 цагт хүргэнэ";
/* DS (2026-11-02, эзэн): нөөцтэй бараа Nexpress-ийн агуулахад байдаг — үйлчлүүлэгч өөрөө очиж үзэж, авч болно. */
const PICKUP = { place: "Наран Билэг төв", where: "25-р эмийн сангийн урд, Төмөр замын эмнэлгийн зүүн талд", how: "төвийн хаалгаар ороод чигээрээ шатаар доош бууна", map: "https://maps.app.goo.gl/WHoPZFWK8LU4Tx8L6" };
/* Блок BJ (2026-10-01, эзэн). Зочинд хэлэх зүйл нь тухайн бараа БОДИТ юу вэ, мөн хэр хол явсан бэ гэдгээс хамаарна:
   · 1-р алхам (нэр, утас): хугацааны тухай юу ч үгүй — зөвхөн «Хүргэлт үнэгүй»;
   · 2-р алхам (хаяг): ТЭР барааны үнэн —
       test      бараа худалдан аваагүй: хугацаа, мөнгө амлахгүй; захиалагдсан/цуцлагдсан үед SMS;
       preorder  бараа авсан, замд яваа: «7–14 хоногт», ирэхэд SMS;
       live      хуучнаараа;
   · Захиалгыг албан ёсны болгодог нь хаяг: хаяггүй бол зөвхөн бүртгэгдсэн утас. */
const NEXT_STEP_WHEN = "Дараагийн алхамд";
const NEXT_STEP_NOTE = "Одоо юу ч төлөхгүй. Дараагийн алхамд хаягаа оруулж захиалгаа баталгаажуулна.";
const WAITLIST_TITLE = "Эхний ээлжийн жагсаалтад бүртгэгдлээ";
/* A test product has no stock and no promised date: the owner's rule is that
   a test never names a delivery time (consumer law 12.8), so the wait is never
   given in days here, whatever ships_in_days holds. */
const TEST_BANNER = "Бараа одоогоор нөөцөд ирээгүй — эхний ээлжийн жагсаалт хүлээн авч байна. Одоо юу ч төлөхгүй.";
const TEST_WHEN_TITLE = "Бараа захиалагдсаны дараа";
const TEST_WHEN_NOTE =
  "Хангалттай захиалга цугларвал бид бараагаа захиална — тэр үед танд SMS-ээр мэдэгдэнэ. Захиалагдахгүй бол мөн SMS-ээр мэдэгдэж, уучлалт гуйна. Хаягаа оруулснаар таны бүртгэл албан ёсны болно.";
const waitlistText = () =>
  "Бараа одоогоор нөөцөд ирээгүй. Хангалттай захиалга цугларвал бид бараагаа захиална — тэр үед танд SMS-ээр мэдэгдэнэ; захиалагдахгүй бол мөн SMS-ээр уучлалт гуйж мэдэгдэнэ. Одоо юу ч төлөхгүй.";
/* preorder: бараа худалдан авсан, замд яваа. Хугацаа = «7–14 хоног» (ships_in_days = дээд хязгаар, анхдагч 14).
   Агуулахын үлдэгдэл (stock_public) дуусаж, амлагдсан нь давсан бол тоо биш «дараагийн ачаанд» гэж хэлнэ. */
const PRE_NOTE =
  `Та одоо захиалгаа өгвөл бараа ирэхэд бид танд SMS-ээр мэдэгдэнэ. Төлбөрөө бараагаа авахдаа төлнө. Хүлээхгүй бол ${ORDER_LINE.text} руу бичвэл цуцална — урьдчилгаа байхгүй.`;
const waitWindow = (p) => {
  const n = Number(p && p.shipsInDays) || 14;
  return `${Math.max(7, n - 4)}–${n} хоногт`;   // PC 2026-12-11 эзэн: «10–14 хоног»
};
const waitLate = (p) => {
  return false; // M2 (2026-10-16, эзэн): хэтэрсэн SKU-д ч «7–14 хоногт» гэнэ
  const st = STOCK_PUBLIC[p && p.slug];
  return !!(st && st.mode === "preorder" && Number(st.available) <= 0);
};
/* S1 (2026-10-05): the stock is counted per colour + size, so a size that is
   already spoken for says so before the order, not after. A free count of 0 or
   less means every piece on the way is taken; the order is still accepted and
   joins the list for the next shipment, with no date promised. */
const skuAvail = (slug, color, size) => {
  const st = STOCK_PUBLIC[slug];
  if (!st || (st.mode !== "preorder" && st.mode !== "live") || !Array.isArray(st.skus)) return null; /* S4 (10/07): live горимд ч размер тус бүр */
  const eq = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  const hit = st.skus.find((k) => (!k.color || eq(k.color, color)) && (!k.size || eq(k.size, size)));
  return hit && Number.isFinite(Number(hit.available)) ? Number(hit.available) : null;
};
const skuWaitSentence = (slug, color, size) => {
  return ""; // M2 (2026-10-16, эзэн): «дараагийн ачааны жагсаалт» гэж хэлэхгүй — бүх хувилбарт 7–14 хоног
  const a = skuAvail(slug, color, size);
  if (a === null || a > 0) return "";
  const label = [color, size].filter(Boolean).join(" · ");
  return `${label ? `«${label}» ` : ""}одоогийн ачаанд дууссан. Захиалбал дараагийн ачааны жагсаалтад орно — бараа ирэх хугацааг бид залгаж мэдэгдэнэ. Хүлээхгүй бол өөр хувилбар сонгоорой.`;
};
const waitSentence = (p) =>
  (p && skuWaitSentence(p.slug, p.color, p.size)) ||
  (waitLate(p)
    ? `Нөөц дууссан тул таны захиалга дараагийн ачаанд багтана${STOCK_PUBLIC[p.slug].eta ? ` (~${mmdd(STOCK_PUBLIC[p.slug].eta)})` : ""}.`
    : `Нөөц захиалга ${waitWindow(p)} ирнэ.`);
const step2Banner = (d) =>
  d.test
    ? TEST_BANNER
    : d.preorder
    ? waitSentence(d)
    : skuWaitSentence(d.slug, d.color, d.size) || d.leadTime || DEFAULT_LEAD_TIME;
const step2WhenTitle = (d) =>
  d.test
    ? TEST_WHEN_TITLE
    : d.preorder
    ? skuWaitSentence(d.slug, d.color, d.size)
      ? "Дараагийн ачааны жагсаалт"
      : waitLate(d)
      ? "Дараагийн ачаанд"
      : waitWindow(d)
    : skuWaitSentence(d.slug, d.color, d.size)
    ? "Дараагийн ачааны жагсаалт"
    : d.leadTime || DEFAULT_LEAD_TIME;
const step2WhenNote = (d) =>
  d.test ? TEST_WHEN_NOTE : d.preorder || skuWaitSentence(d.slug, d.color, d.size) ? PRE_NOTE : d.leadNote || DEFAULT_LEAD_NOTE;
/* Block BF (2026-10-01): the wait is read from the stock position, not from a
   fixed number of days. stock_public() gives, per slug, the pieces still free
   (warehouse + in transit − complete orders) and the next arrival date. */
let STOCK_PUBLIC = {};
const mmdd = (iso) => (iso ? String(iso).slice(5, 10).replace("-", "/") : "");
const preorderLabel = (p) => {
  const st = p && STOCK_PUBLIC[p.slug];
  if (st && st.mode === "preorder") {
    // the free count is per product, sizes differ — so a date is only named when the whole lot is late
    if (Number(st.available) <= 0) return `Урьдчилсан захиалга · дараагийн ачаанд багтана${st.eta ? ` (~${mmdd(st.eta)})` : ""}`;
  }
  return `Урьдчилсан захиалга${p && p.shipsInDays ? ` · ~${p.shipsInDays} хоногт хүргэнэ` : ""}`;
};
function applyStockLine() {
  const el = document.querySelector(".preline");
  const m = location.hash.match(/^#\/p\/([^/?#]+)/);
  const p = m ? productBy(decodeURIComponent(m[1])) : null;
  paintSkuWait();
  if (p) { const ac = document.querySelector('.opt__row[data-opt="color"] .chip.is-active'); paintSizeStock(p, ac ? ac.textContent.trim() : ""); }
  if (!el || !p) return;
  el.textContent = preorderLabel(p);
}
/* The size picker's own warning, under the chips (S1). */
function paintSkuWait() {
  const el = document.getElementById("skuWait");
  if (!el) return;
  const m = location.hash.match(/^#\/p\/([^/?#]+)/);
  const p = m ? productBy(decodeURIComponent(m[1])) : null;
  const act = (k) => {
    const c = document.querySelector(`.opt__row[data-opt="${k}"] .chip.is-active`);
    return c ? c.textContent.trim() : "";
  };
  const g = p ? liveGuard(p) : null; // M8: нөөцтэй (live) бараа — дууссан хувилбарыг зарахгүй
  const msg = g ? g.msg : p && !isTest(p) ? skuWaitSentence(p.slug, act("color"), act("size")) : "";
  el.textContent = msg;
  el.hidden = !msg;
}
/* M8 (2026-10-19, эзэн): НӨӨЦТЭЙ (live) барааны дууссан өнгө/размерыг зарахгүй — 7–14 хоногийн хүлээлэг үүсгэхгүй.
   stock_public-ийн хувилбар бүрийн сул тоо ≤ 0 бол чип «дууссан» (is-out), дарахад сонгогдохгүй, байгаа хувилбарыг санал болгоно.
   Идэвхтэй хувилбар дууссан бол эхний байгаа хувилбар руу автоматаар шилжинэ. Урьдчилсан/тест бараанд хамаарахгүй. */
let LIVE_NOTE = "";
const liveRows = () => ({
  c: [...document.querySelectorAll('.opt__row[data-opt="color"] .chip')],
  s: [...document.querySelectorAll('.opt__row[data-opt="size"] .chip')],
});
const chipTxt = (ch) => (ch ? ch.textContent.trim() : "");
function liveAv(slug, color, size) {
  const a = skuAvail(slug, color, size);
  return a === null ? 1 : a; /* бүртгэлгүй хувилбар — хаахгүй (сервер дахин шалгана) */
}
function liveIsOn(p) {
  const st = p && STOCK_PUBLIC[p.slug];
  return !!(st && st.mode === "live" && Array.isArray(st.skus) && st.skus.length && !isPreorder(p) && !isTest(p));
}
function liveAlternatives(p, color, size) {
  const st = STOCK_PUBLIC[p.slug];
  const lab = (k) => [k.color, k.size].filter(Boolean).join(" ");
  const free = st.skus.filter((k) => Number(k.available) > 0);
  const eq = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  free.sort((a, b) => (eq(b.size, size) - eq(a.size, size)) || (eq(b.color, color) - eq(a.color, color)) || (b.available - a.available));
  return free.slice(0, 3).map(lab);
}
function liveGuard(p) {
  if (!liveIsOn(p)) return null;
  const R = liveRows();
  const act = (arr) => arr.find((x) => x.classList.contains("is-active")) || null;
  let ac = act(R.c), as = act(R.s);
  const okColor = (c) => (R.s.length ? R.s.some((s) => liveAv(p.slug, c, chipTxt(s)) > 0) : liveAv(p.slug, c, "") > 0);
  R.c.forEach((ch) => ch.classList.toggle("is-out", !okColor(chipTxt(ch))));
  const allOut = R.c.length ? R.c.every((ch) => ch.classList.contains("is-out")) : R.s.length ? R.s.every((s) => liveAv(p.slug, "", chipTxt(s)) <= 0) : liveAv(p.slug, "", "") <= 0;
  if (allOut) return { allOut: true, msg: "Одоогоор бүх хувилбар дууссан. Шинэ ачаа ирэхэд зарна." };
  if (ac && ac.classList.contains("is-out")) {
    const nc = R.c.find((ch) => !ch.classList.contains("is-out"));
    if (nc) { const note = `«${chipTxt(ac)}» өнгө дууссан — «${chipTxt(nc)}» сонгогдлоо.`; LIVE_NOTE = note; nc.click(); return { msg: note }; }
  }
  const color = chipTxt(ac);
  R.s.forEach((ch) => ch.classList.toggle("is-out", liveAv(p.slug, color, chipTxt(ch)) <= 0));
  if (as && as.classList.contains("is-out")) {
    const ns = R.s.find((ch) => !ch.classList.contains("is-out"));
    if (ns) { const note = `«${[color, chipTxt(as)].filter(Boolean).join(" ")}» дууссан — «${chipTxt(ns)}» сонгогдлоо.`; LIVE_NOTE = note; ns.click(); return { msg: note }; }
  }
  const msg = LIVE_NOTE; LIVE_NOTE = "";
  return { msg };
}
/* дууссан чипийг дарахад сонгохгүй — оронд нь байгаа хувилбарыг хэлнэ */
document.addEventListener("click", (e) => {
  const chip = e.target.closest && e.target.closest('.opt__row[data-opt] .chip.is-out');
  if (!chip) return;
  const m = location.hash.match(/^#\/p\/([^/?#]+)/);
  const p = m ? productBy(decodeURIComponent(m[1])) : null;
  if (!p || !liveIsOn(p)) return;
  e.preventDefault(); e.stopPropagation();
  const R = liveRows();
  const isColor = chip.closest('.opt__row').dataset.opt === "color";
  const color = isColor ? chipTxt(chip) : chipTxt(R.c.find((x) => x.classList.contains("is-active")));
  const size = isColor ? chipTxt(R.s.find((x) => x.classList.contains("is-active"))) : chipTxt(chip);
  const alt = liveAlternatives(p, color, size);
  const el = document.getElementById("skuWait");
  if (el) {
    el.textContent = `«${[color, isColor ? "" : size].filter(Boolean).join(" ")}» дууссан.` + (alt.length ? ` Бэлэн байгаа: ${alt.join(", ")}.` : "");
    el.hidden = false;
  }
}, true);
const PREORDER_NOTE =
  "Бараа Хятадаас ирмэгц бид залгаж баталгаажуулаад хүргэнэ. Төлбөрийг хүлээн авахдаа төлнө.";
/* Said right under the wait, where the wait is read (W8.4): the wait is the
   reason someone hesitates, and knowing they can still back out by phone, with
   nothing paid, is what lets them leave a number anyway. */
const PREORDER_CANCEL =
  "Хүлээх хугацаа таалагдахгүй бол дуудлагаар цуцалж болно — урьдчилгаа байхгүй.";
const leadTimeOf = (p) =>
  isPreorder(p) ? NEXT_STEP_WHEN : shipHold(p) ? `${shipHold(p).day} 12 цагаас хойш` /* NYB1 */ : String((p && p.leadTime) || "").trim() || DEFAULT_LEAD_TIME;
const leadNoteOf = (p) =>
  isPreorder(p) ? NEXT_STEP_NOTE : String((p && p.leadNote) || "").trim() || DEFAULT_LEAD_NOTE;

/* Delivery prices were written out in the markup of the product badge and
   again in the delivery policy, so a change in the sheet left two pages
   quoting the old figure — and the badge never mentioned the express option
   at all. Both now read the sheet, and only the sheet. */
const deliveryOptions = () => (DB.shop.delivery || []).filter((d) => d && d.name);
const deliverySummary = () => {
  const prices = deliveryOptions().map((d) => Number(d.price) || 0);
  if (!prices.length) return "Захиалга өгөхөд харагдана";
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  return lo === hi ? money(lo) : `${money(lo)}–${money(hi)}`;
};

/* Who pays the courier, per product (`delivery_paid_by` from the database).
   "customer" — the only case today, and the default when the database says
   nothing: the fee comes on top of the price, and the visitor is told so beside
   the price, on the form and on the confirmation — before they order, not at
   the door. "included": the price already covers the cheapest delivery, and a
   dearer option costs only the difference. */
const deliveryIncluded = (p) => !!p && p.deliveryPaidBy === "included";
const deliveryLine = (p) =>
  deliveryIncluded(p)
    ? "Хүргэлт үнэгүй · Монгол даяар"
    : `+ Хүргэлтийн төлбөр ${deliverySummary()} · хүргэлтээр төлнө`;

/* Every page of the shop reported itself as plain "Starshopping". Six tabs
   open and none of them says which product; a link pasted into a chat that
   the crawler cards do not cover carries the same blank name; the back button
   offers an undifferentiated list. The card pages under /p/ hold the markup a
   crawler reads — this is what a person sees. */
const SITE_NAME = "Starshopping";
const SITE_ORIGIN = "https://starshopping.mn";
/* Only a latin slug gets a card page built for it (see tools/build-og.py), so
   only those have a real address to point at; the rest name the shop. */
const CARD_SLUG = /^[A-Za-z0-9-]+$/;

function setHead(title, path) {
  document.title = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} — гэр ахуйн бараа`;
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = SITE_ORIGIN + (path || "/");
}

const isSoldOut = (slug) => availableOf(slug) === 0;

/* Sold out is stated plainly; a low count is only worth showing when it is
   genuinely low, otherwise it reads as a sales tactic rather than a fact. */
function stockBadge(slug) {
  const item = productBy(slug);
  if (isTest(item)) return "";
  if (isPreorder(item)) return ""; /* LAW1 (эзэн 12/20, Win 12/21): тест/урьдчилсан барааны нөөцийн байдлыг захиалгаас ӨМНӨ хэлэхгүй */
  const left = availableOf(slug);
  if (left === null) return "";
  if (left === 0) return `<span class="tag tag--out">Дууссан</span>`;
  if (left <= 10) return `<span class="tag tag--soft">Үлдсэн ${left}ш</span>`; /* WF: ≤10 (эзэн 12/10) */
  const hold = shipHold(item); // NYB1
  return `<span class="tag tag--soft">${hold ? esc(hold.day) + " хүргэнэ" : "24 цагт хүргэнэ"}</span>`;
}

/* Assets shipped with the site that also exist as WebP. The sheet stores the
   .png path, so swapping here keeps those cells untouched while cutting the
   download by ~90%. Only files that genuinely have a .webp are listed — a
   blind rewrite would break any image that does not. */
const WEBP_ASSETS = {
  "assets/product-clock.png": "assets/product-clock.webp",
  "assets/product-turntable.png": "assets/product-turntable.webp",
  "assets/cat-huuhdiin-heregsel.png": "assets/cat-huuhdiin-heregsel.webp",
  "assets/cat-huwtsas.png": "assets/cat-huwtsas.webp",
  "assets/cat-avto.png": "assets/cat-avto.webp",
  "assets/cat-hogjim.png": "assets/cat-hogjim.webp",
  "assets/cat-togloom.png": "assets/cat-togloom.webp",
  "assets/cat-gerel.png": "assets/cat-gerel.webp",
};

/* A category's picture is its product cut out of its backdrop, so it can sit
   on the shop's own ground with a shadow of its own. The owner pastes a plain
   photo into the sheet; the cutout made from it ships with the site and is
   named here by the category's slug, so the sheet cell can stay as it is.
   A category not listed falls back to whatever the sheet gives. */
const CATEGORY_ART = {
  huwtsas: "assets/cat-huwtsas.png",
  avto: "assets/cat-avto.png",
  hogjim: "assets/cat-hogjim.png",
  togloom: "assets/cat-togloom.png",
  gerel: "assets/cat-gerel.png",
};

/* Sheets get pasted full of Google Drive share links rather than direct
   image URLs, so normalise those into something an <img> can actually load. */
/* `size` is the width asked of Drive. A shelf thumbnail is drawn about 150
   points wide and was being handed the same half-megabyte file as the full
   product photo — measured at 505KB against 207KB for the small one. */
function imageUrl(raw, size = 1200) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (WEBP_ASSETS[s]) return WEBP_ASSETS[s];
  const drive = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]+)/);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w${size}`;
  return s;
}

/* Every product photo used to be fetched from Drive as a PNG: 505KB for one
   picture, and a product page draws several. `tools/build-og.py` now re-encodes
   each of them to WebP on our own domain — measured at 30-45KB, a tenth of the
   weight, from the host already serving the page rather than a third party the
   shop does not control.

   The mirror is rebuilt every twenty minutes, so a photo added to the sheet
   minutes ago may not have one yet. Rather than making the shop wait to find
   out, the picture is asked for by its mirrored name and carries the Drive
   address as `data-fallback`; if the mirror is not there yet the listener below
   quietly puts the original in its place. Nobody sees a broken image and no
   product has to wait for the builder to catch up. */
const PHOTO_MIRROR = "img/";
const DRIVE_FILE = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]+)/;

function photoSrc(raw, size = 1200) {
  const s = String(raw || "").trim();
  const drive = s.match(DRIVE_FILE);
  if (!drive) return { src: imageUrl(raw, size), fallback: "" };
  const width = size <= 400 ? 400 : 1200;
  return {
    src: `${PHOTO_MIRROR}${drive[1]}-${width}.webp`,
    fallback: `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w${width}`,
  };
}

/* One listener for the whole document, and in the capture phase because an
   image's `error` does not bubble. Registered once so no redraw can stack it. */
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    const spare = img.dataset.fallback;
    if (!spare) return;
    delete img.dataset.fallback; // one attempt only, never a loop
    img.src = spare;
  },
  true
);

/* A cell can arrive as a real array (json) or as "Улаан, Хөх" (sheet). */
function listOf(v) {
  if (Array.isArray(v)) return v.filter((x) => String(x).trim() !== "");
  return String(v || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const money = (n) => Number(n).toLocaleString("en-US") + "₮";
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* Discount column holds a percentage. Empty means the product simply has no
   sale — nothing renders, rather than a 0% badge.
   `base` lets a size override the product price: a 500ml bottle is not the
   same product as a 350ml one, so sizePrices in the sheet can set a price per
   size and the discount still applies on top of whichever one is picked. */
function priceOf(p, base) {
  const list = Number(base !== undefined && base !== null && base !== "" ? base : p.price);
  /* A Supabase product carries the sale price itself and, when it is on offer,
     the price it was — no percentage to round, the two figures are the truth. */
  const cmp = Number(p.compareAt);
  if (p.compareAt && cmp > list) {
    return { on: true, pct: Math.round((1 - list / cmp) * 100), was: cmp, now: list };
  }
  const d = Number(p.discount);
  const on = p.discount !== null && p.discount !== "" && !Number.isNaN(d) && d > 0;
  return {
    on,
    pct: d,
    was: list,
    now: on ? Math.round((list * (1 - d / 100)) / 100) * 100 : list,
  };
}

/* MD (2026-11-28): хугацаатай хямдрал — products.sale_until + compare_at_mnt.
   Цаг дуусмагц самбар өөрөө алга болно (үнийг DB буцаана). */
const MN_DAYS = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
function saleBarHtml(p) {
  const end = p && p.saleUntil ? new Date(p.saleUntil) : null;
  if (!end || !(end > new Date()) || !(Number(p.compareAt) > Number(p.price))) return "";
  const was = Number(p.compareAt), now = Number(p.price);
  const pct = Math.round((1 - now / was) * 100);
  const ub = new Date(end.getTime() + 8 * 3600e3); // УБ цаг
  const pad = (n) => String(n).padStart(2, "0");
  const endTxt = `${pad(ub.getUTCMonth() + 1)}/${pad(ub.getUTCDate())} (${MN_DAYS[ub.getUTCDay()]}) ${pad(ub.getUTCHours())}:${pad(ub.getUTCMinutes())} хүртэл`;
  const cell = (k, l) => `<span class="salebar__cell"><b data-k="${k}">00</b><i>${l}</i></span>`;
  return `<div class="salebar salebar--slim" data-until="${esc(end.toISOString())}" role="timer" aria-label="Хямдрал ${esc(endTxt)}">
      <span class="salebar__pct">−${pct}%</span>
      <span class="salebar__mid"><s>${money(was)}</s> → <b>${money(now)}</b></span>
      <span class="salebar__clk"><b data-k="d">00</b>ө <b data-k="h">00</b>:<b data-k="m">00</b>:<b data-k="s">00</b></span>
    </div>`;   // ME (11/29): 1 мөр — машин сонгогч дээш
}
/* NYB1 (2026-12-30, эзэн 12:08): хүргэлт ажиллахгүй өдрийн зурвас — хямдралын зурвастай ижил загвар, ижил байрлал.
   Өгөгдөл: web_products.ship_note (DB: nx_off_days). Ердийн өдөр null тул зурвас гарахгүй, бусад бичвэр ч хэвээр.
   iso = дараагийн хүргэлтийн өдөр; тэр өдөр болмогц хөтчид хадгалсан хуучин хуулбараас ч өөрөө алга болно. */
function shipHold(p) {
  const n = p && !isPreorder(p) ? p.shipNote : null;
  if (!n || !n.day || !/^\d{4}-\d{2}-\d{2}$/.test(String(n.iso || ""))) return null;
  return Date.now() < Date.parse(`${n.iso}T00:00:00+08:00`) ? n : null;
}
function shipBarHtml(p) {
  const n = shipHold(p);
  if (!n) return "";
  return `<div class="salebar salebar--slim salebar--ship" role="note">
      <span class="salebar__pct">🚚 ${esc(n.title || "Амралтын өдөр")}</span>
      <span class="salebar__mid">Захиалга <b>${esc(n.day)}</b> хүргэлтэд гарна</span>
    </div>`;
}
function startSaleBar(root) {
  const bar = root && root.querySelector(".salebar[data-until]"); // NYB1: хүргэлтийн зурвас цаггүй
  if (!bar) return;
  const end = new Date(bar.dataset.until).getTime();
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    if (!bar.isConnected) return clearInterval(t);
    const left = Math.max(0, end - Date.now());
    if (!left) { clearInterval(t); bar.remove(); return; }
    const s = Math.floor(left / 1000);
    const v = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    for (const k in v) { const el = bar.querySelector(`[data-k="${k}"]`); if (el) el.textContent = pad(v[k]); }
  };
  const t = setInterval(tick, 1000);
  tick();
}

/* Block AV: the database's SKU for a colour + size pick. Matching is by the
   visible label, case-insensitive; a product without variants gives "". The
   intake resolves a missing id itself (one-SKU products) or flags the order. */
function skuFor(p, color, size) {
  const list = p && Array.isArray(p.variants) ? p.variants : [];
  if (!list.length) return "";
  const eq = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  const hit = list.find((v) => (!v.color || eq(v.color, color)) && (!v.size || eq(v.size, size)));
  return hit ? hit.sku_id : "";
}

/* Cheapest variant, so a list row shows "from" pricing that matches reality. */
function lowestPrice(p) {
  const sp = listOf(p.sizePrices).map(Number).filter((n) => n > 0);
  /* D72: загвар бүр өөр үнэтэй (DB skus.price_mnt → variants[].price) */
  const vp = (Array.isArray(p.variants) ? p.variants : []).filter((v) => v && v.in_stock !== false).map((v) => Number(v.price)).filter((n) => n > 0);
  if (vp.length && !sp.length) return Math.min(Number(p.price), ...vp);
  return sp.length ? Math.min(...sp) : Number(p.price);
}

const productsIn = (slug) => DB.products.filter((p) => p.active !== false && p.category === slug);

/* Addresses that have already gone out under a reel or through the reply
   automation cannot be recalled, so a slug tidied up in the sheet strands every
   customer holding the old one. `Huwtsas hadgalah shiid` became
   `Huwtsas-hadgalah-sags` and every link sent before that stopped resolving.

   Two rescues, in order of confidence. Loosening the comparison catches the
   ordinary kind of tidying — case, spaces for hyphens, a stray underscore —
   which is most renames. The list below catches the rest: a word that actually
   changed, where nothing can infer the connection. Add a line when a slug is
   renamed after its address has been shared. */
const ALIASES = {
  "huwtsas-hadgalah-shiid": "Huwtsas-hadgalah-sags",
  "huuhdiin-oroo": "Huuhdiin-hashiwch", // the creatives carry this name; the product does not
};

const loosen = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const categoryBy = (slug) => {
  const exact = DB.categories.find((c) => c.slug === slug);
  if (exact) return exact;
  const want = loosen(slug);
  return DB.categories.find((c) => loosen(c.slug) === want);
};

const productBy = (slug) => {
  const exact = DB.products.find((p) => p.slug === slug);
  if (exact) return exact;
  const want = loosen(slug);
  const loose = DB.products.find((p) => loosen(p.slug) === want);
  if (loose) return loose;
  const alias = ALIASES[want];
  return alias ? DB.products.find((p) => p.slug === alias) : undefined;
};
const reviewsFor = (slug) => DB.reviews.filter((r) => !r.product || r.product === slug);
const bundlesFor = (slug) =>
  DB.bundles.filter((b) => b.product === slug && b.qty > 1 && b.price > 0).sort((a, b) => a.qty - b.qty);

/* ========================================================================
   IMAGE FRAMES
   ===================================================================== */
let frameTimers = [];

/* Every photo of a product used to come down at once: five half-megabyte
   files from Drive, in parallel, ahead of everything else the page still
   needed. `loading="lazy"` did nothing about it — the slides sit side by side
   inside the frame, near enough to the viewport that the browser fetches the
   lot. Measured on a wired line that was 2.5MB and several seconds; on a
   phone it is the whole wait. So only the picture on screen and the one after
   it carry a `src`, and the rest wait in `data-src` until they are reached. */
function hydrateFrame(track, idx) {
  const imgs = track.children; // slides in order — a video first when there is one, then the photos
  [idx, idx + 1, idx - 1].forEach((n) => {
    const img = imgs[n];
    if (img && img.dataset.src) {
      img.src = img.dataset.src;
      delete img.dataset.src;
    }
  });
}

function buildFrame(images, className = "frame", size = 1200, alt = "", video = null) {
  const urls = images.map((u) => photoSrc(u, size)).filter((u) => u.src);
  const el = document.createElement("div");
  el.className = className;
  const track = document.createElement("div");
  track.className = "frame__track";
  if (video && video.src) {
    /* Muted and inline so phones start it on their own; the poster is the
       first frame, so nothing flashes while it loads. People who asked their
       system for less motion get the poster and a play control instead. */
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = document.createElement("video");
    v.src = video.src;
    if (video.poster) v.poster = video.poster;
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("muted", "");
    v.preload = still ? "none" : "auto";
    if (still) v.controls = true;
    else v.autoplay = true;
    v.setAttribute("aria-label", alt ? alt + " — видео" : "видео");
    track.appendChild(v);
    el.dataset.video = "1";
  }
  (urls.length ? urls : [{ src: "", fallback: "" }]).forEach((u, i) => {
    const img = document.createElement("img");
    if (u.fallback) img.dataset.fallback = u.fallback;
    if (i === 0) {
      img.src = u.src;
      img.setAttribute("fetchpriority", "high");
    } else {
      img.dataset.src = u.src;
    }
    /* A product photo is the content, not decoration: with an empty alt a
       reader hears nothing where the goods should be, and the picture carries
       no name into image search. The logos stay empty on purpose — the shop's
       name is written beside them. */
    img.alt = alt ? (i === 0 ? alt : `${alt} — зураг ${i + 1}`) : "";
    img.loading = i === 0 ? "eager" : "lazy";
    img.decoding = "async";
    track.appendChild(img);
  });
  el.appendChild(track);
  el.dataset.count = String((urls.length || 1) + (el.dataset.video === "1" ? 1 : 0));
  el.dataset.index = "0";
  return el;
}

/* One way to move a frame, whether the clock moved it, an arrow did, or a
   colour was picked — so the position, the dots and the loading all stay in
   step no matter who asked. */
function showFrame(frame, idx) {
  const track = frame.querySelector(".frame__track");
  if (!track) return;
  const count = Number(frame.dataset.count || 1);
  const n = ((idx % count) + count) % count;
  hydrateFrame(track, n);
  track.style.transform = `translateX(-${n * 100}%)`;
  frame.dataset.index = String(n);
  const vid = frame.dataset.video === "1" ? track.querySelector("video") : null;
  if (vid) {
    if (n === 0) vid.play().catch(() => {});
    else vid.pause();
  }
  frame.dispatchEvent(new CustomEvent("frame:index", { detail: n }));
}

function startFrames(root) {
  stopFrames();
  root.querySelectorAll(".frame, .pdp__gallery").forEach((frame, i) => {
    if (frame.dataset.manual === "1") return; // handed over to the visitor
    if (frame.dataset.video === "1") return; // a video leads: it plays, the visitor swipes
    if (Number(frame.dataset.count || 1) < 2) return;
    frameTimers.push(
      setInterval(() => {
        showFrame(frame, Number(frame.dataset.index || 0) + 1);
      }, 2600 + (i % 4) * 320)
    );
  });
}

function stopFrames() {
  frameTimers.forEach(clearInterval);
  frameTimers = [];
}

/* ========================================================================
   HOME · NH (2026-12-16, эзэн баталсан): ковер → шүүлттэй бараа → хоёр зураг → хэрэглээ
   ===================================================================== */
const COVER = window.ssCover || { name: "day", visit: 1 };
const RETURNING = COVER.visit > 1;

/* Барааны зураг. `cut` цагаан дэвсгэртэй, `scene` ковертой нэг ертөнцөд буулгасан, `use` бодит хэрэглээ.
   Анх орсон хүнд `cut`, дахин орсон хүнд `scene` түрүүлнэ. Энд байхгүй бараа каталогийн зургаараа гарна,
   тэгэхээр шинэ бараа нэмэхэд энд юу ч бичихгүй байж болно. `z` = цагаан зайг нь нөхөх томруулалт. */
const ART = {
  "Halaaguurtai-hantaaz": { cut: "img/hantaaz-cut-1200.webp", z: 1.42, scene: "assets/home/hantaaz.webp", use: ["img/hantaaz-4-1200.webp"] },
  "mashiny-haalganii-gerel": { cut: "assets/home/cut-door.jpg", use: ["assets/home/use-car.jpg"] },
  "rs5-togloomyn-konsol": { cut: "assets/home/cut-rs5.jpg", z: 1.06, scene: "assets/home/rs5.webp", use: ["img/rs5-4-1200.webp"] },
  "rgb-bulangiin-gerel": { cut: "img/rgb-lamp.webp", scene: "assets/home/rgb.webp", use: ["img/rgb-gerel-3-1200.webp", "img/rgb-gerel-2-1200.webp", "img/rgb-gerel-4-1200.webp"] },
};

/* Барааны хуудасны зургийн эгнээ. Дэлгүүр дотроос орсон хүнд ковертой нэг ертөнцийн зураг түрүүлж,
   уур амьсгал нь тасрахгүй. Зараас шууд орсон хүнд зар дээр харсан зураг нь эхэндээ хэвээр (p/ карт
   яг тэр зургийг урьдчилж татсан байдаг), үзэмжийн зураг хоёрдугаарт орно. */
let cameFromShop = false;
const galleryOf = (p) => {
  const scene = ART[p.slug] && ART[p.slug].scene;
  if (!scene) return p.images;
  return cameFromShop || !p.images.length ? [scene, ...p.images] : [p.images[0], scene, ...p.images.slice(1)];
};

/* «ХӨГЖИМ» → «Хөгжим»: ангиллын нэр хүснэгтэд том, жижиг холилдсон байдаг. */
const niceName = (n) => {
  const t = String(n || "").trim();
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
};

/* Өмнөх орохдоо хараагүй барааг «Шинэ» гэж тэмдэглэнэ. Утсанд зөвхөн барааны нэр (slug) хадгална. */
const seenBefore = (() => {
  try { return JSON.parse(localStorage.getItem("ss_goods")) || []; } catch (e) { return []; }
})();
const isNew = (p) => RETURNING && seenBefore.length > 0 && !seenBefore.includes(p.slug);
const rememberGoods = () => {
  if (!liveLoaded) return;
  try { localStorage.setItem("ss_goods", JSON.stringify([...new Set([...seenBefore, ...liveGoods().map((p) => p.slug)])].slice(-200))); } catch (e) { /* private window */ }
};
const liveGoods = () => DB.products.filter((p) => p.active !== false);

/* Картууд дэлгэцэнд орж ирэхдээ зөөлөн гарна. Хуудас зурагдахгүй байгаа үед (арын таб) шууд харагдана. */
const riser = "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches
  ? new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.remove("is-off"); riser.unobserve(e.target); }
    }), { rootMargin: "0px 0px -6% 0px" })
  : null;

/* Нэг барааны карт. Нүүр, ангиллын хуудас хоёул үүнийг л хэрэглэнэ. */
function goodsCard(p, i, rise) {
  const art = ART[p.slug] || {};
  const href = `#/p/${encodeURIComponent(p.slug)}`;
  const [name, ...rest] = String(p.name || "").split(" · ");
  const cat = categoryBy(p.category);
  const sizePrices = listOf(p.sizePrices).map(Number).filter((n) => n > 0);
  const pr = priceOf(p, lowestPrice(p));
  const photo = (src) => ({ src, kind: "photo" });
  const cut = art.cut ? [{ src: art.cut, kind: "cut" }] : [];
  const scene = art.scene ? [photo(art.scene)] : [];
  const pics = cut.length || scene.length
    ? [...(RETURNING ? [...scene, ...cut] : [...cut, ...scene]), ...(art.use || []).slice(0, 1).map(photo)]
    : p.images.slice(0, 3).map(photo);
  const el = document.createElement("article");
  const out = isSoldOut(p.slug);
  el.className = "good" + (out ? " is-soldout" : "");
  el.style.setProperty("--i", String(i % 4));
  if (art.z) el.style.setProperty("--z", String(art.z));
  el.innerHTML = `
    <a class="good__pics" href="${href}" tabindex="-1" aria-hidden="true"><span class="good__track">${pics.map((x, j) => {
      const f = photoSrc(x.src, 1200);
      return `<span class="good__${x.kind}"><img src="${esc(f.src)}" data-fallback="${esc(f.fallback)}" alt="" decoding="async" ${j ? 'loading="lazy"' : ""}></span>`;
    }).join("")}</span></a>
    <div class="good__seg" aria-hidden="true">${pics.length > 1 ? pics.map((_, j) => `<i class="${j ? "" : "is-on"}"></i>`).join("") : ""}</div>
    <p class="good__cat">${esc(cat ? niceName(cat.name) : "")}${isNew(p) ? ' <b class="good__new">Шинэ</b>' : ""}</p>
    <h3 class="good__name"><a href="${href}">${esc(name)}</a></h3>
    <p class="good__sub">${esc(rest.join(" · "))}</p>
    <div class="good__tags">${stockBadge(p.slug)}${pr.on ? `<span class="tag">-${pr.pct}%</span>` : ""}</div>
    <div class="good__row"><span class="good__price">${money(pr.now)}${sizePrices.length > 1 || lowestPrice(p) < Number(p.price) ? "-с" : ""}${pr.on ? `<s>${money(pr.was)}</s>` : ""}</span>
      <a class="good__go" href="${href}" aria-label="${esc(name)}, ${out ? "үзэх" : "захиалах"}">${out ? "Үзэх" : "Захиалах"}</a></div>`;
  const track = el.querySelector(".good__track");
  const seg = el.querySelectorAll(".good__seg i");
  track.addEventListener("scroll", () => {
    const n = Math.round(track.scrollLeft / (track.clientWidth || 1));
    seg.forEach((x, k) => x.classList.toggle("is-on", k === n));
  }, { passive: true });
  if (rise && riser && !document.hidden) {
    el.classList.add("is-off");
    riser.observe(el);
    setTimeout(() => el.classList.remove("is-off"), 2500); // ажиглагч дуугарахгүй байсан ч бараа нуугдмал үлдэхгүй
  }
  return el;
}

const goodsEl = document.getElementById("goods");
const shopCats = document.getElementById("shopCats");
let homeCat = "all"; // сонгосон ангилал, буцаж ирэхэд хэвээр
let homeStale = true; // каталог шинэчлэгдсэн ч нүүр хараахан зурагдаагүй

/* Ангилал нь бараатай байж л гарна (LX): бараа нэмэгдмэгц өөрөө гарч ирнэ. */
const stockedCats = () =>
  DB.categories.filter((c) => c.active !== false && productsIn(c.slug).length).sort((a, b) => (a.order || 0) - (b.order || 0));

function drawGoods(rise) {
  const cats = stockedCats();
  if (homeCat !== "all" && !cats.some((c) => c.slug === homeCat)) homeCat = "all";
  const all = liveGoods();
  const list = homeCat === "all" ? all : productsIn(homeCat);
  const cat = cats.find((c) => c.slug === homeCat);
  document.getElementById("shopTitle").textContent = cat ? niceName(cat.name) : "Бүх бараа";
  document.getElementById("shopCount").textContent = list.length ? `${list.length} бараа` : liveLoaded ? "Одоогоор бараа алга" : "Ачаалж байна…";
  shopCats.innerHTML = all.length
    ? [["all", "Бүгд", all.length], ...cats.map((c) => [c.slug, niceName(c.name), productsIn(c.slug).length])]
        .map(([slug, name, n]) => `<button type="button" data-cat="${esc(slug)}" aria-pressed="${slug === homeCat}">${esc(name)}<sup>${n}</sup></button>`).join("")
    : "";
  goodsEl.replaceChildren(...list.map((p, i) => goodsCard(p, i, rise)));
}

/* Хоёр том зураг. Анх орсон хүнд гэрэл, консол; дахин орсон хүнд хантааз, гэрэл. */
function drawBand() {
  const order = ["rgb-bulangiin-gerel", "rs5-togloomyn-konsol", "Halaaguurtai-hantaaz", "mashiny-haalganii-gerel"];
  const live = order.filter((slug) => { const p = productBy(slug); return p && p.active !== false; });
  const big = live.filter((slug) => ART[slug].scene); // хаалганы гэрэл үзэмжийн зураггүй (эзэн, 12-16)
  const pair = RETURNING && big.length > 2 ? [big[2], big[0]] : big.slice(0, 2);
  const band = document.getElementById("band");
  band.hidden = pair.length < 2;
  band.innerHTML = band.hidden ? "" : pair.map((slug) => {
    const p = productBy(slug), cat = categoryBy(p.category);
    return `<a href="#/p/${encodeURIComponent(slug)}"><img src="${ART[slug].scene}" alt="" loading="lazy" decoding="async">
      <span class="band__t">${esc(cat ? niceName(cat.name) : "")}<small>${esc(String(p.name).split(" · ")[0])}</small></span></a>`;
  }).join("");
  // бараа бүрийн эхний зураг ээлжилж, дараа нь үлдсэн нь
  const shots = [0, 1, 2].flatMap((n) => live.filter((slug) => ART[slug].use[n]).map((slug) => [slug, ART[slug].use[n]]));
  const use = document.getElementById("use");
  use.hidden = shots.length < 2;
  document.getElementById("useStrip").innerHTML = shots.map(([slug, src]) =>
    `<a href="#/p/${encodeURIComponent(slug)}"><img src="${src}" alt="${esc(String(productBy(slug).name).split(" · ")[0])}" loading="lazy" decoding="async"></a>`).join("");
}

/* Каталог ирэх бүрд дуудагдана. Нүүр нуугдсан үед зурахгүй: нуугдмал <img> ч гэсэн татагддаг тул
   барааны холбоосоор орсон хүн нүүрний зургийг хэзээ ч татахгүй. */
function renderCategories() {
  /* GitHub файл бүрийг тус тусад нь 10 минут санадаг: хуучин хуудас шинэ скрипттэй таарвал алдаа гаргахгүй. */
  if (!goodsEl) return;
  document.getElementById("menuCats").innerHTML = stockedCats()
    .map((c) => `<a class="menu__s" href="#/" data-cat="${esc(c.slug)}">${esc(niceName(c.name))}</a>`).join("");
  homeStale = true;
  if (!views.home.hidden) wakeHome();
}
function wakeHome() {
  if (!goodsEl || !homeStale) return;
  homeStale = false;
  if (window.ssHero) ssHero();
  drawGoods(!goodsEl.children.length);
  drawBand();
  rememberGoods();
}

/* ---- толгой: шөнийн ковер дээр цагаан, бусад үед хар ---- */
const barEl = document.getElementById("bar");
const heroEl = document.getElementById("hero");
const toneBar = () => {
  if (!barEl || !heroEl) return;
  barEl.classList.toggle("is-light", !views.home.hidden && COVER.name === "night" && heroEl.getBoundingClientRect().bottom > 120);
};
addEventListener("scroll", toneBar, { passive: true });
addEventListener("resize", toneBar);

/* ---- 3D үг: нүүрэнд, хуудас ачаалж дууссаны дараа. Барааны хуудсанд зураг хэвээр (захиалгад саад болохгүй). ---- */
let wordOn = false;
const wakeWord = () => {
  if (wordOn || views.home.hidden || !window.ssWord || document.readyState !== "complete") return;
  wordOn = true;
  const run = () => document.querySelectorAll(".bar .w3, .foot .w3").forEach((el) => ssWord(el));
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 300);
};
addEventListener("load", () => setTimeout(wakeWord, 0));

/* ---- цэс, хайлт ---- */
const menuEl = document.getElementById("menu");
const menuBtn = document.getElementById("menuBtn");
let menuBack = null;
function openMenu(open, find) {
  if (!menuEl || menuEl.inert === !open) return;
  menuEl.inert = !open;
  document.body.classList.toggle("menu-on", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  if (open) {
    menuBack = document.activeElement;
    toggleHelp(false);
    document.getElementById(find ? "findIn" : "menuX").focus({ preventScroll: true });
  } else {
    const inp = document.getElementById("findIn");
    inp.value = "";
    findGoods("");
    if (menuBack) menuBack.focus({ preventScroll: true });
    menuBack = null;
  }
}
function findGoods(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = !words.length ? [] : liveGoods().filter((p) => {
    const c = categoryBy(p.category);
    const hay = `${p.name} ${c ? c.name : ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  document.getElementById("menuNav").hidden = words.length > 0;
  document.getElementById("findOut").innerHTML = !words.length ? "" : hits.length
    ? hits.map((p) => `<a class="menu__hit" href="#/p/${encodeURIComponent(p.slug)}"><span>${esc(p.name)}</span><b>${money(priceOf(p, lowestPrice(p)).now)}</b></a>`).join("")
    : '<p class="menu__none">Ийм бараа алга. 9550-5717 дугаараас асуугаарай.</p>';
}
if (menuEl) {
  menuBtn.addEventListener("click", () => openMenu(true));
  document.getElementById("findBtn").addEventListener("click", () => openMenu(true, true));
  document.getElementById("menuX").addEventListener("click", () => openMenu(false));
  document.getElementById("shade").addEventListener("click", () => openMenu(false));
  document.getElementById("findIn").addEventListener("input", (e) => findGoods(e.target.value));
  menuEl.addEventListener("click", (e) => { if (e.target.closest("a")) openMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") openMenu(false); });
}

/* Бараа руу гүйлгэх: толгойн өндрийг хасна. */
const shopTop = () => {
  const el = document.getElementById("shop");
  return el ? el.getBoundingClientRect().top + window.scrollY - 70 : 0;
};
/* `data-cat`-тай зүйл бүр (ковер, шүүлтийн товч, цэс) нүүрний барааг тухайн ангиллаар шүүнэ. */
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-cat]");
  if (!a || !goodsEl) {
    if (e.target.closest("#barMark")) {
      homeAtGoods = false;
      if (!views.home.hidden) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    }
    return;
  }
  homeCat = a.dataset.cat;
  if (views.home.hidden) { homeAtGoods = true; homeStale = true; return; } // холбоос өөрөө нүүр рүү аваачна
  e.preventDefault();
  drawGoods(true);
  if (a.closest("#shopCats")) {
    const b = shopCats.querySelector('[aria-pressed="true"]');
    if (b) { b.focus({ preventScroll: true }); shopCats.scrollTo({ left: b.offsetLeft - shopCats.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" }); }
    if (window.scrollY > shopTop()) jumpTo(shopTop());
  } else window.scrollTo({ top: shopTop(), behavior: "smooth" });
});

/* The delivery helpline lives behind a button rather than sitting on every
   page, so the numbers stay findable without shouting from every screen. */
const helpBtn = document.getElementById("helpBtn");
const helpPop = document.getElementById("helpPop");

const toggleHelp = (open) => {
  helpPop.hidden = !open;
  helpBtn.setAttribute("aria-expanded", String(open));
};

helpBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleHelp(helpPop.hidden);
});
document.addEventListener("click", (e) => {
  if (!helpPop.hidden && !helpPop.contains(e.target)) toggleHelp(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleHelp(false);
});

/* ========================================================================
   CATEGORY VIEW
   ===================================================================== */
function renderCategory(slug) {
  const cat = categoryBy(slug);
  const items = productsIn(slug);
  document.getElementById("catTitle").textContent = cat ? niceName(cat.name) : "Категори";
  setHead(cat ? cat.name : "Категори", "/");
  document.getElementById("catMeta").textContent = `${items.length} бараа`;

  const plist = document.getElementById("plist");
  plist.innerHTML = "";
  items.forEach((p, i) => plist.appendChild(goodsCard(p, i, false)));

  /* An empty shelf reads as "there is nothing here" and sends the visitor
     away, but before the catalogue lands it only means the shop has not been
     told yet. Say which one it is. */
  if (!items.length) {
    plist.innerHTML = liveLoaded
      ? '<p class="plist__note">Энэ ангилалд одоогоор бараа алга.</p>'
      : '<p class="plist__note">Ачаалж байна…</p>';
    // "0 бараа" over a shelf that is still loading says the opposite thing
    if (!liveLoaded) document.getElementById("catMeta").textContent = "";
  }

  if (window.fbq) fbq("trackCustom", "ViewCategory", { category: cat ? cat.name : slug });
}

/* ========================================================================
   PRODUCT VIEW
   ===================================================================== */
/* Set the moment the visitor picks anything on a product page. Until then the
   page is only what the shop guessed from its offline copy and is safe to draw
   again; afterwards it holds their choices and must be left alone. */
let pdpTouched = false;

/* The current product gallery's stepper, so the keyboard can reach it without
   a listener being added per render and never taken away. */
let pdpNav = null;

/* Someone who tapped a product link and landed on the hero with no explanation
   has no idea what happened and no way onward — they leave. This says what went
   wrong and puts the catalogue in front of them instead. */
function renderMissing() {
  // LX: хоосон ангилал руу бүү илгээ; өмнө зурагдсан барааны «ЗАХИАЛАХ» мөр энд үлдэх ёсгүй
  const cat = DB.categories.filter((c) => c.active !== false && productsIn(c.slug).length)[0];
  views.product.querySelectorAll(".stickybuy").forEach((n) => n.remove());
  document.getElementById("pdp").innerHTML = `
    <div class="missing">
      <h1 class="missing__title">Энэ бараа олдсонгүй</h1>
      <p class="missing__lead">
        Холбоос хуучирсан эсвэл бараа түр хугацаанд хаагдсан байж болно.
        Доорхоос бусад барааг үзнэ үү.
      </p>
      <div class="missing__acts">
        ${cat ? `<a class="missing__go" href="#/c/${esc(cat.slug)}">${esc(cat.name)} үзэх</a>` : ""}
        <a class="missing__alt" href="#/">Нүүр хуудас</a>
      </div>
      <p class="missing__help">Тодруулах бол: <a href="tel:95505717">9550-5717</a></p>
    </div>`;
}

/* Shown while the catalogue is still on its way. It replaces being thrown to
   the home page: someone who tapped a product link was put on the hero, made
   to sit through its animation, and only carried back four seconds later —
   measured on a wired line, and longer on a phone. They had every reason to
   think the link was broken and leave. Now they stay on the page they asked
   for and watch it fill in. */
/* The sheet holds a description as separate lines — a heading, then one
   selling point per line. Escaped into a single paragraph they ran together
   into an eight-sentence wall, which is the one thing nobody reads on a page
   they are deciding to spend money on. Each line gets its own block, a short
   opening line with no full stop is the heading it plainly is, and the part
   before an em dash is the point being made, so it is set in bold. */
/* A supplier's copy arrives pasted into one cell as a single run, its points
   separated by nothing but an emoji — four hundred characters with no break in
   them. The sheet's own newlines are the tidy way to write this and are used
   when they are there; failing that, a leading emoji is treated as the bullet
   the writer plainly meant it to be. Guarded so it can only ever fire on a
   genuinely long run that splits into substantial pieces: an emoji inside an
   ordinary sentence leaves the text exactly as it was. */
function emojiBullets(line) {
  if (line.length < 150) return null;
  const parts = line
    .split(/(?=[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}])/u)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;
  if (parts.some((s) => s.length < 25)) return null;
  return parts;
}

function descBlock(desc) {
  let lines = String(desc || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 1) lines = emojiBullets(lines[0]) || lines;
  if (!lines.length) return "";
  if (lines.length === 1) return `<p class="pdp__desc">${esc(lines[0])}</p>`;

  let head = "";
  if (lines[0].length <= 30 && !/[.!?…]$/.test(lines[0])) head = lines.shift();

  const items = lines
    .map((l) => {
      const dash = l.split(/\s+—\s+/);
      if (dash.length > 1) {
        return `<li><b>${esc(dash[0])}</b> — ${esc(dash.slice(1).join(" — "))}</li>`;
      }
      // "🛠️ Хадаас шаардлагагүй: тусгай наалтаар…" — the same shape, punctuated
      // the other way. Only a short opener counts, so a colon inside a sentence
      // does not turn half of it bold.
      const colon = l.match(/^(.{4,48}?):\s+(.+)$/);
      if (colon) return `<li><b>${esc(colon[1])}</b> — ${esc(colon[2])}</li>`;
      return `<li>${esc(l)}</li>`;
    })
    .join("");

  return `${head ? `<h2 class="pdp__desc-head">${esc(head)}</h2>` : ""}
      <ul class="pdp__desc-list">${items}</ul>`;
}

function renderPending() {
  document.getElementById("pdp").innerHTML = `
    <div class="pending">
      <div class="pending__frame"></div>
      <div class="pending__bar pending__bar--wide"></div>
      <div class="pending__bar"></div>
      <p class="pending__note">Бараа ачаалж байна…</p>
    </div>`;
}

/* ============================================================================
   МАШИНЫ ХААЛГАНЫ ГЭРЭЛ (тест #5, 2026-10-08) — машин шалгагч.
   Машин тохирох эсэхийг энд ХЭЗЭЭ Ч шийдэхгүй: жагсаалт `fitment_catalog()`,
   дүгнэлт `fitment_check()` — хоёул Supabase (Postgres fit_decide)-ээс. Сервер
   `message_mn` өгвөл үгээр нь харуулна. Утасны маягт нь машин баталгаажиж,
   «доод гэрэл асдаг» гэж хариулах хүртэл НЭЭГДЭХГҮЙ. Жагсаалт/шалгалт ачаалагдахгүй
   бол хаалттай хэвээр (fail-closed) — залгаж захиалах л үлдэнэ.

   HB (2026-11-13, эзэн «заа чи хий»): шалгагчийг харсан хүний 14% л хүрдэг, машин нь таарсан
   хүний 53% нь «гэрэл асдаг» checkbox дээр зогсдог байв (11/12: харсан 195 → хүрсэн 28 → таарсан 19
   → тэмдэглэсэн 9 → захиалга 4). Иймд:
     · хамгийн их шалгагддаг үеүүд НЭГ ТОВШИЛТЫН товч (CAR_QUICK) — марк → загвар → үе → он гэсэн
       4 алхмын оронд. Үеийн товч он жилээ өөрөө агуулдаг тул он асуухгүй; серверийн шалгалтад
       тэр үеийн эхний оныг өгнө (fit_decide он шаарддаг), захиалгад car_text-ээр «үеийг товшсон» гэж үлдээнэ.
     · бусад загвар «Өөр машин» дотор хуучин замаараа (жагсаалт серверээс хэвээр).
     · checkbox-ийн оронд «Тийм, асдаг» / «Мэдэхгүй» хоёр товч; «Мэдэхгүй» → хаана харахыг хэлээд чат руу.
     · `#/p/<slug>?car=<model_key>` — чатын «Захиалах» товчноос ирэхэд машин урьдчилан сонгогдоно.
   Дүгнэлт серверийнх хэвээр: товч нь зөвхөн fitment_catalog-д verdict=sell байгаа загварт гарна.
   ========================================================================== */
const DOORLIGHT_SLUG = "mashiny-haalganii-gerel";
const isDoorLight = (p) => !!p && String(p.slug || "").toLowerCase() === DOORLIGHT_SLUG;
/* WT2: хосоор зардаг бараа — захиалгын мөрөнд «ширхэг» биш «хос». */
const PAIR_SLUGS = ["shilbenii-massazher", "khulnii-massazher"]; /* KM1 */
const unitOf = (p) => (isDoorLight(p) || PAIR_SLUGS.includes(String((p && p.slug) || "").toLowerCase()) ? "хос" : "ширхэг");
const EXTRA_CATEGORIES = [
  { slug: "avto", name: "МАШИНЫ ХЭРЭГСЭЛ", image: "assets/cat-avto.png", order: 3, active: true },
  /* RG (2026-12-04, эзэн): «Гэрэл» ангилал — RGB булангийн гэрлээс эхэлнэ. Зураг = 1688-ын дугуй суурьтай
     бодит зургаас дэвсгэргүй болгож, гэрлийнх нь өнгөөр туяа нэмсэн (assets/cat-gerel.png). */
  { slug: "gerel", name: "ГЭРЭЛ", image: "assets/cat-gerel.png", order: 2, active: true },
];

/* ==========================================================================
   RG · «уур амьсгал» блок (2026-12-04, эзэн: «өнгөлөг бараа — уур амьсгалыг бүрдүүл, давуу талыг
   сонирхолтой оруул, захиалга ойлгомжтой»). Барааны хуудсанд захиалгын маягтын ДООР нэг харанхуй тайз:
   бодит гэрлийн зураг (дугуй суурь) + горим товчнууд (Солонго / Нэг өнгө / Хөгжим) → гэрлийн хоолой ба
   ханан дээрх туяа тухайн горимоор гэрэлтэнэ; доор нь монгол постеруудын гүйдэг цуврал, хайрцагт юу ирэх.
   Шинэ гэрлийн бараа нэмэхэд MOOD-д нэг мөр л нэмнэ. Захиалгын маягт, үнэ, хүргэлтийн логикт хүрэхгүй.
   ========================================================================== */
const MOOD = {
  "rgb-bulangiin-gerel": {
    lamp: "/img/rgb-lamp.webp",
    tube: { l: 37.3, r: 34.7, t: 1.4, b: 5.6 },
    title: "Өрөөгөө өөрөө будаарай",
    sub: "Доорх товчийг дараад үзээрэй",
    cue: "Товч дээр дар — гэрэл өнгөө солино",
    posters: [
      ["/img/rgb-poster-1", "Хөгжимд бүжиглэнэ"],
      ["/img/rgb-poster-2", "Тоглоомын ба зочны өрөөнд"],
      ["/img/rgb-poster-3", "Пульт ба апп"],
      ["/img/rgb-poster-4", "Нэг өнгө · гүйдэг гэрэл"],
      ["/img/rgb-poster-5", "Ухаалаг пульт"],
      ["/img/rgb-poster-6", "Утасны апп · 40+ эффект"],
      ["/img/rgb-poster-7", "RGB солонгон өнгө"],
    ],
    box: "Гэрлийн хоолой (угсардаг хэсгүүд) · гурван хөлтэй суурь · пульт · USB кабель",
  },
  /* RG2 (2026-12-04, эзэн «RS5-д ч ийм сонирхолтой хэсэг»): ТВ дээрх ретро цэс — консолын төрлөө сонгоход
     тухайн төрлийн тоглоомын тоо ба жинхэнэ нэрс гүйнэ. Нэрс = барааны тайлбар/постерт байгаа жагсаалт.
     Брэнд лого, дүр зураг ашиглахгүй (эзний дүрэм); консол+джойстик = манай rs5-6 бодит зургаас. */
  "rs5-togloomyn-konsol": {
    kind: "retro",
    set: "/img/rs5-set.webp",
    title: "Бүх үеийн тоглоом нэг дор",
    sub: "Доорх консол дээр дараад үзээрэй",
    cue: "Консол дээр дар — ТВ-ийн цэс солигдоно",
    total: 40000,
    systems: [
      ["Денди", "14,000+", ["Super Mario", "Contra", "Танк", "Tetris", "Double Dragon"]],
      ["Сега", "4,800+", ["Sonic", "Mortal Kombat", "Aladdin"]],
      ["Аркад", "2,000+", ["Street Fighter II", "Metal Slug 1–5", "King of Fighters 94–2003", "Final Fight", "Cadillacs & Dinosaurs"]],
      ["Super Nintendo", "8,000+", ["Donkey Kong", "Zelda", "Street Fighter II"]],
      ["N64 · 3D", "3D", ["Super Mario 64", "Mario Kart 64", "GoldenEye 007"]],
      ["PSP · 3D", "3D", ["God of War", "GTA Vice City Stories", "GTA Chinatown Wars"]],
      ["Game Boy", "6,600+", ["Pokemon", "Zelda", "Naruto"]],
    ],
    facts: ["🎮 2 утасгүй джойстик", "📺 HDMI · ТВ-д залгаад л", "💾 Хадгалаад үргэлжлүүлнэ"],
    box: "Консол · 2 утасгүй джойстик · USB хүлээн авагч · HDMI ба Type-C кабель · адаптер · 128GB карт · заавар",
  },
  /* CP (2026-12-10, эзэн «өмнөх 2 draft шиг бүтээлч»): машины дэлгэц — «Кабельтэй» ↔ «Утасгүй» товчоор
     ялгааг үзүүлнэ (кабель, утас халаасанд, дэлгэц өөрөө асна), доор нь «Таны машинд таарах уу?» нэг асуулт
     (Leshida-гийн нөхцөл: үйлдвэрийн утастай CarPlay/AA). Брэнд лого ашиглахгүй — дүрс нь энгийн SVG. */
  "utasgui-carplay-adapter": {
    kind: "cplay",
    adp: "/img/carplay-adp.webp",
    title: "Кабелиа мартаарай",
    sub: "Доорх товчийг дараад ялгааг үзээрэй",
    cue: "Товч дээр дар — кабельтэй ба утасгүйг харьцуул",
    posters: [
      ["/img/carplay-poster-1", "Кабелиа мартаарай"],
      ["/img/carplay-poster-2", "iPhone ба Android"],
      ["/img/carplay-poster-3", "Залгаад л болоо"],
      ["/img/carplay-poster-4", "Таны машинд таарах уу?"],
      ["/img/carplay-poster-5", "Жижигхэн · 14 грамм"],
      ["/img/carplay-poster-6", "Бүгд том дэлгэцэн дээр"],
    ],
    makes: ["Hyundai 2016+", "Kia 2016+", "Genesis", "Toyota 2018+ (глобал)", "Lexus 2019+", "Honda", "Nissan", "Mazda", "Subaru", "Ford", "Volkswagen", "Mercedes", "Chevrolet"],
    box: "Утасгүй CarPlay · Android Auto адаптер (USB) · заавар",
  },
  /* HT3 (эзэн 21:32 «ар талын background-ийг хотын төвд гадаа өвөл болго»): дэвсгэр = Higgsfield-ийн УБ-ын төвийн
     өвлийн шөнө (hantaaz-city-bg), бараа = бодит зургаас дэвсгэргүй болгосон (hantaaz-cut / hantaaz-heat).
     HT (2026-12-10, эзэн «сүүлийн бараанууд шиг бүтээлч хэсэг»): шөнийн цастай тайз дээр манай бодит
     хантаазны зураг (hantaaz-1); халаалтын шатлал сонгоход Higgsfield-ээр ЗӨВХӨН гэрэл нэмсэн хувилбар
     (hantaaz-heat: хүзүү + 2 талын халаас гэрэлтэнэ — эзэн 21:29 «2 талын кармаагаараа халдаг», бараа өөрчлөгдөөгүй) гэрэлтэж, цээжний товчны гэрэл тухайн өнгөөр асна (25° цэнхэр ·
     35° цагаан · 45° улаан — нийлүүлэгчийн заавар). «* дулааны дүрслэл» гэж тэмдэглэнэ. */
  /* WT2 (2026-12-18, эзэн 15:43 «Зөвшөөрлөө»): Win тест 16 — бодит барааны зураг (галтай) дээр өнгө солино
     (hue-rotate; бодит бараа 7 өнгөтэй — нийлүүлэгчийн зураг), хөгжмийн горимд хэмнэл. «* өнгөний дүрслэл». */
  "galyn-doltei-chiigshuulegch": {
    kind: "flame",
    img: "/img/galdol-stage.webp",
    alt: "Галын дөлтэй чийгшүүлэгч · бодит зураг",
    title: "Өрөөндөө|задгай зуух",
    sub: "Доорх товчийг дараад үзээрэй",
    cue: "Товч дээр дар — дөлний өнгө солигдоно",
    colors: [["Гал", 0, "#ff7a2a"], ["Улаан", -28, "#ff2b3a"], ["Шар", 28, "#ffd21f"], ["Ногоон", 95, "#39ff5a"], ["Оюу", 150, "#19f0d0"], ["Цэнхэр", 200, "#2f6bff"], ["Ягаан", 290, "#ff3df2"]],
    says: {
      fire: "<b>Гал</b> — ус нарийн уур болж, доороос LED гэрэл тусахад дөл шиг бүжинэ. Жинхэнэ гал биш: утаагүй, халдаггүй.",
      color: "<b>7 өнгө</b> — улбар шар галаас улаан, шар, ногоон, оюу, цэнхэр, ягаан хүртэл. Доорх өнгө дээр дар.",
      cycle: "<b>Солигдоно</b> — өнгө нь аажуухан ээлжлэн солигдоно. Унтахын өмнө 2, 4, 6 цагийн таймераар унтарна.",
      music: "<b>Хөгжим</b> — дуу тавихад гэрэл нь хэмнэлээр хувирна.",
    },
    facts: [["200 мл", "усны сав"], ["7", "өнгө"], ["2·4·6", "цагийн таймер"], ["5V", "Type-C"]],
    box: "Төхөөрөмж · пульт · Type-C кабель · заавар (цахилгааны толгой, үнэрт тос ороогүй)",
  },
  /* WT2: Win тест 15 — бодит хос массажерын зураг; даралтын долгион, дулааны туяа = «* дүрслэл», 15 минутын таймер. */
  "shilbenii-massazher": {
    kind: "wrap",
    img: "/img/shilbe-stage.webp",
    mask: "/img/shilbe-sleeve-mask.png",
    alt: "Халаалттай шилбэний массажер, хос · бодит зураг",
    title: "Ядарсан хөлд|15 минут",
    sub: "Горим, халаалтаа сонгоод үзээрэй",
    cue: "Товч дээр дар — массажер ажиллаж эхэлнэ",
    intro: "Шилбэндээ ороож наалдуураар бэхэлнэ. Агаарын дэр <b>доороос дээш</b> шахаж, зэрэг халаана.",
    modes: [
      ["relax", "Тайвшруулах", "1.8s", "<b>Тайвшруулах</b> — зөөлөн, удаан шахалт. Өдрийн ядаргааг аажмаар тайлна."],
      ["knead", "Зуурах", "0.9s", "<b>Зуурах</b> — богино, ээлжлэн шахалт — гараар зуурч байгаа мэт."],
      ["lift", "Өргөх", "1.3s", "<b>Өргөх</b> — доороос дээш дараалсан шахалт. Горим бүр 3 хүчтэй."],
    ],
    heat: [
      [0, "Унтраах", 0, "Халаалтгүй — зөвхөн агаарын даралтаар массаж хийнэ."],
      [40, "40°", 0.38, "<b>40°</b> — зөөлөн дулаан, өдөр тутамд."],
      [45, "45°", 0.55, "<b>45°</b> — хүйтэн өдөр гаднаас орж ирээд."],
      [50, "50°", 0.72, "<b>50°</b> — хамгийн дулаан. Нэг удаад 30 минутаас бүү хэтрүүл."],
    ],
    facts: [["3×3", "горим · хүч"], ["40–50°", "халаалт"], ["2000 mAh", "утасгүй"], ["Хос", "2 хөлд"]],
    box: "2 массажер (2 хөлд) · 2 Type-C кабель · заавар. Эмчилгээний хэрэгсэл биш — эрүүл мэндийн асуудалтай бол эмчээсээ асуугаарай.",
  },
  /* KM1 (2026-12-20, эзэн «өмнөх 3D шиг»): Тест 15 шинэ бараа — бүтэн хөлний (тавхай·шилбэ·өвдөг·гуяны доод) хос массажер.
     Бодит 1688 зураг (дэвсгэргүй); даралтын долгион ороолтын маскаар, халаалт ЗӨВХӨН өвдөгний дэвсгэр дээр (heatAt).
     Хугацаа: нийлүүлэгчийн хүснэгтээр нэг ээлж 20 минут; халаалтын хэм тодорхойгүй тул «Бага/Их» гэж бичнэ. */
  "khulnii-massazher": {
    kind: "wrap",
    img: "/img/khul-stage.webp",
    mask: "/img/khul-sleeve-mask.png",
    alt: "Агаарын даралтат хөлний массажер, хос · бодит зураг",
    title: "Хөлөө бүтнээр нь|амраа",
    sub: "Горим, халаалтаа сонгоод үзээрэй",
    cue: "Товч дээр дар — массажер ажиллаж эхэлнэ",
    intro: "Тавхайгаас гуя хүртэл ороож наалдуураар бэхэлнэ. Агаарын дэр <b>тавхайгаас дээш</b> долгион шиг шахаж, өвдгийг халаана.",
    min: 20,
    clockLabel: "Нэг ээлж",
    heatAt: [[27, 41], [69, 41]],
    heatSize: "17% 11%",
    modes: [
      ["easy", "Хөнгөн", "1.8s", "<b>Хөнгөн</b> — зөөлөн, удаан шахалт. Өдрийн ядаргааг аажмаар тайлна."],
      ["soothe", "Зөөлөн", "1.3s", "<b>Зөөлөн</b> — тавхайгаас дээш дараалсан долгион. Хүч нь 3 шаттай."],
      ["smart", "Ухаалаг", "0.9s", "<b>Ухаалаг</b> — хэмнэл, хүч нь ээлжлэн солигдоно — гараар зуурч байгаа мэт."],
    ],
    heat: [
      [0, "Унтраах", 0, "Халаалтгүй — зөвхөн агаарын даралтаар массаж хийнэ."],
      ["Бага", "Бага", 0.45, "<b>Бага</b> — өвдгийг зөөлөн дулаацуулна."],
      ["Их", "Их", 0.75, "<b>Их</b> — илүү дулаан. Хэт халахаас хамгаалалттай: хэм хэтэрвэл халаалт өөрөө зогсоно."],
    ],
    facts: [["3×3", "горим · хүч"], ["2 шат", "өвдөг халаана"], ["20 мин", "нэг ээлж"], ["Хос", "2 хөлд"]],
    box: "2 хөлний ороолт · гар удирдлага · 12V адаптер (Евро залгуур) · заавар. Эмчилгээний хэрэгсэл биш — эрүүл мэндийн асуудалтай бол эмчээсээ асуугаарай.",
  },
  "Halaaguurtai-hantaaz": {
    kind: "heat",
    bg: "/img/hantaaz-city-bg.webp",
    cold: "/img/hantaaz-cut-1200.webp",
    hot: "/img/hantaaz-heat-1200.webp",
    backCold: "/img/hantaaz-back-cut-1200.webp",
    backHot: "/img/hantaaz-back-heat-1200.webp",
    btn: { x: 58, y: 35.6 },
    title: "−25°-д ч дулаахан",
    sub: "Доорх товчийг дараад халаалтыг асаагаад үзээрэй",
    cue: "Товч дээр дар — хантааз халж эхэлнэ",
    outside: -25,
    levels: [
      { t: 0, k: "off", n: "Унтраах", led: "", h: 0, txt: "Энгийн нимгэн хантааз — хүрэмнийхээ доогуур өмсөөд асаахад л болно. <b>Ар</b> товчоор нурууны халаалтыг харна." },
      { t: 25, k: "lo", n: "25°", led: "#3d8bff", h: 0.42, txt: "<b>Цэнхэр гэрэл · 25°</b> — зөөлөн дулаан, power bank хамгийн удаан барина (≈8 цаг хүртэл)." },
      { t: 35, k: "mid", n: "35°", led: "#f4f7ff", h: 0.72, txt: "<b>Цагаан гэрэл · 35°</b> — өдөр тутам: ажил, сургууль, автобусны буудал." },
      { t: 45, k: "hi", n: "45°", led: "#ff3b2f", h: 1, txt: "<b>Улаан гэрэл · 45°</b> — гадаа удаан зогсох, загасчлах, хамгийн хүйтэн өдөр. 2 талын халаас нь халдаг тул гараа хийгээд дулаацуулна." },
    ],
    places: ["Автобусны буудал", "Ажил дээр", "Загас агнуур", "Машинд", "Сургууль", "Гадаа зугаалга"],
    facts: [["10,000mAh", "Power bank дагалдана"], ["4 бүс", "Хүзүү, нуруу, 2 халаас"], ["Угаагдана", "Power bank-аа салгаад"], ["S–4XL", "Жижигдүү — нэг размер том"]],
    box: "Халаагчтай хантааз · 10,000mAh power bank · USB кабель",
  },
};
const MOOD_COLORS = [
  ["Ягаан", "#ff3df2"], ["Цэнхэр", "#2f6bff"], ["Оюу", "#19f0d0"], ["Ногоон", "#39ff5a"],
  ["Шар", "#ffd21f"], ["Улаан", "#ff2b3a"], ["Дулаан", "#ffcf8a"],
];
function retroHtml(m) {
  return `<section class="mood retro" id="mood">
    <div class="retro__stage">
      <div class="mood__txt"><h2>${esc(m.title)}</h2><p>${esc(m.sub)}</p></div>
      <div class="retro__tv"><div class="retro__scr">
        <div class="retro__bar"><b id="retroSys"></b><span id="retroCnt"></span></div>
        <ol class="retro__list" id="retroList"></ol>
        <div class="retro__foot">▶ A — тоглох · 👥 2 тоглогч</div>
      </div></div>
      <img class="retro__set" src="${esc(m.set)}" alt="RS5 консол ба 2 джойстик" loading="lazy" decoding="async">
    </div>
    <p class="mood__cue" aria-hidden="true"><span>👇</span> ${esc(m.cue || "Товч дээр дараад үзээрэй")}</p>
    <div class="retro__sys" role="group" aria-label="Консолын төрөл">${m.systems.map(([n], i) => `<button type="button" class="mood__mode${i === 0 ? " is-on" : ""}" data-i="${i}">${esc(n)}</button>`).join("")}</div>
    <p class="retro__big"><b id="retroTotal" data-to="${m.total}">${m.total.toLocaleString("en-US")}</b> тоглоом · 128GB</p>
    <div class="retro__facts">${m.facts.map((f) => `<span>${esc(f)}</span>`).join("")}</div>
    ${m.box ? `<p class="mood__box"><b>📦 Хайрцагт:</b> ${esc(m.box)}</p>` : ""}
  </section>`;
}
/* RG3 (2026-12-04, эзэн: «хүмүүс дарж болдгийг мэдэхгүй байна — хуруугаар чиглүүл»).
   Хэрэглэгч хүрэх хүртэл: (1) товчны дээр «👇 … дар» гэсэн тод мөр анивчина, (2) 👆 хуруу товчнуудын
   дээгүүр нүүж «дарж» харуулна, (3) тайз харагдах үед горим өөрөө 2.6с тутам солигдож юу болдгийг
   үзүүлнэ, (4) тайзан дээр дарахад ч дараагийн горим руу шилжинэ. Анхны жинхэнэ дарлтаар бүгд зогсоно. */
function moodCoach(el, group, btns, pick) {
  if (!group || !btns.length) return;
  const cue = el.querySelector(".mood__cue");
  const hand = document.createElement("span");
  hand.className = "mood__hand"; hand.setAttribute("aria-hidden", "true"); hand.textContent = "👆";
  group.appendChild(hand);
  let cur = Math.max(0, btns.findIndex((b) => b.classList.contains("is-on")));
  let done = false, timer = null, seen = false;
  const aim = (i) => {
    const b = btns[i];
    if (!b) return;
    hand.style.left = `${b.offsetLeft + b.offsetWidth / 2}px`;
    hand.style.top = `${b.offsetTop + b.offsetHeight - 4}px`;
    btns.forEach((x, j) => x.classList.toggle("is-hint", j === i));
  };
  const next = () => (cur + 1) % btns.length;
  const auto = () => {
    if (done || !document.body.contains(el)) { clearInterval(timer); return; }
    cur = next(); pick(cur, true); aim(next());
  };
  const stop = () => {
    if (done) return;
    done = true; clearInterval(timer);
    hand.classList.add("is-gone"); btns.forEach((x) => x.classList.remove("is-hint"));
    if (cue) cue.classList.add("is-done");
  };
  btns.forEach((b, i) => b.addEventListener("click", (e) => { if (e.isTrusted) { stop(); cur = i; } }));
  el.querySelectorAll(".mood__dot").forEach((d) => d.addEventListener("click", (e) => { if (e.isTrusted) stop(); }));
  const stage = el.querySelector(".mood__stage, .retro__stage, .heat__stage, .flm__stage, .wrp__stage"); /* WT2 */
  if (stage) {
    stage.style.cursor = "pointer";
    stage.addEventListener("click", () => { stop(); cur = next(); pick(cur, false); });
  }
  requestAnimationFrame(() => aim(next()));
  addEventListener("resize", () => { if (!done) aim(next()); }, { passive: true });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      const on = es.some((x) => x.isIntersecting);
      if (on && !seen) { seen = true; aim(next()); }
      clearInterval(timer);
      if (on && !done) timer = setInterval(auto, 2600);
    }, { threshold: 0.45 });
    io.observe(stage || el);
  }
}

let retroTick = null;
function bindRetro(el, m) {
  const list = el.querySelector("#retroList");
  const sys = el.querySelector("#retroSys");
  const cnt = el.querySelector("#retroCnt");
  let k = 0;
  const show = (i) => {
    const [n, c, games] = m.systems[i];
    sys.textContent = n.toUpperCase();
    cnt.textContent = /\d/.test(c) && c !== "3D" ? `${c} тоглоом` : "3D тоглоом";
    list.innerHTML = games.concat(["…"]).map((g) => `<li>${esc(g)}</li>`).join("");
    k = 0;
    el.querySelectorAll(".retro__sys .mood__mode").forEach((b) => b.classList.toggle("is-on", Number(b.dataset.i) === i));
    list.classList.remove("is-new"); void list.offsetWidth; list.classList.add("is-new");
  };
  const step = () => {
    const items = list.querySelectorAll("li");
    items.forEach((li, j) => li.classList.toggle("is-sel", j === k % Math.max(1, items.length - 1)));
    k++;
  };
  show(0); step();
  if (retroTick) clearInterval(retroTick);
  retroTick = setInterval(() => { if (!document.body.contains(el)) { clearInterval(retroTick); retroTick = null; return; } step(); }, 850);
  const sysBtns = [...el.querySelectorAll(".retro__sys .mood__mode")];
  const pickSys = (i, isAuto) => {
    show(i); step();
    if (!isAuto && window.fbq) try { fbq("trackCustom", "MoodMode", { mode: m.systems[i][0] }); } catch {}
  };
  sysBtns.forEach((b) => b.addEventListener("click", () => pickSys(Number(b.dataset.i), false)));
  moodCoach(el, el.querySelector(".retro__sys"), sysBtns, pickSys);
  /* 40,000 тоо харагдах үед 0-ээс гүйж өснө (нэг удаа) */
  const tot = el.querySelector("#retroTotal");
  const to = Number(tot.dataset.to) || 0;
  if ("IntersectionObserver" in window && to) {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now();
      const run = (t) => { const f = Math.min(1, (t - t0) / 1400); tot.textContent = Math.round(to * (1 - Math.pow(1 - f, 3))).toLocaleString("en-US"); if (f < 1) requestAnimationFrame(run); };
      requestAnimationFrame(run);
    }, { threshold: 0.6 });
    io.observe(tot);
  }
}
/* CP · утасгүй CarPlay адаптерын тайз. Дэлгэцийн дүрс = энгийн SVG (брэндийн лого биш). */
const CPL_APPS = [
  ["Газрын зураг", "#34c77b", '<path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5c0 4.9 6.5 12.5 6.5 12.5s6.5-7.6 6.5-12.5A6.5 6.5 0 0 0 12 2.5Zm0 9a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z"/>'],
  ["Хөгжим", "#ff4d6d", '<path d="M18 3v11.2a3.3 3.3 0 1 1-2-3V7.1L9 8.6v7.6a3.3 3.3 0 1 1-2-3V5.2L18 3Z"/>'],
  ["Утас", "#3ccf5a", '<path d="M6.6 3.5 9.4 3l1.5 4.2-2 1.6a12 12 0 0 0 6.3 6.3l1.6-2 4.2 1.5-.5 2.8a2 2 0 0 1-2.2 1.6A16.5 16.5 0 0 1 5 5.7a2 2 0 0 1 1.6-2.2Z"/>'],
  ["Мессеж", "#35b5ff", '<path d="M12 3.5c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-1 0-2-.1-2.9-.4L4.5 20l1.2-3.6C4 15 3 13.1 3 10.9 3 6.8 7 3.5 12 3.5Z"/>'],
  ["Подкаст", "#a35cff", '<path d="M12 2.5a5.5 5.5 0 0 1 5.5 5.5c0 2-1 3.7-2.6 4.7l-.6-1.7A3.7 3.7 0 1 0 9.7 11l-.6 1.7A5.5 5.5 0 0 1 12 2.5Zm0 6a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6Zm-1.2 5h2.4l.9 8h-4.2l.9-8Z"/>'],
  ["Тохиргоо", "#8e9aaf", '<path d="M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Zm8.3 4.4-1.8 1 .2 2-2 1.2-1.6-1.2-1.9.7-.6 2h-2.4l-.6-2-1.9-.7-1.6 1.2-2-1.2.2-2-1.8-1v-2.4l1.8-1-.2-2 2-1.2 1.6 1.2 1.9-.7.6-2h2.4l.6 2 1.9.7 1.6-1.2 2 1.2-.2 2 1.8 1v2.4Z"/>'],
];
function cplayHtml(m) {
  return `<section class="mood cpl" id="mood" data-mode="cable">
    <div class="cpl__stage">
      <div class="mood__txt"><h2>${esc(m.title)}</h2><p>${esc(m.sub)}</p></div>
      <div class="cpl__scr" aria-hidden="true">
        <div class="cpl__off"><svg viewBox="0 0 24 24"><path d="M9 2v5H7V2h2Zm8 0v5h-2V2h2ZM5 8h14v3a7 7 0 0 1-6 6.9V22h-2v-4.1A7 7 0 0 1 5 11V8Z"/></svg><b>Утсаа кабелиар залгана уу</b><small>Машинд суух бүрдээ</small></div>
        <div class="cpl__on">
          <div class="cpl__bar"><span>12:30</span><span>4G ▮▮▮</span></div>
          <div class="cpl__grid">${CPL_APPS.map(([n, c, d], i) => `<div class="cpl__app" style="--g:${c};--i:${i}"><i><svg viewBox="0 0 24 24">${d}</svg></i><span>${esc(n)}</span></div>`).join("")}</div>
          <div class="cpl__toast">✓ Утасгүй холбогдлоо · <b class="cpl__sec">6</b> сек</div>
        </div>
      </div>
      <svg class="cpl__cable" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path d="M70 112 C 90 40, 250 120, 318 22"/></svg>
      <div class="cpl__phone" aria-hidden="true"><i></i><em>халаасанд</em></div>
      <div class="cpl__usb" aria-hidden="true"><img src="${esc(m.adp)}" alt="" loading="lazy" decoding="async"><b></b><b></b><b></b></div>
    </div>
    <p class="mood__cue" aria-hidden="true"><span>👇</span> ${esc(m.cue || "Товч дээр дараад үзээрэй")}</p>
    <div class="mood__modes cpl__modes" role="group" aria-label="Холболт">
      <button type="button" class="mood__mode is-on" data-m="cable">🔌 Кабельтэй</button>
      <button type="button" class="mood__mode" data-m="wireless">📶 Утасгүй</button>
    </div>
    <div class="cpl__fit">
      <h3>Таны машинд таарах уу?</h3>
      <p>Утсаа кабелиар залгахад машины дэлгэц дээр <b>CarPlay</b> эсвэл <b>Android Auto</b> гардаг уу?</p>
      <div class="cpl__ans"><button type="button" data-a="yes">✓ Тийм, гардаг</button><button type="button" data-a="no">Үгүй / мэдэхгүй</button></div>
      <p class="cpl__res" hidden></p>
      <p class="cpl__mk">Ихэвчлэн таардаг:</p>
      <div class="mood__chips">${m.makes.map((x) => `<span>${esc(x)}</span>`).join("")}</div>
    </div>
    <h3 class="mood__h">Давуу талууд <small>гүйлгээд үзээрэй →</small></h3>
    <div class="mood__strip">${m.posters.map(([u, cap]) => `<a class="mood__card" href="${esc(u)}-1200.webp" target="_blank" rel="noopener"><img src="${esc(u)}-600.webp" alt="${esc(cap)}" loading="lazy" decoding="async"><span>${esc(cap)}</span></a>`).join("")}</div>
    ${m.box ? `<p class="mood__box"><b>📦 Хайрцагт:</b> ${esc(m.box)}</p>` : ""}
  </section>`;
}
let cplTick = null;
function bindCplay(el) {
  const sec = el.querySelector(".cpl__sec");
  const set = (mode, isAuto) => {
    el.dataset.mode = mode;
    el.querySelectorAll(".cpl__modes .mood__mode").forEach((b) => b.classList.toggle("is-on", b.dataset.m === mode));
    if (cplTick) { clearInterval(cplTick); cplTick = null; }
    if (mode === "wireless" && sec) {
      let s = 0; sec.textContent = "0";
      cplTick = setInterval(() => { s++; sec.textContent = String(s); if (s >= 6 || !document.body.contains(el)) { clearInterval(cplTick); cplTick = null; } }, 230);
    }
    if (!isAuto && window.fbq) try { fbq("trackCustom", "MoodMode", { mode }); } catch {}
  };
  const btns = [...el.querySelectorAll(".cpl__modes .mood__mode")];
  btns.forEach((b) => b.addEventListener("click", () => set(b.dataset.m, false)));
  moodCoach(el, el.querySelector(".cpl__modes"), btns, (i, isAuto) => set(btns[i].dataset.m, isAuto));
  const res = el.querySelector(".cpl__res");
  el.querySelectorAll(".cpl__ans button").forEach((b) => b.addEventListener("click", () => {
    const yes = b.dataset.a === "yes";
    el.querySelectorAll(".cpl__ans button").forEach((x) => x.classList.toggle("is-on", x === b));
    res.hidden = false;
    res.className = "cpl__res " + (yes ? "is-ok" : "is-no");
    res.innerHTML = yes
      ? "<b>Таарна ✓</b> Энэ адаптер таны машины CarPlay / Android Auto-г утасгүй болгоно. Дээрх <b>ЗАХИАЛАХ</b> товчоор захиалаарай."
      : "<b>Анхаар:</b> энэ адаптер машинд CarPlay <u>нэмдэггүй</u> — зөвхөн байгаа CarPlay-г утасгүй болгоно. Дараа нь тавьсан Android дэлгэцэд ч ажиллахгүй. Эргэлзэж байвал машинаа (марк, загвар, он) чатаар бичээрэй — шалгаад хэлье.";
    if (window.fbq) try { fbq("trackCustom", "FitCheck", { fit: yes ? "yes" : "no" }); } catch {}
  }));
}
/* HT · халаалтын тайз: хүйтэн ↔ халсан зураг гэрлээр солигдоно, шатлал = товч. */
function heatHtml(m) {
  const L = m.levels;
  return `<section class="mood heat" id="mood" data-lvl="off" style="--h:0;--led:transparent">
    <div class="heat__top">
    <div class="heat__stage" style="--bg:url('${esc(m.bg)}')">
      <div class="heat__pic">
        <img class="heat__img" src="${esc(m.cold)}" alt="Халаагчтай хантааз · бодит зураг" loading="lazy" decoding="async">
        <img class="heat__img heat__hot" src="${esc(m.hot)}" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <i class="heat__led" style="left:${m.btn.x}%;top:${m.btn.y}%" aria-hidden="true"></i>
      </div>
      ${m.backCold ? `<div class="heat__pic heat__pic--back" aria-hidden="true">
        <img class="heat__img" src="${esc(m.backCold)}" alt="" loading="lazy" decoding="async">
        <img class="heat__img heat__hot" src="${esc(m.backHot)}" alt="" loading="lazy" decoding="async">
      </div>
      <div class="heat__side" role="group" aria-label="Тал"><button type="button" class="is-on" data-v="front">Урд</button><button type="button" data-v="back">Ар</button></div>` : ""}
      <div class="heat__snow" aria-hidden="true"></div><div class="heat__snow heat__snow--2" aria-hidden="true"></div>
      <div class="heat__aura" aria-hidden="true"></div>
      <div class="mood__txt"><h2>${esc(m.title)}</h2><p>${esc(m.sub)}</p></div>
      <div class="heat__temps" aria-live="polite">
        <span class="heat__out">❄ Гадаа <b>${m.outside}°</b></span>
        <span class="heat__in">🔥 Хантааз <b class="heat__deg">—</b></span>
      </div>
      <small class="heat__note">* дулааны дүрслэл</small>
    </div>
    <p class="mood__cue" aria-hidden="true"><span>👇</span> ${esc(m.cue)}</p>
    <div class="mood__modes heat__modes" role="group" aria-label="Халаалтын шатлал">
      ${L.map((l, i) => `<button type="button" class="mood__mode${i === 0 ? " is-on" : ""}" data-i="${i}" style="--d:${l.led || "#8a93a6"}"><i class="heat__dot"></i>${esc(l.n)}</button>`).join("")}
    </div>
    <p class="heat__say">${L[0].txt}</p>
    </div>
    <div class="heat__rest">
    <h3 class="mood__h">Хаана өмсөх вэ?</h3>
    <div class="mood__chips">${m.places.map((x) => `<span>${esc(x)}</span>`).join("")}</div>
    <div class="heat__facts">${m.facts.map(([a, b]) => `<span><b>${esc(a)}</b>${esc(b)}</span>`).join("")}</div>
    ${m.box ? `<p class="mood__box"><b>Хайрцагт</b> ${esc(m.box)}</p>` : ""}
    </div>
  </section>`;
}
/* HT5 (эзэн 21:48 «энэ хэсгийг барааны зурагны оронд — хэтэрхий доор байгаа тул олж харахгүй»):
   тайз + товчнуудыг галерейн байранд (pdp__left) зөөнө; галерейг нууна (өнгө/размерын логик хэвээр),
   нэр/үнийн давхаргыг тайзны дээр энгийн мөр болгоно; «Хаана өмсөх / баримт / хайрцагт» хуучин байрандаа. */
function heatToHero(el) {
  const left = el.closest(".pdp") && el.closest(".pdp").querySelector(".pdp__left");
  const gal = left && left.querySelector(".pdp__gallery");
  const rest = el.querySelector(".heat__rest");
  if (!left || !gal || !rest) return;
  const stay = document.createElement("section");
  stay.className = "mood heat heat--info";
  stay.appendChild(rest);
  el.parentNode.insertBefore(stay, el);
  const over = gal.querySelector(".pdp4__over");
  if (over) { over.classList.add("heat__over"); el.insertBefore(over, el.firstChild); }
  gal.hidden = true;
  gal.dataset.manual = "1"; // нуугдсан галерей автоматаар эргэхгүй (гацалт, 21:57)
  stopFrames(); startFrames(document.body);
  left.classList.add("pdp__left--heat");
  left.insertBefore(el, gal);
}
let heatTick = null;
function bindHeat(el, m) {
  heatToHero(el);
  /* гацалт (эзэн 21:57): тайз дэлгэцэнд байхад сайтын хөдөлгөөнт дэвсгэрийг зогсооно, гарахад сэргээнэ */
  if (window.ssDither && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      if (!document.body.contains(el)) { io.disconnect(); window.ssDither.resume(); return; }
      es.some((x) => x.isIntersecting) ? window.ssDither.pause() : window.ssDither.resume();
    }, { threshold: 0.05 });
    io.observe(el);
    addEventListener("hashchange", () => { io.disconnect(); window.ssDither.resume(); }, { once: true });
  }
  const deg = el.querySelector(".heat__deg"), say = el.querySelector(".heat__say");
  const btns = [...el.querySelectorAll(".heat__modes .mood__mode")];
  const set = (i, isAuto) => {
    const l = m.levels[i];
    el.dataset.lvl = l.k;
    el.style.setProperty("--h", String(l.h));
    el.style.setProperty("--led", l.led || "transparent");
    btns.forEach((b, j) => b.classList.toggle("is-on", j === i));
    say.innerHTML = l.txt;
    if (heatTick) { clearInterval(heatTick); heatTick = null; }
    if (!l.t) { deg.textContent = "—"; }
    else {
      let v = Math.max(m.outside, Number(deg.textContent.replace(/[^-\d]/g, "")) || m.outside);
      const goal = l.t, stepv = Math.max(1, Math.round(Math.abs(goal - v) / 14));
      heatTick = setInterval(() => {
        v = v < goal ? Math.min(goal, v + stepv) : Math.max(goal, v - stepv);
        deg.textContent = `${v}°`;
        if (v === goal || !document.body.contains(el)) { clearInterval(heatTick); heatTick = null; }
      }, 45);
    }
    if (!isAuto && window.fbq) try { fbq("trackCustom", "MoodMode", { mode: "heat-" + l.n }); } catch {}
  };
  btns.forEach((b) => b.addEventListener("click", () => set(Number(b.dataset.i), false)));
  /* Урд/Ар: ар талд нурууны халаалт харагдана. Авто үзүүлэлтэд 45°-д хүрэхэд ар тал руу эргэнэ. */
  const sides = [...el.querySelectorAll(".heat__side button")];
  const side = (v) => { el.dataset.side = v; sides.forEach((x) => x.classList.toggle("is-on", x.dataset.v === v)); };
  sides.forEach((x) => x.addEventListener("click", (e) => { e.stopPropagation(); side(x.dataset.v); }));
  side("front");
  moodCoach(el, el.querySelector(".heat__modes"), btns, (i, isAuto) => { set(i, isAuto); if (isAuto && sides.length) side(m.levels[i].t === 45 ? "back" : "front"); });
}
/* WT2 · flame / wrap тайз. Гарчгийн «|» = 2-р мөр налуу. */
const moodTitle = (t) => { const [a, b] = String(t).split("|"); return esc(a) + (b ? `<br><i>${esc(b)}</i>` : ""); };
function flameHtml(m) {
  return `<section class="mood flm" id="mood" data-mode="fire" style="--hue:0deg;--g:${m.colors[0][2]}">
    <div class="flm__stage">
      <div class="flm__glow" aria-hidden="true"></div>
      <div class="mood__txt"><h2>${moodTitle(m.title)}</h2><p>${esc(m.sub)}</p></div>
      <small class="flm__note">* өнгөний дүрслэл</small>
      <i class="flm__shadow" aria-hidden="true"></i>
      <img class="flm__img" src="${esc(m.img)}" alt="${esc(m.alt || "")}" loading="lazy" decoding="async">
      <div class="mood__eq" aria-hidden="true">${"<b></b>".repeat(9)}</div>
    </div>
    <p class="mood__cue" aria-hidden="true"><span>👇</span> ${esc(m.cue)}</p>
    <div class="mood__modes flm__modes" role="group" aria-label="Горим">
      <button type="button" class="mood__mode is-on" data-m="fire">🔥 Гал</button>
      <button type="button" class="mood__mode" data-m="color">🎨 7 өнгө</button>
      <button type="button" class="mood__mode" data-m="cycle">🌈 Солигдоно</button>
      <button type="button" class="mood__mode" data-m="music">🎵 Хөгжим</button>
    </div>
    <div class="mood__sw flm__sw" hidden>${m.colors.map(([n, , c], i) => `<button type="button" class="mood__dot${i === 0 ? " is-on" : ""}" style="--d:${c}" aria-label="${esc(n)}"></button>`).join("")}</div>
    <div class="flm__tm" role="group" aria-label="Таймер"><span>Таймер</span>${[2, 4, 6].map((t) => `<button type="button" data-t="${t}">${t} цаг</button>`).join("")}</div>
    <p class="flm__say">${m.says.fire}</p>
    <div class="flm__facts">${m.facts.map(([a, b]) => `<span><b>${esc(a)}</b>${esc(b)}</span>`).join("")}</div>
    ${m.box ? `<p class="mood__box"><b>📦 Хайрцагт:</b> ${esc(m.box)}</p>` : ""}
  </section>`;
}
let flmBeat = null;
function bindFlame(el, m) {
  const say = el.querySelector(".flm__say"), sw = el.querySelector(".flm__sw");
  const btns = [...el.querySelectorAll(".flm__modes .mood__mode")];
  const dots = [...el.querySelectorAll(".flm__sw .mood__dot")];
  let solid = 0;
  const paint = (c) => { el.style.setProperty("--hue", `${c[1]}deg`); el.style.setProperty("--g", c[2]); };
  const set = (mode, isAuto) => {
    el.dataset.mode = mode;
    btns.forEach((b) => b.classList.toggle("is-on", b.dataset.m === mode));
    sw.hidden = mode !== "color";
    if (flmBeat) { clearInterval(flmBeat); flmBeat = null; }
    if (mode === "fire") paint(m.colors[0]);
    if (mode === "color") paint(m.colors[solid]);
    if (mode === "cycle" || mode === "music") {
      let k = 0;
      const step = () => {
        paint(m.colors[k++ % m.colors.length]);
        if (mode === "music") { el.classList.remove("is-beat"); void el.offsetWidth; el.classList.add("is-beat"); }
      };
      step();
      flmBeat = setInterval(() => { if (!document.body.contains(el)) { clearInterval(flmBeat); flmBeat = null; return; } step(); }, mode === "music" ? 480 : 1600);
    }
    say.innerHTML = m.says[mode];
    if (!isAuto && window.fbq) try { fbq("trackCustom", "MoodMode", { mode: "flame-" + mode }); } catch {}
  };
  btns.forEach((b) => b.addEventListener("click", () => set(b.dataset.m, false)));
  dots.forEach((b, i) => b.addEventListener("click", () => { solid = i; dots.forEach((x) => x.classList.toggle("is-on", x === b)); paint(m.colors[i]); }));
  el.querySelectorAll(".flm__tm button").forEach((b) => b.addEventListener("click", () => {
    el.querySelectorAll(".flm__tm button").forEach((x) => x.classList.toggle("is-on", x === b));
    say.innerHTML = `<b>${b.dataset.t} цаг</b> — асаагаад унтаарай, ${b.dataset.t} цагийн дараа өөрөө унтарна.`;
  }));
  moodCoach(el, el.querySelector(".flm__modes"), btns, (i, isAuto) => {
    if (btns[i].dataset.m === "color") { solid = (solid + 1) % m.colors.length; dots.forEach((x, j) => x.classList.toggle("is-on", j === solid)); }
    set(btns[i].dataset.m, isAuto);
  });
}
function wrapHtml(m) {
  const hp = (m.heatAt || []).map(([x, y], i) => `;--hx${i + 1}:${x}%;--hy${i + 1}:${y}%`).join("") + (m.heatSize ? `;--hs:${m.heatSize}` : ""); /* KM1 */
  return `<section class="mood wrp" id="mood" style="--ha:0;--sp:1.6s${hp}">
    <div class="wrp__stage">
      <div class="mood__txt"><h2>${moodTitle(m.title)}</h2><p>${esc(m.sub)}</p></div>
      <small class="wrp__note">* даралт, дулааны дүрслэл</small>
      <i class="wrp__shadow" aria-hidden="true"></i>
      <div class="wrp__fig" style="--mask:url('${esc(m.mask)}')">
        <img src="${esc(m.img)}" alt="${esc(m.alt || "")}" loading="lazy" decoding="async">
        <i class="wrp__ov wrp__heat" aria-hidden="true"></i><i class="wrp__ov wrp__press" aria-hidden="true"></i>
      </div>
      <div class="wrp__chip wrp__temp"><b class="wrp__deg">—</b><span>Халаалт</span></div>
      <div class="wrp__chip wrp__clock"><b class="wrp__min">${String(m.min || 15).padStart(2, "0")}:00</b><span>${esc(m.clockLabel || "Өөрөө унтарна")}</span></div>
    </div>
    <p class="mood__cue" aria-hidden="true"><span>👇</span> ${esc(m.cue)}</p>
    <p class="wrp__cap">Горим · агаарын даралт</p>
    <div class="mood__modes wrp__modes" role="group" aria-label="Горим">${m.modes.map(([k, n]) => `<button type="button" class="mood__mode" data-p="${k}">${esc(n)}</button>`).join("")}</div>
    <p class="wrp__cap">Халаалт</p>
    <div class="mood__modes wrp__heats" role="group" aria-label="Халаалт">${m.heat.map(([, n], i) => `<button type="button" class="mood__mode${i === 0 ? " is-on" : ""}">${esc(n)}</button>`).join("")}</div>
    <p class="flm__say wrp__say">${m.intro}</p>
    <div class="flm__facts">${m.facts.map(([a, b]) => `<span><b>${esc(a)}</b>${esc(b)}</span>`).join("")}</div>
    ${m.box ? `<p class="mood__box"><b>📦 Хайрцагт:</b> ${esc(m.box)}</p>` : ""}
  </section>`;
}
let wrpTick = null;
function bindWrap(el, m) {
  const say = el.querySelector(".wrp__say"), deg = el.querySelector(".wrp__deg"), clk = el.querySelector(".wrp__min");
  const pBtns = [...el.querySelectorAll(".wrp__modes .mood__mode")], hBtns = [...el.querySelectorAll(".wrp__heats .mood__mode")];
  const full = (m.min || 15) * 60; /* KM1 */
  let left = full;
  if (wrpTick) { clearInterval(wrpTick); wrpTick = null; }
  const run = () => {
    if (wrpTick) return;
    wrpTick = setInterval(() => {
      if (!document.body.contains(el)) { clearInterval(wrpTick); wrpTick = null; return; }
      left = left > 0 ? left - 1 : full;
      clk.textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
    }, 1000);
  };
  const mode = (i, isAuto) => {
    const md = m.modes[i];
    pBtns.forEach((b, j) => b.classList.toggle("is-on", j === i));
    el.classList.add("is-press");
    el.style.setProperty("--sp", md[2]);
    say.innerHTML = md[3];
    run();
    if (!isAuto && window.fbq) try { fbq("trackCustom", "MoodMode", { mode: "wrap-" + md[0] }); } catch {}
  };
  const heat = (i) => {
    const h = m.heat[i];
    hBtns.forEach((b, j) => b.classList.toggle("is-on", j === i));
    el.style.setProperty("--ha", String(h[2]));
    deg.textContent = h[0] ? (typeof h[0] === "number" ? `${h[0]}°` : h[0]) : "—"; /* KM1 */
    say.innerHTML = h[3];
    if (h[0]) run();
  };
  pBtns.forEach((b, i) => b.addEventListener("click", () => mode(i, false)));
  hBtns.forEach((b, i) => b.addEventListener("click", () => heat(i)));
  moodCoach(el, el.querySelector(".wrp__modes"), pBtns, (i, isAuto) => { mode(i, isAuto); heat(Math.min(i + 1, m.heat.length - 1)); });
}
/* WT3 (2026-12-18, эзэн 16:07 «3D ба мэдээлэлтэй зургийн байрыг соль — орж ирсэн хүн доор нь олж харахгүй»):
   flame/wrap тайз (товч, тайлбартайгаа) галерейн байранд (pdp__left) гарна, нэр/үнэ тайзны дээр (HT5 шиг);
   галерей (мэдээлэлтэй зураг) + цэг + баримт/хайрцаг тайзны хуучин байранд. Өнгө сонголт, захиалгын зураг хэвээр. */
function moodSwap(el) {
  const pdp = el.closest(".pdp"), left = pdp && pdp.querySelector(".pdp__left");
  const gal = left && left.querySelector(".pdp__gallery");
  if (!left || !gal || left.contains(el)) return;
  const spot = document.createElement("section");
  spot.className = "mood mood--gal";
  el.parentNode.insertBefore(spot, el);
  const over = gal.querySelector(".pdp4__over");
  if (over) { over.classList.add("mood__over"); el.insertBefore(over, el.firstChild); }
  left.classList.remove("pdp4__hero");
  left.classList.add("pdp__left--mood");
  left.insertBefore(el, left.firstChild);
  spot.appendChild(gal);
  const dots = left.querySelector(".pdp__dots");
  if (dots) spot.appendChild(dots);
  el.querySelectorAll(".flm__facts, .mood__box").forEach((n) => spot.appendChild(n));
  el.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
  stopFrames(); startFrames(document.body);
}
function moodHtml(m) {
  if (m.kind === "flame") return flameHtml(m);
  if (m.kind === "wrap") return wrapHtml(m);
  if (m.kind === "retro") return retroHtml(m);
  if (m.kind === "cplay") return cplayHtml(m);
  if (m.kind === "heat") return heatHtml(m);
  const t = m.tube;
  return `<section class="mood" id="mood" data-mode="rainbow" style="--c:#ff3df2">
    <div class="mood__stage">
      <div class="mood__wall" aria-hidden="true"></div>
      <div class="mood__floor" aria-hidden="true"></div>
      <div class="mood__lamp">
        <img src="${esc(m.lamp)}" alt="RGB булангийн гэрэл · гурван хөлтэй суурь" loading="lazy" decoding="async">
        <i class="mood__tube" style="left:${t.l}%;right:${t.r}%;top:${t.t}%;bottom:${t.b}%"></i>
      </div>
      <div class="mood__txt"><h2>${esc(m.title)}</h2><p>${esc(m.sub)}</p></div>
      <div class="mood__eq" aria-hidden="true">${"<b></b>".repeat(9)}</div>
    </div>
    <p class="mood__cue" aria-hidden="true"><span>👇</span> ${esc(m.cue || "Товч дээр дараад үзээрэй")}</p>
    <div class="mood__modes" role="group" aria-label="Гэрлийн горим">
      <button type="button" class="mood__mode is-on" data-m="rainbow">🌈 Солонго</button>
      <button type="button" class="mood__mode" data-m="solid">🎨 Нэг өнгө</button>
      <button type="button" class="mood__mode" data-m="music">🎵 Хөгжим</button>
    </div>
    <div class="mood__sw" hidden>${MOOD_COLORS.map(([n, c], i) => `<button type="button" class="mood__dot${i === 0 ? " is-on" : ""}" data-c="${c}" style="--d:${c}" aria-label="${esc(n)}"></button>`).join("")}</div>
    <h3 class="mood__h">Давуу талууд <small>гүйлгээд үзээрэй →</small></h3>
    <div class="mood__strip">${m.posters.map(([u, cap]) => `<a class="mood__card" href="${esc(u)}-1200.webp" target="_blank" rel="noopener"><img src="${esc(u)}-600.webp" alt="${esc(cap)}" loading="lazy" decoding="async"><span>${esc(cap)}</span></a>`).join("")}</div>
    ${m.box ? `<p class="mood__box"><b>📦 Хайрцагт:</b> ${esc(m.box)}</p>` : ""}
  </section>`;
}
let moodBeat = null;
function bindMood(root, slug) {
  const el = root.querySelector("#mood");
  if (moodBeat) { clearInterval(moodBeat); moodBeat = null; }
  if (!el) return;
  if (el.classList.contains("retro")) return bindRetro(el, MOOD[slug]);
  if (el.classList.contains("cpl")) return bindCplay(el);
  if (el.classList.contains("heat")) return bindHeat(el, MOOD[slug]);
  if (el.classList.contains("flm")) { moodSwap(el); return bindFlame(el, MOOD[slug]); } /* WT2 · WT3 */
  if (el.classList.contains("wrp")) { moodSwap(el); return bindWrap(el, MOOD[slug]); }
  const sw = el.querySelector(".mood__sw");
  let solid = MOOD_COLORS[0][1];
  const set = (mode, isAuto) => {
    el.dataset.mode = mode;
    el.querySelectorAll(".mood__mode").forEach((b) => b.classList.toggle("is-on", b.dataset.m === mode));
    sw.hidden = mode !== "solid";
    if (moodBeat) { clearInterval(moodBeat); moodBeat = null; }
    if (mode === "solid") el.style.setProperty("--c", solid);
    if (mode === "music") {
      let k = 0;
      const step = () => { el.style.setProperty("--c", MOOD_COLORS[k++ % 6][1]); el.classList.remove("is-beat"); void el.offsetWidth; el.classList.add("is-beat"); };
      step();
      moodBeat = setInterval(() => { if (!document.body.contains(el)) { clearInterval(moodBeat); moodBeat = null; return; } step(); }, 480);
    }
    if (!isAuto && window.fbq) try { fbq("trackCustom", "MoodMode", { mode }); } catch {}
  };
  const modeBtns = [...el.querySelectorAll(".mood__modes .mood__mode")];
  modeBtns.forEach((b) => b.addEventListener("click", () => set(b.dataset.m, false)));
  let ci = 0;
  moodCoach(el, el.querySelector(".mood__modes"), modeBtns, (i, isAuto) => {
    const mode = modeBtns[i].dataset.m;
    if (mode === "solid") {
      /* өөрөө үзүүлэхдээ / тайзан дээр дарахад нэг өнгийг ээлжлэн солино */
      ci = (ci + 1) % MOOD_COLORS.length; solid = MOOD_COLORS[ci][1];
      el.querySelectorAll(".mood__dot").forEach((x) => x.classList.toggle("is-on", x.dataset.c === solid));
    }
    set(mode, isAuto);
  });
  el.querySelectorAll(".mood__dot").forEach((b) => b.addEventListener("click", () => {
    solid = b.dataset.c;
    el.querySelectorAll(".mood__dot").forEach((x) => x.classList.toggle("is-on", x === b));
    el.style.setProperty("--c", solid);
  }));
}

const carRpc = async (fn, body, ms = 12000) => {
  const bail = typeof AbortController === "function" ? new AbortController() : null;
  const t = setTimeout(() => bail && bail.abort(), ms);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
      body: JSON.stringify(body),
      signal: bail ? bail.signal : undefined,
    });
    if (!res.ok) throw new Error("http_" + res.status);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
};

let carCatalogPromise = null;
const loadCarCatalog = () => {
  if (!carCatalogPromise) {
    carCatalogPromise = carRpc("fitment_catalog", {}).then((c) => {
      if (!c || !Array.isArray(c.makes) || !c.makes.length) throw new Error("empty");
      return c;
    });
    carCatalogPromise.catch(() => { carCatalogPromise = null; }); // next page view may try again
  }
  return carCatalogPromise;
};

/* Захиалга үүссэний дараа машиныг захиалгад бичнэ (сервер загварыг дахин тогтооно). Нэг дахин оролдоно. */
async function saveOrderCar(orderId, car, tellFn) {
  const body = { p: { order_id: orderId, model_key: car.model_key, year: car.year, light_lit: car.lit === true, source: "web" } };
  /* HB: үеийн товчоор сонгосон бол он нь тэр үеийн эхний он (хэрэглэгч он хэлээгүй) — захиалгад үгээр нь үлдээнэ */
  if (car.quick && car.range) body.p.car_text = `${car.label} (${car.range}) — үеийг товшиж сонгосон, он асуугаагүй`;
  for (let i = 0; i < 2; i++) {
    try {
      const out = await carRpc("set_order_car", body, 15000);
      if (out && out.ok) return out;
    } catch (e) { /* once more */ }
  }
  if (tellFn) tellFn("car_save");
  return null;
}

/* NI (2026-12-16): захиалж буй хувилбарын мөр — барааны хуудсын маягт, хаягийн алхам хоёулаа үүнийг харуулна. */
const pickHtml = ({ image, title, sub }) => {
  const f = image ? photoSrc(image, 400) : null;
  return `${f ? `<img src="${esc(f.src)}" data-fallback="${esc(f.fallback || "")}" alt="" decoding="async">` : ""}<span><small>Таны захиалга</small><b>${esc(title)}</b>${sub ? `<i>${esc(sub)}</i>` : ""}</span>`;
};

const carText = (c) => (c ? (c.quick && c.range ? `${c.label} (${c.range})` : `${c.label}, ${c.year}`) : "");

/* HB: хамгийн их шалгагддаг үеүүд (checkout_events car_sell + чатын conv_car, 30 хоног, 2026-11-13) — эрэмбээр.
   Жагсаалтад sell биш болсон загвар автоматаар гарахгүй. Сард нэг удаа өгөгдлөөс шинэчил. */
const CAR_QUICK = ["crown-210", "prius-30", "prius-alpha", "hs", "rx-al10", "crown-200", "rx-al20", "prius-50"];

const FB_PAGE_URL = `https://www.facebook.com/profile.php?id=${AUTO_PAGE}`;

function mountCarPicker(p, root, onState) {
  const box = root.querySelector("#carBox");
  if (!box) return;
  const seen = new Set();
  const track = (result, make, group, label) => {
    const k = result + "|" + make + "|" + group;
    if (seen.has(k)) return;
    seen.add(k);
    try { if (window.fbq) fbq("trackCustom", "CarCheck", { result, make: make || "", group: group || "" }); } catch (e) { /* pixel is a bystander */ }
    ckSlug = p.slug;
    ck("car_" + result, label || group || make || "");
  };

  const S = { catalog: null, make: null, group: null, key: null, year: "", res: null, lit: false, seq: 0, quick: false, range: "" };
  try { ckSlug = p.slug; ck("car_view", Math.round(performance.now()) + "ms"); } catch (e) { /* telemetry */ }   // HB: хуудсанд орсон хүн (step «view»-г серверийн CHECK хаядаг байсан)
  const failHtml = `<p class="carbox__msg carbox__msg--no">Машины жагсаалтыг одоогоор ачаалж чадсангүй. Утсаар захиална уу: <a href="tel:95505717">9550-5717</a></p>`;

  box.innerHTML = `
    <h3 class="carbox__head">Таны машинд таарах уу?</h3>
    <p class="carbox__lead">Машинаа товшино уу — шууд шалгана.</p>
    <div class="carq" id="cbQuick"><span class="carbox__load">Ачаалж байна…</span></div>
    <button type="button" class="carq__more" id="cbMore" aria-expanded="false">Өөр машин (Toyota · Lexus) ▾</button>
    <div id="cbManual" hidden>
      <div class="opt"><span class="opt__label">1 · МАРК</span><div class="opt__row" id="cbMake"><span class="carbox__load">Ачаалж байна…</span></div></div>
      <div class="opt" id="cbGroupBox" hidden><span class="opt__label">2 · ЗАГВАР</span><select class="input" id="cbGroup"></select></div>
      <div class="opt" id="cbGenBox" hidden><span class="opt__label">3 · ҮЕ</span><div class="opt__row" id="cbGen"></div></div>
      <div class="opt" id="cbYearBox" hidden><span class="opt__label">4 · ҮЙЛДВЭРЛЭСЭН ОН</span><select class="input" id="cbYear"></select></div>
      <p class="carbox__hint">Жагсаалтад байгаа загварт л бид баталгаатай зарж байна. Таны машин байхгүй бол чатаар асуугаарай — шинэ загвар нэмэгдэхэд мэдэгдэнэ.</p>
    </div>
    <div id="cbRes" aria-live="polite"></div>
    <div class="opt dlpick" id="cbDesignBox" hidden>
      <span class="opt__label">ЗАГВАРАА СОНГОНО УУ <span class="opt__n" id="cbDesignName"></span></span>
      <div class="dlpick__row" id="cbDesign"></div>
    </div>
    <div class="opt" id="cbLitBox" hidden>
      <p class="carbox__ask" id="cbAsk">Урд хаалгаа онгойлгоход доод талд нь гэрэл асдаг уу?</p>
      <p class="carq__done" id="cbDone" hidden>✓ Доод гэрэл асдаг гэж баталлаа · <button type="button" class="carq__undo" id="cbUndo">өөрчлөх</button></p>
      <div class="carq__yn" id="cbYn">
        <button type="button" class="carq__yes" id="cbYes">✓ Тийм, асдаг</button>
        <button type="button" class="carq__no" id="cbUnsure">Мэдэхгүй</button>
      </div>
      <div class="carq__help" id="cbHelp" hidden>
        <p>Шалгах нь амархан: урд хаалгаа онгойлгоод <b>хаалганы доод ирмэгийг</b> хараарай. Жижиг гэрэл асаж байвал таарна. Зөвхөн улаан тусгал (рефлектор) байвал таарахгүй.</p>
        <p>Эргэлзэж байвал хаалганыхаа зургийг чатаар явуулаарай — бид хараад хэлж өгнө.</p>
        ${chatButton(p.name, p.slug)}
        <div class="carq__call" id="cbCall">
          <p>Эсвэл утсаа үлдээгээрэй — бид залгаад хамт шалгаж өгнө.</p>
          <div class="carq__callrow">
            <input class="input" id="cbTel" type="tel" inputmode="numeric" maxlength="14" placeholder="Утасны дугаар" autocomplete="tel" aria-label="Утасны дугаар">
            <button type="button" class="carq__callbtn" id="cbCallBtn">Залгуулах</button>
          </div>
          <p class="err" id="cbCallErr"></p>
        </div>
        <p class="carq__callok" id="cbCallOk" hidden>✓ Хүлээн авлаа. Бид тан руу залгана.</p>
      </div>
      <div id="cbLegal" hidden>
        <p class="carbox__legal">Та машины загвар болон хаалганы доод гэрэл асдаг эсэхээ өөрөө баталж захиалж байна. Иймд буруу бараа захиалсан тохиолдолд манай дэлгүүр хариуцахгүй.</p>
        <p class="carbox__legal">🔧 Угсрах зааврыг манай <a href="${FB_PAGE_URL}" target="_blank" rel="noopener">Starshopping Auto Tools page хуудаснаас</a> аваарай.</p>
      </div>
    </div>`;

  const $c = (id) => box.querySelector("#" + id);
  const makeBox = $c("cbMake"), groupBox = $c("cbGroupBox"), groupSel = $c("cbGroup"), genBox = $c("cbGenBox"), genRow = $c("cbGen");
  const yearBox = $c("cbYearBox"), yearSel = $c("cbYear"), resBox = $c("cbRes"), litBox = $c("cbLitBox"), legal = $c("cbLegal");
  const quickBox = $c("cbQuick"), moreBtn = $c("cbMore"), manual = $c("cbManual"), yesBtn = $c("cbYes"), unsureBtn = $c("cbUnsure"), help = $c("cbHelp");
  const askEl = $c("cbAsk"), ynEl = $c("cbYn"), doneEl = $c("cbDone"), undoBtn = $c("cbUndo");
  /* MC (2026-11-28, эзэн): машин таарсны дараа тухайн брэндийн загварууд (Далавч / Од / Зураас …) зурагтайгаа гарна.
     Загвар = SKU: машины үндсэн SKU (door-light-toyota) ба түүний «-<загвар>» хувилбарууд (door-light-toyota-od). */
  const designBox = $c("cbDesignBox"), designRow = $c("cbDesign"), designName = $c("cbDesignName");
  const designOf = (v) => String((v && v.color) || "").split("·").pop().trim().replace(/^./, (c) => c.toUpperCase());
  const designsFor = (base) => (Array.isArray(p.variants) ? p.variants : []).filter((v) => v && v.sku_id && (v.sku_id === base || String(v.sku_id).indexOf(base + "-") === 0));
  const hideDesigns = () => { S.dsku = null; S.dlabel = null; S.dimg = ""; designBox.hidden = true; designRow.innerHTML = ""; root.dispatchEvent(new CustomEvent("dl:price", { detail: { price: 0 }, bubbles: true })); };   // D72
  const pickDesign = (v, push) => {
    S.dsku = v.sku_id; S.dlabel = v.color; S.dimg = v.image || "";
    designName.textContent = designOf(v);
    designRow.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c.dataset.sku === v.sku_id));
    if (push && v.image) root.dispatchEvent(new CustomEvent("dl:design", { detail: { src: v.image }, bubbles: true }));
    root.dispatchEvent(new CustomEvent("dl:price", { detail: { price: Number(v.price) || 0 }, bubbles: true }));   // D72: загварын үнэ
    if (push) { ckSlug = p.slug; ck("car_design", v.sku_id); }
  };
  const showDesigns = (r) => {
    const list = designsFor(r && r.sku_id);
    if (list.length < 2) { hideDesigns(); return; }
    designRow.innerHTML = list.map((v) => {
      const out = v.in_stock === false;
      const vpr = list.some((x) => Number(x.price) > 0) && !out ? Number(v.price) || Number(p.price) : 0;   // D72
      const th = String(v.image || "").replace(/-1200\.(webp|jpg)$/, "-400.webp");
      return `<button type="button" class="chip chip--pic${out ? " is-out" : ""}" data-sku="${esc(v.sku_id)}"${out ? " disabled" : ""}>${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : ""}<span>${esc(designOf(v))}${out ? " · дууссан" : vpr ? " · " + money(vpr) : ""}</span></button>`;
    }).join("");
    designBox.hidden = false;
    const first = list.find((v) => v.in_stock !== false) || list[0];
    pickDesign(first, true);
  };
  designRow.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sku]");
    if (!b || b.disabled) return;
    const v = designsFor((S.res && S.res.sku_id) || "").find((x) => x.sku_id === b.dataset.sku);
    if (v) {
      pickDesign(v, true);
      /* NI: car_design зөвхөн анхдагчийг бичдэг байсан тул хүн юу товшсон нь мэдэгддэггүй байв (12-04-ний «Зураас»). */
      ckSlug = p.slug; ck("car_pick_" + ((String(v.sku_id).match(/^door-light-[a-z]+-([a-z]+)$/) || [])[1] || "dalavch"), v.sku_id);
      emit();
    }
  });
  /* «Тийм» дарсны дараа асуулт, хоёр товч нэг мөр болж хураагдана: хуудас маягт руу гүйхэд товчнууд дээд цэсний
     «Хүргэлтийн лавлах»-тай давхцаж харагддаг байсан, мөн маягт ойртоно. «өөрчлөх» → асуулт буцна, маягт түгжигдэнэ. */
  const litDone = (on) => { askEl.hidden = on; ynEl.hidden = on; doneEl.hidden = !on; };

  const emit = () => {
    const r = S.res;
    const ok = !!(r && r.status === "resolved" && r.verdict === "sell" && S.lit === true);
    legal.hidden = !ok;
    onState(ok ? { ok: true, model_key: (r.model_keys && r.model_keys[0]) || S.key, year: Number(r.year), label: r.label, design: S.dlabel || r.design, image: S.dimg || "", sku_id: S.dsku || r.sku_id, lit: true, make: S.make, group: S.group, quick: S.quick, range: S.range } : { ok: false });
  };
  const clearLit = () => { S.lit = false; yesBtn.classList.remove("is-on"); help.hidden = true; litBox.hidden = true; litDone(false); };
  const resetFrom = (level) => {
    S.seq++;
    if (level <= 1) { S.group = null; groupBox.hidden = true; }
    if (level <= 2) { S.key = null; genBox.hidden = true; genRow.innerHTML = ""; }
    if (level <= 3) { S.year = ""; yearBox.hidden = true; S.res = null; resBox.innerHTML = ""; hideDesigns(); }
    clearLit();
    emit();
  };

  /* Зөвхөн зарж буй (сервер verdict = sell) загваруудыг жагсаана — бусад нь жагсаалтад огт байхгүй.
     Хэрэглэгч өөрийн машиныг олохгүй бол «манайд энэ бараа байхгүй» гэж ойлгоно. */
  const sellable = (m) => m && m.verdict === "sell";
  const models = () => ((S.catalog.makes.find((x) => x.make === S.make) || {}).models || []).filter(sellable);
  const groups = () => { const seenG = []; models().forEach((m) => { if (seenG.indexOf(m.group) < 0) seenG.push(m.group); }); return seenG; };
  const inGroup = () => models().filter((m) => m.group === S.group);
  const years = (m) => `${m.year_from || "…"}–${m.year_to || "одоо"}`;

  const showMakes = () => {
    const names = S.catalog.makes.filter((x) => (x.models || []).some(sellable)).map((m) => m.make).sort((a, b) => (a === "Toyota" ? -1 : b === "Toyota" ? 1 : 0));
    makeBox.innerHTML = names.map((n) => `<button type="button" class="chip" data-make="${esc(n)}">${esc(n)}</button>`).join("");
  };

  const showResult = (r, label) => {
    S.res = r;
    const v = r.status === "resolved" ? r.verdict : r.status;
    const cls = v === "sell" ? "ok" : v === "ask_choice" || v === "ask_year" ? "ask" : v === "no" ? "no" : "hold";
    let html = S.quick && v === "sell"
      ? `<p class="carbox__msg carbox__msg--ok">✓ <b>${esc(r.label || label || "")}</b>-д таарна. Доороос загвараа сонгоорой.${r.ask_trim ? " Анхаар: энэ загварын зарим комплектацид зөвхөн рефлектор байдаг тул доод гэрлээ заавал шалгаарай." : ""}</p>`
      : `<p class="carbox__msg carbox__msg--${cls}">${esc(r.message_mn || "")}</p>`;
    if (r.status === "ask_choice" && Array.isArray(r.candidates)) {
      html += `<div class="opt__row carbox__cands">` + r.candidates.map((c) => `<button type="button" class="chip" data-cand="${esc(c.model_key)}">${esc(c.label)}${c.chassis ? " · " + esc(c.chassis) : ""} (${c.year_from || "…"}–${c.year_to || "одоо"})</button>`).join("") + `</div>`;
    }
    if (r.status === "year_out_of_range" || (r.status === "resolved" && r.verdict === "hold")) {
      html += `<p class="carbox__sub">Машинаа баталгаажуулмаар байвал чатаар бичээрэй:</p>${chatButton(p.name, p.slug)}`;
    }
    resBox.innerHTML = html;
    if (r.status === "resolved" && r.verdict === "sell") { showDesigns(r); litBox.hidden = false; track("sell", S.make, S.group, r.label); }
    else {
      hideDesigns();
      litBox.hidden = true;
      const t = r.status === "year_out_of_range" ? "out_of_range" : r.status === "resolved" ? r.verdict : "";
      if (t) track(t, S.make, S.group, label);
    }
    emit();
  };

  const check = async () => {
    S.res = null; resBox.innerHTML = ""; clearLit(); emit();
    const yy = Number(S.year);
    if (!S.key || !yy) return;
    const my = ++S.seq;
    resBox.innerHTML = `<p class="carbox__load">Шалгаж байна…</p>`;
    try {
      const r = await carRpc("fitment_check", { p: { model_key: S.key, year: yy } });
      if (my !== S.seq) return; // сонголт солигдсон
      showResult(r, (inGroup().find((m) => m.model_key === S.key) || {}).label);
    } catch (e) {
      if (my !== S.seq) return;
      resBox.innerHTML = failHtml;
    }
  };

  const pickModel = (key) => {
    S.key = key; S.year = ""; S.res = null; resBox.innerHTML = ""; clearLit(); emit();
    const m = inGroup().find((x) => x.model_key === key) || {};
    const to = m.year_to || new Date().getFullYear();
    const from = m.year_from || to - 15;
    let opts = `<option value="">— он сонгоно уу —</option>`;
    for (let y = to; y >= from; y--) opts += `<option value="${y}">${y}</option>`;
    yearSel.innerHTML = opts;
    yearBox.hidden = false;
  };

  makeBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-make]");
    if (!b) return;
    makeBox.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === b));
    S.make = b.dataset.make; S.quick = false; S.range = "";
    ckSlug = p.slug; ck("car_make", S.make);
    resetFrom(1);
    groupSel.innerHTML = `<option value="">— загвараа сонгоно уу —</option>` + groups().map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("");
    groupBox.hidden = false;
  });

  groupSel.addEventListener("change", () => {
    S.group = groupSel.value || null;
    if (S.group) { ckSlug = p.slug; ck("car_group", S.make + " " + S.group); }
    resetFrom(2);
    if (!S.group) return;
    const ms = inGroup();
    if (ms.length === 1) { pickModel(ms[0].model_key); return; }
    genRow.innerHTML = ms.map((m) => `<button type="button" class="chip" data-key="${esc(m.model_key)}">${esc(m.label)}${m.chassis ? " · " + esc(m.chassis) : ""} (${years(m)})</button>`).join("");
    genBox.hidden = false;
  });

  genRow.addEventListener("click", (e) => {
    const b = e.target.closest("[data-key]");
    if (!b) return;
    genRow.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === b));
    resetFrom(3);
    pickModel(b.dataset.key);
  });

  yearSel.addEventListener("change", () => {
    S.year = yearSel.value || "";
    if (S.year) { ckSlug = p.slug; ck("car_year", S.year); }
    if (!S.year) { S.res = null; resBox.innerHTML = ""; clearLit(); emit(); return; }
    check();
  });

  resBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cand]");
    if (!b) return;
    S.key = b.dataset.cand;
    check();
  });

  yesBtn.addEventListener("click", () => {
    if (!S.res || S.res.verdict !== "sell") return;
    S.lit = true; yesBtn.classList.add("is-on"); help.hidden = true; litDone(true);
    track("lit_yes", S.make, S.group, S.res.label);
    emit();
    /* маягт сая нээгдсэн — хүн дараагийн алхмаа хайхгүй байхаар тийш нь аваачна */
    /* Зөөлөн гүйлгэлтээр биш: туршилтад scrollIntoView(smooth) заримдаа огт хөдлөөгүй, маягт наалдсан товчны ард үлдсэн.
       jumpTo (файлын эхэнд) агшин зуур, найдвартай. Маягт аль хэдийн бүтэн харагдаж байвал хөдөлгөхгүй. */
    const f = root.querySelector("#qform");
    if (f) setTimeout(() => {
      const b = f.getBoundingClientRect();
      if (b.top >= 70 && b.bottom <= innerHeight - 80) return;
      jumpTo(Math.max(0, window.scrollY + b.top - Math.max(90, (innerHeight - b.height) / 2)));
    }, 60);
  });
  undoBtn.addEventListener("click", () => { S.lit = false; yesBtn.classList.remove("is-on"); litDone(false); emit(); });
  unsureBtn.addEventListener("click", () => {
    S.lit = false; yesBtn.classList.remove("is-on"); help.hidden = false;
    track("lit_unsure", S.make, S.group, S.res && S.res.label);
    emit();
  });

  /* HF: «Мэдэхгүй» дарсан хүн утсаа үлдээнэ → web_callback (Supabase) → эзэнд Telegram. Захиалга үүсгэхгүй —
     эзэн залгаад хамт шалгана. Сервер хариу өгөхгүй бол (функц суугаагүй, сүлжээ) утас/чат руу чиглүүлнэ. */
  const callBox = $c("cbCall"), callOk = $c("cbCallOk"), telEl = $c("cbTel"), callBtn = $c("cbCallBtn"), callErr = $c("cbCallErr");
  const sendCall = async () => {
    if (callBtn.disabled) return;
    const digits = String(telEl.value || "").replace(/\D/g, "").replace(/^976(?=\d{8}$)/, "");
    if (!/^[5-9]\d{7}$/.test(digits)) { callErr.textContent = "8 оронтой утасны дугаараа оруулна уу."; telEl.focus(); return; }
    callErr.textContent = ""; callBtn.disabled = true; callBtn.textContent = "Илгээж байна…";
    let cr = null;
    try { cr = creativeId(); } catch (e) { /* no ad in the address */ }
    const car = ((S.res && S.res.label) || [S.make, S.group].filter(Boolean).join(" ")) + (S.quick && S.range ? " (" + S.range + ")" : "");
    try {
      const r = await carRpc("web_callback", { p: { phone: digits, sid: CK_SID, slug: p.slug, car, creative: cr, src: entrySrc() } });
      if (!r || !r.ok) throw new Error((r && r.error) || "fail");
      callBox.hidden = true; callOk.hidden = false;
      track("call_req", S.make, S.group, S.res && S.res.label);
    } catch (e) {
      callBtn.disabled = false; callBtn.textContent = "Залгуулах";
      if (e && e.message === "phone") callErr.textContent = "Дугаараа шалгаад дахин оруулна уу.";
      else callErr.innerHTML = 'Илгээж чадсангүй. <a href="tel:95505717">9550-5717</a> руу залгах эсвэл чатаар бичээрэй.';
    }
  };
  callBtn.addEventListener("click", sendCall);
  telEl.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); sendCall(); } });

  /* HB: нэг товшилтын үеүүд */
  const allSell = () => { const out = []; (S.catalog.makes || []).forEach((mk) => (mk.models || []).filter(sellable).forEach((m) => out.push(Object.assign({ make: mk.make }, m)))); return out; };
  const span = (m) => `${m.year_from || "…"}–${m.year_to || "одоо"}`;
  const pre = (() => { try { return String(new URLSearchParams(location.hash.split("?")[1] || "").get("car") || "").toLowerCase(); } catch (e) { return ""; } })();
  const showQuick = () => {
    const by = {}; allSell().forEach((m) => { by[m.model_key] = m; });
    const keys = CAR_QUICK.slice();
    if (pre && by[pre] && keys.indexOf(pre) < 0) keys.unshift(pre);   // чатаас ирсэн машин жагсаалтад байхгүй бол эхэнд нь
    const list = keys.map((k) => by[k]).filter(Boolean);
    if (!list.length) { quickBox.hidden = true; moreBtn.hidden = true; manual.hidden = false; return; }
    quickBox.innerHTML = list.map((m) => `<button type="button" class="carq__car" data-quick="${esc(m.model_key)}">${esc((m.make === "Toyota" ? "" : m.make + " ") + String(m.label || "").replace(/\s*\([^)]*\)\s*$/, ""))}<small>${esc(span(m))}</small></button>`).join("");
  };
  const unpick = () => {
    S.quick = false; S.range = ""; S.make = null;
    quickBox.classList.remove("is-picked");
    quickBox.querySelectorAll("[data-quick]").forEach((b) => b.classList.remove("is-active"));
    moreBtn.hidden = false;
    resetFrom(1);
  };
  const pickQuick = (key, how) => {
    const m = allSell().find((x) => x.model_key === key);
    if (!m) return;
    resetFrom(1);
    S.make = m.make; S.group = m.group; S.key = key; S.quick = true; S.range = span(m);
    S.year = String(m.year_from || m.year_to || "");
    quickBox.classList.add("is-picked");
    quickBox.querySelectorAll("[data-quick]").forEach((b) => b.classList.toggle("is-active", b.dataset.quick === key));
    manual.hidden = true; moreBtn.hidden = true; moreBtn.setAttribute("aria-expanded", "false");
    track("quick", m.make, m.group, (how ? how + ":" : "") + m.label);
    check();
  };
  quickBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-quick]");
    if (!b) return;
    if (S.quick && b.classList.contains("is-active")) { unpick(); return; }   // сонгосноо дахин товшвол солино
    pickQuick(b.dataset.quick, "");
  });
  moreBtn.addEventListener("click", () => {
    const open = manual.hidden;
    manual.hidden = !open;
    moreBtn.setAttribute("aria-expanded", String(open));
    if (open) track("more", "", "", "");
  });

  loadCarCatalog().then((c) => { S.catalog = c; showMakes(); showQuick(); if (pre) pickQuick(pre, "link"); })
    .catch(() => { quickBox.innerHTML = failHtml; moreBtn.hidden = true; });

  /* GR3: машин шалгагч дэлгэцэнд харагдсан эсэх */
  try {
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => {
        if (es.some((x) => x.isIntersecting)) { ckSlug = p.slug; ck("car_seen"); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(box);
    }
  } catch (e) { /* telemetry */ }
}

let stickyWatch = null; // the observer behind the product page's bottom bar
let viewReported = ""; // the product whose ViewContent has gone out for this visit

function renderProduct(slug) {
  loadAddressData();
  const p = productBy(slug);
  /* Before the sheet's own catalogue lands the shop only knows its offline
     copy, so a product missing from it may simply not have arrived yet —
     hold the page and redraw when it does. Once the real catalogue is in, a
     slug that still resolves to nothing genuinely resolves to nothing. */
  if (!p) {
    show("product");
    if (liveLoaded) {
      setHead("Бараа олдсонгүй", "/");
      return renderMissing();
    }
    setHead("Ачаалж байна", "/");
    return renderPending();
  }
  setHead(p.name, CARD_SLUG.test(p.slug) ? `/p/${p.slug}/` : "/");
  pdpTouched = false;
  pdpNav = null; // reassigned below only when there is a set to step through
  const dl = isDoorLight(p); // машины хаалганы гэрэл: загварыг өнгө биш машин тогтооно
  let car = null; // баталгаажсан машин (sell + доод гэрэл асдаг) — үгүй бол маягт хаалттай
  const colors = dl ? [] : listOf(p.colors);
  const sizes = dl ? [] : listOf(p.sizes);
  /* Called through a lambda, not handed to `map` directly: `map` passes the
     index as the second argument, which `imageUrl` now reads as the width —
     the first variant photo would be asked for at zero pixels wide. */
  /* The sheet's own address is carried along with the mirrored one: the order
     summary asks for a small copy of whichever photo was on screen, and it can
     only do that from the original. */
  const variantPhoto = (u) => Object.assign(photoSrc(u, 1200), { raw: u });
  const colorImgs = listOf(p.colorImages).map(variantPhoto);
  /* LZ (2026-11-23, эзэн): өнгө бүр өөрийн зурагтай, хэмжээгүй бараа → 1688 шиг зурагтай сонголтын хавтан
     (зураг + нэр); дарахад зүүн талын том зураг тэр өнгө рүү шилжинэ. Бусад бараа хуучнаараа (дугуй swatch). */
  const picOpts = !dl && colors.length > 1 && !sizes.length && colorImgs.length === colors.length && colorImgs.every((x) => x && x.src);
  const thumbOf = (ph) => String((ph && ph.src) || "").replace(/-1200\.(webp|jpg)$/, "-400.webp");
  const sizeImgs = listOf(p.sizeImages).map(variantPhoto);
  const sizePrices = listOf(p.sizePrices).map(Number);
  // price follows the selected size when the sheet gives one per size
  const priceForSize = (i) => (sizePrices[i] > 0 ? sizePrices[i] : Number(p.price));
  let pr = priceOf(p, sizes.length ? priceForSize(0) : p.price);
  const leadTime = leadTimeOf(p);
  const leadNote = leadNoteOf(p);
  // named for stock specifically: `left` is already the gallery column below
  const stockLeft = availableOf(p.slug);
  const soldOut = stockLeft === 0;
  /* Once the real catalogue has spoken, a product it gave no id for cannot be
     ordered here — the intake would refuse it. Before that, a missing id only
     means the database has not answered yet, and nothing is closed. */
  const noId = cannotOrder(p);
  // remembered on the page so a later paint can tell the button has to change
  views.product.dataset.noid = noId ? "1" : "";
  // a pack you cannot actually fulfil should not be on offer
  const bundles = bundlesFor(p.slug).filter((b) => stockLeft === null || b.qty <= stockLeft);
  const cat = categoryBy(p.category);
  const revs = reviewsFor(p.slug);

  const pdp = document.getElementById("pdp");
  pdp.innerHTML = "";

  const back = document.createElement("a");
  back.className = "back";
  back.href = `#/c/${encodeURIComponent(p.category)}`;
  back.textContent = `← ${cat ? cat.name : "Буцах"}`;
  pdp.appendChild(back);

  const wrap = document.createElement("div");
  /* NJ (2026-12-16): намхан дэлгэцтэй утсанд (ихэвчлэн Android, FB апп дотор) машин сонгогч дэлгэцийн доор үлддэг байсан.
     Энд зураг намсаж, хүргэлт ба хямдралын мөр сонгогчийн доор орно. Өндөр дэлгэцэнд юу ч өөрчлөгдөхгүй. */
  const low = dl && window.matchMedia("(max-width: 600px) and (max-height: 760px)").matches;
  wrap.className = low ? "pdp pdp--low" : "pdp";

  /* ---- gallery ---- */
  const left = document.createElement("div");
  left.className = "pdp__left";
  const gallery = buildFrame(galleryOf(p), "pdp__gallery", 1200, p.name, PRODUCT_VIDEOS[p.slug] || null);
  /* Slide 0 is the video when there is one, so every index into the photos
     below is shifted by this much. */
  const vOff = gallery.dataset.video === "1" ? 1 : 0;
  if (vOff) {
    gallery.classList.add("pdp__gallery--video");
    const vid = gallery.querySelector("video");
    const snd = document.createElement("button");
    snd.type = "button";
    snd.className = "gsound";
    snd.setAttribute("aria-label", "Дуу асаах");
    snd.textContent = "🔇";
    snd.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      vid.muted = !vid.muted;
      snd.textContent = vid.muted ? "🔇" : "🔊";
      snd.setAttribute("aria-label", vid.muted ? "Дуу асаах" : "Дуу хаах");
      if (!vid.muted) vid.play().catch(() => {});
    });
    gallery.appendChild(snd);
    /* iOS inside the Facebook app sometimes ignores autoplay until a layout
       pass has happened; one nudge after paint covers it. */
    requestAnimationFrame(() => vid.play().catch(() => {}));
  }
  left.appendChild(gallery);

  const track = gallery.querySelector(".frame__track");
  const galleryCount = Number(gallery.dataset.count || 1);
  /* The sheet's own addresses for what the gallery is showing, kept in step
     with it, so the order summary can carry the picture the visitor was
     actually looking at instead of always the first one in the sheet. */
  const rawImages = [...galleryOf(p)];
  let dots = null;
  if (galleryCount > 1) {
    dots = document.createElement("div");
    dots.className = "pdp__dots";
    for (let i = 0; i < galleryCount; i++) {
      const d = document.createElement("span");
      d.className = "pdot" + (i === 0 ? " is-active" : "");
      dots.appendChild(d);
    }
    left.appendChild(dots);
    gallery.addEventListener("frame:index", (e) => {
      dots.querySelectorAll(".pdot").forEach((d, n) => d.classList.toggle("is-active", n === e.detail));
    });

    /* The set moved on its own and there was no way back to the photo someone
       wanted a second look at — they either caught it or waited for the loop.
       These put it in their hands. The rotation runs until they touch it and
       then stays out of the way, because a gallery that moves under a finger
       is worse than one that never moved at all. */
    const nav = (dir) => {
      gallery.dataset.manual = "1";
      stopFrames();
      showFrame(gallery, Number(gallery.dataset.index || 0) + dir);
    };
    pdpNav = nav;

    [
      ["prev", "‹", "Өмнөх зураг"],
      ["next", "›", "Дараагийн зураг"],
    ].forEach(([which, glyph, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `gnav gnav--${which}`;
      b.setAttribute("aria-label", label);
      b.textContent = glyph;
      b.addEventListener("click", (e) => {
        e.preventDefault();
        nav(which === "prev" ? -1 : 1);
      });
      gallery.appendChild(b);
    });

    dots.addEventListener("click", (e) => {
      const dot = e.target.closest(".pdot");
      if (!dot) return;
      const n = Array.from(dots.children).indexOf(dot);
      gallery.dataset.manual = "1";
      stopFrames();
      showFrame(gallery, n);
    });

    /* On a phone the arrows are a courtesy; the swipe is what people try. */
    let swipeX = null;
    gallery.addEventListener("touchstart", (e) => { swipeX = e.touches[0].clientX; }, { passive: true });
    gallery.addEventListener("touchend", (e) => {
      if (swipeX === null) return;
      const dx = e.changedTouches[0].clientX - swipeX;
      swipeX = null;
      if (Math.abs(dx) > 40) nav(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* Picking a colour or size jumps the gallery to that variant's photo, so
     the picture always matches what is actually being ordered. The sheet
     supplies those photos in colorImages / sizeImages, in the same order as
     the options themselves. */
  const showVariantImage = (photo) => {
    if (!photo || !photo.src) return;
    const url = photo.src;
    const imgs = Array.from(track.querySelectorAll("img"));
    /* `data-src` counts too: a slide the visitor has not reached yet holds its
       address there and not in `src`, and missing it would append a second copy
       of a photo the gallery already has. */
    let idx = imgs.findIndex(
      (im) => im.getAttribute("src") === url || im.dataset.src === url || im.src === url
    );
    if (idx === -1) {
      const extra = document.createElement("img");
      extra.src = url;
      if (photo.fallback) extra.dataset.fallback = photo.fallback;
      extra.alt = p.name;
      extra.decoding = "async";
      track.appendChild(extra);
      rawImages.push(photo.raw || url);
      idx = imgs.length;
      gallery.dataset.count = String(idx + 1 + vOff);
      if (dots) {
        const d = document.createElement("span");
        d.className = "pdot";
        dots.appendChild(d);
      }
    }
    gallery.dataset.manual = "1"; // stop the auto-rotation fighting the pick
    stopFrames();
    showFrame(gallery, idx + vOff);
  };

  /* v4: нэр, амлалт, үнэ зургийн ДЭЭР (hero). tagline талбар байвал тэр нь том гарчиг, нэр нь жижиг дээр нь. */
  const F = splitFeatures(p.desc);
  /* Хэмжээ сонгогчтой бараа: «Дэлгэрэнгүй»-ийн хэмжээ/цээж/урт/«жижигдүү» мөрүүдийг сонгогч өөрөө харуулна. */
  const G = sizes.length && SIZE_GUIDE[p.slug] ? SIZE_GUIDE[p.slug] : null;
  if (G && F) F.rest = F.rest.filter((x) => !/тойрог|жижигдүү|^урт$|^хэмжээ$/i.test(String(x.t).trim()));
  const tagline = String(p.tagline || p.headline || "").trim();
  left.classList.add("pdp4__hero");
  const over = document.createElement("div");
  over.className = "pdp4__over";
  over.innerHTML = `
    ${tagline ? `<p class="pdp4__eyebrow">${esc(p.name)}</p><h1 class="pdp__name pdp4__name">${esc(tagline)}</h1>` : `<h1 class="pdp__name pdp4__name">${esc(p.name)}</h1>`}
    ${F && F.head && F.head !== p.name ? `<p class="pdp4__sub">${esc(F.head)}</p>` : ""}
    <div class="pdp4__priceline"><div class="pdp__prices" id="pdpPrices"></div>
      <p class="shipline${deliveryIncluded(p) ? " shipline--in" : ""}">${esc(deliveryLine(p))}</p></div>`;
  gallery.appendChild(over);
  wrap.appendChild(left);

  /* ---- info + options ---- */
  const right = document.createElement("div");
  right.className = "pdp4__info";
  const fastHtml = !shipHold(p) /* NYB1 */ && !isPreorder(p) && stockLeft !== null && stockLeft > 0 ? `<p class="fastline">${esc(FAST_LINE)}</p>` : "";
  right.innerHTML = `
    ${showsWait(p) ? `<p class="preline">${esc(preorderLabel(p))}</p><p class="precancel">${esc(PREORDER_CANCEL)}</p>` : ""}
    ${low ? "" : fastHtml}
    ${!isPreorder(p) && stockLeft !== null && stockLeft > 0 && stockLeft <= 5 ? `<p class="stockline">Үлдсэн ${stockLeft} ширхэг</p>` : ""}

    ${low ? "" : shipBarHtml(p) + saleBarHtml(p)}
    ${dl ? `<div class="carbox" id="carBox"></div>` : ""}
    ${low ? fastHtml + shipBarHtml(p) + saleBarHtml(p) : ""}
    ${colors.length && picOpts ? `<div class="opt opt--pic"><span class="opt__label">Өнгө <b id="colorName">${esc(colors[0])}</b> <span class="opt__n">${colors.length} сонголт</span></span>
      <div class="opt__row opt__row--pic" data-opt="color">
        ${colors.map((c, i) => `<button class="chip chip--pic${i === 0 ? " is-active" : ""}" data-i="${i}" title="${esc(c)}"><img src="${esc(thumbOf(colorImgs[i]))}" alt="${esc(c)}" loading="lazy" decoding="async"><span>${esc(c)}</span></button>`).join("")}
      </div></div>` : colors.length ? `<div class="opt opt--sw"><span class="opt__label">${colors.length === 1 && !swatchOf(colors[0]) ? "Сонголт" : "Өнгө"} <b id="colorName">${esc(colors[0])}</b></span>
      <div class="opt__row opt__row--sw" data-opt="color">
        ${colors.map((c, i) => { const sw = swatchOf(c); return `<button class="chip${sw ? " chip--sw" : ""}${i === 0 ? " is-active" : ""}" data-i="${i}" title="${esc(c)}"${sw ? ` style="--sw:${sw}"` : ""}>${esc(c)}</button>`; }).join("")}
      </div></div>` : ""}

    ${sizes.length ? `<div class="opt"><span class="opt__label">Хэмжээ${!G && F && F.rest.some((x) => /тойрог|урт|см/i.test(x.t + x.d)) ? ` <a class="opt__link" href="#pdpMore">Аль хэмжээ надад?</a>` : ""}</span>
      <div class="opt__row opt__row--sz" data-opt="size">
        ${sizes.map((s, i) => `<button class="chip chip--sz${sizes.length === 1 && i === 0 ? " is-active" : ""}" data-i="${i}">${esc(s)}</button>`).join("")}
      </div>${G ? sizeGuideHtml(G) : ""}</div>` : ""}
    <p class="skuwait" id="skuWait" hidden></p>

    ${
      bundles.length
        ? `<div class="opt"><span class="opt__label">БАГЦ СОНГОХ</span>
             <div class="packs" id="packs"></div>
           </div>`
        : `<div class="opt"><span class="opt__label">${dl ? "ТОО (ХОС)" : "ТОО ШИРХЭГ"}</span>
             <div class="qty">
               <button class="qty__btn" data-step="-1">−</button>
               <span class="qty__val" id="qtyVal">1</span>
               <button class="qty__btn" data-step="1">+</button>
             </div>
           </div>`
    }
    ${!dl && !soldOut && !noId ? `<div class="bnd" id="bundleBox" hidden></div>` : ""}

    ${
      soldOut
        ? `<div class="buy buy--out" aria-disabled="true">
             <span class="buy__label">ДУУССАН</span>
           </div>
           <p class="note">Энэ бараа түр дууссан байна. Дахин нөөцлөгдөх үед<br>захиалах боломжтой болно.</p>`
        : noId
        ? `<div class="buy buy--out" aria-disabled="true">
             <span class="buy__label">УТСААР ЗАХИАЛНА</span>
           </div>
           <a class="callbuy" href="tel:95505717">Залгаж захиалах · 9550-5717</a>
           ${chatButton(p.name, p.slug)}
           <p class="note">Энэ барааг одоогоор онлайнаар захиалах боломжгүй.<br>9550-5717 руу залгавал шууд бүртгэнэ.</p>`
        : `<!-- STEP ONE ON THE PRODUCT PAGE (2026-09-29, owner's design). Measured
                the day before: ~90 visitors reached this page from the advert and
                6 pressed «Захиалах»; of those who went on, several left after the
                phone step believing the order was done. The number and name are now
                asked here, beside the price, and the button says there is a second
                step, so neither the extra page nor a false «done» stands between
                the advert and the address. -->
           <div class="qform" id="qform">
             <div class="qform__step">ЗАХИАЛГА · АЛХАМ 1/2</div>
             ${dl ? `<div class="qpick" id="qPick" hidden></div>` : ""}
             <label class="field__label" for="qPhone">УТАСНЫ ДУГААР</label>
             <input class="input input--big" id="qPhone" type="tel" inputmode="numeric" maxlength="14" placeholder="8 оронтой" autocomplete="tel">
             <p class="qform__ship">${esc(deliveryIncluded(p) ? "🚚 Хүргэлт үнэгүй · Монгол даяар" : "🚚 Хүргэлт " + deliverySummary())}</p>
             <p class="err" id="qErr"></p>
           </div>
           <a class="buy" href="#" id="buyBtn">
             <span class="buy__total" id="buyTotal"></span>
             <span class="buy__label">ЗАХИАЛАХ →</span>
           </a>
           <p class="qform__next">Дараагийн алхамд хүргэлтийн хаягаа оруулна</p>
           <!-- The people this shop sells to are used to ordering by talking to
                someone. The number is the one already in the header; here it
                is a way to order, not a complaint line. -->
           <p class="pdp4__trust"><span>${deliveryIncluded(p) ? "хүргэлт үнэгүй" : "хүргэлт " + esc(deliverySummary())}</span><span>хүлээж аваад төлнө</span><span>${esc(leadTime)}</span></p>
           <p class="pdp4__alt">Асуух зүйл байна уу? <a class="callbuy" href="tel:95505717">9550-5717</a> · ${chatButton(p.name, p.slug)}</p>
           ${isPreorder(p) ? "" : `<p class="pdp4__alt pickline">📍 Өөрөө очиж үзэж, авч болно · <a class="callbuy" href="${PICKUP.map}" target="_blank" rel="noopener">${esc(PICKUP.place)}</a></p>`}`
    }

    <a class="vidbtn" id="instVid" href="#" target="_blank" rel="noopener" hidden>▶ Угсрах бичлэг үзэх</a>

    ${MOOD[p.slug] ? moodHtml(MOOD[p.slug]) : ""}

    ${F ? `<div class="pdp4__feat">${F.cards.map((c) => `<div class="pdp4__fcard${c.hero ? " pdp4__fcard--hero" : ""}"><i>${c.ic || featIcon(c.t + " " + c.d)}</i><b>${esc(c.t)}</b><span>${esc(c.d)}</span></div>`).join("")}</div>` : descBlock(p.desc)}

    <section class="pdp4__steps">
      <h2 class="pdp4__h">Яаж явагддаг вэ</h2>
      <div class="pdp4__step"><i>1</i><div><b>Утасны дугаараа үлдээнэ</b><span>30 секунд. Дараагийн алхамд хаяг.</span></div></div>
      <div class="pdp4__step"><i>2</i><div><b>${isPreorder(p) ? "Бид залгаж баталгаажуулна" : "Баталгаажуулна"}</b><span>${isPreorder(p) ? esc(leadTime) : (shipHold(p) ? esc(`нөөцтэй бол ${shipHold(p).day} хүргэлтэд гарна`) : "нөөцтэй бол шууд маргаашийн хүргэлтэд")}</span></div></div>
      <div class="pdp4__step"><i>3</i><div><b>Хүлээж аваад төлнө</b><span>${isPreorder(p) ? "хүргэгдэхэд · бэлэн эсвэл шилжүүлэг" : "өглөө 08:00–12:00 · бэлэн эсвэл шилжүүлэг"}</span></div></div>
    </section>

    <div class="pdp4__acc" id="pdpMore">
      ${F && F.rest.length ? `<details class="pdp4__d" open><summary>Дэлгэрэнгүй</summary><ul class="pdp__desc-list">${F.rest.map((x) => `<li>${x.t ? `<b>${esc(x.t)}</b> — ` : ""}${esc(x.d)}</li>`).join("")}</ul></details>` : ""}
      <details class="pdp4__d"><summary>Хүргэлт ба төлбөр</summary>
        <div class="trust">
          <div><b>Хүргэлт</b>${deliveryIncluded(p) ? "Үнэгүй · Монгол даяар" : deliverySummary() + " · тусдаа төлнө"}</div>
          <div><b>${isPreorder(p) ? "Хаяг" : "Хугацаа"}</b>${esc(leadTime)}</div>
          <div><b>Төлбөр</b>Хүргэлтээр эсвэл шилжүүлгээр</div>
          <div><b>Захиалгын код</b>Бүртгэл, хяналттай</div>
        </div>
        <p class="leadnote">${esc(leadNote)}</p>
        ${isPreorder(p) ? "" : `<p class="pickup"><b>Өөрөө очиж үзэх, авах</b>${esc(PICKUP.place)} — ${esc(PICKUP.where)}. ${esc(PICKUP.how[0].toUpperCase() + PICKUP.how.slice(1))}. <a href="${PICKUP.map}" target="_blank" rel="noopener">Газрын зураг →</a></p>`}</details>
      <details class="pdp4__d"><summary>Буцаалт, солилт</summary><p class="pdp4__p">Хэмжээ таараагүй бол хүргэлтээс хойш 7 хоногийн дотор сольж өгнө. Гэмтэлтэй ирсэн бол мөнгийг буцаана. <a href="#/policy/return">Буцаалтын бодлого →</a></p></details>
    </div>
    <button class="share" type="button" data-slug="${esc(p.slug)}">Холбоос хуулах</button>`;
  wrap.appendChild(right);
  pdp.appendChild(wrap);
  bindMood(right, p.slug);

  views.product.addEventListener("pointerdown", () => (pdpTouched = true), { once: true });
  // typing in the order fields (keyboard, autofill) counts as touching the page too
  views.product.addEventListener("focusin", () => (pdpTouched = true), { once: true });

  /* The button sat 1.8 screens down a phone, under the gallery, the description
     and the options, and the price went out of sight with it. This bar keeps
     both under the thumb for as long as the real button is off screen, and
     steps aside the moment it is not — two of the same button in view at once
     reads as a mistake. It belongs to the view, so it goes when the view does,
     and it is rebuilt with the page so it never outlives the product it names. */
  views.product.querySelectorAll(".stickybuy").forEach((n) => n.remove());
  if (stickyWatch) stickyWatch.disconnect();
  stickyWatch = null;
  const realBuy = right.querySelector("#buyBtn");
  let stickyPrice = null;
  if (realBuy) {
    const bar = document.createElement("div");
    bar.className = "stickybuy";
    bar.hidden = true;
    bar.innerHTML = `
      <span class="stickybuy__sum">
        <span class="stickybuy__price"></span>
        ${showsWait(p) ? `<span class="stickybuy__ship stickybuy__ship--pre">${esc(
          "Урьдчилсан" + (p.shipsInDays ? ` · ~${p.shipsInDays} хоногт` : "")
        )}</span>` : ""}
        <span class="stickybuy__ship">${esc(
          deliveryIncluded(p) ? "хүргэлт үнэгүй" : "+ хүргэлт " + deliverySummary()
        )}</span>
      </span>
      <a class="stickybuy__go" href="#">ЗАХИАЛАХ</a>`;
    stickyPrice = bar.querySelector(".stickybuy__price");
    bar.querySelector(".stickybuy__go").addEventListener("click", (e) => {
      e.preventDefault();
      const qp = right.querySelector("#qPhone");
      if (qp && qp.value.replace(/\D/g, "").length < 8) {
        qp.scrollIntoView({ block: "center", behavior: "smooth" });
        qp.focus({ preventScroll: true });
        return;
      }
      realBuy.click(); // one path to the order form, whichever button was pressed
    });
    views.product.appendChild(bar);
    if ("IntersectionObserver" in window) {
      stickyWatch = new IntersectionObserver(([entry]) => {
        bar.hidden = entry.isIntersecting;
      });
      stickyWatch.observe(realBuy);
    }
    /* without the observer the bar would cover the button it stands in for,
       so it simply stays away */
  }

  /* The address bar shows the in-shop address, the one with the `#`, and that
     is the one that gets pasted under a reel — where the crawlers cannot read
     past the `#` and the post ends up captioned with nothing. Hand over the
     address of the product's own page instead, so the right link is the easy
     one to send. */
  const shareBtn = right.querySelector(".share");
  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const link = `${location.origin}/p/${encodeURIComponent(p.slug)}/`;
      const said = (msg) => {
        shareBtn.textContent = msg;
        setTimeout(() => (shareBtn.textContent = "Холбоос хуулах"), 2200);
      };
      try {
        // the in-app browsers this shop is opened from are the likeliest to
        // withhold the clipboard, so the older route stays as a fallback
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(link);
        } else {
          const box = document.createElement("textarea");
          box.value = link;
          box.setAttribute("readonly", "");
          box.style.cssText = "position:fixed;top:-1000px";
          document.body.appendChild(box);
          box.select();
          document.execCommand("copy");
          box.remove();
        }
        said("Хуулагдлаа ✓");
      } catch (ex) {
        said(link);
      }
    });
  }

  /* ---- selection state ---- */
  let qty = 1;
  let color = colors[0] || "";
  /* RZ (2026-12-15, эзэн): олон размертай бол урьдчилан сонгохгүй — S автоматаар сонгогдож буруу размер очиж байсан */
  let sizeIdx = sizes.length === 1 ? 0 : -1;
  let size = sizes.length === 1 ? sizes[0] : "";
  const qtyVal = right.querySelector("#qtyVal");
  const buyTotal = right.querySelector("#buyTotal");
  const priceBox = wrap.querySelector("#pdpPrices"); // v4: үнэ hero дээр (left талд)

  /* A bundle is a fixed total for a fixed count, so once one is chosen it
     overrides the per-unit maths entirely. `pack === null` means the plain
     single-unit path with the quantity stepper. */
  let pack = null;
  const packsBox = right.querySelector("#packs");

  const orderTotal = () => (pack ? pack.price : pr.now * qty);

  const renderPacks = () => {
    if (!packsBox) return;
    const single = { qty: 1, price: pr.now, label: "" };
    packsBox.innerHTML = [single, ...bundles]
      .map((b, i) => {
        const per = Math.round(b.price / b.qty);
        const saved = pr.now * b.qty - b.price;
        const pct = Math.round((saved / (pr.now * b.qty)) * 100);
        const active = (pack === null && i === 0) || (pack && pack.qty === b.qty);
        return `<button class="pack${active ? " is-active" : ""}" data-i="${i}">
            <span class="pack__dot"></span>
            <span class="pack__body">
              <span class="pack__qty">${b.qty} ширхэг</span>
              ${b.label ? `<span class="pack__label">${esc(b.label)}</span>` : ""}
              ${b.qty > 1 ? `<span class="pack__per">${money(per)} / ширхэг</span>` : ""}
            </span>
            <span class="pack__right">
              <span class="pack__price">${money(b.price)}</span>
              ${saved > 0 && pct > 0 ? `<span class="pack__save">${pct}% хэмнэнэ</span>` : ""}
            </span>
          </button>`;
      })
      .join("");

    packsBox.querySelectorAll(".pack").forEach((btn) =>
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.i);
        pack = i === 0 ? null : bundles[i - 1];
        qty = pack ? pack.qty : 1;
        renderPacks();
        refreshTotalLine();
      })
    );
  };

  /* BN (2026-12-11, эзэн): багц — энэ бараатай хамт өөр бараа хямд үнээр (DB bundle_offer). bnd = бүрэн сонгосон үед л объект. */
  let bnd = null, bndOn = false, bndCar = null;
  const refreshTotalLine = () => {
    // absent when the product is sold out — the button is replaced, not hidden
    if (!buyTotal) return;
    const extra = bnd ? bnd.price : 0;
    buyTotal.textContent = `${qty} ${unitOf(p)}${bnd ? " + гэрэл" : ""} · ${money(orderTotal() + extra)}`;
    if (stickyPrice) stickyPrice.textContent = money(orderTotal() + extra);
  };

  let dlPrice = 0;   // D72: хаалганы гэрлийн сонгосон загварын үнэ (0 = барааны үнэ)
  const refreshPrice = () => {
    pr = priceOf(p, dlPrice > 0 ? dlPrice : sizeIdx >= 0 ? priceForSize(sizeIdx) : p.price);
    priceBox.innerHTML = `
      <span class="price-now">${money(pr.now)}</span>
      ${pr.on ? `<span class="price-was">${money(pr.was)}</span>` : ""}
      ${pr.on ? `<span class="tag">-${pr.pct}%</span>` : ""}`;
    renderPacks();
    refreshTotalLine();
  };
  refreshPrice();
  if (!dl) startSaleBar(right);   // MD
  paintSkuWait();
  paintSizeStock(p, color);
  if (dl) {
    right.classList.add("car-locked");
    startSaleBar(right);   // MD
    mountCarPicker(p, right, (st) => {
      car = st && st.ok ? st : null;
      right.classList.toggle("car-locked", !car);
      /* NI: товч дарахын өмнө яг аль загвар захиалагдахыг зураг, нэрээр нь хэлнэ */
      const pl = right.querySelector("#qPick");
      if (pl) {
        pl.hidden = !car;
        pl.innerHTML = car ? pickHtml({ image: car.image, title: car.design, sub: carText(car) }) : "";
      }
    });
    right.addEventListener("dl:design", (e) => { if (e.detail && e.detail.src) showVariantImage(variantPhoto(e.detail.src)); });   // MC
    right.addEventListener("dl:price", (e) => { const np = (e.detail && Number(e.detail.price)) || 0; if (np !== dlPrice) { dlPrice = np; refreshPrice(); } });   // D72
  }

  right.querySelectorAll(".opt__row").forEach((row) =>
    row.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      const i = Number(chip.dataset.i);
      row.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === chip));
      if (row.dataset.opt === "color") {
        color = colors[i];
        const cn = right.querySelector("#colorName");
        if (cn) cn.textContent = color;
        showVariantImage(colorImgs[i]);
        paintSizeStock(p, color);
      } else {
        size = sizes[i];
        sizeIdx = i;
        showVariantImage(sizeImgs[i]);
        refreshPrice(); // a bigger size is a different price
      }
      paintSkuWait();
    })
  );
  if (G) bindSizeGuide(right, G);

  right.querySelectorAll(".qty__btn").forEach((b) =>
    b.addEventListener("click", () => {
      const ceiling = orderCeiling(p.slug, Infinity);
      qty = Math.min(ceiling, Math.max(1, qty + Number(b.dataset.step)));
      if (qtyVal) qtyVal.textContent = String(qty);
      refreshTotalLine();
    })
  );

  /* The number field on the product page takes digits only, as the one on the
     order page does, and its first touch is the funnel's phone_focus. */
  const qPhone = right.querySelector("#qPhone");
  const qErr = right.querySelector("#qErr");
  if (qPhone) {
    qPhone.addEventListener("focus", () => { ckSlug = p.slug; ck("phone_focus"); });
    qPhone.addEventListener("input", () => {
      /* room for a country code or a leading 0 while it is being typed;
         readQuickPhone() sets both aside before the number is checked */
      const raw = qPhone.value.replace(/[^0-9]/g, "");
      const room = raw.startsWith("976") ? 11 : raw.startsWith("0") ? 9 : 8;
      const digits = raw.slice(0, room);
      if (qPhone.value !== digits) qPhone.value = digits;
      qPhone.classList.remove("is-invalid");
      if (qErr) qErr.textContent = "";
      if (readQuickPhone().length === 8) { ckSlug = p.slug; ck("phone_typed"); }
    });
    qPhone.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); right.querySelector("#buyBtn")?.click(); } });
  }
  const readQuickPhone = () => {
    let ph = qPhone ? qPhone.value.replace(/\D/g, "") : "";
    if (ph.length === 11 && ph.startsWith("976")) ph = ph.slice(3);
    if (ph.length === 9 && ph.startsWith("0")) ph = ph.slice(1);
    return ph;
  };

  /* BN (2026-12-11): «Машинтай юу?» багцын карт. Санал DB-ээс (bundle_offer_get) ирнэ; ирэхгүй бол карт нуугдмал. */
  const bndBox = right.querySelector("#bundleBox");
  if (bndBox) {
    carRpc("bundle_offer_get", { p: { slug: p.slug } }, 8000)
      .then((o) => {
        if (!o || o.ok !== true || !Array.isArray(o.groups) || !o.groups.length) return;
        let gi = 0, pick = null;
        const avail = (g) => (g.designs || []).filter((x) => Number(x.avail) > 0);
        const sync = () => {
          const g = o.groups[gi];
          bnd = bndOn && pick && bndCar
            ? { sku_id: pick.sku_id, label: `${g.label} · ${pick.label}`, img: pick.img, price: Number(o.price_mnt) || 0, model_key: bndCar.model_key, model_label: bndCar.label, year: bndCar.year_from || null }
            : null;
          refreshTotalLine();
        };
        const draw = () => {
          const g = o.groups[gi];
          const ds = avail(g);
          if (pick && !ds.some((x) => x.sku_id === pick.sku_id)) pick = null;
          const models = Array.isArray(g.models) ? g.models : [];
          bndBox.classList.toggle("is-on", bndOn);
          bndBox.innerHTML =
            `<div class="bnd__top">
               <div class="bnd__ic" aria-hidden="true">🚗</div>
               <div class="bnd__tx"><div class="bnd__q">${esc(o.title || "Машинтай юу?")}</div>
                 <div class="bnd__pr">Хаалганы гэрэл хамт авбал <b>${money(o.price_mnt)}</b>${o.list_mnt ? ` <s>${money(o.list_mnt)}</s>` : ""}</div></div>
               <button type="button" class="bnd__tg${bndOn ? " is-on" : ""}" role="switch" aria-checked="${bndOn}" aria-label="Хаалганы гэрэл нэмэх"><i></i></button>
             </div>` +
            (bndOn
              ? `<div class="bnd__seg">${o.groups.map((x, i) => `<button type="button" class="${i === gi ? "is-on" : ""}" data-g="${i}">${esc(x.label)}</button>`).join("")}</div>
                 <div class="bnd__opts">${ds.map((x) => `<button type="button" class="bnd__op${pick && pick.sku_id === x.sku_id ? " is-on" : ""}" data-sku="${esc(x.sku_id)}"><span class="bnd__ph" style="background-image:url('${esc(x.img)}')"></span><span class="bnd__nm">${esc(x.label)}${pick && pick.sku_id === x.sku_id ? "<em>✓</em>" : ""}</span></button>`).join("") || `<p class="bnd__fine">Энэ брэндийн загвар түр дууссан.</p>`}</div>
                 <label class="bnd__car"><span>Таны машин</span><select><option value="">— сонгоно уу —</option>${models.map((m) => `<option value="${esc(m.model_key)}"${bndCar && bndCar.model_key === m.model_key ? " selected" : ""}>${esc(m.label)}${m.year_from ? ` · ${m.year_from}–${m.year_to || "одоо"}` : ""}</option>`).join("")}</select></label>
                 <p class="bnd__err" hidden></p>
                 <p class="bnd__fine">Зүүн + баруун хаалганы хос · энэ бараатай хамт нэг хүргэлтээр ирнэ</p>`
              : "");
          const sel = bndBox.querySelector("select");
          if (sel) sel.addEventListener("change", () => { bndCar = models.find((m) => m.model_key === sel.value) || null; ckSlug = p.slug; ck("bundle_car", sel.value); sync(); });
        };
        bndBox.addEventListener("click", (e) => {
          const t = e.target.closest("button");
          if (!t || !bndBox.contains(t)) return;
          ckSlug = p.slug;
          if (t.classList.contains("bnd__tg")) { bndOn = !bndOn; ck(bndOn ? "bundle_on" : "bundle_off"); }
          else if (t.dataset.g != null) { gi = Number(t.dataset.g) || 0; pick = null; bndCar = null; }
          else if (t.dataset.sku) { pick = avail(o.groups[gi]).find((x) => x.sku_id === t.dataset.sku) || null; ck("bundle_pick", t.dataset.sku); }
          draw();
          sync();
        });
        draw();
        bndBox.hidden = false;
        ckSlug = p.slug; ck("bundle_view", o.id);
      })
      .catch(() => {});
  }

  /* GR (2026-11-11, эзэн): «Угсрах бичлэг үзэх». Холбоосыг app_text-ээс
     (web_install_video) уншина — эзэн шинэ бичлэг тавихад сайт дахин build хийх
     шаардлагагүй. Холбоос ирээгүй бол товч нуугдмал хэвээр. */
  const instVid = right.querySelector("#instVid");
  if (instVid) {
    carRpc("web_install_video", { p_slug: p.slug }, 8000)
      .then((u) => {
        if (typeof u !== "string" || !/^https:\/\//.test(u)) return;
        instVid.href = u;
        instVid.hidden = false;
        instVid.addEventListener("click", () => ck("install_video"));
      })
      .catch(() => {});
  }

  right.querySelector("#buyBtn")?.addEventListener("click", (e) => {
    e.preventDefault();
    if (dl && !car) {
      /* машин баталгаажаагүй бол захиалга эхлэхгүй — шалгагч руу аваачна */
      const cb = right.querySelector("#carBox");
      ck("car_buy_nocar");
      if (cb) {
        cb.scrollIntoView({ block: "center", behavior: "smooth" });
        /* GR3: чимээгүй гүйлгэхийн оронд юу хийхийг хэлнэ */
        let nudge = cb.querySelector(".carbox__nudge");
        if (!nudge) {
          nudge = document.createElement("p");
          nudge.className = "carbox__nudge";
          cb.insertBefore(nudge, cb.firstChild);
        }
        nudge.textContent = "👇 Захиалахын өмнө машинаа товшоод сонгоно уу (1 товшилт). Олдохгүй бол 9550-5717 руу залгаарай.";
        nudge.classList.remove("is-flash"); void nudge.offsetWidth; nudge.classList.add("is-flash");
      }
      return;
    }
    /* RZ (2026-12-15): размер сонгоогүй бол захиалга эхлэхгүй */
    if (sizes.length > 1 && sizeIdx < 0) {
      ckSlug = p.slug;
      ck("size_missing");
      const el = right.querySelector("#skuWait");
      if (el) { el.textContent = "👆 Эхлээд размераа сонгоно уу."; el.hidden = false; }
      const row = right.querySelector('.opt__row[data-opt="size"]');
      if (row) row.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    /* M8: нөөцтэй барааны дууссан хувилбарыг захиалуулахгүй (сервер ч дахин шалгана) */
    if (liveIsOn(p)) {
      const lg = liveGuard(p);
      const a = skuAvail(p.slug, color, size);
      if ((lg && lg.allOut) || (a !== null && a < qty)) {
        const el = right.querySelector("#skuWait");
        if (el) {
          const alt = liveAlternatives(p, color, size);
          el.textContent = lg && lg.allOut ? lg.msg : a !== null && a > 0 ? `«${[color, size].filter(Boolean).join(" ")}» ${a} ширхэг л үлдсэн.` : `«${[color, size].filter(Boolean).join(" ")}» дууссан.` + (alt.length ? ` Бэлэн байгаа: ${alt.join(", ")}.` : "");
          el.hidden = false;
          el.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        return;
      }
    }
    /* BN: багцыг асаасан ч загвар/машинаа сонгоогүй бол хэлнэ (хагас сонголттой захиалга явуулахгүй) */
    if (bndOn && !bnd) {
      const er = bndBox && bndBox.querySelector(".bnd__err");
      if (er) { er.textContent = "Гэрлийн загвар болон машинаа сонгоно уу — эсвэл товчийг унтраана уу."; er.hidden = false; }
      if (bndBox) bndBox.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    /* «open» = pressed «Захиалах», counted before the number is checked, so the
       funnel still shows how many wanted to order and how many then gave a number */
    ckSlug = p.slug;
    ck("open");
    const quickPhone = readQuickPhone();
    if (qPhone && !/^\d{8}$/.test(quickPhone)) {
      ckSlug = p.slug;
      ck("invalid", "inline:" + quickPhone.length);
      qPhone.classList.add("is-invalid");
      if (qErr) qErr.textContent = quickPhone.length ? "Утасны дугаар 8 оронтой тоо байх ёстой." : "Утасны дугаараа оруулна уу — захиалгын мэдээллийг SMS-ээр илгээнэ.";
      qPhone.scrollIntoView({ block: "center", behavior: "smooth" });
      qPhone.focus({ preventScroll: true });
      return;
    }
    setDraft({
      /* typed on the product page: the order page sends step one by itself */
      phone: quickPhone || "",
      auto: !!quickPhone,
      slug: p.slug,
      /* what the order intake knows the product by: the Supabase UUID. Every
         source the shop paints from carries it now — the database itself and
         the offline copy built from it. The slug is never sent in its place:
         the intake dropped its slug bridge on 2026-09-18 and would refuse it. */
      productId: p.product_id || "",
      name: p.name,
      /* Whatever is on screen — the colour they picked, the angle they
         stopped on. It used to be the sheet's first photo no matter what,
         which on this shop is often the supplier's advert. */
      /* NI: the door light's designs are separate goods, so its picture is the
         design being ordered and never whichever slide the gallery stopped on. */
      image: (dl && car && car.image) || rawImages[Number(gallery.dataset.index || 0) - vOff] || p.images[0] || "",
      unit: pack ? Math.round(pack.price / pack.qty) : pr.now,
      qty,
      goods: orderTotal(),
      pack: pack ? pack.label || `${pack.qty} ширхэгийн багц` : "",
      color: dl && car ? car.design : color,
      size,
      /* the SKU those two picks add up to — the intake books stock by it */
      skuId: dl && car ? car.sku_id : skuFor(p, color, size),
      car: dl && car ? { model_key: car.model_key, year: car.year, label: car.label, lit: true, make: car.make, group: car.group, quick: !!car.quick, range: car.range || "" } : null,
      leadTime,
      leadNote,
      preorder: isPreorder(p),
      test: isTest(p),
      shipsInDays: p.shipsInDays || null,
      bundle: bnd ? Object.assign({}, bnd) : null,
    });
    if (window.fbq)
      fbq("track", "InitiateCheckout", {
        content_ids: [p.slug],
        content_type: "product",
        content_name: p.name,
        num_items: qty,
        ...pixelValue(orderTotal()),
      });
    ckSlug = p.slug;
    ck("open");
    location.hash = "#/order";
  });

  /* ---- reviews ---- */
  if (revs.length) {
    const box = document.createElement("section");
    box.className = "reviews";
    box.innerHTML =
      `<h2 class="reviews__head">Хэрэглэгчдийн сэтгэгдэл</h2>` +
      revs
        .map(
          (r) => `<article class="rev">
            ${r.rating ? `<div class="rev__stars">${"★".repeat(Math.min(5, r.rating))}${"☆".repeat(Math.max(0, 5 - r.rating))}</div>` : ""}
            ${r.text ? `<p class="rev__text">${esc(r.text)}</p>` : ""}
            ${r.name ? `<span class="rev__name">— ${esc(r.name)}</span>` : ""}
            ${r.image ? `<div class="rev__shot"><img src="${imageUrl(r.image)}" alt="" loading="lazy"></div>` : ""}
          </article>`
        )
        .join("");
    pdp.appendChild(box);
  }

  /* Once per visit to the product, not once per drawing of it. The page is
     drawn again when the catalogue lands a second later, and each drawing used
     to report another view — measured in Meta's Test Events on 2026-09-21: two
     ViewContent two seconds apart for one visitor. That inflates the top of
     the funnel and makes every step below it look worse than it is. `route()`
     clears the mark, so coming back to the product counts again. */
  /* GR3 (2026-11-11): өөрсдийн юүлүүрийн дээд шат. Meta LPV ~300/өдөр байхад манай эхний
     тэмдэглэл (машин шалгасан) ~15/өдөр — хаана гарч байгааг харахын тулд хуудас нээгдсэнийг тоолно. */
  try { if (!ckSeen.has("view")) { ckSlug = p.slug; ck("view"); } } catch (e) { /* telemetry */ }
  if (window.fbq && viewReported !== p.slug) {
    viewReported = p.slug;
    fbq("track", "ViewContent", {
      content_ids: [p.slug],
      content_name: p.name,
      content_type: "product",
      ...pixelValue(pr.now),
    });
  }
}

/* ========================================================================
   ORDER
   The pick made on the product page has to survive the hop to the form (and
   a refresh), so it is parked in sessionStorage rather than a bare variable.
   ===================================================================== */
const DRAFT_KEY = "ss_draft";
/* the order made in step one, so a refresh returns to the address step */
const STEP2_KEY = "ss_step2";
const setDraft = (d) => sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
/* Which exact goods a draft asks for: design or colour and size, and the car. */
const pickKey = (d) => [d.skuId || "", d.color || "", d.size || "", d.car ? d.car.model_key : ""].join("|");
const getDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null");
  } catch {
    return null;
  }
};

async function renderOrder() {
  const d = getDraft();
  if (!d) return goHome();
  setHead("Захиалга", "/");
  /* The picker needs its lists. They are usually here already; if not, the
     form waits a moment for them and otherwise falls back to a written
     address — this page must never hang on a request. */
  if (!addressData) {
    await Promise.race([loadAddressData(), new Promise((r) => setTimeout(r, 2500))]);
    if (!/^#\/order(\/|$)/.test(location.hash)) return; // they left meanwhile
  }
  const A = addressData;
  /* The address they gave last time, on this phone. Someone ordering again
     next month finds it filled in and only checks it — the part of the form
     that costs the most taps is the part that changes the least. */
  let savedAddr = {};
  try { savedAddr = JSON.parse(localStorage.getItem("ss_addr") || "{}") || {}; } catch (e) { /* private window */ }

  const shipRaw = (DB.shop.delivery || []).length
    ? DB.shop.delivery
    : [
        { name: "Энгийн хүргэлт", price: 7000, note: "Улаанбаатар хот" },
        { name: "Шуурхай хүргэлт", price: 12000, note: "Улаанбаатар хот" },
        { name: "Орон нутаг", price: 7000, note: "Унаагаар илгээнэ · унаанд тавихад хүргэлтийн ажилтан мөнгө шилжүүлэх SMS явуулна" },
      ];
  const shipIncluded = deliveryIncluded(productBy(d.slug));
  const shipBase = shipIncluded ? Math.min(...shipRaw.map((x) => Number(x.price) || 0)) : 0;
  const ship = shipRaw.map((x) => ({
    ...x,
    price: Math.max(0, (Number(x.price) || 0) - shipBase),
    priceMax: x.priceMax ? Math.max(0, Number(x.priceMax) - shipBase) : x.priceMax,
  }));

  const page = document.getElementById("orderPage");
  /* How many may be asked for: a pack is a fixed count, and a stocked product
     stops at what is on the shelf. */
  const qtyCeiling = orderCeiling(d.slug, 99);
  /* An order already taken in step one, for this product, in this tab: a
     refresh lands back on the address step instead of offering to order again. */
  let placed = null;
  try {
    const s = JSON.parse(sessionStorage.getItem(STEP2_KEY) || "null");
    /* NI: …but only for the same pick. Someone who went back and chose another
       design or size used to land on the old order's address step, and the order
       kept the first choice (2026-12-12: S delivered, 2XL wanted). A different
       pick now goes through step one again; the intake sees the repeat and moves
       the first order to the new choice. */
    if (s && s.slug === d.slug && s.orderId && (!s.pick || s.pick === pickKey(d))) placed = s;
  } catch (e) { /* no memory of it — step one again, and the intake catches a repeat */ }

  /* TWO STEPS (W8, 2026-09-23). Measured over 62 hours: 159 people opened
     this form, none sent it — six boxes at once, an address first of all, asked
     of someone who had only half decided. Now step one asks for a phone number
     and nothing else, and that alone is an order: the operator rings every
     order anyway and can take the address by voice. Step two, the address,
     comes after the order exists and can be skipped. */
  page.innerHTML = `
    <a class="back" href="#/p/${esc(encodeURIComponent(d.slug))}">← Бараа руу буцах</a>

    <!-- Step one: a real form, so Enter sends it and the phone keyboard offers
         "next". novalidate — the browser's own warnings come in the wrong
         language and say less than ours. -->
    <form id="orderForm" class="step1" novalidate${placed ? " hidden" : ""}>
      <div class="qform__step" style="margin-top:.4rem">АЛХАМ 1/2</div>
      <h1 class="page__title" style="font-size:clamp(1.8rem,9vw,3rem)">Захиалга</h1>
      <div class="sum" style="margin-top:1.4rem">
        <div class="sum__img"><img src="${photoSrc(d.image, 400).src}" data-fallback="${esc(photoSrc(d.image, 400).fallback)}" alt="${esc(d.name)}" decoding="async"></div>
        <div>
          <div class="sum__name">${esc(d.name)}</div>
          <div class="sum__meta">
            ${d.car ? esc(carText(d.car)) + " · " : ""}${d.color ? esc(d.color) + " · " : ""}${d.size ? esc(d.size) + " · " : ""}<span id="sumQty">${d.qty}</span> ${d.car || /(^|[\s·(])хос\)?$/.test(String(d.name || "").trim()) ? "хос" : "ширхэг"}
            ${d.pack ? `<span class="sum__pack">${esc(d.pack)}</span>` : ""}
          </div>
        </div>
      </div>
      ${d.bundle ? `<div class="sum sum--bnd"><div class="sum__img"><img src="${esc(d.bundle.img)}" alt="" decoding="async"></div><div><div class="sum__name">+ Хаалганы гэрэл · ${esc(d.bundle.label)}</div><div class="sum__meta">${esc(d.bundle.model_label || "")} · 1 хос · <b>${money(d.bundle.price)}</b></div></div></div>` : ""}

      <div class="field">
        <label class="field__label" for="fPhone">УТАСНЫ ДУГААР</label>
        <input class="input input--big" id="fPhone" name="tel" type="tel" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" placeholder="8 оронтой" autocomplete="tel" required>
      </div>
      ${
        d.pack
          ? ""
          : `<div class="field">
               <span class="field__label">${d.car ? "ТОО (ХОС)" : "ТОО ШИРХЭГ"}</span>
               <div class="qty">
                 <button class="qty__btn" type="button" data-step="-1" aria-label="Хасах">−</button>
                 <span class="qty__val" id="oQty">${d.qty}</span>
                 <button class="qty__btn" type="button" data-step="1" aria-label="Нэмэх">+</button>
               </div>
             </div>`
      }
      <div class="totals">
        <div class="totals__row totals__row--big"><span>Бараа (<span id="tQty">${d.qty}</span>${d.car ? " хос" : "ш"})</span><span id="tGoods"></span></div>
        ${d.bundle ? `<div class="totals__row"><span>+ Хаалганы гэрэл (багц)</span><span>${money(d.bundle.price)}</span></div>` : ""}
        <div class="totals__row"><span>Хүргэлт</span><span>${shipIncluded ? "үнэгүй" : esc(deliverySummary()) + " · тусдаа"}</span></div>
      </div>

      <p class="err" id="formErr"></p>

      <button class="buy" type="submit" id="submitBtn">
        <span class="buy__total">Дараа нь хаягаа оруулна</span>
        <span class="buy__label">ҮРГЭЛЖЛҮҮЛЭХ →</span>
      </button>
      <p class="note">${esc(NEXT_STEP_NOTE)}</p>
      ${chatButton(d.name, d.slug)}
    </form>

    <!-- Step two: the order exists by now. The address makes delivery faster,
         and that is all it is asked for — skipping it costs nothing. -->
    <form id="addrForm" novalidate${placed ? "" : " hidden"}>
      <!-- Step two used to open under a large ✓ and «Захиалга бүртгэгдлээ»,
           and people left there, believing they had finished (owner, 2026-09-29).
           It now reads as the second of two steps; the ✓ comes on the done page. -->
      <div class="step2__head">
        <div class="qform__step">АЛХАМ 2/2 · СҮҮЛИЙН АЛХАМ</div>
        <h1 class="step2__title">Хаягаа оруулбал захиалга баталгаажна</h1>
        <p class="step2__lead">Утас ✓ бүртгэгдсэн. <b>Хаяггүй захиалга хүргэгдэхгүй</b> — дүүрэг, хороогоо сонгоод байраа бичихэд 1 минут.</p>
        <div class="qpick qpick--mid">${pickHtml({ image: d.image, title: d.car ? d.color : d.name, sub: d.car ? carText(d.car) : [d.color, d.size].filter(Boolean).join(" · ") })}</div>
        <p class="step2__when"><b>${esc(shipIncluded ? "🚚 Хүргэлт үнэгүй" : "🚚 Хүргэлт")}</b> · ${esc(step2Banner(d))}</p>
      </div>
    <div class="order-grid" style="margin-top:1.2rem">
      <div>
        <!-- Chosen, not typed. A typed address went from the customer to the
             operator to the courier, and a misspelt district or a khoroo
             remembered wrong came back as a phone call to sort out. District
             and khoroo, or aimag and sum, are picked from lists; only the part
             a list cannot hold — building, entrance, door — is written. -->
        <div class="field" id="addrField">
          <span class="field__label">ХҮРГҮҮЛЭХ ХАЯГ</span>
          ${
            A
              ? `<div class="seg" id="addrKind" role="radiogroup" aria-label="Хаягийн төрөл">
                   <button type="button" class="seg__btn" data-kind="ub" role="radio">Улаанбаатар</button>
                   <button type="button" class="seg__btn" data-kind="mn" role="radio"${A.mn.length ? "" : " hidden"}>Орон нутаг</button>
                 </div>
                 <div class="grid2" id="addrUb">
                   <div class="field"><label class="sr-only" for="aDist">Дүүрэг</label>
                     <select class="input" id="aDist" autocomplete="address-level2">
                       <option value="">Дүүрэг</option>
                       ${A.ub.map((x) => `<option value="${esc(x.district)}">${esc(x.district)}</option>`).join("")}
                     </select></div>
                   <div class="field"><label class="sr-only" for="aKhoroo">Хороо</label>
                     <select class="input" id="aKhoroo" disabled><option value="">Хороо</option></select></div>
                 </div>
                 ${(() => {
                   /* The courier files the outlying districts with the countryside.
                      Someone in Nalaikh looks for it under the city first, so say
                      where it is rather than let them think they cannot order. */
                   const far = A.mn.map((x) => x.khoroo).filter((n) => /^(Налайх|Багануур|Багахангай)$/.test(n));
                   return far.length
                     ? `<p class="field__hint" id="addrUbHint">${esc(far.join(", "))} — «Орон нутаг» дотор бий.</p>`
                     : "";
                 })()}
                 <div id="addrMn" hidden>
                   <div class="field"><label class="sr-only" for="aAimag">Аймаг, хот</label>
                     <select class="input" id="aAimag" autocomplete="address-level1">
                       <option value="">Аймаг, хот</option>
                       ${A.mn.map((x) => `<option value="${esc(x.full)}">${esc(x.khoroo)}</option>`).join("")}
                     </select></div>
                   <!-- CZ (2026-10-29): the courier (Nexpress) files a countryside parcel by
                        aimag AND soum, so the soum is picked from its list too. The aimag
                        centre comes first; the saved value is the courier's full string. -->
                   <div class="field"><label class="sr-only" for="aSoum">Сум</label>
                     <select class="input" id="aSoum" disabled><option value="">Сум</option></select></div>
                 </div>
                 <!-- Three written lines, the way a courier reads a city address:
                      the building or street, then the way in — entrance,
                      floor, door, or the gate number in a ger district — then
                      anything that saves a phone call. -->
                 <div class="field"><label class="field__label field__label--sub" for="aLine1">ХОРООЛОЛ, БАЙР / ГУДАМЖ</label>
                   <input class="input" id="aLine1" autocomplete="address-line1"></div>
                 <div class="field"><label class="field__label field__label--sub" for="aLine2">ОРЦ, ДАВХАР, ТООТ / ХАШААНЫ ДУГААР</label>
                   <input class="input" id="aLine2" autocomplete="address-line2"></div>
                 <div class="field" style="margin-bottom:0"><label class="field__label field__label--sub" for="aNote">ТАЙЛБАР <span class="field__opt">(заавал биш)</span></label>
                   <input class="input" id="aNote" placeholder="Хаалганы код, ойролцоох газар, хэзээ гэртээ байх" autocomplete="off"></div>`
              : `<textarea class="input" id="fAddr" name="address" rows="2" placeholder="Дүүрэг, хороо, байр, тоот — эсвэл аймаг, сум" autocomplete="street-address" required></textarea>`
          }
        </div>
      </div>

      <div>
        <div class="field">
          <span class="field__label">ХҮРГЭЛТИЙН СОНГОЛТ</span>
          <div class="pick" id="shipPick">
            ${ship
              .map(
                (s, i) => `<div class="pick__item${i === 0 ? " is-active" : ""}" data-price="${s.price}" data-name="${esc(s.name)}" data-prepaid="${s.prepaid ? "1" : ""}">
                  <span class="pick__dot"></span>
                  <span class="pick__body">
                    <span class="pick__title">${esc(s.name)}</span>
                    ${s.note ? `<span class="pick__sub">${esc(s.note)}</span>` : ""}
                  </span>
                  <span class="pick__price">${s.priceMax ? money(s.price) + "–" + money(s.priceMax) : money(s.price)}</span>
                </div>`
              )
              .join("")}
          </div>
        </div>

        <div class="field">
          <span class="field__label">ХҮРГЭЛТИЙН ХУГАЦАА</span>
          <div class="leadtime">
            <b>${esc(step2WhenTitle(d))}</b>
            <span>${esc(step2WhenNote(d))}</span>
          </div>
        </div>

        <div class="field"${d.test || d.preorder ? " hidden" : ""}>
          <span class="field__label">ТӨЛБӨРИЙН СОНГОЛТ</span>
          <div class="pick" id="payPick">
            <div class="pick__item is-active" data-pay="Хүргэлтээр төлөх">
              <span class="pick__dot"></span>
              <span class="pick__body">
                <span class="pick__title">Хүргэлтээр төлөх</span>
                <span class="pick__sub">Бараагаа хүлээж авахдаа төлнө</span>
              </span>
            </div>
            <div class="pick__item" data-pay="Шилжүүлгээр төлөх">
              <span class="pick__dot"></span>
              <span class="pick__body">
                <span class="pick__title">Шилжүүлгээр төлөх</span>
                <span class="pick__sub">Хаан банк · данс, утга дараагийн алхамд</span>
              </span>
            </div>
          </div>
          <p class="pick__lock" id="payLock" hidden>
            Орон нутагт: бараа унаанд тавигдахад хүргэлтийн ажилтан мөнгө шилжүүлэх
            SMS явуулна. Шилжүүлсний дараа илгээнэ.
          </p>
        </div>

        <div class="totals">
          <div class="totals__row"><span>Бараа (<span id="t2Qty">${d.qty}</span>ш)</span><span id="t2Goods"></span></div>
          <div class="totals__row"><span>Хүргэлт <small>(${shipIncluded ? "үнэд багтсан" : "тусдаа төлнө"})</small></span><span id="tShip"></span></div>
          <div class="totals__row totals__row--big"><span>Нийт</span><span id="tAll"></span></div>
        </div>

        <p class="err" id="addrErr"></p>

        <button class="buy" type="submit" id="addrBtn">
          <span class="buy__total" id="submitTotal"></span>
          <span class="buy__label">ЗАХИАЛГАА БАТАЛГААЖУУЛАХ</span>
        </button>
        <!-- WF (2026-12-11, эзэн OK): «Хаягаа дараа оруулна» алгасах холбоосыг хассан — хаяггүй захиалга хүргэгдэхгүй (45 хоногт вэбийн 28% хаяггүй). -->
      </div>
    </div>
    </form>`;

  /* ---- live totals ---- */
  let shipPrice = Number(ship[0].price) || 0;
  let shipName = ship[0].name;
  let payment = "Хүргэлтээр төлөх";

  /* What the screen shows is the shop's own arithmetic and only ever a
     preview: the backend prices the order itself. */
  let qty = Math.max(1, Number(d.qty) || 1);
  if (placed && placed.qty) qty = Number(placed.qty) || qty;
  // a bundle carries its own fixed total, so trust it over unit × qty
  const goodsNow = () => (placed && placed.goods ? Number(placed.goods) : d.pack ? Number(d.goods) || d.unit * qty : d.unit * qty);
  const $ = (id) => page.querySelector("#" + id);

  const refresh = () => {
    const goods = goodsNow();
    $("tGoods").textContent = money(goods);
    $("t2Goods").textContent = money(goods);
    $("t2Qty").textContent = String(qty);
    $("tShip").textContent = money(shipPrice);
    $("tAll").textContent = money(goods + shipPrice);
    $("submitTotal").textContent = `Нийт ${money(goods + shipPrice)}`;
  };
  refresh();

  page.querySelectorAll(".qty__btn").forEach((b) =>
    b.addEventListener("click", () => {
      qty = Math.min(qtyCeiling, Math.max(1, qty + Number(b.dataset.step)));
      $("oQty").textContent = String(qty);
      $("sumQty").textContent = String(qty);
      $("tQty").textContent = String(qty);
      setDraft(Object.assign({}, getDraft() || d, { qty, goods: d.unit * qty })); // survives a refresh
      refresh();
    })
  );

  const payItems = Array.from(page.querySelectorAll("#payPick .pick__item"));
  const payLock = $("payLock");
  const cashItem = payItems.find((n) => n.dataset.pay === "Хүргэлтээр төлөх");
  const transferItem = payItems.find((n) => n.dataset.pay === "Шилжүүлгээр төлөх");

  const selectPayment = (item) => {
    payItems.forEach((n) => n.classList.toggle("is-active", n === item));
    payment = item.dataset.pay;
  };

  /* Some routes hand the parcel to a third-party vehicle, so nobody is there
     to take cash — those force prepayment rather than letting the customer
     pick an option that cannot actually be honoured. */
  const applyPrepaid = (prepaid) => {
    // a product on trial is never paid for ahead — there is nothing to send yet
    if (d.test || d.preorder) prepaid = false;
    cashItem.classList.toggle("is-locked", prepaid);
    payLock.hidden = !prepaid;
    if (prepaid) selectPayment(transferItem);
  };

  const shipItems = Array.from(page.querySelectorAll("#shipPick .pick__item"));
  const pickShip = (item) => {
    shipItems.forEach((n) => n.classList.toggle("is-active", n === item));
    shipPrice = Number(item.dataset.price) || 0;
    shipName = item.dataset.name;
    applyPrepaid(item.dataset.prepaid === "1");
    refresh();
  };
  $("shipPick").addEventListener("click", (e) => {
    const item = e.target.closest(".pick__item");
    if (!item || item.classList.contains("is-locked")) return;
    pickShip(item);
  });

  $("payPick").addEventListener("click", (e) => {
    const item = e.target.closest(".pick__item");
    if (!item || item.classList.contains("is-locked")) return;
    selectPayment(item);
  });

  applyPrepaid(Boolean(ship[0] && ship[0].prepaid));

  /* ---- address picker ---- */
  /* A countryside parcel goes by intercity vehicle and a city one by courier,
     so the address kind decides the delivery options: the ones that cannot
     apply are locked rather than left for the customer to pick wrongly. */
  const isLocalShip = (n) => n.dataset.prepaid === "1" || /орон нутаг/i.test(n.dataset.name || "");
  const syncShip = (kind) => {
    shipItems.forEach((n) => n.classList.toggle("is-locked", kind === "mn" ? !isLocalShip(n) : isLocalShip(n)));
    const active = shipItems.find((n) => n.classList.contains("is-active"));
    if (active && active.classList.contains("is-locked")) {
      const next = shipItems.find((n) => !n.classList.contains("is-locked"));
      if (next) pickShip(next);
    }
  };
  let addrKind = "ub";
  if (A && $("addrKind")) {
    const kindBtns = Array.from(page.querySelectorAll("#addrKind .seg__btn"));
    const ubBox = $("addrUb");
    const mnBox = $("addrMn");
    const aDist = $("aDist");
    const aKhoroo = $("aKhoroo");
    const aAimag = $("aAimag");
    const aSoum = $("aSoum");
    const aLine1 = $("aLine1");
    const aLine2 = $("aLine2");
    const aNote = $("aNote");

    /* the option's value is the courier's full string; what is shown is the short one */
    const fillKhoroo = (keep) => {
      const g = A.ub.find((x) => x.district === aDist.value);
      const list = g ? g.khoroos : [];
      /* NXK2 (2026-12-20): the courier split a few khoroos in two. Such a khoroo
         is offered once per side; the value stays the courier's full string, with
         the side after a bar, and the side travels in the written address. */
      const opts = [];
      list.forEach((k) => {
        const parts = Array.isArray(k.parts) ? k.parts.filter(Boolean) : [];
        if (parts.length > 1) parts.forEach((p) => opts.push({ v: `${k.full}|${p}`, t: `${k.khoroo} · ${p} тал` }));
        else opts.push({ v: k.full, t: k.khoroo });
      });
      aKhoroo.innerHTML =
        '<option value="">Хороо</option>' +
        opts.map((o) => `<option value="${esc(o.v)}">${esc(o.t)}</option>`).join("");
      aKhoroo.disabled = !list.length;
      if (keep && opts.some((o) => o.v === keep)) aKhoroo.value = keep;
    };
    /* soums of the chosen aimag (CZ); an aimag the list holds no soums for keeps the aimag string */
    const fillSoum = (keep) => {
      const g = A.mn.find((x) => x.full === aAimag.value);
      const list = (g && Array.isArray(g.soums) ? g.soums : []).filter((k) => k && k.full && k.soum);
      aSoum.innerHTML =
        '<option value="">Сум</option>' +
        list.map((k) => `<option value="${esc(k.full)}">${esc(k.soum)}</option>`).join("");
      aSoum.disabled = !list.length;
      if (keep && list.some((k) => k.full === keep)) aSoum.value = keep;
    };
    /* An address remembered from before the courier changed names the district
       our old way ("Хан-Уул", khoroo "4"). Read it across where it plainly
       matches; otherwise the visitor simply picks again. */
    const squash = (t) => String(t || "").toLowerCase().replace(/[\s-]+/g, "");
    const oldDistrict = (name) => (A.ub.find((x) => squash(x.district) === squash(name)) || {}).district || "";
    const setKind = (k) => {
      addrKind = k === "mn" ? "mn" : "ub";
      kindBtns.forEach((b) => {
        const on = b.dataset.kind === addrKind;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
      ubBox.hidden = addrKind !== "ub";
      const ubHint = $("addrUbHint");
      if (ubHint) ubHint.hidden = addrKind !== "ub";
      mnBox.hidden = addrKind !== "mn";
      /* the examples change with the place: a khoroolol and a block in the
         city, a bag and a street in the countryside */
      if (addrKind === "ub") {
        aLine1.placeholder = "Жишээ: 3-р хороолол, 45 байр · эсвэл Дэнжийн 1000, 12-р гудамж";
        aLine2.placeholder = "Жишээ: 2 орц, 5 давхар, 501 тоот · хашаа бол 12-34";
      } else {
        aLine1.placeholder = "Жишээ: 7-р баг, Нарны гудамж";
        aLine2.placeholder = "Жишээ: хашааны дугаар 12-34 · эсвэл 2 орц, 15 тоот";
      }
      syncShip(addrKind);
    };
    /* kept on the device: survives a refresh now and is waiting next time */
    const saveAddr = () => {
      const addr = {
        kind: addrKind, dist: aDist.value, full: aKhoroo.value, mnFull: aAimag.value, mnSoum: aSoum.value,
        line1: aLine1.value.slice(0, 120), line2: aLine2.value.slice(0, 120), note: aNote.value.slice(0, 200),
      };
      try { localStorage.setItem("ss_addr", JSON.stringify(addr)); } catch (e) { /* storage refused — nothing lost but convenience */ }
    };

    kindBtns.forEach((b) => b.addEventListener("click", () => { setKind(b.dataset.kind); saveAddr(); }));
    aDist.addEventListener("change", () => { fillKhoroo(); saveAddr(); });
    aAimag.addEventListener("change", () => { fillSoum(); saveAddr(); });
    [aSoum, aKhoroo, aLine1, aLine2, aNote].forEach((el) => el.addEventListener("change", saveAddr));

    if (savedAddr.dist) {
      const dist = oldDistrict(savedAddr.dist);
      if (dist) {
        aDist.value = dist;
        // new format keeps the full string; the old one kept the khoroo's number
        fillKhoroo(savedAddr.full || (savedAddr.khoroo ? `${dist} ${savedAddr.khoroo}-р хороо` : ""));
      }
    }
    if (savedAddr.mnFull && A.mn.some((x) => x.full === savedAddr.mnFull)) { aAimag.value = savedAddr.mnFull; fillSoum(savedAddr.mnSoum); }
    if (savedAddr.line1) aLine1.value = savedAddr.line1;
    else if (savedAddr.line) aLine1.value = savedAddr.line; // the one-line format this replaced
    if (savedAddr.line2) aLine2.value = savedAddr.line2;
    if (savedAddr.note) aNote.value = savedAddr.note;
    setKind(savedAddr.kind === "mn" && A.mn.length ? "mn" : "ub");
  }

  /* ---- errors: next to the field they are about ---- */
  /* The complaint used to be shown in one line at the foot of a form longer
     than a phone screen; someone with an empty box near the top pressed send,
     nothing appeared to happen, and they left. The message travels to the
     field, and so do the cursor and the screen. Each step has its own line. */
  const errBox = (id) => {
    const el = $(id);
    return { el, home: el.parentNode, anchor: el.nextElementSibling };
  };
  const E1 = errBox("formErr");
  const E2 = errBox("addrErr");
  let E = placed ? E2 : E1;
  const homeErr = () => {
    if (E.el.parentNode !== E.home || E.el.nextElementSibling !== E.anchor) E.home.insertBefore(E.el, E.anchor);
  };

  /* Getting there is not optional, so it does not ride on an animation: a
     smooth scroll is skipped under reduced motion and can be throttled to
     nothing in an in-app browser (measured: zero pixels). */
  const bring = (el) => {
    const box = el.getBoundingClientRect();
    if (box.top >= 8 && box.bottom <= innerHeight - 8) return; // already in sight
    const root = document.documentElement;
    const had = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    void getComputedStyle(root).scrollBehavior; // applied before the browser decides how to scroll (see jumpTo)
    try {
      el.scrollIntoView({ block: "center", behavior: "instant" });
    } catch (e) {
      el.scrollIntoView({ block: "center" });
    }
    root.style.scrollBehavior = had;
  };

  const fail = (id, msg) => {
    page.querySelectorAll(".input.is-invalid").forEach((n) => n.classList.remove("is-invalid"));
    const el = id ? $(id) : null;
    E.el.textContent = msg;
    E.el.style.marginBottom = "";
    if (!el) {
      homeErr();
      bring(E.el);
      return;
    }
    el.classList.add("is-invalid");
    (el.closest(".field") || E.home).appendChild(E.el);
    el.focus({ preventScroll: true });
    bring(el);
  };

  const clearFail = () => {
    E.el.textContent = "";
    E.el.style.marginBottom = "";
    page.querySelectorAll(".input.is-invalid").forEach((n) => n.classList.remove("is-invalid"));
    homeErr();
  };

  /* A number field that lets letters in only to reject them at the end wastes
     the visitor's time twice. Nothing but digits ever lands in it. */
  {
    const el = $("fPhone");
    ckSlug = ckSlug || d.slug || null;
    ck("form_view");
    el.addEventListener("focus", () => ck("phone_focus"));
    el.addEventListener("input", () => {
      const digits = el.value.replace(/[^0-9]/g, "").slice(0, 8);
      if (el.value !== digits) el.value = digits;
      el.classList.remove("is-invalid");
      if (digits.length === 8) ck("phone_typed");
    });
  }
  page.querySelectorAll(".input").forEach((el) =>
    el.addEventListener("input", () => el.classList.remove("is-invalid"))
  );

  /* A request is given thirty seconds and no more. Unbounded, a signal that
     died mid-send left the button on "ИЛГЭЭЖ БАЙНА…" for good and no second
     attempt was possible. */
  const timed = async (url, init, ms) => {
    const bail = typeof AbortController === "function" ? new AbortController() : null;
    const t = setTimeout(() => bail && bail.abort(), ms);
    try {
      return await fetch(url, Object.assign({}, init, { signal: bail ? bail.signal : undefined }));
    } finally {
      clearTimeout(t);
    }
  };
  const busy = (button, label) => {
    button.disabled = !!label;
    if (label) {
      button.dataset.idle = button.dataset.idle || button.querySelector(".buy__label").textContent;
      button.querySelector(".buy__label").textContent = label;
    } else if (button.dataset.idle) {
      button.querySelector(".buy__label").textContent = button.dataset.idle;
    }
  };

  /* What the visitor picked on the product page. The intake has no field for
     it, so it rides in the address detail in brackets, where the operator who
     rings them reads it — dropping it would mean asking again. */
  const pickedOnProduct = () =>
    d.car
      ? [`Машин: ${carText(d.car)}`, d.color && `Загвар: ${d.color}`, "Доод гэрэл асдаг: тийм"].filter(Boolean)
      : [d.color && `${swatchOf(d.color) ? "Өнгө" : "Сонголт"}: ${d.color}`, d.size && `Хэмжээ: ${d.size}`, d.pack && `Багц: ${d.pack}`].filter(Boolean);

  /* Attach an address (or just the picks) to an order that already exists. */
  const setAddress = async (orderId, districtFull, detail) => {
    const res = await timed(
      SET_ADDRESS,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON,
          Authorization: `Bearer ${SUPABASE_ANON}`,
        },
        body: JSON.stringify({ p: { order_id: orderId, district_full: districtFull || null, address_detail: detail || null } }),
      },
      20000
    );
    const out = await res.json().catch(() => null);
    return out || { ok: false, error: "http_" + res.status };
  };

  const saveDone = (extra) => {
    let prev = {};
    try { prev = JSON.parse(sessionStorage.getItem("ss_done") || "{}") || {}; } catch (e) { /* none */ }
    sessionStorage.setItem("ss_done", JSON.stringify(Object.assign(prev, extra)));
  };

  const openStep2 = () => {
    $("orderForm").hidden = true;
    $("addrForm").hidden = false;
    E = E2;
    jumpTo(0);
  };

  /* Why an order did not go out, told to the pixel as a custom event. There
     is no other channel: the site keeps no server of its own, and a diag
     address does not belong in a public file. Events Manager then shows
     "OrderIssue" with the reason, which is how a form that quietly fails for
     phones we never tested on gets noticed. No personal data travels. */
  const tell = (issue, extra) => {
    try {
      if (window.fbq) fbq("trackCustom", "OrderIssue", Object.assign({ issue, product: d.slug || "" }, extra || {}));
    } catch (e) { /* the pixel is a bystander here */ }
  };

  /* ---- step one: the phone number is the order ---- */
  const btn = $("submitBtn");
  let sending = false;
  $("orderForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    ck("submit_try");
    if (d.car) ck("car_final", d.skuId);

    /* "8811 2233", "8811-2233", "+976 88112233", "976-8811-2233": the number
       is the number however it was typed. Only the digits are compared, and a
       country code in front is set aside. Anything else is refused with a
       plain sentence — and counted, so a form that keeps refusing people is
       seen in Events Manager rather than guessed at. */
    const typed = $("fPhone").value;
    let phone = typed.replace(/\D/g, "");
    if (phone.length === 11 && phone.startsWith("976")) phone = phone.slice(3);
    if (phone.length === 9 && phone.startsWith("0")) phone = phone.slice(1);
    const name = ""; /* 2026-10-14: нэр асуухаа больсон — зөвхөн утас + хаяг */
    if (!/^\d{8}$/.test(phone)) {
      ck("invalid", "phone:" + phone.length);
      tell("phone", { digits: phone.length });
      return fail("fPhone", "Утасны дугаар 8 оронтой тоо байх ёстой.");
    }
    clearFail();

    /* The intake knows a product only by its database id. On 2026-09-17 two
       real orders went out carrying the slug instead; the database refused
       them and the visitors believed they had ordered. So nothing leaves
       without an id. */
    const productId = d.productId || (productBy(d.slug) || {}).product_id || "";
    if (!productId) {
      ck("error", "no_product_id");
      tell("no_product_id", { live: liveLoaded ? 1 : 0 });
      return fail("", "Энэ барааг одоогоор онлайнаар захиалах боломжгүй. 9550-5717 руу залгана уу.");
    }

    /* Машины хаалганы гэрэл машингүйгээр (хуучин ноорог, шууд хаяг) явахгүй. */
    if (String(d.slug || "").toLowerCase() === DOORLIGHT_SLUG && !d.car) {
      ck("error", "no_car");
      tell("no_car");
      return fail("", "Эхлээд машиныхаа тохирлыг бараа дээр шалгана уу.");
    }

    sending = true;
    busy(btn, "ИЛГЭЭЖ БАЙНА…");
    try {
      /* No price and no address go out. The backend prices, checks stock and
         spots duplicates; an order without an address is kept and marked for
         review, and the operator rings for it. */
      const res = await timed(
        ORDER_INTAKE,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
          body: JSON.stringify({ p: {
            product_id: productId,
            name: name || null,
            phone,
            address: null,
            district_full: null,
            quantity: qty,
            channel: "web",
            creative_id: creativeId(),
            src: entrySrc(),
            entry: entryRaw(),
            sku_id: d.skuId || skuFor(productBy(d.slug), d.color, d.size) || null,
            color: d.color || null,
            size: d.size || null,
            status: "draft",
          } }),
        },
        30000
      );
      /* A refusal arrives as JSON too, under a 4xx, so the body decides. */
      const out = await res.json();
      if (!out || out.ok !== true) {
        const x = new Error("refused");
        x.reply = out || {};
        throw x;
      }
      /* Машины хаалганы гэрэл: захиалга үүссэн даруй машиныг бичнэ (сервер загварыг
         дахин тогтооно). Унавал захиалга хэвээр, оператор «МАШИН ӨГӨӨГҮЙ» гэж харна. */
      if (d.car && out.order_id) await saveOrderCar(out.order_id, d.car, tell);

      /* BN: багц — үндсэн захиалга үүссэний дараа гэрлийг нэгтгэгдэх тусдаа захиалгаар нэмнэ (Nexpress-д нэг хүргэлт). Унавал үндсэн захиалга хэвээр. */
      let bndAdded = 0;
      if (d.bundle && out.order_id && !out.is_duplicate) {
        try {
          const ba = await carRpc("bundle_addon", { p: { order_id: String(out.order_id), phone, name: name || null, sku_id: d.bundle.sku_id, model_key: d.bundle.model_key, year: d.bundle.year, model_label: d.bundle.model_label } }, 20000);
          if (ba && ba.ok) bndAdded = Number(ba.price_mnt) || Number(d.bundle.price) || 0;
          else tell("bundle_fail", { e: (ba && ba.error) || "?" });
        } catch (e3) { tell("bundle_fail", { e: "net" }); }
      }

      const total = (Number(out.total_mnt) || 0) + bndAdded;
      /* Purchase: once per real order, for the goods only (the delivery fee
         goes to the courier), never for a duplicate. Sent in dollars — Meta
         refuses MNT (pixelValue). The order id as eventID lets a server-side
         event for the same order be recognised as the same one later. */
      /* The owner's own test orders must not reach Meta as a Purchase: in
         test #1 three of them taught the optimiser the wrong buyer. The
         owner's number, or ?test=1 in the link, keeps the pixel quiet. */
      const ownerTest = OWNER_TEST_PHONES.includes(phone) || /[?&]test=1(\b|$)/.test(location.search + location.hash);
      /* BR: Lead at step one. A phone without an address is interest, not an
         order (B1, 2026-10-03): Purchase moved to the address step below, so
         Meta optimises for people who finish, not for people who type a number. */
      if (window.fbq && !out.is_duplicate && !ownerTest)
        fbq(
          "track",
          "Lead",
          {
            content_ids: [d.slug],
            content_type: "product",
            content_name: d.name,
            num_items: Number(out.quantity) || qty,
            ...pixelValue(total),
          },
          { eventID: "lead:" + String(out.order_id || "") }
        );

      ckDone = true;
      ck("ok", out.is_duplicate ? "duplicate" : null);

      /* A repeat inside a day comes back as a duplicate row pointing at the
         first; the address belongs on the first, the one the operator works. */
      const target = String((out.is_duplicate && out.duplicate_of) || out.order_id || "");
      placed = { slug: d.slug, pick: pickKey(d), orderId: target, qty: Number(out.quantity) || qty, goods: total, ownerTest, dup: !!out.is_duplicate };
      if (!ownerTest) capiCtx(target);
      try { sessionStorage.setItem(STEP2_KEY, JSON.stringify(placed)); } catch (e2) { /* refresh returns to step one */ }
      saveDone({
        code: String(out.order_id || ""),
        product: out.product || d.name,
        qty: placed.qty,
        goods: total,
        ship: shipPrice,
        shipName,
        shipIncluded,
        total: total + shipPrice,
        payment: "Хүргэлтээр төлөх",
        name, phone,
        noAddress: true,
        leadTime: d.leadTime || "",
        preorder: !!d.preorder,
        test: !!d.test,
        shipsInDays: d.shipsInDays || null,
        slug: d.slug || "",
        color: d.color || "",
        size: d.size || "",
      });
      /* The picks go on the order straight away, so they are not lost if the
         address step is skipped. Its failure costs nothing the phone call
         cannot recover, so it is not waited on. */
      const picks = pickedOnProduct();
      if (picks.length && target) setAddress(target, null, `[${picks.join(" · ")}]`).catch(() => {});

      sending = false;
      busy(btn, "");
      refresh();
      openStep2();
    } catch (ex) {
      console.error(ex);
      sending = false;
      busy(btn, "");
      tell(
        ex && ex.reply ? "refused" : ex && ex.name === "AbortError" ? "timeout" : "network",
        ex && ex.reply ? { code: String(ex.reply.error || ex.reply.reason || ex.reply.refusal || "") } : {}
      );
      const said = ex && ex.reply ? orderRefusal(ex.reply) : null;
      ck("error", said ? said.text : ex && ex.name === "AbortError" ? "timeout" : String((ex && ex.message) || ex));
      if (said && said.field) return fail(said.field, said.text);
      /* A request we gave up on may still have reached the backend, so the
         wording stops short of telling them to fire a second one blind. */
      fail(
        "",
        said
          ? said.text
          : ex && ex.name === "AbortError"
            ? "Сүлжээ хариу өгсөнгүй. 9550-5717 руу залгавал бид захиалгыг тань шууд бүртгэнэ."
            : "Илгээхэд алдаа гарлаа. Дахин оролдоно уу, эсвэл 9550-5717 руу залгана уу."
      );
    }
  });

  /* Typed on the product page (2026-09-29): the number came with the draft, so
     step one sends itself and the visitor lands on the address. The flag is
     cleared first, so a refresh never sends it twice (the intake would mark a
     second one as a duplicate anyway). A refusal leaves step one on screen,
     filled in, with the reason under the field. */
  if (d.auto && d.phone && !placed) {
    $("fPhone").value = String(d.phone).replace(/\D/g, "").slice(0, 8);
    try { const dd = getDraft(); if (dd) { delete dd.auto; setDraft(dd); } } catch (e) { /* storage refused — the intake catches a repeat */ }
    const f1 = $("orderForm");
    setTimeout(() => (typeof f1.requestSubmit === "function" ? f1.requestSubmit() : btn.click()), 0);
  }

  /* ---- step two: the address, if they will give it ---- */
  const finish = () => {
    try { sessionStorage.removeItem(STEP2_KEY); } catch (e) { /* nothing to forget */ }
  };
  if ($("addrSkip")) $("addrSkip").addEventListener("click", finish); /* WF: холбоос хасагдсан */

  const addrBtn = $("addrBtn");
  let sendingAddr = false;
  /* M10 (2026-10-20): Gyals-ийн хүргэлтийн бүсээс гадуурх хаяг (жишээ Тахилт) — нэг удаа анхааруулж, хамгийн ойр авах цэгийг бичүүлнэ.
     Хоёр дахь удаад дарвал хүлээж авна (эзэн залгаж тохирно). Шалгалт амжилтгүй бол хэзээ ч саатуулахгүй. */
  let zoneWarned = null; /* NXK2: the district the warning was shown for — another khoroo is checked again */
  const zoneCheck = async (district, address) => {
    try {
      const r = await timed(`${SUPABASE_URL}/rest/v1/rpc/zone_check`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
        body: JSON.stringify({ p: { district: district || "", address: address || "" } }),
      }, 5000);
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  };
  $("addrForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sendingAddr || !placed) return;
    const val = (id) => $(id).value.trim();

    /* The district and khoroo travel on their own, in the courier's exact
       words; the written line carries only what no list can hold. */
    let where;
    let districtFull = "";
    let side = ""; /* NXK2: which half of a khoroo the courier split in two */
    if ($("addrKind")) {
      const tidy = (id) => val(id).replace(/\s+/g, " ");
      const line1 = tidy("aLine1");
      const line2 = tidy("aLine2");
      const note = tidy("aNote");
      if (addrKind === "ub") {
        if (!val("aDist")) return fail("aDist", "Дүүргээ сонгоно уу.");
        [districtFull, side = ""] = val("aKhoroo").split("|");
        if (!districtFull) return fail("aKhoroo", "Хороогоо сонгоно уу.");
      } else {
        districtFull = val("aAimag");
        if (!districtFull) return fail("aAimag", "Аймаг, хотоо сонгоно уу.");
        /* CZ: where the courier lists soums, the soum is required and is what travels */
        const ai = A.mn.find((x) => x.full === districtFull);
        if (ai && Array.isArray(ai.soums) && ai.soums.length) {
          districtFull = val("aSoum");
          if (!districtFull) return fail("aSoum", "Сумаа сонгоно уу.");
        }
      }
      if (!line1) return fail("aLine1", "Хороолол, байр эсвэл гудамжаа бичнэ үү.");
      if (!line2) return fail("aLine2", "Орц, давхар, тоот эсвэл хашааны дугаараа бичнэ үү.");
      where = (side ? `${side} тал · ` : "") + `${line1}, ${line2}` + (note ? ` · Тайлбар: ${note}` : "");
    } else {
      where = val("fAddr").replace(/\s*\n+\s*/g, ", ");
      if (!where) return fail("fAddr", "Хүргүүлэх хаягаа бичнэ үү.");
    }
    clearFail();

    if (addrKind !== "mn" && zoneWarned !== districtFull) {
      const z = await zoneCheck(districtFull, where);
      if (z && z.out) {
        zoneWarned = districtFull;
        /* NXK2: a khoroo the courier does not reach brings its own wording (other address, or collect it yourself) */
        if (z.msg) {
          fail($("aKhoroo") ? "aKhoroo" : "fAddr", String(z.msg));
          /* the wording is long and the khoroo box is half a row wide: it runs the full width, under the row */
          const row = $("aKhoroo") && $("aKhoroo").closest(".field").parentNode;
          if (row && row.parentNode) {
            row.parentNode.insertBefore(E.el, row.nextSibling);
            E.el.style.marginBottom = "14px"; /* the next label sits right under it otherwise */
          }
          return;
        }
        return fail($("aLine1") ? "aLine1" : "fAddr", `Манай хүргэлт «${z.label}» руу очдоггүй. Хамгийн ойр авах цэг: ${z.pickup}. Аль цэг дээр авахаа хаягийн талбарт бичээд дахин дарна уу.`);
      }
    }

    const picked = [...pickedOnProduct(), shipName, payment].filter(Boolean);
    const detail = `${where} [${picked.join(" · ")}]`;

    sendingAddr = true;
    busy(addrBtn, "ИЛГЭЭЖ БАЙНА…");
    let out;
    try {
      out = await setAddress(placed.orderId, districtFull, detail);
    } catch (ex) {
      out = { ok: false, error: ex && ex.name === "AbortError" ? "timeout" : "network" };
    }
    sendingAddr = false;
    busy(addrBtn, "");

    if (out.ok !== true) {
      if (out.error === "bad_district") {
        return fail(addrKind === "mn" ? "aAimag" : "aKhoroo", out.message || "Дүүрэг/хороо жагсаалтаас сонгоно уу.");
      }
      /* Already handed to the courier, or the line failed: the order itself
         stands either way, so say that plainly and let them go on. */
      return fail(
        "",
        "Хаягийг хадгалж чадсангүй — утасны дугаар тань бүртгэгдсэн. Дахин оролдоно уу, эсвэл хаягаа " + ORDER_LINE.text + " руу бичиж илгээнэ үү."
      );
    }

    /* DX (2026-11-02): an address is not yet a purchase — 12% of these later
       cancelled or were refused at the door. The browser now reports
       AddPaymentInfo; the server sends Purchase only when the goods are
       delivered or paid (capi_sweep), so Meta learns from real buyers. The
       eventID "addr:<order>" dedups with the server twin. */
    if (window.fbq && !placed.ownerTest && !placed.dup && !placed.purchased) {
      placed.purchased = true;
      fbq(
        "track",
        "AddPaymentInfo",
        {
          content_ids: [placed.slug],
          content_type: "product",
          content_name: d.name,
          num_items: Number(placed.qty) || 1,
          ...pixelValue(Number(placed.goods) || goodsNow()),
        },
        { eventID: "addr:" + String(placed.orderId || "") }
      );
    }
    saveDone({ ship: shipPrice, shipName, payment, total: (Number(placed.goods) || goodsNow()) + shipPrice, noAddress: false });
    finish();
    location.hash = "#/done";
  });
}

/* What to tell someone whose order the backend turned down. Its own `message`
   wins whenever there is one — it is written in Mongolian and knows the product
   by name. The codes are the fallback. The reply has been seen carrying a
   single `error` and also a list under `errors`, so both are read. */
function orderRefusal(reply) {
  const codes = [].concat(reply.error || [], reply.errors || []).map(String);
  const code = codes[0] || "";
  const phoneTrouble = /^phone_/.test(code);
  /* Only the backend's own refusal is quoted, and only when it is written in
     Mongolian: n8n's generic failure page also carries a `message`, and it
     said "Error in workflow" to a customer once. */
  const said = reply.ok === false ? String(reply.message || "").trim() : "";
  const text =
    (/[\u0400-\u04FF]/.test(said) ? said : "") ||
    {
      out_of_stock: "Энэ бараа түр дууссан байна.",
      product_not_found: "Энэ бараа одоогоор байхгүй байна.",
      // a product painted from a copy that predates the move has no UUID to send
      product_id_missing: "Хуудсаа дахин ачаалаад захиалгаа илгээнэ үү.",
      product_inactive: "Энэ бараа одоогоор байхгүй байна.",
      phone_required: "Утасны дугаараа оруулна уу.",
      phone_invalid: "Утасны дугаар 8 оронтой тоо байх ёстой.",
      price_not_set: "Түр алдаа гарлаа, дараа оролдоно уу.",
    }[code] ||
    "Захиалгыг бүртгэж чадсангүй. 9550-5717 руу залгана уу.";
  return { text, field: phoneTrouble ? "fPhone" : "" };
}

/* ========================================================================
   CONFIRMATION
   ===================================================================== */
function renderDone() {
  let info = null;
  try {
    info = JSON.parse(sessionStorage.getItem("ss_done") || "null");
  } catch {}
  if (!info) return goHome();

  setHead("Захиалга хүлээн авлаа", "/");

  const s = DB.shop || {};
  const transfer = info.payment === "Шилжүүлгээр төлөх" && !info.test && !info.preorder;

  /* Урьдчилгааны данс (эзэн 2026-10-22): Хаан банк. Sheet-ийн `shop.account` (ХХБ) нь зээлийн данс тул
     энд ХЭРЭГЛЭХГҮЙ — PREPAY_BANK дарна. Самбар/SMS-ийн `app_text.prepay_account`-тай ижил байх ёстой. */
  const bk = PREPAY_BANK;
  const acct = bk.account;
  const iban = bk.iban;
  /* Гүйлгээний утга = ЗӨВХӨН утасны дугаар (8 орон). Банкны SMS-ээс утгын дугаарыг уншиж, тэр утастай
     төлөөгүй захиалгыг дүнгээр нь тааруулж автоматаар «мөнгө орсон» болгодог (bank_tx_classify). Код, нэр,
     өөр үг бичвэл автомат таарахгүй. */
  const utga = String(info.phone || "").replace(/\D/g, "").slice(-8);
  /* The intake names an order with a long identifier. Nobody can read that
     down a phone or type it into a transfer, so the first eight characters
     stand for it on screen; the whole of it stays on the copy of record. */
  const code = String(info.code || "").replace(/-/g, "").slice(0, 8).toUpperCase();
  const amountRows = `
      <div class="totals" style="margin-top:1rem">
        <div class="totals__row"><span>${esc(info.product || "Бараа")} (${Number(info.qty) || 1}ш)</span><span>${money(info.goods || 0)}</span></div>
        ${
          info.noAddress
            ? `<div class="totals__row"><span>Хүргэлт <small>(${info.shipIncluded ? "үнэгүй" : "хаягаас хамаарна"})</small></span><span>${info.shipIncluded ? money(0) : esc(deliverySummary())}</span></div>`
            : `<div class="totals__row"><span>${esc(info.shipName || "Хүргэлт")} <small>(${info.shipIncluded ? "үнэд багтсан" : "тусдаа төлнө"})</small></span><span>${money(info.ship || 0)}</span></div>`
        }
        ${info.noAddress ? "" : `<div class="totals__row totals__row--big"><span>Нийт</span><span>${money(info.total || 0)}</span></div>`}
      </div>`;
  /* A name is optional since the two-step form (W8), so the greeting must not
     start with a stray comma when there is none. */
  const thanks = info.name ? `${esc(info.name)}, баярлалаа.` : "Баярлалаа.";
  /* Ordered by phone number alone: what happens next is a call, and the
     address can be given in it. Said first, because it is the whole plan. */
  const waits = !!(info.test || info.preorder);
  const callNote = info.noAddress
    ? `<br><b>Бид ${ORDER_LINE.text}-оос залгана.</b> Хаягаа утсаар хэлж болно.`
    : "";

  document.getElementById("donePage").innerHTML = `
    <div class="done">
      <div class="done__mark">${waits && info.noAddress ? "!" : "✓"}</div>
      <h1 class="done__title">${
        waits && info.noAddress
          ? "Утасны дугаар бүртгэгдлээ"
          : info.test
          ? esc(WAITLIST_TITLE)
          : info.preorder
          ? "Захиалга баталгаажлаа"
          : "Захиалга хүлээн авлаа"
      }</h1>
      <p class="done__lead">
        ${
          waits && info.noAddress
            ? `${thanks} Хаягаа оруулаагүй тул захиалга албан ёсоор баталгаажаагүй байна. Хаягаа (дүүрэг, хороо, байр/тоот) ${ORDER_LINE.text} руу бичиж илгээвэл баталгаажна.`
            : info.test
            ? `${thanks} ${esc(waitlistText())}`
            : info.preorder
            ? `${thanks} ${esc(waitSentence(info))} Бараа ирэхэд бид танд SMS-ээр мэдэгдэнэ. Төлбөрөө бараагаа авахдаа төлнө. Хүлээхгүй бол ${ORDER_LINE.text} руу бичвэл цуцална.`
            : `${thanks} Бид удахгүй тантай холбогдоно.
        ${info.leadTime ? `<br>Хүргэлт: <b>${esc(info.leadTime)}</b>` : ""}${callNote}`
        }
      </p>

      <div class="code" data-order-id="${esc(info.code)}">
        <div class="code__label">ТАНЫ ЗАХИАЛГЫН КОД</div>
        <div class="code__value" id="codeVal">${esc(code)}</div>
        <button class="copy" data-copy="${esc(code)}">Кодыг хуулах</button>
        <div class="code__phone">
          <span>Бүртгэсэн утас</span>
          <b>${esc(info.phone)}</b>
        </div>
      </div>
      ${amountRows}

      ${
        transfer
          ? `<div class="warn">
              <b>Гүйлгээний утга дээр ЗӨВХӨН утасны дугаараа бичнэ үү: <u>${esc(utga)}</u></b><br>
              Утга дээр утасны дугаар байвал төлбөр тань захиалгатайгаа шууд холбогдож, бараа маргааш нь унаанд гарна.
              Өөр үг, код бичвэл бид гараар шалгах тул хоцорч болно.
            </div>

            <div class="pay">
              <div class="pay__head">
                <img class="pay__logo" src="assets/bank-khan.webp" alt="">
                <div>
                  <div class="pay__bank">${esc(bk.bank)}</div>
                  <div class="pay__holder">${esc(bk.holder)}</div>
                </div>
                <div class="pay__amount">
                  <span>Шилжүүлэх дүн</span>
                  <b>${money(info.total)}</b>
                </div>
              </div>

              <div class="acct">
                <div class="acct__label">Дансны дугаар</div>
                <div class="acct__row">
                  <span class="acct__no">${esc(acct)}</span>
                  <button class="copy copy--sm" data-copy="${esc(acct)}">Хуулах</button>
                </div>
              </div>

              <div class="acct">
                <div class="acct__label">Гүйлгээний утга <em>(зөвхөн энэ дугаар)</em></div>
                <div class="acct__row">
                  <span class="acct__no">${esc(utga)}</span>
                  <button class="copy copy--sm" data-copy="${esc(utga)}">Хуулах</button>
                </div>
              </div>

              <div class="acct">
                <div class="acct__label">IBAN дугаар <em>(гадаад/зарим банкнаас шилжүүлэхэд)</em></div>
                <div class="acct__row">
                  <span class="acct__no">${esc(iban)}</span>
                  <button class="copy copy--sm" data-copy="${esc(iban)}">Хуулах</button>
                </div>
              </div>
            </div>`
          : `<div class="pay">
              <div class="pay__head">
                <div>
                  <div class="pay__bank">Хүргэлтээр төлнө</div>
                  <div class="pay__holder">Бараагаа хүлээж авахдаа төлнө</div>
                </div>
                <div class="pay__amount">
                  <span>Төлөх дүн</span>
                  <b>${money(info.noAddress && !info.shipIncluded ? info.goods : info.total)}${info.noAddress && !info.shipIncluded ? " + хүргэлт" : ""}</b>
                </div>
              </div>
            </div>`
      }

      <div class="helpline">
        <span class="helpline__k">Хүргэлтийн лавлах · ${esc(COURIER.name)}</span>
        <span class="helpline__v">
          <a href="tel:${COURIER.tel}">${COURIER.text}</a>
        </span>
        <span class="helpline__note">Хүргэлтийн явц, хугацааг эндээс лавлана · <a href="/track/">Захиалгаа хянах →</a></span>
        <span class="helpline__k" style="margin-top:.7rem">Захиалгын талаар</span>
        <span class="helpline__v">
          <a href="tel:${ORDER_LINE.tel}">${ORDER_LINE.text}</a>
        </span>
        <span class="helpline__note">Захиалгын кодоо хэлэхэд бид шууд олно.</span>
      </div>

      <a class="buy" href="#/" style="margin-top:1.4rem">
        <span class="buy__label">НҮҮР ХУУДАС РУУ</span>
      </a>
    </div>`;

  bindCopyButtons(document.getElementById("donePage"));
}

/* Copy-to-clipboard with a fallback for browsers that refuse the async API
   outside a secure context. */
function bindCopyButtons(root) {
  root.querySelectorAll("[data-copy]").forEach((btn) => {
    const original = btn.textContent;
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      btn.textContent = "Хуулагдлаа ✓";
      btn.classList.add("is-done");
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove("is-done");
      }, 2000);
    });
  });
}

/* ========================================================================
   POLICIES
   Meta requires these to be reachable before ads can run. The wording below
   is a working draft — the shop owner should read it through and adjust the
   terms it commits to.
   ===================================================================== */
const POLICIES = {
  delivery: {
    title: "Хүргэлтийн нөхцөл",
    /* Built when the page is drawn, not written into the markup. The prices
       used to be typed here as well as in the sheet, so raising one left this
       page quoting the old figure to the very customer who came to check it. */
    body: () => `
      <h2>Хүргэлтийн төрөл, төлбөр</h2>
      <p><b>Бүх бараанд хүргэлт үнэгүй</b> — Улаанбаатар ч, орон нутаг ч. Хүргэлтийн
      зардал барааны үнэд багтсан тул хүргэлтийн ажилтанд нэмэлт төлбөр төлөхгүй.</p>
      <ul>
        ${
          deliveryOptions().length
            ? deliveryOptions()
                .map(
                  (d) =>
                    `<li><b>${esc(d.name)}</b> — ${money(d.price)}${d.note ? ` (${esc(d.note)})` : ""}</li>`
                )
                .join("")
            : "<li>Захиалгын хуудсан дээр харагдана.</li>"
        }
      </ul>
      <h2>Хугацаа</h2>
      <!-- This used to promise one morning window flatly, while a product
           brought in from abroad said "5-7 хоногт" on its own page. Both were
           true about different things and read as a contradiction. The wait
           belongs to the product; the window belongs to the drive. -->
      <p>Бараа бүрийн ирэх хугацаа өөр өөр тул <b>захиалгын 2-р алхамд (хаяг оруулах үед)</b>
      тухайн барааны хугацаа бичигдэнэ — агуулахад байгаа бараа шууд, гадаадаас ирж буй
      бараа заасан хоногийн дараа хүргэгдэнэ. Бараа ирэхэд бид SMS-ээр мэдэгдэнэ.</p>
      <p>Бараа агуулахад ирсний дараа хүргэлт <b>өглөөний 08:00–12:00</b> цагийн
      хооронд явагдана. Хүргэлтийн ажилтан очихоосоо өмнө таны утсанд заавал
      холбогдоно.</p>
      <h2>Орон нутгийн захиалга</h2>
      <p>Орон нутгийн захиалгыг тухайн чиглэлийн унаанд тавьж илгээдэг. <b>Бараа
      унаанд тавигдахад хүргэлтийн ажилтан мөнгө шилжүүлэх SMS явуулна —
      шилжүүлсний дараа илгээнэ.</b> Унаа хөдөлсний дараа дугаар, цагийг нь
      утсаар мэдэгдэнэ.</p>
      <h2>Анхаарах</h2>
      <p>Хаяг буруу, эсвэл заасан хугацаанд утсаа авахгүй тохиолдолд хүргэлт хойшлох
      боломжтой. Ийм тохиолдолд дахин хүргэлтэд 7,000₮ нэмэгдэж болно.</p>
      <h2>Лавлах</h2>
      <p>Хүргэлтийн явц — <a href="/track/">starshopping.mn/track</a> (утасны дугаараар) эсвэл ${COURIER.name}: <a href="tel:${COURIER.tel}">${COURIER.text}</a><br>
      Захиалгын талаар — <a href="tel:${ORDER_LINE.tel}">${ORDER_LINE.text}</a></p>`,
  },
  refund: {
    title: "Буцаалтын бодлого",
    body: `
      <h2>Буцаах боломжтой тохиолдол</h2>
      <ul>
        <li>Захиалсанаас өөр бараа ирсэн</li>
        <li>Бараа гэмтэлтэй, эвдэрсэн байдалтай ирсэн</li>
        <li>Үйлдвэрийн доголдолтой болох нь тогтоогдсон</li>
      </ul>
      <h2>Хугацаа</h2>
      <p>Бараагаа хүлээн авснаас хойш <b>48 цагийн дотор</b> бидэнтэй холбогдож мэдэгдэнэ үү.
      Энэ хугацаанаас хойш ирсэн хүсэлтийг шийдвэрлэх боломж хязгаарлагдмал.</p>
      <h2>Нөхцөл</h2>
      <ul>
        <li>Бараа хэрэглээгүй, анхны сав баглаа боодолтойгоо байх</li>
        <li>Захиалгын код эсвэл утасны дугаараар баталгаажуулах</li>
      </ul>
      <h2>Буцаан олголт</h2>
      <p>Хүсэлт зөвшөөрөгдсөн тохиолдолд барааг солих, эсвэл төлсөн дүнг таны дансанд
      1–3 ажлын өдрийн дотор буцаана.</p>
      <h2>Буцаалт хийгдэхгүй</h2>
      <p>Хэрэглэсэн, эвдэрсэн, эсвэл хэрэглэгчийн буруугаас гэмтсэн бараанд буцаалт
      хийгдэхгүй.</p>`,
  },
  terms: {
    title: "Үйлчилгээний нөхцөл",
    body: `
      <h2>Ерөнхий</h2>
      <p>Энэхүү сайтаар захиалга өгснөөр та доорх нөхцөлийг хүлээн зөвшөөрч байна.</p>
      <h2>Захиалга</h2>
      <ul>
        <li>Захиалга өгөхөд үнэн зөв нэр, утас, хаяг оруулах шаардлагатай</li>
        <li>Захиалга бүрт давтагдашгүй код олгогдоно</li>
        <li>Бид тантай утсаар холбогдож захиалгыг баталгаажуулна</li>
      </ul>
      <h2>Үнэ</h2>
      <p>Сайт дээрх үнэ Монгол төгрөгөөр илэрхийлэгдэнэ. Үнэ, хямдрал урьдчилан
      мэдэгдэлгүй өөрчлөгдөж болно. Захиалга баталгаажсан үеийн үнэ хүчинтэй.</p>
      <h2>Хариуцлага</h2>
      <p>Бид барааг зөв, бүрэн бүтэн хүргэх үүрэгтэй. Хүргэлтийн дараа хэрэглэгчийн
      буруутай үйлдлээс үүдсэн гэмтэлд хариуцлага хүлээхгүй.</p>`,
  },
  privacy: {
    title: "Нууцлалын бодлого",
    body: `
      <h2>Цуглуулдаг мэдээлэл</h2>
      <p>Захиалга биелүүлэхэд шаардлагатай доорх мэдээллийг л цуглуулна:</p>
      <ul>
        <li>Нэр</li>
        <li>Утасны дугаар</li>
        <li>Хүргүүлэх хаяг</li>
      </ul>
      <h2>Хэрхэн ашигладаг</h2>
      <p>Зөвхөн захиалгыг боловсруулах, хүргэх, тантай холбогдоход ашиглана.
      Бид таны мэдээллийг гуравдагч этгээдэд зардаггүй.</p>
      <h2>Хадгалалт</h2>
      <p>Мэдээлэл Google Sheets дээр хамгаалалттай хадгалагдана. Идэвхтэй захиалгын
      бүртгэл 48 цагийн дараа архивын хэсэгт шилжинэ.</p>
      <h2>Күүки ба хэмжилт</h2>
      <p>Сайт Meta Pixel ашиглан зочилсон хуудас, худалдан авалтын үйлдлийг хэмждэг.
      Энэ нь сурталчилгааны үр дүнг тооцоход зориулагдана.</p>
      <h2>Таны эрх</h2>
      <p>Өөрийн мэдээллийг устгуулах хүсэлтэй бол Ariunbold.agency@gmail.com хаягаар
      хандана уу.</p>`,
  },
  contact: {
    title: "Холбоо барих",
    body: `
      <h2>Утас</h2>
      <p><a href="tel:${ORDER_LINE.tel}">${ORDER_LINE.text}</a></p>
      <h2>Имэйл</h2>
      <p>Ariunbold.agency@gmail.com</p>
      <h2>Ажиллах цаг</h2>
      <p>Даваа–Ням, 09:00–20:00</p>
      <h2>Захиалгын талаар асуух</h2>
      <p>Захиалгын кодоо (жишээ: SS-0001) хэлэхэд бид таны захиалгыг шууд олох
      боломжтой.</p>`,
  },
};

function renderPolicy(key) {
  const p = POLICIES[key] || POLICIES.contact;
  // a page whose figures come from the sheet supplies a function, not a string
  const body = typeof p.body === "function" ? p.body() : p.body;
  document.getElementById("policyPage").innerHTML = `
    <a class="back" href="#/">← Нүүр</a>
    <h1 class="page__title" style="font-size:clamp(1.8rem,9vw,3rem)">${esc(p.title)}</h1>
    <div class="prose">${body}</div>`;
  setHead(p.title, "/");
}

/* ========================================================================
   ROUTER
   ===================================================================== */
const views = {
  home: document.getElementById("viewHome"),
  category: document.getElementById("viewCategory"),
  product: document.getElementById("viewProduct"),
  order: document.getElementById("viewOrder"),
  done: document.getElementById("viewDone"),
  policy: document.getElementById("viewPolicy"),
};

/* A link shared from a reel points straight at one product. When the copy of
   the catalogue the shop opens with does not know that slug yet, the visitor
   used to be thrown to the home page and carried back four seconds later —
   the hero animation, then a wait, then the product. Measured on a wired line;
   a phone in Mongolia waits longer still, and by then they are gone.

   Nobody is moved anywhere now. The product page stays put and says it is
   loading, and `paint` draws it properly the moment the goods are in hand.
   This is only for a view that cannot exist at all — an order with no draft. */
const goHome = () => {
  location.hash = "#/";
};

/* The route, as `kind/slug` pieces. Anything after a `?` in the hash is
   dropped first: Meta (and other trackers) append `?fbclid=…` to whatever
   link they are given, and when that link is `#/p/slug` the marker lands
   inside the hash — "slug?fbclid=…" names no product, and the visitor who
   just clicked an ad would be told the product does not exist. */
const hashParts = () => location.hash.replace(/^#\/?/, "").split("?")[0].split("/");

/* Does the address currently point at something the loaded catalogue cannot
   resolve? Answering yes is what makes the shop reach for a fresher copy. */
const routeUnresolved = () => {
  const [kind, raw] = hashParts();
  if (kind !== "p" && kind !== "c") return false;
  let slug = raw;
  try {
    slug = decodeURIComponent(raw || "");
  } catch (ex) {
    /* malformed escape — compare the raw text instead */
  }
  if (!slug) return false;
  return kind === "p" ? !productBy(slug) : !productsIn(slug).length;
};

function show(name) {
  Object.entries(views).forEach(([k, el]) => (el.hidden = k !== name));
}

let routedOnce = false;

/* Where a visitor left a page, so that coming back puts them there.

   The browser's own scroll restoration is switched off at the top of this
   file, and that also switched off the thing it does best: a tap on back
   landed at the top of every page, and a long category or a product page lost
   its place on the way back from the order form.

   Each history entry is stamped once (replaceState: no new entry, no event)
   and the scroll position is noted under that stamp on the way out. An entry
   met again is a traversal — back, forward, a swipe from the edge — and its
   position comes back; a fresh entry starts at the top as before.

   The front page is kept by one flag besides: left from among the goods and
   reached again by a link («← Нүүр»), it opens at the goods, not on the cover.
   The logo always opens it on the cover. */
let entryStamp = 0;
let homeAtGoods = false;
const leftAt = new Map();
const stampEntry = () => {
  try {
    const s = history.state;
    if (s && typeof s.ss === "number") return s.ss;
    const id = (Date.now() % 1e9) + Math.random();
    history.replaceState(Object.assign({}, s || {}, { ss: id }), "");
    return id;
  } catch (e) {
    return 0; // state refused (a throttled WebKit) — pages then start at the top
  }
};
const knownSpot = () => {
  try {
    const s = history.state;
    return s && typeof s.ss === "number" && leftAt.has(s.ss) ? leftAt.get(s.ss) : null;
  } catch (e) {
    return null;
  }
};
function route() {
  /* On the way out: where this page was and, for the front page, whether the
     visitor was in among the goods when they left it. */
  if (entryStamp) leftAt.set(entryStamp, window.scrollY);
  if (routedOnce && !views.home.hidden) homeAtGoods = window.scrollY > 0 && window.scrollY > shopTop() - window.innerHeight / 2;
  openMenu(false);
  const [kind, rawSlug] = hashParts();
  /* Slugs are typed into the sheet by hand, so one arrives with spaces or
     Cyrillic sooner or later. The browser stores those percent-encoded, and
     comparing the encoded form against the sheet value matches nothing — the
     visitor gets bounced back to the home page and the product is
     unreachable. Decode before looking anything up. */
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug || "");
  } catch (ex) {
    /* a malformed % sequence — fall back to the raw text */
  }
  stopFrames();

  if (kind === "c" && slug) {
    show("category");
    renderCategory(slug);
    startFrames(views.category);
  } else if (kind === "p" && slug) {
    cameFromShop = routedOnce;
    viewReported = ""; // a navigation is a new visit to the product; a repaint is not
    show("product");
    renderProduct(slug);
    startFrames(views.product);
  } else if (kind === "order") {
    show("order");
    renderOrder();
  } else if (kind === "done") {
    show("done");
    renderDone();
  } else if (kind === "policy") {
    show("policy");
    renderPolicy(slug);
  } else {
    show("home");
    wakeHome();
    setHead("", "/");
  }

  /* On arrival: a page met before (back, forward, a swipe from the edge)
     resumes where it was left; a new one starts at its top; the front door
     re-opens at the goods when it was left from among them. Either way at
     once: the document scrolls smoothly in general (html { scroll-behavior }),
     and a smooth trip from the foot of the front door to the top of a
     category page is a visible slide of the new page — one that only
     completes while the browser is painting frames, which a tab put in the
     background is not (`jumpTo`, at the top of this file). */
  const spot = knownSpot();
  entryStamp = stampEntry();
  leftAt.delete(entryStamp);
  let top = spot == null ? 0 : spot;
  if (!views.home.hidden && spot == null && homeAtGoods) top = shopTop();
  jumpTo(top);
  toneBar();
  wakeWord();
  /* index.html has already reported the page the visitor landed on; saying it
     again for the first route counted every arrival twice. Later routes are
     pages of their own and are reported here. */
  if (window.fbq && routedOnce) fbq("track", "PageView");
  routedOnce = true;
}

window.addEventListener("hashchange", route);
toneBar(); // каталог ирэхээс өмнө ч шөнийн ковер дээр товч нь харагдана

/* Registered once, not per render: a listener added with every redraw of a
   product page stacks up and keeps the old gallery alive with it. */
document.addEventListener("keydown", (e) => {
  if (!pdpNav || views.product.hidden) return;
  if (e.key === "ArrowLeft") pdpNav(-1);
  else if (e.key === "ArrowRight") pdpNav(1);
});

/* ========================================================================
   BOOT
   ===================================================================== */
document.getElementById("year").textContent = new Date().getFullYear();

/* The Apps Script feed is the slow link in the chain — measured anywhere from
   4 to 24 seconds depending on how cold Google's runtime is. Waiting on it
   would leave the categories blank for that whole time, so the shop paints
   from whatever is already on hand (last visit's copy, or the bundled file)
   and quietly corrects itself once the live feed answers.

   Showing a moment-old price is safe here: the backend recomputes every order
   from the sheet and rejects anything that disagrees, so a stale figure on
   screen can never turn into a wrong charge. */
/* Bumped when a stored copy would paint something the sheet no longer says: a
   browser holding the old key keeps showing the retired picture on every visit
   until the slow feed lands. Raising the key abandons those copies outright. */
const CACHE_KEY = "ss_catalog_v4"; // NJ: v3-д Sheet-ийн зогссон бараа үлдсэн байж болно
// the abandoned copy would otherwise sit in the browser for good, and another
// dead one would join it every time the key is raised again
try {
  localStorage.removeItem("ss_catalog_v2");
  localStorage.removeItem("ss_catalog_v3");
} catch {
  /* private mode — nothing to clear anyway */
}

const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
  } catch {
    return null;
  }
};
const writeCache = (data) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    /* private mode or quota — the feed still works, just without the head start */
  }
};

function setDB(data) {
  const prods = (data.products || []).map((p) => ({ ...p, images: listOf(p.images) }));
  const cats = (data.categories || []).map((c) => (CATEGORY_ART[c.slug] ? { ...c, image: CATEGORY_ART[c.slug] } : c));
  /* A category the owner has not added to the sheet yet still appears once it
     has a product — never empty, never missing. */
  EXTRA_CATEGORIES.forEach((x) => {
    if (!cats.some((c) => c.slug === x.slug) && prods.some((p) => p.active !== false && p.category === x.slug)) cats.push({ ...x });
  });
  /* CZ3 (2026-10-30, эзэн): орон нутгийн хүргэлтийг Nexpress хийнэ — унаанд тавихдаа хүргэлтийн ажилтан
     мөнгө шилжүүлэх SMS явуулдаг тул манай сайт урьдчилгаа шаардахгүй. Sheet-ийн «Орон нутаг» мөр prepaid
     хэвээр байсан ч энд давхар засна. */
  const shop = Object.assign({}, data.shop || {});
  if (Array.isArray(shop.delivery)) shop.delivery = shop.delivery.map((x) => (x && /нутаг/i.test(String(x.name || ""))
    ? { ...x, prepaid: false, note: "Унаагаар илгээнэ · унаанд тавихад хүргэлтийн ажилтан мөнгө шилжүүлэх SMS явуулна" } : x));
  DB = {
    shop,
    categories: cats,
    products: prods,
    bundles: data.bundles || [],
    reviews: data.reviews || [],
    stock: data.stock || {},
  };
}

let booted = false;
/* True once the sheet's own catalogue has landed. Until then "no such product"
   only means the offline copy has not heard of it yet. */
let liveLoaded = false;
/* True once Supabase has answered or given up. The sheet can land first, and
   its products carry no database id; until the database has had its say, a
   missing id means "not here yet", never "cannot be ordered". */
let supaSettled = false;

/* Everything the product page is drawn from, as one comparable string. The
   live catalogue lands seconds after the offline copy has already drawn the
   page, and redrawing it threw the gallery back to the first photo under the
   eyes of someone part-way through the set — for data that, nearly always, had
   not changed at all. A page with no product behind it yet has no signature,
   so it never matches and is always drawn. */
/* A product the settled catalogue gave no database id cannot be ordered here. */
const cannotOrder = (p) => liveLoaded && supaSettled && !!p && !p.product_id;

function productSignature(slug) {
  const p = productBy(slug);
  if (!p) return "";
  const cat = categoryBy(p.category);
  return JSON.stringify([
    p,
    availableOf(p.slug),
    bundlesFor(p.slug),
    reviewsFor(p.slug),
    cat ? cat.name : "",
    DB.shop.delivery || [],
  ]);
}
const hashTarget = () => {
  const [kind, slug] = hashParts();
  let want = slug;
  try {
    want = decodeURIComponent(slug || "");
  } catch (ex) {
    /* malformed escape — compare the raw text instead */
  }
  return [kind, want];
};

/* Everything the front page draws from the catalogue. */
const homeSignature = () =>
  JSON.stringify([
    DB.categories.filter((c) => c.active !== false).map((c) => [c.slug, c.name, c.order]),
    liveGoods().map((p) => [p.slug, p.name, p.category, p.images.slice(0, 3), lowestPrice(p), p.compareAt, p.sizePrices, stockBadge(p.slug)]),
    liveLoaded && !liveGoods().length,
  ]);

function paint(data, { first }) {
  const [kindWas, slugWas] = hashTarget();
  const sigWas = !first && kindWas === "p" && slugWas ? productSignature(slugWas) : "";
  /* The catalogue lands in pieces — the stored copy, the offline copy, the
     database, then the sheet four or five seconds in — and each arrival used
     to rebuild the front door whole: measured at four rebuilds in the first
     five seconds, the last one well after the visitor had begun to look. Each
     put the category ring back on its first name, swapped the very pictures
     on screen and re-measured the pinned hero mid-scroll, which is the hitch
     a returning visitor saw. The front door is now rebuilt only when what it
     shows has actually changed. */
  const homeWas = first ? "" : homeSignature();
  setDB(data);
  const homeChanged = first || homeSignature() !== homeWas;
  if (homeChanged) renderCategories();
  if (first) {
    jumpTo(0);
    route();
    booted = true;
  } else {
    /* A page opened against the offline copy shows whatever that copy knew,
       which can be a shelf listing nothing, a page still saying it is loading,
       or a delivery promise the owner changed this morning. The real catalogue
       is here now, so draw it again.

       The product page is only redrawn while the visitor has not touched it
       yet: past that point a redraw would throw away the colour, size or
       quantity they had already picked. The scroll is left where it is. */
    const [kind, want] = hashTarget();
    /* Restarting the rotation is not a detail. The redraw replaces the very
       elements the running timers were moving, so without this the photos on
       every product reached by a link simply stopped — measured at twenty
       seconds on screen without a single change of picture. */
    if (want && kind === "c" && !views.category.hidden) {
      renderCategory(want);
      startFrames(views.category);
    } else if (want && kind === "p" && !views.product.hidden && !pdpTouched) {
      // same product, same data: leave the page, and the photo they are on, alone
      // …unless the order button itself has to open or close
      const buttonStale = (views.product.dataset.noid === "1") !== cannotOrder(productBy(want));
      if (!sigWas || want !== slugWas || sigWas !== productSignature(want) || buttonStale) {
        renderProduct(want);
        startFrames(views.product);
      }
    }
  }
  if (!views.home.hidden) rememberGoods();
}

/* ---- Supabase rows → the shape every render function already reads ----
   The page code did not change for the move, so a product from the database
   must look exactly like one that came from the sheet. `base` is the
   sheet-side catalogue (feed, offline copy or the stored one) whose shop,
   categories, bundles and reviews are kept as they are. `tools/catalog.py`
   applies the same rules for the preview cards and the health check. */
const urlList = (v) =>
  Array.isArray(v)
    ? v.map((x) => String(x).trim()).filter(Boolean)
    : String(v || "")
        .split(/[\s,]+/)
        .map((x) => x.trim())
        .filter(Boolean);

/* Which photo leads is the owner's call, and the sheet is where the owner
   reaches for it: on 2026-09-28 the first and fourth photos of a product were
   swapped in its sheet row and the shop went on showing the old order, because
   the photos themselves come from the database. So when the sheet row of the
   same slug lists exactly the photos the database does — the same set, only
   arranged differently — the sheet's arrangement is used. A row that names a
   different photo, or a different number of them, changes nothing: what is
   shown is still only what the database holds. `tools/catalog.py` does the
   same, so the preview card leads with the same picture. */
const photoKey = (u) => {
  const s = String(u || "").trim();
  const drive = /\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/.exec(s);
  return drive ? "drive:" + (drive[1] || drive[2]) : s.split("?")[0];
};
function inSheetOrder(fromDb, fromSheet) {
  if (fromDb.length < 2 || fromSheet.length !== fromDb.length) return fromDb;
  const byKey = new Map(fromDb.map((u) => [photoKey(u), u]));
  if (byKey.size !== fromDb.length) return fromDb;
  const out = fromSheet.map((u) => byKey.get(photoKey(u)));
  return out.every(Boolean) && new Set(out).size === out.length ? out : fromDb;
}

function fromSupabase(rows, base) {
  const src = base || {};
  /* matched loosely: the sheet row lends colours, sizes and lead time, and a
     slug whose capitals differ between the two must not silently lose them */
  const old = new Map((src.products || []).map((p) => [loosen(p.slug), p]));
  const stock = { ...(src.stock || {}) };
  const products = [];
  for (const r of rows || []) {
    const slug = String(r.slug || "").trim();
    const price = Number(r.price_mnt);
    // no address or no price: the shop could neither show nor sell it
    if (!slug || !(price > 0)) continue;
    const was = old.get(loosen(slug)) || {};
    const cmp = Number(r.compare_at_mnt);
    const images = inSheetOrder(
      urlList(r.images != null && r.images !== "" ? r.images : r.image_urls),
      listOf(was.images)
    );
    products.push({
      ...was, // colours, sizes and lead time still live in the sheet row of the same slug
      slug,
      product_id: r.product_id || r.id || "",
      category: String(r.category || was.category || "").trim(),
      name: r.name || was.name || slug,
      desc: r.description != null && r.description !== "" ? r.description : was.desc || "",
      price,
      discount: null,
      compareAt: cmp > price ? cmp : null,
      saleUntil: cmp > price && r.sale_until ? r.sale_until : null,   // MD: хямдрал дуусах цаг
      shipNote: r.ship_note && typeof r.ship_note === "object" ? r.ship_note : null,   // NYB1: Nexpress ажиллахгүй өдөр (ердийн өдөр null)
      images: images.length ? images : listOf(was.images),
      featured: !!r.featured,
      maxPerOrder: Number(r.max_per_order) > 0 ? Number(r.max_per_order) : null,
      deliveryPaidBy: r.delivery_paid_by === "included" ? "included" : "customer",
      fulfillment: ["preorder", "test"].includes(r.fulfillment_mode) ? r.fulfillment_mode : "live",
      shipsInDays: Number(r.ships_in_days) > 0 ? Number(r.ships_in_days) : null,
      active: r.status ? r.status === "active" : r.active !== false,
      /* Block AV (2026-09-28): colours, sizes and the photo per colour now
         come from the database's SKUs (`variants`). A product that has none
         yet keeps whatever the sheet row said, so nothing goes blank. */
      ...(Array.isArray(r.variants) && r.variants.length
        ? {
            variants: r.variants,
            colors: Array.isArray(r.colors) && r.colors.length ? r.colors : listOf(was.colors),
            sizes: Array.isArray(r.sizes) && r.sizes.length ? r.sizes : listOf(was.sizes),
            colorImages:
              Array.isArray(r.color_images) && r.color_images.some(Boolean)
                ? r.color_images.map((u, i) => u || listOf(was.colorImages)[i] || "")
                : listOf(was.colorImages),
          }
        : {}),
    });
    /* Stock is the intake's to enforce; here it only decides the badge and the
       button. A count wins, a plain in_stock:false closes the product, and no
       word at all leaves it orderable — the sheet's old figure for the same
       slug is dropped rather than left to contradict the database. */
    if (["preorder", "test"].includes(r.fulfillment_mode)) {
      delete stock[slug]; // nothing on a shelf to count, so nothing to run out of
    } else if (r.stock_qty !== undefined && r.stock_qty !== null && r.stock_qty !== "") {
      stock[slug] = Number(r.stock_qty);
    } else if (r.in_stock === false) {
      stock[slug] = 0;
    } else {
      delete stock[slug];
    }
  }
  // the sheet still carried counts for products retired long ago
  const listed = new Set(products.map((x) => x.slug));
  for (const slug of Object.keys(stock)) if (!listed.has(slug)) delete stock[slug];
  return { ...src, products, stock };
}

/* 1 — something on screen straight away */
const cached = readCache();
if (cached) paint(cached, { first: true });

/* Three sources, all asked at once, none waiting on another — the deep link
   from a reel is measured on 3G and must not get slower for this move:
     · Supabase        — the products, and their stock
     · the sheet feed  — shop details, categories, bundles, reviews
     · catalog.json    — the offline copy of both, on our own domain
   `supaRows` holds the products once they have landed; `extras` the best
   sheet-side answer so far. Whatever lands is merged with whatever is here. */
let supaRows = null;
let extras = null;
/* NJ (2026-12-16). The sheet's product rows are long out of date: three goods,
   two of them retired, the door light not among them. Whenever the sheet
   answered before the database, those three replaced the whole shelf, and a
   visitor from a door-light advert was told «Бараа олдсонгүй» on a page that had
   been open in front of them. Until the database speaks, the goods are the ones
   in our own copy (rebuilt from the database every twenty minutes); the sheet
   lends only bank, delivery, categories and reviews. */
let ownCopy = null;
const merged = (base) => {
  if (supaRows) return fromSupabase(supaRows, base);
  const known = ownCopy || (DB.products.length ? DB : null);
  return known && (known.products || []).length ? { ...base, products: known.products, stock: known.stock || {} } : base;
};

/* A phone on a weak signal can hold a request open for a minute, and until it
   settles the shop cannot tell a slug that is missing from one that is merely
   late — so every backend is given a deadline. */
const feedDeadline = () => {
  if (typeof AbortController !== "function") return undefined;
  const c = new AbortController();
  setTimeout(() => c.abort(), 15000);
  return c.signal;
};

/* 1b — the offline copy, always. It used to be skipped whenever the browser
   held a stored one, which is exactly the visitor this shop lives on: someone
   who looked a few days ago, saw a reel today and tapped the product. Their
   stored copy predates the item, so the shop knew nothing about it and had
   only the sheet to wait for — measured at four to five seconds, and that is
   on a wired line. This file is rebuilt every twenty minutes, sits on our own
   domain and answers in half a second, so it is asked every time and used
   whenever the address points at something the stored copy cannot resolve.
   index.html has usually asked for it already, from its <head>, before this
   file was even downloaded (`__ss.copy`) — so it tends to be here by now. */
(early("copy") || fetch(DATA_FALLBACK, { cache: "no-cache" }))
  .then((r) => r.json())
  .then((data) => {
    ownCopy = data;
    if (!extras) extras = data;
    if (supaRows) {
      // the products are already here; this only fills in the shelf around them
      const out = fromSupabase(supaRows, data);
      if (!booted) {
        writeCache(out);
        liveLoaded = true;
        return paint(out, { first: true });
      }
      if (routeUnresolved()) paint(out, { first: false });
      return;
    }
    if (!booted) return paint(data, { first: true });
    if (routeUnresolved()) paint(data, { first: false });
  })
  .catch(() => {});

/* 2 — the products, from the database the intake prices from. An empty answer
   is not an error: nothing has been registered yet, and the sheet carries the
   shelf exactly as it did before. A GET, so no preflight (see `rpcGet`). */
fetch(rpcGet("web_products"), { signal: feedDeadline() })
  .then((r) => {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  })
  .then((rows) => {
    supaSettled = true;
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      // nothing registered: what the sheet lists can be shown but not ordered here
      if (booted) paint(extras || DB, { first: false });
      return;
    }
    supaRows = list;
    // no shelf to put them on yet: the offline copy or the feed merges them on arrival
    const base = extras || (DB.categories.length ? DB : null);
    if (!base) return;
    const data = fromSupabase(list, base);
    writeCache(data);
    liveLoaded = true;
    paint(data, { first: !booted });
  })
  .catch((err) => {
    console.warn("Supabase каталог ирсэнгүй, Sheet-ийн feed-ээр үргэлжилж байна:", err);
    supaSettled = true;
    liveLoaded = true; // nothing fresher is coming: what our own copy holds is the shelf
    if (booted) paint(merged(extras || DB), { first: false });
  });

/* 2b — stock position for the preorder line (block BF); a GET, no preflight,
   and a miss only leaves the fixed-days wording in place. */
fetch(rpcGet("stock_public"), { signal: feedDeadline() })
  .then((r) => (r.ok ? r.json() : {}))
  .then((j) => {
    STOCK_PUBLIC = j && typeof j === "object" && !Array.isArray(j) ? j : {};
    applyStockLine();
  })
  .catch(() => {});

/* 3 — the sheet: shop details, categories, bundles, reviews — and, until a
   product is registered in Supabase, the products too. */
fetch(DATA_SOURCE, { signal: feedDeadline() })
  .then((r) => {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  })
  .then((data) => {
    if (!data || !(data.products || []).length) return;
    extras = data;
    const out = merged(data);
    if (supaRows) writeCache(out);
    liveLoaded = supaSettled; // the sheet alone can no longer call a product missing
    paint(out, { first: !booted });
  })
  .catch((err) => {
    console.warn("Sheet-ийн feed ирсэнгүй, одоо байгаа хувилбараар үргэлжилж байна:", err);
    /* A slug is only called missing once the database has answered or given up. */
    liveLoaded = supaSettled;
    if (!booted) {
      fetch(DATA_FALLBACK)
        .then((r) => r.json())
        /* booted may have come true while this was on its way (the database
           painted first); a second "first" paint re-ran the route and sent a
           second ViewContent for one visit — found in the W8 test. */
        .then((data) => paint(merged(data), { first: !booted }))
        .catch(() => {
          if (goodsEl) goodsEl.innerHTML = '<p class="plist__note">Каталог ачаалж чадсангүй. 9550-5717 руу залгана уу.</p>';
        });
    }
  });
