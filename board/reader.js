/* УНШИГЧ (блок UN1, 2026-12-20) — ?view=reader. Эзэн: «уншигч хуудсыг board-д оруул, цэгцтэй, ажиллахад амар; хүссэнээрээ уншуулахыг олон нөхцлөөр тохируулдаг болго».
   Текстийг эзний хоолойгоор уншуулна. Хөдөлгүүр нь ЭЗНИЙ MAC дээр ажилладаг локал програм (Voice/Unshigch.command → http://127.0.0.1:8765);
   энэ хуудас зөвхөн дэлгэц. Дуу, текст, хоолойн жишиг интернэтээр хаашаа ч явахгүй; сервер, n8n, Supabase дуудахгүй (app.js: data null, амьд шинэчлэлгүй).
   Mac дээр програм асаагүй, эсвэл өөр төхөөрөмжөөс нээвэл «унтраалттай» гэж харуулна. Chrome анх удаа «дотоод сүлжээнд холбогдох» зөвшөөрөл асууна.
   Лиценз: OmniVoice-ийн жин CC-BY-NC — зарын бус хэрэглээнд. Классууд rd- угтвартай, өнгө = board.css токен (хуучин, шилэн загварт хоёуланд нь).
   Локал хуудас (http://localhost:8765) яг энэ файлыг ашиглана: ssReaderHTML() + ssReaderBoot(''). */
(function () {
  'use strict';
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  var DEF = { ref: '', speed: 1, variants: 1, seed: 0, steps: 32, guidance: 2, lively: 0, pause: 0.22, par_pause: 0.55, split: 'sent', numbers: true, dict: true, polish: false, polish_strength: 0.5, pitch: 0, target: 0, name: '', fmt: 'wav' };
  var BUILTIN = { 'Ердийн': {}, 'Эрч хүчтэй, хурдан': { speed: 1.08, lively: 0.5, pause: 0.14, par_pause: 0.4 }, 'Тайван тайлбар': { speed: 0.94, lively: 0.2, pause: 0.34, par_pause: 0.8 }, 'Хурдан ноорог (чанар бага)': { steps: 16 } };
  var TIPS = [
    ['Нэг үг буруу дуудагдлаа', '«Дуудлагын толь»-д тэр үгийг сонсогдох ёстойгоор нь бичнэ (жишээ: USB → ю эс би). Эсвэл өгүүлбэрийн ✎-г дараад зөвхөн тэр үгийг авиагаар нь бичиж дахин уншуулна.'],
    ['Нэг өгүүлбэр л муу гарлаа', 'Үр дүнгийн жагсаалтаас тэр өгүүлбэрийн ↻-г дарна. Бусад нь хэвээр үлдэж, файл өөрөө шинэчлэгдэнэ.'],
    ['Бүхэлдээ таалагдсангүй', '«Хувилбар»-ыг 3 болгоод уншуулж, хамгийн сайныг нь сонгоно. Уншилт бүр арай өөр гардаг.'],
    ['Үг бүдэг, хэт хурдан', 'Хурдыг 0.9–1.05 болгоно. 1.2-оос дээш үг бүдгэрдэг (хэмжсэн: 1.4 дээр таних алдаа 5% → 26%).'],
    ['Нэг хэвийн, амьгүй сонсогдож байна', '«Амьд байдал»-ыг 0.5–0.8 болгоно (өнгө аясын хэлбэлзэл нэмэгдэнэ). Хамгийн их нөлөөтэй нь өнгө аяс: тэр сэтгэл хөдлөлөөр уншсан 6–12 секундийн өөрийн бичлэгийг «Өнгө аяс» хэсэгт нэмнэ.'],
    ['Тоо, огноо буруу уншлаа', '«Яаж уншихыг харах» дарж шалгаад, буруу хэсгийг үсгээр бичнэ (жишээ: «20-нд» → «хорьнд»).'],
    ['Таалагдсан уншилтыг яг давтмаар байна', '«Нарийн тохиргоо → Давтагдах дугаар»-т үр дүнгийн доор бичигдсэн дугаарыг оруулна. Ижил текст, ижил тохиргоонд яг ижил гарна.'],
    ['Бичлэгийн уртад яг таарах ёстой', '«Нарийн тохиргоо → Нийт урт»-д секундээ бичнэ (жишээ: 15). Хэт шахвал анхааруулга гарна.'],
    ['Хоолой над шиг биш байна', '«Хоолойг минийх рүү ойртуулах»-ыг асаана (25 секунд нэмэгдэнэ, үг бага зэрэг бүдгэрч болно). Эсвэл илүү цэвэр, урт жишиг бичлэг нэмнэ.'],
    ['Хуудас «унтраалттай» гэж байна', 'Finder → Voice хавтас → Unshigch.command-ыг хоёр товшоод 10 секунд хүлээнэ. Chrome «дотоод сүлжээнд холбогдох» зөвшөөрөл асуувал «Зөвшөөрөх» дарна.']
  ];
  var CSS = '.rd{--rd-f:var(--s2);display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start;font-size:14px;line-height:1.5;color:var(--ink)}body[data-gxv] .rd{--rd-f:rgba(0,0,0,.22)}'
    + 'body:not([data-gxv]) .nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}body:not([data-gxv]) .nav a{padding:7px 13px;border-radius:999px;border:1px solid var(--ln);background:var(--s1);color:var(--ink2);font-size:12.5px;font-weight:600;text-decoration:none}body:not([data-gxv]) .nav a.on{background:var(--ink);color:var(--bg)}body:not([data-gxv]) .rd-p{background:var(--s1);border:1px solid var(--ln);border-radius:var(--r)}'
    + '.rd-top{grid-column:1/-1;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:13px 18px;font-size:14px}.rd-dot{flex:0 0 auto;width:10px;height:10px;border-radius:50%;background:var(--mut)}.rd-top.on .rd-dot{background:var(--good);box-shadow:0 0 0 4px var(--good-a)}.rd-top.off .rd-dot{background:var(--crit);box-shadow:0 0 0 4px var(--crit-a)}.rd-top b{font-weight:700}.rd-top span{flex:1;min-width:200px;color:var(--ink2)}'
    + '.rd-col{display:flex;flex-direction:column;gap:14px;min-width:0}.rd-p{padding:18px 20px;min-width:0}'
    + '.rd h2{margin:0 0 12px;padding:0;border:0;font-size:16px;font-weight:700;letter-spacing:-.01em;color:var(--ink);text-transform:none;display:flex;align-items:center;gap:9px}.rd h2::before,.rd h2::after{display:none!important}.rd h2 i{flex:0 0 auto;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:12.5px;font-weight:700;background:var(--s2);color:var(--ink2)}.rd h2 small{margin-left:auto;font-size:12.5px;font-weight:500;color:var(--mut);font-variant-numeric:tabular-nums}'
    + '.rd button{font-family:inherit;cursor:pointer}.rd textarea,.rd input[type=text],.rd input[type=number],.rd select{display:block;width:100%;box-sizing:border-box;margin:0;padding:10px 13px;border:0;border-radius:13px;background:var(--rd-f);box-shadow:inset 0 0 0 1px var(--ln2);color:var(--ink);font:inherit;font-size:15px;outline:0}.rd select{height:42px;padding:0 10px}.rd input[type=text],.rd input[type=number]{height:42px}'
    + '.rd textarea:focus,.rd input:focus,.rd select:focus{box-shadow:inset 0 0 0 2px var(--gold)}.rd ::placeholder{color:var(--mut);opacity:.75}#rdTx{min-height:210px;resize:vertical;font-size:16px;line-height:1.55}'
    + '.rd-ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.rd-b{min-height:34px;padding:5px 12px;border-radius:99px;border:0;background:var(--s2);box-shadow:inset 0 0 0 1px var(--ln2);color:var(--ink);font-size:12.5px;font-weight:600;white-space:nowrap}.rd-b:hover{box-shadow:inset 0 0 0 1px var(--gold)}.rd-b:disabled{opacity:.5;cursor:default}.rd-b.gd{background:var(--gold-a);color:var(--gold);box-shadow:none}.rd-b.sq{padding:5px 0;width:34px}.rd-b.dn{color:var(--crit)}'
    + '.rd-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px;margin-top:14px}.rd-g3{grid-template-columns:repeat(3,minmax(0,1fr))}.rd-f{min-width:0}.rd-f.w2{grid-column:1/-1}.rd-l{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:500;color:var(--mut);margin:0 0 5px 2px}.rd-l b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}.rd-h{font-size:12px;color:var(--mut);margin:5px 2px 0;line-height:1.45}'
    + '.rd input[type=range]{width:100%;margin:6px 0 0;accent-color:var(--gold)}.rd-row{display:flex;gap:8px;align-items:center}.rd-row>select,.rd-row>input{flex:1;min-width:0}'
    + '.rd-seg{display:flex;border-radius:13px;box-shadow:inset 0 0 0 1px var(--ln2);overflow:hidden;height:42px}.rd-seg button{flex:1;border:0;background:none;color:var(--ink2);font-size:14px;font-weight:600}.rd-seg button.on{background:var(--gold);color:var(--on-bm)}'
    + '.rd-ck{display:flex;gap:9px;align-items:flex-start;font-size:13.5px;color:var(--ink);cursor:pointer}.rd-ck input{width:17px;height:17px;margin:2px 0 0;accent-color:var(--gold);flex:0 0 auto}'
    + '.rd-go{width:100%;min-height:54px;margin-top:16px;border:0;border-radius:17px;background:var(--gold);color:var(--on-bm);font-size:17px;font-weight:700;letter-spacing:-.01em}body[data-gxv] .rd-go{background:linear-gradient(165deg,var(--gxa2),var(--gxa) 75%);box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 10px 26px rgba(0,0,0,.3)}.rd-go:hover{filter:brightness(1.06)}.rd-go:disabled{opacity:.55;cursor:default;filter:none}'
    + '.rd-pg{margin-top:12px;display:none}.rd-pg.on{display:block}.rd-pg div{height:6px;border-radius:99px;background:var(--s2);overflow:hidden}.rd-pg i{display:block;height:100%;width:0;background:var(--gold);transition:width .4s}.rd-pg p{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px 0 0;font-size:13px;color:var(--ink2)}'
    + '.rd-msg{margin:12px 0 0;padding:10px 13px;border-radius:13px;font-size:13.5px;line-height:1.5;background:var(--warn-a);color:var(--ink)}.rd-msg.er{background:var(--crit-a)}.rd-msg.ok{background:var(--good-a)}.rd-msg:empty{display:none}'
    + '.rd details{border-top:1px solid var(--ln);margin-top:16px;padding-top:4px}.rd details.rd-p{border-top:0;margin-top:0;padding-top:14px;padding-bottom:14px}.rd summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;padding:9px 0;font-size:14px;font-weight:700;color:var(--ink)}.rd summary::-webkit-details-marker{display:none}.rd summary::after{content:"＋";margin-left:auto;color:var(--mut);font-weight:500}.rd details[open]>summary::after{content:"－"}.rd summary small{font-weight:500;color:var(--mut);font-size:12.5px}'
    + '.rd-e{padding:26px 12px;text-align:center;color:var(--mut);font-size:13.5px;border-radius:14px;border:1.5px dashed var(--ln2)}'
    + '.rd-tk{padding:13px 14px;border-radius:16px;background:var(--rd-f);box-shadow:inset 0 0 0 1px var(--ln)}.rd-tk+.rd-tk{margin-top:10px}.rd-tk h3{margin:0;font-size:14px;font-weight:700;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.rd-tk h3 small{font-size:12.5px;font-weight:500;color:var(--mut);font-variant-numeric:tabular-nums}.rd-tk audio{display:block;width:100%;height:38px;margin:9px 0 8px}'
    + '.rd-sn{list-style:none;margin:10px 0 0;padding:0;border-top:1px solid var(--ln)}.rd-sn li{display:flex;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid var(--ln);font-size:13.5px}.rd-sn li>span{flex:1;min-width:0;color:var(--ink2)}.rd-sn li>em{font-style:normal;font-size:12px;color:var(--mut);font-variant-numeric:tabular-nums;white-space:nowrap}.rd-sn li.ed{flex-wrap:wrap}.rd-sn li.ed input{flex:1 1 100%}.rd-sn li.bz{opacity:.55}'
    + '.rd-li{list-style:none;margin:6px 0 0;padding:0}.rd-li li{padding:10px 0;border-top:1px solid var(--ln);font-size:13.5px}.rd-li li:first-child{border-top:0}.rd-li .rd-row{margin-top:7px;flex-wrap:wrap}.rd-li p{margin:3px 0 0;color:var(--mut);font-size:12.5px;line-height:1.45}.rd-li b{font-weight:600}'
    + '.rd-pl{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:700;background:var(--s2);color:var(--ink2)}.rd-pl.good{background:var(--good-a);color:var(--good)}.rd-pl.warn{background:var(--warn-a);color:var(--warn)}.rd-pl.bad{background:var(--crit-a);color:var(--crit)}'
    + '.rd-dc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) 34px;gap:7px;margin-top:7px;align-items:center}.rd-ft{grid-column:1/-1;font-size:12.5px;color:var(--mut);line-height:1.55;display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:4px 6px}.rd-ft span{flex:1;min-width:240px}'
    + '.rd[data-off] .rd-need{opacity:.45;pointer-events:none}'
    + '@media(max-width:1080px){.rd{grid-template-columns:minmax(0,1fr)}}@media(max-width:760px){.rd{gap:10px}.rd-col{gap:10px}.rd-p{padding:15px 14px}.rd-g3{grid-template-columns:repeat(2,minmax(0,1fr))}#rdTx{min-height:170px}}';

  function fld(label, k, inner, hint, cls) { return '<div class="rd-f' + (cls ? ' ' + cls : '') + '"><label class="rd-l"><span>' + label + '</span>' + (k ? '<b data-v="' + k + '"></b>' : '') + '</label>' + inner + (hint ? '<div class="rd-h">' + hint + '</div>' : '') + '</div>'; }
  function rng(k, lo, hi, st) { return '<input type="range" data-k="' + k + '" min="' + lo + '" max="' + hi + '" step="' + st + '">'; }
  function html() {
    return '<style>' + CSS + '</style><div class="rd" id="rd" data-off>'
      + '<section class="gxp rd-p rd-top" id="rdTop"><i class="rd-dot"></i><span id="rdTopT">Уншигчийг хайж байна…</span><button type="button" class="rd-b" id="rdRetry">Дахин шалгах</button></section>'
      + '<div class="rd-col"><section class="gxp rd-p"><h2><i>1</i>Текст<small id="rdCnt">0 тэмдэгт</small></h2>'
      + '<textarea id="rdTx" placeholder="Уншуулах текстээ энд бичнэ. Мөр бүр нэг догол мөр болно.&#10;&#10;Жишээ: Хүлээгээрэй! Энийг хараач! Ердийн гар чийдэн шиг харагдаж байгаа биз?"></textarea>'
      + '<div class="rd-ch"><button type="button" class="rd-b" data-ins="[пауз 0.5]">＋ Завсар 0.5с</button><button type="button" class="rd-b" data-ins="[пауз 1]">＋ Завсар 1с</button><button type="button" class="rd-b" data-ins="[инээд]">＋ Инээд</button><button type="button" class="rd-b" data-ins="[санаа алдах]">＋ Санаа алдах</button><button type="button" class="rd-b" data-ins="[гайхах]">＋ Гайхах</button><button type="button" class="rd-b" data-ins="[хөөх]">＋ Хөөх</button><button type="button" class="rd-b gd rd-need" id="rdPv">Яаж уншихыг харах</button></div>'
      + '<div id="rdPvO"></div>'
      + '<div class="rd-g">' + fld('Өнгө аяс (жишиг бичлэг)', '', '<div class="rd-row"><select data-k="ref" id="rdRef"></select><button type="button" class="rd-b sq rd-need" id="rdRefP" title="Жишиг бичлэгийг сонсох">▶</button></div>')
      + fld('Тохиргооны багц', '', '<select id="rdPre"></select>') + '</div>'
      + '<div class="rd-g rd-g3">' + fld('Хурд', 'speed', rng('speed', 0.7, 1.3, 0.02)) + fld('Амьд байдал', 'lively', rng('lively', 0, 1, 0.05)) + fld('Хувилбар', '', '<div class="rd-seg" id="rdVar"><button type="button" data-n="1">1</button><button type="button" data-n="2">2</button><button type="button" data-n="3">3</button><button type="button" data-n="4">4</button></div>') + '</div>'
      + '<button type="button" class="rd-go rd-need" id="rdGo">Уншуул</button>'
      + '<div class="rd-pg" id="rdPg"><div><i id="rdPgI"></i></div><p><span id="rdPgT"></span><button type="button" class="rd-b dn" id="rdStop">Зогсоох</button></p></div><div class="rd-msg" id="rdMsg"></div>'
      + '<details id="rdAdv"><summary>Нарийн тохиргоо <small>урт, завсар, чанар, өндөр, файл</small></summary><div class="rd-g">'
      + fld('Нийт урт (секунд)', '', '<input type="number" data-k="target" min="0" max="600" step="0.5" placeholder="0 = чөлөөтэй">', 'Бичлэгт яг багтаах бол. 0 бол хурдаар тодорхойлогдоно.')
      + fld('Хэсэглэх', '', '<select data-k="split"><option value="sent">Өгүүлбэр бүрээр (засахад амар)</option><option value="group">Хэд хэдэн өгүүлбэрээр</option><option value="para">Догол мөрөөр (урсгал нэгдмэл)</option></select>')
      + fld('Өгүүлбэр хоорондын завсар', 'pause', rng('pause', 0, 1.5, 0.02)) + fld('Догол мөр хоорондын завсар', 'par_pause', rng('par_pause', 0, 3, 0.05))
      + fld('Чанар ба хурд', '', '<select data-k="steps"><option value="16">Хурдан ноорог (2–3 дахин хурдан)</option><option value="32">Ердийн</option><option value="48">Нарийн</option><option value="64">Маш нарийн (удаан)</option></select>')
      + fld('Жишигт баригдах хүч', 'guidance', rng('guidance', 1, 4, 0.1), 'Ихэсгэвэл жишиг бичлэгийн өнгийг чанга дагана.')
      + fld('Хоолойн өндөр (хагас тон)', 'pitch', rng('pitch', -4, 4, 1), '0-ээс өөр бол өнгөлгөөгөөр дамжина (+25 сек).')
      + fld('Өнгөлгөөний хүч', 'polish_strength', rng('polish_strength', 0, 1, 0.05))
      + '<div class="rd-f w2"><label class="rd-ck"><input type="checkbox" data-k="polish"><span>Хоолойг минийх рүү илүү ойртуулах (өнгөлгөө: +25 сек, үг бага зэрэг бүдгэрч болно)</span></label></div>'
      + '<div class="rd-f"><label class="rd-ck"><input type="checkbox" data-k="numbers"><span>Тоо, ₮, %-ийг үгээр унших</span></label></div><div class="rd-f"><label class="rd-ck"><input type="checkbox" data-k="dict"><span>Дуудлагын толь хэрэглэх</span></label></div>'
      + fld('Давтагдах дугаар', '', '<input type="number" data-k="seed" min="0" step="1" placeholder="0 = тохиолдлын">', 'Ижил дугаар = яг ижил уншилт.')
      + fld('Файлын нэр ба төрөл', '', '<div class="rd-row"><input type="text" data-k="name" placeholder="Unshigch" maxlength="60"><select data-k="fmt" style="flex:0 0 92px"><option value="wav">WAV</option><option value="m4a">M4A</option></select></div>')
      + '</div><div class="rd-ch"><button type="button" class="rd-b gd rd-need" id="rdPreS">Энэ тохиргоог багц болгон хадгалах</button><button type="button" class="rd-b rd-need" id="rdPreD">Сонгосон багцыг устгах</button><button type="button" class="rd-b" id="rdReset">Анхны тохиргоо</button></div></details></section></div>'
      + '<div class="rd-col"><section class="gxp rd-p"><h2><i>2</i>Үр дүн<small id="rdOutS"></small></h2><div id="rdOut"><div class="rd-e">Уншуулсан дуу энд гарна. Өгүүлбэр бүрийг тусад нь сонсож, зөвхөн муу гарсныг нь дахин уншуулж болно.</div></div></section>'
      + '<details class="gxp rd-p rd-need" id="rdRefs"><summary>Өнгө аяс <small>өөрийн бичлэгээр шинэ өнгө нэмэх</small></summary><ul class="rd-li" id="rdRefL"></ul>'
      + '<div class="rd-g">' + fld('Шинэ бичлэг (6–12 секунд, нэг сэтгэл хөдлөлөөр)', '', '<input type="file" id="rdRF" accept="audio/*,.m4a,.wav,.mp3">', '', 'w2') + fld('Нэр', '', '<input type="text" id="rdRN" placeholder="жишээ: Нухацтай, итгэлтэй" maxlength="60">', '', 'w2')
      + fld('Бичлэгт яг юу хэлсэн бэ', '', '<textarea id="rdRT" rows="3" placeholder="Үг үсэг нь яг таарах тусам сайн уншина."></textarea>', '', 'w2') + '</div>'
      + '<div class="rd-ch"><button type="button" class="rd-b" id="rdRS">Текстийг автоматаар таних (30 сек)</button><button type="button" class="rd-b gd" id="rdRA">Өнгө аяс нэмэх</button></div><div class="rd-msg" id="rdRM"></div></details>'
      + '<details class="gxp rd-p rd-need" id="rdDic"><summary>Дуудлагын толь <small>буруу дуудагддаг үгийг засах</small></summary><div id="rdDL"></div><div class="rd-ch"><button type="button" class="rd-b" id="rdDA">＋ Мөр нэмэх</button><button type="button" class="rd-b gd" id="rdDS">Хадгалах</button></div><div class="rd-msg" id="rdDM"></div></details>'
      + '<details class="gxp rd-p rd-need" id="rdChk"><summary>Бичлэг шалгах <small>сургалтын бичлэг чанартай юу</small></summary><div class="rd-h">Хоолойгоо уншиж бичсэний дараа эхний файлаа энд шалгаарай. Bluetooth чихэвчээр бичигдсэн бол шууд хэлнэ.</div><div class="rd-ch"><button type="button" class="rd-b gd" id="rdCF">«Сургалтын бичлэг» хавтсыг шалгах</button><label class="rd-b" style="display:inline-flex;align-items:center;cursor:pointer">Файл сонгож шалгах<input type="file" id="rdCI" accept="audio/*,.m4a,.wav,.mp3" hidden></label></div><ul class="rd-li" id="rdCL"></ul></details>'
      + '<details class="gxp rd-p rd-need" id="rdHis"><summary>Түүх <small>өмнө уншуулсан</small></summary><ul class="rd-li" id="rdHL"></ul></details>'
      + '<details class="gxp rd-p"><summary>Асуудал гарвал <small>юуг яаж засах вэ</small></summary><ul class="rd-li">' + TIPS.map(function (t) { return '<li><b>' + t[0] + '</b><p>' + t[1] + '</p></li>'; }).join('') + '</ul></details></div>'
      + '<div class="rd-ft"><span>Файлууд энэ Mac-ийн «Voice / Уншигч» хавтсанд хадгалагдана. Бүх зүйл Mac дээр ажиллана, интернэтээр юу ч явахгүй. Хөдөлгүүрийн (OmniVoice) лиценз зөвхөн зарын бус хэрэглээнд үнэгүй.</span><button type="button" class="rd-b rd-need" id="rdOpen">Хавтсыг нээх</button><button type="button" class="rd-b dn rd-need" id="rdQuit">Уншигчийг унтраах</button></div></div>';
  }
  window.ssReaderHTML = html;
  window.renderReader = function (d, q) {
    var glass = !!(window.ssGlass && window.ssGlass.on({})), inner = html().replace(/^<style>[\s\S]*?<\/style>/, '') + '<scr' + 'ipt>window.ssReaderBoot&&window.ssReaderBoot()</scr' + 'ipt>';
    return '<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>Уншигч · Starshopping</title><style>' + CSS + '</style></head><body>'
      + (glass ? '<div data-gx-bare>' + inner + '</div>' : '<div class="w" style="padding-top:16px;padding-bottom:60px">' + (typeof window.ssNav === 'function' ? window.ssNav('reader', (q && q.theme) || '') : '') + inner + '</div>') + '</body></html>';
  };

  window.ssReaderBoot = function (base) {
    var root = $('rd'); if (!root || root.getAttribute('data-boot')) return; root.setAttribute('data-boot', '1');
    var API = base === undefined ? 'http://127.0.0.1:8765' : base, S = {}, REFS = [], PRE = {}, JOB = null, poll = 0, online = false, urls = {}, player = null, pingT = 0;
    try { S = JSON.parse(localStorage.getItem('ss_reader_set') || '{}') || {}; } catch (e) { S = {}; }
    Object.keys(DEF).forEach(function (k) { if (S[k] === undefined || typeof S[k] !== typeof DEF[k]) S[k] = DEF[k]; });
    function keep() { try { localStorage.setItem('ss_reader_set', JSON.stringify(S)); localStorage.setItem('ss_reader_txt', $('rdTx').value); } catch (e) { /* private */ } }
    function api(path, body) {
      return fetch(API + path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || (j && j.error)) throw new Error((j && j.error) || ('алдаа ' + r.status)); return j; }); });
    }
    function blob(path) { return urls[path] ? Promise.resolve(urls[path]) : fetch(API + path, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('файл алга'); return r.blob(); }).then(function (b) { urls[path] = URL.createObjectURL(b); return urls[path]; }); }
    function play(path, btn) {
      if (player) { player.pause(); player = null; if (btn && btn.textContent === '■') { btn.textContent = '▶'; return; } Array.prototype.forEach.call(root.querySelectorAll('[data-pl]'), function (b) { b.textContent = '▶'; }); }
      blob(path).then(function (u) { var a = new Audio(u); player = a; if (btn) { btn.textContent = '■'; btn.setAttribute('data-pl', '1'); a.onended = function () { btn.textContent = '▶'; player = null; }; } return a.play(); }).catch(function (e) { msg('rdMsg', 'Дуу тоглуулж чадсангүй: ' + e.message, 'er'); });
    }
    function msg(id, t, cls) { var m = $(id); if (!m) return; m.className = 'rd-msg' + (cls ? ' ' + cls : ''); m.textContent = t || ''; }
    function fmtV(k, v) { return k === 'speed' ? (+v).toFixed(2) + '×' : k === 'pause' || k === 'par_pause' ? (+v).toFixed(2) + ' сек' : k === 'pitch' ? (v > 0 ? '+' : '') + v : k === 'lively' || k === 'polish_strength' ? Math.round(v * 100) + '%' : String(v); }
    function paintSet() {
      Array.prototype.forEach.call(root.querySelectorAll('[data-k]'), function (el) { var k = el.getAttribute('data-k'), v = S[k]; if (el.type === 'checkbox') el.checked = !!v; else el.value = (el.type === 'number' && !v) ? '' : String(v); });
      Array.prototype.forEach.call(root.querySelectorAll('[data-v]'), function (el) { el.textContent = fmtV(el.getAttribute('data-v'), S[el.getAttribute('data-v')]); });
      Array.prototype.forEach.call($('rdVar').children, function (b) { b.className = +b.getAttribute('data-n') === S.variants ? 'on' : ''; });
      count();
    }
    function count() { var n = $('rdTx').value.trim().length, est = S.target || n * 0.055 / S.speed; $('rdCnt').textContent = n + ' тэмдэгт' + (n ? ' · ≈ ' + (est < 60 ? Math.round(est) + ' сек' : Math.floor(est / 60) + ' мин ' + Math.round(est % 60) + ' сек') : ''); }
    function setOnline(on, why) {
      online = on; if (on) root.removeAttribute('data-off'); else root.setAttribute('data-off', '');
      $('rdTop').className = 'gxp rd-p rd-top ' + (on ? 'on' : 'off'); $('rdRetry').hidden = on;
      $('rdTopT').innerHTML = on ? '<b>Уншигч асаалттай.</b> Энэ Mac дээр ажиллаж байна; текст, дуу интернэтээр явахгүй.'
        : '<b>Уншигч унтраалттай байна.</b> Mac дээрээ Finder → «Voice» хавтас → <b>Unshigch.command</b>-ыг хоёр товшоод 10 секунд хүлээнэ. Chrome «дотоод сүлжээнд холбогдох» зөвшөөрөл асуувал «Зөвшөөрөх» дарна. Утас, өөр компьютерээс ажиллахгүй.';
    }
    function ping(first) {
      clearTimeout(pingT);
      api('/ping').then(function () { var was = online; setOnline(true); if (!was) loadAll(); }, function () { setOnline(false); })
        .then(function () { pingT = setTimeout(function () { if (document.visibilityState === 'visible') ping(); else pingT = setTimeout(ping, 8000); }, online ? 20000 : 4000); });
    }
    function loadAll() { loadRefs(); loadPre(); api('/dict').then(drawDict, function () {}); loadHis(); }
    function loadRefs() {
      return api('/refs').then(function (r) {
        REFS = r; $('rdRef').innerHTML = r.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.label) + '</option>'; }).join('');
        if (!r.some(function (x) { return x.id === S.ref; })) S.ref = r[0] ? r[0].id : ''; $('rdRef').value = S.ref;
        $('rdRefL').innerHTML = r.map(function (x) { return '<li data-id="' + esc(x.id) + '"><b>' + esc(x.label) + '</b><p>«' + esc(x.text) + '»</p><div class="rd-row"><button type="button" class="rd-b sq" data-a="rp">▶</button><button type="button" class="rd-b" data-a="re">Нэр, текст засах</button><button type="button" class="rd-b dn" data-a="rd">Устгах</button></div></li>'; }).join('');
      }, function () {});
    }
    function loadPre() {
      return api('/presets').then(function (p) { return p; }, function () { return PRE; }).then(function (p) { PRE = p || {}; var cur = $('rdPre').value;
        $('rdPre').innerHTML = '<option value="">— сонгох —</option><optgroup label="Бэлэн">' + Object.keys(BUILTIN).map(function (n) { return '<option value="b:' + esc(n) + '">' + esc(n) + '</option>'; }).join('') + '</optgroup>'
          + (Object.keys(PRE).length ? '<optgroup label="Миний хадгалсан">' + Object.keys(PRE).map(function (n) { return '<option value="u:' + esc(n) + '">' + esc(n) + '</option>'; }).join('') + '</optgroup>' : ''); $('rdPre').value = cur; if ($('rdPre').selectedIndex < 0) $('rdPre').value = ''; });
    }
    function drawDict(items) {
      $('rdDL').innerHTML = '<div class="rd-dc"><span class="rd-l">Бичигдсэн нь</span><span class="rd-l">Ингэж уншина</span><span></span></div>' + (items || []).map(function (x) { return '<div class="rd-dc"><input type="text" value="' + esc(x.from) + '" maxlength="80"><input type="text" value="' + esc(x.to) + '" maxlength="200"><button type="button" class="rd-b sq dn" data-a="dx">✕</button></div>'; }).join('');
    }
    function loadHis() {
      api('/history').then(function (h) {
        $('rdHL').innerHTML = h.length ? h.map(function (x, n) { return '<li data-n="' + n + '"><b>' + esc(x.t) + '</b> · ' + esc(x.secs) + ' сек · ' + esc(x.ref_label || '') + '<p>' + esc(String(x.text || '').slice(0, 140)) + (String(x.text || '').length > 140 ? '…' : '') + '</p><div class="rd-row">'
          + (x.files || []).map(function (f, i) { return x.exists && x.exists[i] ? '<button type="button" class="rd-b sq" data-a="hp" data-f="' + esc(f) + '" title="' + esc(f) + '">▶</button>' : ''; }).join('') + '<button type="button" class="rd-b" data-a="hl">Текст, тохиргоог буцааж ачаалах</button>' + (x.exists && x.exists[0] ? '<button type="button" class="rd-b" data-a="hf" data-f="' + esc(x.files[0]) + '">Finder</button>' : '') + '</div></li>'; }).join('') : '<li>Одоогоор хоосон.</li>';
        root._his = h;
      }, function () {});
    }
    function b64(file) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1] || ''); }; fr.onerror = function () { rej(new Error('файл уншигдсангүй')); }; fr.readAsDataURL(file); }); }

    /* ---- уншилт ---- */
    function busy(on) { $('rdGo').disabled = on; $('rdGo').textContent = on ? 'Уншиж байна…' : 'Уншуул'; $('rdPg').className = 'rd-pg' + (on ? ' on' : ''); }
    function go() {
      var text = $('rdTx').value.trim(); if (!text) { msg('rdMsg', 'Эхлээд текстээ бичнэ үү.', ''); $('rdTx').focus(); return; }
      msg('rdMsg', ''); busy(true); $('rdPgI').style.width = '2%'; $('rdPgT').textContent = 'Эхэлж байна…'; keep();
      var body = { text: text }; Object.keys(DEF).forEach(function (k) { body[k] = S[k]; });
      api('/say', body).then(function (v) { JOB = v; urls = {}; watch(true); }, function (e) { busy(false); msg('rdMsg', e.message, 'er'); });
    }
    function watch(fresh) {
      clearTimeout(poll);
      api('/job?id=' + JOB.id).then(function (v) {
        JOB = v;
        if (v.state === 'run') {
          $('rdPgI').style.width = Math.max(2, Math.round(100 * v.done / Math.max(1, v.total))) + '%';
          $('rdPgT').textContent = v.msg || ('Уншиж байна: ' + v.done + ' / ' + v.total + ' хэсэг' + (v.done && v.eta ? ' · ойролцоогоор ' + v.eta + ' сек үлдлээ' : ''));
          busy(true); poll = setTimeout(function () { watch(fresh); }, 700); return;
        }
        busy(false);
        if (v.state === 'err') msg('rdMsg', 'Алдаа: ' + v.msg, 'er'); else if (v.state === 'cancel') msg('rdMsg', 'Зогсоолоо.', ''); else msg('rdMsg', (v.warn || []).join(' '), '');
        drawJob(fresh && v.state === 'done'); if (v.state === 'done') loadHis();
      }, function (e) { busy(false); msg('rdMsg', 'Уншигчтай холбоо тасарлаа: ' + e.message, 'er'); ping(); });
    }
    function drawJob(auto) {
      var v = JOB, tk = (v.takes || []).filter(function (t) { return t.file; });
      $('rdOutS').textContent = tk.length ? (v.ref_label || '') : '';
      if (!tk.length) { if (v.state !== 'run') $('rdOut').innerHTML = '<div class="rd-e">Үр дүн гарсангүй.</div>'; return; }
      $('rdOut').innerHTML = tk.map(function (t) {
        return '<div class="rd-tk" data-t="' + t.k + '"><h3>' + (tk.length > 1 ? 'Хувилбар ' + (t.k + 1) : 'Бэлэн') + '<small>' + t.secs + ' сек' + (t.polished ? ' · өнгөлсөн' : '') + ' · ' + esc(t.file) + '</small></h3><audio controls preload="none"></audio>'
          + '<div class="rd-row"><button type="button" class="rd-b gd" data-a="fd">Finder-т харуулах</button>' + (v.seed ? '<small style="color:var(--mut);font-size:12px;margin-left:auto">давтагдах дугаар: ' + (v.seed + t.k * 1000) + '</small>' : '') + '</div>'
          + '<ul class="rd-sn">' + t.chunks.map(function (c) { return '<li data-i="' + c.i + '"><button type="button" class="rd-b sq" data-a="cp" title="Энэ өгүүлбэрийг сонсох">▶</button><span>' + esc(c.text) + '</span><em>' + (c.secs || '') + 'с</em><button type="button" class="rd-b sq" data-a="ce" title="Үгийг засаж дахин уншуулах">✎</button><button type="button" class="rd-b sq" data-a="cr" title="Зөвхөн энэ өгүүлбэрийг дахин уншуулах">↻</button></li>'; }).join('') + '</ul></div>';
      }).join('');
      tk.forEach(function (t, n) {
        blob('/audio?f=' + encodeURIComponent(t.file) + '&v=' + t.v).then(function (u) { var a = root.querySelector('.rd-tk[data-t="' + t.k + '"] audio'); if (!a) return; a.src = u; if (auto && n === 0) a.play().catch(function () {}); }, function () {});
      });
    }
    function redo(k, i, text) {
      if (!JOB || JOB.state === 'run') return;
      var li = root.querySelector('.rd-tk[data-t="' + k + '"] li[data-i="' + i + '"]'); if (li) li.className = 'bz';
      var b = { job: JOB.id, take: k, i: i }; if (text) b.text = text;
      api('/redo', b).then(function (v) { JOB = v; urls = {}; busy(true); $('rdPgI').style.width = '50%'; $('rdPgT').textContent = v.msg; watch(false); }, function (e) { msg('rdMsg', e.message, 'er'); if (li) li.className = ''; });
    }

    /* ---- үйлдлүүд ---- */
    root.addEventListener('input', function (e) {
      var el = e.target, k = el.getAttribute && el.getAttribute('data-k');
      if (el.id === 'rdTx') { count(); return; }
      if (!k) return;
      S[k] = el.type === 'checkbox' ? el.checked : typeof DEF[k] === 'number' ? (parseFloat(el.value) || 0) : el.value;
      var lab = root.querySelector('[data-v="' + k + '"]'); if (lab) lab.textContent = fmtV(k, S[k]); if (k === 'speed' || k === 'target') count(); keep();
    });
    $('rdTx').addEventListener('blur', keep);
    $('rdTx').addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && online && !$('rdGo').disabled) { e.preventDefault(); go(); } });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.id === 'rdPre' && el.value) { var bi = el.value.slice(0, 2) === 'b:', p = bi ? BUILTIN[el.value.slice(2)] : PRE[el.value.slice(2)]; if (!p) return;
        /* бэлэн багц = зөвхөн уншлагын хэв маяг (өнгө аяс, хувилбарын тоо, файлын нэр хэвээр); өөрийн хадгалсан багц = хадгалсан бүх тохиргоо */
        (bi ? ['speed', 'lively', 'pause', 'par_pause', 'steps', 'guidance', 'pitch', 'polish', 'polish_strength', 'target', 'split'] : Object.keys(p)).forEach(function (k) { if (k in DEF) S[k] = p[k] !== undefined && typeof p[k] === typeof DEF[k] ? p[k] : DEF[k]; });
        if (!REFS.some(function (x) { return x.id === S.ref; })) S.ref = REFS[0] ? REFS[0].id : ''; paintSet(); keep(); }
      if (el.id === 'rdCI' && el.files[0]) { $('rdCL').innerHTML = '<li>Шалгаж байна…</li>'; b64(el.files[0]).then(function (d) { return api('/check', { b64: d, name: el.files[0].name }); }).then(drawChk, function (er) { $('rdCL').innerHTML = '<li>' + esc(er.message) + '</li>'; }); el.value = ''; }
    });
    function drawChk(r) {
      var L = { good: 'сайн', warn: 'анхаар', bad: 'болохгүй' }, it = r.items || [], bad = it.filter(function (x) { return x.verdict === 'bad'; }).length;
      var G = {}, ord = []; it.forEach(function (x) { var key = x.verdict + '|' + (x.notes || []).join(' '); if (!G[key]) { G[key] = { v: x.verdict, n: (x.notes || []).join(' '), f: [], s: 0 }; ord.push(key); } G[key].f.push(x.file); G[key].s += x.secs || 0; });
      $('rdCL').innerHTML = (it.length > 1 ? '<li><b>' + it.length + ' файл</b>: ' + (it.length - bad) + ' хэрэглэж болно, ' + bad + ' болохгүй.' + (r.folder ? '<p>' + esc(r.folder) + '</p>' : '') + '</li>' : '')
        + (it.length ? ord.map(function (key) { var g = G[key]; return '<li><span class="rd-pl ' + g.v + '">' + L[g.v] + '</span> <b>' + (g.f.length > 1 ? g.f.length + ' файл' : esc(g.f[0])) + '</b> · ' + Math.round(g.s) + ' сек<p>' + esc(g.n) + '</p>' + (g.f.length > 1 ? '<p>' + esc(g.f.join(' · ')) + '</p>' : '') + '</li>'; }).join('') : '<li>Хавтас хоосон байна.</li>');
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || !root.contains(b)) return;
      var a = b.getAttribute('data-a'), li = b.closest('li'), tk = b.closest('.rd-tk'), k = tk ? +tk.getAttribute('data-t') : 0;
      if (b.hasAttribute('data-ins')) { var tx = $('rdTx'), s = tx.selectionStart, t = b.getAttribute('data-ins'), pre = tx.value.slice(0, s), sp = pre && !/\s$/.test(pre) ? ' ' : ''; tx.value = pre + sp + t + ' ' + tx.value.slice(tx.selectionEnd); tx.focus(); tx.selectionStart = tx.selectionEnd = s + sp.length + t.length + 1; count(); keep(); return; }
      if (b.parentNode.id === 'rdVar') { S.variants = +b.getAttribute('data-n'); paintSet(); keep(); return; }
      if (b.id === 'rdGo') return go();
      if (b.id === 'rdRetry') { $('rdTopT').textContent = 'Шалгаж байна…'; return ping(); }
      if (b.id === 'rdStop') { if (JOB) api('/cancel', { job: JOB.id }).catch(function () {}); return; }
      if (b.id === 'rdReset') { var r0 = S.ref; Object.keys(DEF).forEach(function (x) { S[x] = DEF[x]; }); S.ref = r0; $('rdPre').value = ''; paintSet(); keep(); return; }
      if (b.id === 'rdRefP') return play('/refaudio?id=' + encodeURIComponent(S.ref), b);
      if (b.id === 'rdPv') { var body = { text: $('rdTx').value }; Object.keys(DEF).forEach(function (x) { body[x] = S[x]; });
        return api('/preview', body).then(function (p) { $('rdPvO').innerHTML = p.chunks.length ? '<ul class="rd-sn">' + p.chunks.map(function (c, n) { return '<li><em>' + (n + 1) + '</em><span>' + esc(c.text) + '</span><em>' + (c.gap ? 'завсар ' + c.gap + 'с' : '') + '</em></li>'; }).join('') + '</ul><div class="rd-h">Ингэж уншина. Нийт ≈ ' + p.est + ' сек. Буруу байвал текстээ засна эсвэл «Дуудлагын толь»-д нэмнэ.</div>' : '<div class="rd-h">Текст хоосон.</div>'; }, function (er) { msg('rdMsg', er.message, 'er'); }); }
      if (b.id === 'rdPreS') { var nm = (window.prompt('Багцын нэр (жишээ: Reel-ийн хурдан уншлага)') || '').trim(); if (!nm) return; var cp = {}; Object.keys(DEF).forEach(function (x) { if (x !== 'name' && x !== 'seed') cp[x] = S[x]; }); PRE[nm] = cp; return api('/presets', { items: PRE }).then(loadPre).then(function () { $('rdPre').value = 'u:' + nm; }); }
      if (b.id === 'rdPreD') { var sel = $('rdPre').value; if (sel.slice(0, 2) !== 'u:') { msg('rdMsg', 'Өөрийн хадгалсан багцыг сонгоод устгана (бэлэн багц устахгүй).', ''); return; } delete PRE[sel.slice(2)]; return api('/presets', { items: PRE }).then(loadPre); }
      if (b.id === 'rdOpen') return api('/openout').catch(function () {});
      if (b.id === 'rdQuit') { if (!window.confirm('Уншигчийг унтраах уу? Дахин асаахдаа Unshigch.command-ыг хоёр товшино.')) return; return api('/quit', {}).catch(function () {}).then(function () { setTimeout(ping, 900); }); }
      if (b.id === 'rdDA') { var row = document.createElement('div'); row.className = 'rd-dc'; row.innerHTML = '<input type="text" placeholder="USB" maxlength="80"><input type="text" placeholder="ю эс би" maxlength="200"><button type="button" class="rd-b sq dn" data-a="dx">✕</button>'; $('rdDL').appendChild(row); row.querySelector('input').focus(); return; }
      if (a === 'dx') { b.parentNode.remove(); return; }
      if (b.id === 'rdDS') { var items = Array.prototype.map.call($('rdDL').querySelectorAll('.rd-dc'), function (r) { var i = r.querySelectorAll('input'); return i.length ? { from: i[0].value, to: i[1].value } : null; }).filter(function (x) { return x && x.from.trim(); });
        return api('/dict', { items: items }).then(function (d) { drawDict(d); msg('rdDM', 'Хадгаллаа. Дараагийн уншилтаас хэрэглэнэ.', 'ok'); }, function (er) { msg('rdDM', er.message, 'er'); }); }
      if (b.id === 'rdCF') { $('rdCL').innerHTML = '<li>Шалгаж байна…</li>'; return api('/check', {}).then(drawChk, function (er) { $('rdCL').innerHTML = '<li>' + esc(er.message) + '</li>'; }); }
      if (b.id === 'rdRS') { var f = $('rdRF').files[0]; if (!f) { msg('rdRM', 'Эхлээд бичлэгийн файлаа сонгоно уу.', ''); return; } msg('rdRM', 'Таньж байна… (30 орчим секунд)', ''); b.disabled = true;
        return b64(f).then(function (d) { return api('/transcribe', { b64: d, name: f.name }); }).then(function (r) { $('rdRT').value = r.text; msg('rdRM', 'Танилаа. Машин алддаг тул үг үсгийг нь сонсож байгаад засаарай.', 'ok'); }, function (er) { msg('rdRM', er.message, 'er'); }).then(function () { b.disabled = false; }); }
      if (b.id === 'rdRA') { var f2 = $('rdRF').files[0]; if (!f2) { msg('rdRM', 'Эхлээд бичлэгийн файлаа сонгоно уу.', ''); return; } b.disabled = true; msg('rdRM', 'Нэмж байна…', '');
        return b64(f2).then(function (d) { return api('/refs/add', { b64: d, name: f2.name, label: $('rdRN').value, text: $('rdRT').value }); }).then(function (r) { var c = r.check || {}; msg('rdRM', 'Нэмлээ (' + r.secs + ' сек). ' + (c.notes || []).join(' '), c.verdict === 'good' ? 'ok' : ''); S.ref = r.id; $('rdRF').value = ''; $('rdRN').value = ''; $('rdRT').value = ''; keep(); return loadRefs(); }, function (er) { msg('rdRM', er.message, 'er'); }).then(function () { b.disabled = false; }); }
      if (a === 'rp') return play('/refaudio?id=' + encodeURIComponent(li.getAttribute('data-id')), b);
      if (a === 'rd') { if (!window.confirm('Энэ өнгө аясыг жагсаалтаас хасах уу?')) return; return api('/refs/del', { id: li.getAttribute('data-id') }).then(loadRefs, function (er) { msg('rdRM', er.message, 'er'); }); }
      if (a === 're') { var x = REFS.filter(function (r) { return r.id === li.getAttribute('data-id'); })[0]; if (!x) return; var nl = window.prompt('Нэр', x.label); if (nl === null) return; var nt = window.prompt('Бичлэгт яг юу хэлсэн бэ (үг үсгээр)', x.text); if (nt === null) return; return api('/refs/edit', { id: x.id, label: nl, text: nt }).then(loadRefs); }
      if (a === 'hp') return play('/audio?f=' + encodeURIComponent(b.getAttribute('data-f')), b);
      if (a === 'hf') return api('/reveal?f=' + encodeURIComponent(b.getAttribute('data-f'))).catch(function () {});
      if (a === 'hl') { var h = (root._his || [])[+li.getAttribute('data-n')]; if (!h) return; $('rdTx').value = h.text || ''; Object.keys(DEF).forEach(function (x) { if (h.o && h.o[x] !== undefined && typeof h.o[x] === typeof DEF[x]) S[x] = h.o[x]; }); paintSet(); keep(); $('rdTx').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      if (a === 'fd') { var t0 = JOB.takes[k]; return api('/reveal?f=' + encodeURIComponent(t0.file)).catch(function () {}); }
      if (a === 'cp') return play('/chunk?job=' + JOB.id + '&take=' + k + '&i=' + li.getAttribute('data-i') + '&v=' + JOB.takes[k].v, b);
      if (a === 'cr') return redo(k, +li.getAttribute('data-i'));
      if (a === 'ce') { if (li.className === 'ed') return; var c = JOB.takes[k].chunks[+li.getAttribute('data-i')]; li.className = 'ed'; var inp = document.createElement('input'); inp.type = 'text'; inp.value = c.text; var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'rd-b gd'; ok.textContent = 'Ингэж дахин уншуул'; ok.setAttribute('data-a', 'cs'); li.appendChild(inp); li.appendChild(ok); inp.focus(); return; }
      if (a === 'cs') return redo(k, +li.getAttribute('data-i'), li.querySelector('input').value.trim());
    });
    try { $('rdTx').value = localStorage.getItem('ss_reader_txt') || ''; } catch (e) { /* private */ }
    paintSet(); loadPre();
    if (document.prerendering) document.addEventListener('prerenderingchange', function () { ping(true); }, { once: true }); else ping(true);
  };
})();
