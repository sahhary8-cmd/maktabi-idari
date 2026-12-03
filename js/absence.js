// ===== تحليل غياب الطالبات من تقرير نظام نور «الغياب على مستوى الطالب» =====
// يجري التحليل كله داخل متصفح المستخدمة، وتُحفظ البيانات في جهازها فقط (localStorage)
// ولا تُرفع إلى أي خادم إلا إذا ضغطت «حفظ كتقرير في قسم الغياب».

const LS_KEY = "maktabi-absence-v1";
const XLSX_URL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
const MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const NO_CLS = "غير محدد";
const TABS = [
  ["overview", "نظرة عامة"], ["weeks", "الأسابيع والأيام"], ["classes", "الصفوف والفصول"],
  ["students", "الطالبات"], ["limit", "من بلغت الحد"], ["regular", "الانتظام الكامل"],
];

// ---------------- الحالة ----------------
const A = {
  data: { students: {}, records: [], files: [] },
  tab: "overview", f: { month: "", cls: "", type: "" },
  limit: 3, basis: "u", q: "", sort: "u", loaded: false,
};
let H = null; // أدوات من التطبيق الرئيسي
let root = null;

function load() {
  if (A.loaded) return; A.loaded = true;
  try { const d = JSON.parse(localStorage.getItem(LS_KEY) || "null"); if (d && d.records) A.data = d; } catch { /* المتصفح يمنع التخزين */ }
}
function persist() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(A.data)); }
  catch { H.toast("تعذّر الحفظ في هذا المتصفح، لكن التحليل يعمل حتى تغلقي الصفحة.", "err"); }
}

// ---------------- أدوات ----------------
const latin = (s) => String(s ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const clean = (s) => latin(s).replace(/[‎‏‪-‮]/g, "").replace(/\s+/g, " ").trim();
const normAr = (s) => s.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
const DAYS_N = DAYS.map(normAr);
const pad = (n) => String(n).padStart(2, "0");
const hKey = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const hText = (k) => { const [y, m, d] = k.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

// تحويل التاريخ الهجري (أم القرى) إلى ميلادي عبر جدول يُبنى مرة واحدة
let H2G = null;
function hijriMap() {
  if (H2G) return H2G;
  H2G = new Map();
  try {
    const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" });
    const start = Date.UTC(2017, 0, 1), end = Date.UTC(2034, 0, 1);
    for (let t = start; t < end; t += 86400000) {
      const p = {}; for (const x of fmt.formatToParts(new Date(t + 43200000))) p[x.type] = x.value;
      H2G.set(hKey(+p.year, +p.month, +p.day), t);
    }
  } catch { /* المتصفح لا يدعم التقويم الهجري */ }
  return H2G;
}
function dayInfo(k, dayCell) {
  const t = hijriMap().get(k);
  if (t == null) { const wd = DAYS_N.indexOf(normAr(dayCell || "")); return { t: null, wd: wd >= 0 ? wd : null }; }
  return { t, wd: new Date(t).getUTCDay() };
}
const gText = (t) => { const d = new Date(t); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; };

// ---------------- قراءة تقرير نور ----------------
const DATE_RE = /^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(1[34]\d\d)$/;
const isNameLabel = (c) => /^اسم\s*(ال)?طالب(ة)?\s*:?$/.test(c);
const isClsLabel = (c) => /^(ال)?(صف|فصل)(\s*(\/|و)\s*(ال)?(صف|فصل))?\s*:?$/.test(c);
const isLabel = (c) => isNameLabel(c) || isClsLabel(c) || /^(من|الى|إلى) تاريخ$|^غيابات|^نوع الغياب$|^اليوم$|^التاريخ$|^نسبة/.test(c);
const looksName = (c) => /[؀-ۿ]/.test(c) && c.split(" ").length >= 2 && !isLabel(c) && !DAYS_N.includes(normAr(c)) && !/غياب|عذر|وزارة|المملكة|الإدارة|تقرير|مدرسة|ثانوية|متوسطة|ابتدائية/.test(c);

export function parseGrid(rows, cls0) {
  const out = { students: [], records: [] };
  let cur = null, cls = cls0 || "", wantName = false;
  for (const raw of rows) {
    const cells = (raw || []).map(clean).filter(Boolean);
    if (!cells.length) continue;
    const ci = cells.findIndex(isClsLabel);
    if (ci >= 0 && cells[ci + 1] && !isLabel(cells[ci + 1])) { cls = cells[ci + 1]; if (cur && !cls0) cur.cls = cls; }
    const ni = cells.findIndex(isNameLabel);
    if (ni >= 0) {
      const nm = cells.find((c, i) => i !== ni && looksName(c));
      if (nm) { cur = { name: nm, cls }; out.students.push(cur); wantName = false; } else wantName = true;
      continue;
    }
    if (wantName && looksName(cells[0])) { cur = { name: cells[0], cls }; out.students.push(cur); wantName = false; continue; }
    const dc = cells.find((c) => DATE_RE.test(c));
    const tc = cells.find((c) => /عذر|غياب|غائب/.test(c) && !/نوع|نسبة|غيابات/.test(c));
    if (!dc || !tc) continue;
    let who = cur;
    if (!who) { // تقرير مسطّح: الاسم في نفس السطر
      const nm = cells.find((c) => c !== tc && looksName(c) && c.split(" ").length >= 3);
      if (!nm) continue;
      who = { name: nm, cls }; out.students.push(who);
    }
    const [, d, m, y] = dc.match(DATE_RE);
    out.records.push({ who, h: hKey(+y, +m, +d), type: /بدون|غير/.test(tc) ? "u" : "e", day: cells.find((c) => DAYS_N.includes(normAr(c))) || "" });
  }
  return out;
}
function textToRows(text) {
  return String(text || "").split(/\r?\n/).map((l) => l.split(/\t|\||\s{2,}/));
}
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = XLSX_URL;
    s.onload = () => res(window.XLSX); s.onerror = () => rej(new Error("تعذّر تحميل قارئ ملفات Excel. تحقّقي من الإنترنت."));
    document.head.appendChild(s);
  });
}
async function fileToRows(file) {
  const X = await loadXLSX();
  const wb = X.read(await file.arrayBuffer(), { type: "array", cellDates: false });
  return wb.SheetNames.flatMap((n) => X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: "" }));
}
function merge(parsed, label, cls) {
  const fid = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const S = A.data.students; const seen = new Set(A.data.records.map((r) => r.k + "|" + r.h));
  const keyOf = (w) => { const c = w.cls || cls || NO_CLS; const k = w.name + "|" + c; if (!S[k]) S[k] = { name: w.name, cls: c, file: fid }; return k; };
  parsed.students.forEach(keyOf);
  let added = 0;
  for (const r of parsed.records) {
    const k = keyOf(r.who); if (seen.has(k + "|" + r.h)) continue;
    seen.add(k + "|" + r.h); A.data.records.push({ k, h: r.h, type: r.type, day: r.day }); added++;
  }
  A.data.files.push({ id: fid, name: label, cls: cls || "", students: new Set(parsed.students.map((s) => s.name)).size, records: added, at: Date.now() });
  persist();
  return added;
}

// ---------------- الحسابات ----------------
function filtered() {
  const { month, cls, type } = A.f; const S = A.data.students;
  return A.data.records.filter((r) => (!month || r.h.slice(0, 7) === month) && (!cls || S[r.k]?.cls === cls) && (!type || r.type === type));
}
function studentKeys() { const { cls } = A.f; return Object.keys(A.data.students).filter((k) => !cls || A.data.students[k].cls === cls); }
function compute() {
  const recs = filtered(); const S = A.data.students; const keys = studentKeys();
  const per = {}; keys.forEach((k) => (per[k] = { k, ...S[k], u: 0, e: 0, list: [] }));
  const weeks = {}, wdays = Array.from({ length: 7 }, () => ({ u: 0, e: 0 })), dates = {}, classes = {};
  keys.forEach((k) => { const c = S[k].cls; (classes[c] ||= { cls: c, n: 0, absent: 0, u: 0, e: 0 }).n++; });
  for (const r of recs) {
    const p = per[r.k]; if (!p) continue;
    const info = dayInfo(r.h, r.day);
    p[r.type]++; p.list.push({ ...r, ...info });
    classes[p.cls][r.type]++;
    if (info.wd != null) wdays[info.wd][r.type]++;
    (dates[r.h] ||= { h: r.h, t: info.t, wd: info.wd, u: 0, e: 0 })[r.type]++;
    if (info.t != null) {
      const sun = info.t - info.wd * 86400000;
      (weeks[sun] ||= { sun, u: 0, e: 0, first: r.h, last: r.h })[r.type]++;
      const w = weeks[sun]; if (r.h < w.first) w.first = r.h; if (r.h > w.last) w.last = r.h;
    }
  }
  const students = Object.values(per).map((p) => {
    p.total = p.u + p.e; p.list.sort((a, b) => (a.h < b.h ? -1 : 1));
    if (p.total) classes[p.cls].absent++;
    // أطول غياب متصل (الخميس ثم الأحد يُعدّان متتاليين)
    let best = p.total ? 1 : 0, run = 1;
    for (let i = 1; i < p.list.length; i++) {
      const a = p.list[i - 1], b = p.list[i];
      const gap = a.t != null && b.t != null ? Math.round((b.t - a.t) / 86400000) : 99;
      run = gap === 1 || (gap === 3 && a.wd === 4 && b.wd === 0) ? run + 1 : 1; best = Math.max(best, run);
    }
    p.streak = best;
    const wc = Array(7).fill(0); p.list.forEach((x) => { if (x.wd != null) wc[x.wd]++; });
    const top = wc.indexOf(Math.max(...wc));
    p.repeat = wc[top] >= 2 && wc[top] / p.total >= 0.4 ? `${DAYS[top]} (${wc[top]} من ${p.total})` : "";
    return p;
  });
  const wk = Object.values(weeks).sort((a, b) => a.sun - b.sun).map((w, i) => ({ ...w, n: i + 1, total: w.u + w.e }));
  const dl = Object.values(dates).map((d) => ({ ...d, total: d.u + d.e }));
  const cl = Object.values(classes).map((c) => ({ ...c, total: c.u + c.e, avg: c.n ? Math.round(((c.u + c.e) / c.n) * 10) / 10 : 0 })).sort((a, b) => a.cls.localeCompare(b.cls, "ar"));
  const u = recs.filter((r) => r.type === "u").length, e = recs.length - u;
  return { recs, students, weeks: wk, wdays, dates: dl, classes: cl, u, e, total: recs.length, n: keys.length,
    absentN: students.filter((s) => s.total).length, schoolDays: dl.length };
}
function overLimit(c) {
  const key = A.basis === "u" ? "u" : "total";
  return c.students.filter((s) => s[key] >= A.limit).sort((a, b) => b[key] - a[key] || b.total - a.total);
}
function notes(c) {
  const out = [];
  const tw = [...c.weeks].sort((a, b) => b.total - a.total)[0];
  if (tw) out.push(`أعلى أسبوع غياباً: الأسبوع ${tw.n} (${hText(tw.first)} – ${hText(tw.last)}) بـ ${tw.total} يوم غياب.`);
  const td = [...c.dates].sort((a, b) => b.total - a.total)[0];
  if (td) out.push(`أعلى يوم غياباً: ${td.wd != null ? DAYS[td.wd] + " " : ""}${hText(td.h)}، وغابت فيه ${td.total} طالبة.`);
  const wd = c.wdays.map((x, i) => ({ i, t: x.u + x.e })).filter((x) => x.t).sort((a, b) => b.t - a.t)[0];
  if (wd) out.push(`أكثر أيام الأسبوع غياباً: ${DAYS[wd.i]} بمجموع ${wd.t} يوم غياب.`);
  const cl = c.classes.filter((x) => x.n).sort((a, b) => b.avg - a.avg)[0];
  if (cl && c.classes.length > 1) out.push(`أعلى فصل في معدل الغياب: ${cl.cls} بمعدل ${cl.avg} يوم لكل طالبة.`);
  const st = [...c.students].sort((a, b) => b.streak - a.streak)[0];
  if (st && st.streak >= 2) out.push(`أطول غياب متصل: ${st.streak} أيام (${st.name} — ${st.cls}).`);
  const lim = overLimit(c).length;
  if (lim) out.push(`${lim} طالبة بلغت ${A.limit} أيام فأكثر ${A.basis === "u" ? "بدون عذر" : "(بعذر وبدون عذر)"} وتحتاج متابعة.`);
  const reg = c.n - c.absentN;
  if (c.n && reg) out.push(`${reg} طالبة منتظمة انتظاماً كاملاً (لا غياب) في الفترة المختارة.`);
  return out;
}

// ---------------- العرض ----------------
export function renderAbsence(container, helpers) {
  H = helpers; root = container; load(); H.setTitle("تحليل الغياب"); draw();
}
function draw() {
  if (!root || !root.isConnected) return;
  const esc = H.esc; const has = A.data.records.length || Object.keys(A.data.students).length;
  root.innerHTML = `
    <div class="row-between" style="margin-bottom:12px;gap:10px;flex-wrap:wrap">
      <h2 style="margin:0;color:var(--navy)">📈 تحليل غياب الطالبات من نظام نور</h2>
      <button class="btn btn-ghost btn-sm" data-action="go" data-view="sec:absence">↩️ العودة لقسم الغياب</button>
    </div>
    ${has ? dashboard() : intro()}
    ${importCard(has)}`;
  function intro() {
    return `<div class="card"><h3>كيف أستخدم التحليل؟</h3>
      <ol class="ab-steps">
        <li>افتحي نظام نور، ثم تقرير <b>«الغياب على مستوى الطالب»</b>.</li>
        <li>اختاري الفصل الدراسي والتاريخ (من – إلى) ثم اضغطي <b>«عرض»</b>.</li>
        <li>اضغطي أيقونة الحفظ 💾 في شريط التقرير واختاري <b>Excel</b>.</li>
        <li>ارفعي الملف هنا، واكتبي الصف والفصل إن كان الملف لفصل واحد. يمكنك رفع ملف لكل فصل.</li>
      </ol>
      <div class="alert info" style="margin:0">🔒 بيانات الطالبات تبقى في جهازك فقط، ولا تُرفع إلى أي خادم.</div></div>`;
  }
  function importCard(hasData) {
    const files = A.data.files;
    return `<details class="card ab-import" ${hasData ? "" : "open"}><summary><b>⬆️ ${hasData ? "إضافة تقرير آخر من نور" : "رفع تقرير نور"}</b></summary>
      <div class="grid-2" style="margin-top:12px">
        <div class="field"><label>ملف التقرير (Excel)</label><input class="input" type="file" id="ab-file" accept=".xls,.xlsx,.csv,.html,.htm" multiple></div>
        <div class="field"><label>الصف والفصل (اختياري)</label><input class="input" id="ab-cls" maxlength="60" placeholder="مثال: الأول المتوسط - 1"></div>
      </div>
      <details style="margin:4px 0 12px"><summary class="hint">أو انسخي جدول التقرير من نور والصقيه هنا</summary>
        <textarea class="input" id="ab-paste" style="min-height:120px;margin-top:8px" placeholder="الصقي هنا…"></textarea></details>
      <button class="btn" data-ab="import">📥 قراءة التقرير وتحليله</button>
      ${files.length ? `<div class="ab-files">${files.map((f) => `<div class="ab-file"><span>📄 ${esc(f.name)}</span><span class="tag">${esc(f.cls || "الفصل من الملف")}</span><span class="hint">${f.students} طالبة · ${f.records} غياب</span>
        <button class="btn btn-sm btn-ghost" data-ab="file-cls" data-id="${f.id}">✏️ الفصل</button><button class="btn btn-sm btn-ghost" data-ab="file-del" data-id="${f.id}">✕</button></div>`).join("")}</div>` : ""}
    </details>`;
  }
}
function dashboard() {
  const esc = H.esc; const c = compute(); const S = A.data.students;
  const months = [...new Set(A.data.records.map((r) => r.h.slice(0, 7)))].sort();
  const classes = [...new Set(Object.values(S).map((s) => s.cls))].sort((a, b) => a.localeCompare(b, "ar"));
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`;
  return `
    <div class="toolbar">
      <select class="input" data-abf="month">${opt("", "كل الأشهر", A.f.month)}${months.map((m) => opt(m, `${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}`, A.f.month)).join("")}</select>
      <select class="input" data-abf="cls">${opt("", "كل الصفوف والفصول", A.f.cls)}${classes.map((x) => opt(x, x, A.f.cls)).join("")}</select>
      <select class="input" data-abf="type">${opt("", "بعذر وبدون عذر", A.f.type)}${opt("u", "بدون عذر فقط", A.f.type)}${opt("e", "بعذر فقط", A.f.type)}</select>
    </div>
    <div class="toolbar">
      <button class="btn" data-ab="print">🖨️ طباعة / PDF</button>
      <button class="btn btn-outline" data-ab="excel">📊 تصدير Excel</button>
      <button class="btn btn-navy" data-ab="save-report">💾 حفظ كتقرير في قسم الغياب</button>
      <button class="btn btn-ghost" data-ab="clear">🗑️ حذف البيانات</button>
    </div>
    <div class="stats ab-stats">
      ${stat(c.n, "طالبة")}${stat(c.absentN, "غابت يوماً على الأقل")}${stat(c.u, "يوم غياب بدون عذر", "ab-u")}${stat(c.e, "يوم غياب بعذر", "ab-e")}
      ${stat(c.n ? Math.round((c.total / c.n) * 10) / 10 : 0, "متوسط الغياب لكل طالبة")}${stat(overLimit(c).length, `بلغت ${A.limit} أيام فأكثر`, "ab-u")}
    </div>
    <div class="ab-tabs">${TABS.map(([id, l]) => `<button class="ab-tab ${A.tab === id ? "on" : ""}" data-ab="tab" data-id="${id}">${l}</button>`).join("")}</div>
    <div class="card ab-body">${tabHtml(c)}</div>`;
}
const stat = (n, l, cls = "") => `<div class="stat ${cls}"><div class="stat-num">${n}</div><div class="stat-label">${l}</div></div>`;
const legend = () => `<div class="ab-legend"><span><i class="ab-sw u"></i>بدون عذر</span><span><i class="ab-sw e"></i>بعذر</span></div>`;
function bars(items) { // items: [{label, sub, u, e}]
  const max = Math.max(1, ...items.map((x) => x.u + x.e));
  return `<div class="ab-chart">${items.map((x) => `<div class="ab-col" title="${H.esc(x.sub || "")}">
    <span class="ab-val">${x.u + x.e}</span>
    <div class="ab-bar"><i class="u" style="height:${(x.u / max) * 100}%"></i><i class="e" style="height:${(x.e / max) * 100}%"></i></div>
    <span class="ab-lbl">${H.esc(x.label)}</span></div>`).join("")}</div>${legend()}`;
}
function hbar(u, e, max) {
  return `<div class="ab-hbar"><i class="u" style="width:${(u / max) * 100}%"></i><i class="e" style="width:${(e / max) * 100}%"></i></div>`;
}
function tabHtml(c) {
  const esc = H.esc;
  if (!c.recs.length && A.tab !== "regular" && A.tab !== "students") return `<div class="empty"><div class="ico">📭</div>لا يوجد غياب في الاختيار الحالي.</div>`;
  if (A.tab === "overview") {
    return `<h3>أبرز الملاحظات</h3><ul class="ab-notes">${notes(c).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
      <h3 style="margin-top:20px">الغياب بالأسابيع</h3>
      ${bars(c.weeks.map((w) => ({ label: "أ" + w.n, sub: `${hText(w.first)} – ${hText(w.last)}`, u: w.u, e: w.e })))}`;
  }
  if (A.tab === "weeks") {
    const wmax = Math.max(1, ...c.wdays.map((x) => x.u + x.e));
    const top = [...c.dates].sort((a, b) => b.total - a.total).slice(0, 10);
    return `<h3>الغياب بالأسابيع</h3>
      ${bars(c.weeks.map((w) => ({ label: "أ" + w.n, sub: `${hText(w.first)} – ${hText(w.last)}`, u: w.u, e: w.e })))}
      <h3 style="margin-top:20px">الغياب حسب أيام الأسبوع</h3>
      <div class="table-wrap"><table class="table"><thead><tr><th>اليوم</th><th>بدون عذر</th><th>بعذر</th><th>المجموع</th><th></th></tr></thead><tbody>
      ${[0, 1, 2, 3, 4].map((i) => { const x = c.wdays[i]; return `<tr><td><b>${DAYS[i]}</b></td><td>${x.u}</td><td>${x.e}</td><td><b>${x.u + x.e}</b></td><td style="min-width:140px">${hbar(x.u, x.e, wmax)}</td></tr>`; }).join("")}
      </tbody></table></div>
      <p class="hint">ارتفاع الغياب يومي الأحد والخميس قد يعني غياباً مرتبطاً بنهاية الأسبوع.</p>
      <h3 style="margin-top:20px">أعلى 10 أيام غياباً</h3>
      <div class="table-wrap"><table class="table"><thead><tr><th>اليوم</th><th>التاريخ الهجري</th><th>الميلادي</th><th>بدون عذر</th><th>بعذر</th><th>المجموع</th></tr></thead><tbody>
      ${top.map((d) => `<tr><td>${d.wd != null ? DAYS[d.wd] : "—"}</td><td>${esc(hText(d.h))}</td><td>${d.t != null ? gText(d.t) : "—"}</td><td>${d.u}</td><td>${d.e}</td><td><b>${d.total}</b></td></tr>`).join("")}
      </tbody></table></div>`;
  }
  if (A.tab === "classes") {
    const max = Math.max(1, ...c.classes.map((x) => x.avg));
    return `<h3>مقارنة الصفوف والفصول</h3><div class="table-wrap"><table class="table"><thead><tr><th>الصف / الفصل</th><th>الطالبات</th><th>غبن</th><th>بدون عذر</th><th>بعذر</th><th>المجموع</th><th>المعدل لكل طالبة</th></tr></thead><tbody>
      ${c.classes.map((x) => `<tr><td><b>${esc(x.cls)}</b></td><td>${x.n}</td><td>${x.absent}</td><td>${x.u}</td><td>${x.e}</td><td><b>${x.total}</b></td>
        <td style="min-width:150px"><b>${x.avg}</b>${hbar(x.total ? (x.u / x.total) * x.avg : 0, x.total ? (x.e / x.total) * x.avg : 0, max)}</td></tr>`).join("")}
      </tbody></table></div>${legend()}<p class="hint">المعدل = أيام الغياب ÷ عدد طالبات الفصل.</p>`;
  }
  if (A.tab === "students") {
    const q = A.q.trim(); const key = A.sort;
    const list = c.students.filter((s) => s.total && (!q || s.name.includes(q))).sort((a, b) => (key === "name" ? a.name.localeCompare(b.name, "ar") : b[key] - a[key] || b.total - a.total));
    const th = (k, l) => `<th><button class="ab-sort ${key === k ? "on" : ""}" data-ab="sort" data-id="${k}">${l}${key === k ? " ▼" : ""}</button></th>`;
    return `<div class="toolbar"><input class="input grow" data-abf="q" placeholder="🔎 ابحثي باسم الطالبة" value="${esc(A.q)}"><span class="hint">العدد: ${list.length}</span></div>
      <div class="table-wrap"><table class="table"><thead><tr>${th("name", "اسم الطالبة")}<th>الصف / الفصل</th>${th("u", "بدون عذر")}${th("e", "بعذر")}${th("total", "المجموع")}${th("streak", "أطول غياب متصل")}<th>يتكرر في</th><th>السجل</th></tr></thead><tbody>
      ${list.map((s) => `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.cls)}</td><td class="ab-u-t">${s.u}</td><td>${s.e}</td><td><b>${s.total}</b></td><td>${s.streak}</td><td>${esc(s.repeat || "—")}</td>
        <td><button class="btn btn-sm btn-outline" data-ab="student" data-id="${esc(s.k)}">عرض</button></td></tr>`).join("") || `<tr><td colspan="8" class="hint">لا نتائج.</td></tr>`}
      </tbody></table></div>`;
  }
  if (A.tab === "limit") {
    const list = overLimit(c);
    return `<div class="toolbar"><b>الحد:</b>
        ${[3, 5, 10].map((n) => `<button class="btn btn-sm ${A.limit === n ? "" : "btn-outline"}" data-ab="limit" data-id="${n}">${n} أيام فأكثر</button>`).join("")}
        <input class="input" type="number" min="1" max="99" style="width:90px" data-abf="limit" value="${A.limit}" aria-label="حد مخصص">
        <select class="input" data-abf="basis">${[["u", "الغياب بدون عذر"], ["t", "المجموع (بعذر وبدون عذر)"]].map(([v, l]) => `<option value="${v}" ${A.basis === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <h3>الطالبات اللاتي بلغن الحد (${list.length})</h3>
      <div class="table-wrap"><table class="table"><thead><tr><th>م</th><th>اسم الطالبة</th><th>الصف / الفصل</th><th>بدون عذر</th><th>بعذر</th><th>المجموع</th><th>أيام الغياب</th></tr></thead><tbody>
      ${list.map((s, i) => `<tr><td>${i + 1}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.cls)}</td><td class="ab-u-t">${s.u}</td><td>${s.e}</td><td><b>${s.total}</b></td>
        <td class="ab-days">${s.list.map((x) => `<span class="${x.type}">${esc(hText(x.h))}</span>`).join("، ")}</td></tr>`).join("") || `<tr><td colspan="7" class="hint">لا توجد طالبة بلغت هذا الحد 👏</td></tr>`}
      </tbody></table></div>`;
  }
  if (A.tab === "regular") {
    const list = c.students.filter((s) => !s.total).sort((a, b) => a.cls.localeCompare(b.cls, "ar") || a.name.localeCompare(b.name, "ar"));
    return `<h3>طالبات الانتظام الكامل (${list.length})</h3>
      <p class="hint">طالبات وردت أسماؤهن في تقرير نور بلا أي غياب في الفترة المختارة — مناسبة لشهادات الشكر.</p>
      <div class="table-wrap"><table class="table"><thead><tr><th>م</th><th>اسم الطالبة</th><th>الصف / الفصل</th></tr></thead><tbody>
      ${list.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.name)}</td><td>${esc(s.cls)}</td></tr>`).join("") || `<tr><td colspan="3" class="hint">لا توجد طالبات بلا غياب في هذا الاختيار.</td></tr>`}
      </tbody></table></div>`;
  }
  return "";
}

// ---------------- السجل الفردي ----------------
function studentModal(k) {
  const esc = H.esc; const c = compute(); const s = c.students.find((x) => x.k === k); if (!s) return;
  H.openModal(`<h3>🧾 سجل غياب: ${esc(s.name)}</h3>
    <p class="hint" style="margin-top:-8px">${esc(s.cls)} — بدون عذر: <b>${s.u}</b> · بعذر: <b>${s.e}</b> · المجموع: <b>${s.total}</b> · أطول غياب متصل: <b>${s.streak}</b>${s.repeat ? ` · يتكرر يوم ${esc(s.repeat)}` : ""}</p>
    <div class="table-wrap"><table class="table"><thead><tr><th>م</th><th>اليوم</th><th>التاريخ الهجري</th><th>الميلادي</th><th>نوع الغياب</th></tr></thead><tbody>
    ${s.list.map((x, i) => `<tr><td>${i + 1}</td><td>${x.wd != null ? DAYS[x.wd] : esc(x.day || "—")}</td><td>${esc(hText(x.h))}</td><td>${x.t != null ? gText(x.t) : "—"}</td><td class="${x.type === "u" ? "ab-u-t" : ""}">${x.type === "u" ? "غياب بدون عذر" : "غياب بعذر"}</td></tr>`).join("")}
    </tbody></table></div>
    <div class="modal-actions"><button class="btn" data-ab="print-student" data-id="${esc(k)}">🖨️ طباعة السجل</button><button class="btn btn-ghost" data-close>إغلاق</button></div>`, true);
}

// ---------------- الطباعة والتصدير والحفظ ----------------
function filterLabel() {
  const parts = [];
  if (A.f.month) parts.push(`شهر ${MONTHS[+A.f.month.slice(5) - 1]} ${A.f.month.slice(0, 4)}هـ`);
  if (A.f.cls) parts.push(A.f.cls);
  if (A.f.type) parts.push(A.f.type === "u" ? "بدون عذر" : "بعذر");
  return parts.join(" — ") || "كل الأشهر والفصول";
}
function range(c) {
  const hs = c.recs.map((r) => r.h).sort();
  return hs.length ? `الفترة: ${hText(hs[0])} – ${hText(hs[hs.length - 1])}` : "";
}
const tbl = (head, rows) => `<table class="print-table"><thead><tr>${head.map((h) => `<th>${H.esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${H.esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const ph = (t) => `<div class="print-line ph-h">${H.esc(t)}</div>`;
function doPrint(title, body, signs) {
  const c = compute();
  $pa().innerHTML = `<div class="print-doc">${H.officialHead(title, filterLabel(), [range(c), "تاريخ الطباعة: " + H.esc(H.fmtHijri(Date.now()))])}
    <div class="print-body">${body}</div>
    <div class="print-sign">${(signs || ["وكيلة شؤون الطالبات", "مديرة المدرسة"]).map((l) => `<div class="ps"><b>${H.esc(l)}</b><span>الاسم: ............................</span><span>التوقيع: ..................</span></div>`).join("")}</div><div class="ph-foot"></div></div>`;
  H.toast("لحفظه PDF: اختاري «حفظ كـ PDF» من نافذة الطباعة.");
  const img = $pa().querySelector(".ph-logo"); let done = false;
  const go = () => { if (!done) { done = true; setTimeout(() => window.print(), 200); } };
  if (img && !img.complete) { img.onload = img.onerror = go; setTimeout(go, 2500); } else go();
}
const $pa = () => document.getElementById("print-area");
function printTab() {
  const c = compute(); const tabName = TABS.find((t) => t[0] === A.tab)[1];
  let body = "";
  body += tbl(["البيان", "العدد"], [["عدد الطالبات", c.n], ["غابت يوماً على الأقل", c.absentN], ["أيام الغياب بدون عذر", c.u], ["أيام الغياب بعذر", c.e], ["مجموع أيام الغياب", c.total], ["متوسط الغياب لكل طالبة", c.n ? Math.round((c.total / c.n) * 10) / 10 : 0]]);
  if (A.tab === "overview") body += ph("أبرز الملاحظات:") + notes(c).map((n) => `<div class="print-line">• ${H.esc(n)}</div>`).join("") + ph("الغياب بالأسابيع:") + tbl(["الأسبوع", "من", "إلى", "بدون عذر", "بعذر", "المجموع"], c.weeks.map((w) => [w.n, hText(w.first), hText(w.last), w.u, w.e, w.total]));
  if (A.tab === "weeks") body += ph("الغياب بالأسابيع:") + tbl(["الأسبوع", "من", "إلى", "بدون عذر", "بعذر", "المجموع"], c.weeks.map((w) => [w.n, hText(w.first), hText(w.last), w.u, w.e, w.total])) + ph("الغياب حسب أيام الأسبوع:") + tbl(["اليوم", "بدون عذر", "بعذر", "المجموع"], [0, 1, 2, 3, 4].map((i) => [DAYS[i], c.wdays[i].u, c.wdays[i].e, c.wdays[i].u + c.wdays[i].e]));
  if (A.tab === "classes") body += ph("مقارنة الصفوف والفصول:") + tbl(["الصف / الفصل", "الطالبات", "غبن", "بدون عذر", "بعذر", "المجموع", "المعدل لكل طالبة"], c.classes.map((x) => [x.cls, x.n, x.absent, x.u, x.e, x.total, x.avg]));
  if (A.tab === "students") body += ph("غياب الطالبات:") + tbl(["م", "اسم الطالبة", "الصف / الفصل", "بدون عذر", "بعذر", "المجموع", "أطول غياب متصل"], c.students.filter((s) => s.total).sort((a, b) => b.u - a.u || b.total - a.total).map((s, i) => [i + 1, s.name, s.cls, s.u, s.e, s.total, s.streak]));
  if (A.tab === "limit") body += ph(`الطالبات اللاتي بلغن ${A.limit} أيام فأكثر ${A.basis === "u" ? "بدون عذر" : "(المجموع)"}:`) + tbl(["م", "اسم الطالبة", "الصف / الفصل", "بدون عذر", "بعذر", "المجموع", "الإجراء المتخذ"], overLimit(c).map((s, i) => [i + 1, s.name, s.cls, s.u, s.e, s.total, ""]));
  if (A.tab === "regular") body += ph("طالبات الانتظام الكامل:") + tbl(["م", "اسم الطالبة", "الصف / الفصل"], c.students.filter((s) => !s.total).map((s, i) => [i + 1, s.name, s.cls]));
  doPrint("تحليل غياب الطالبات — " + tabName, body);
}
function printStudent(k) {
  const c = compute(); const s = c.students.find((x) => x.k === k); if (!s) return;
  H.closeModal();
  const body = tbl(["اسم الطالبة", "الصف / الفصل", "بدون عذر", "بعذر", "المجموع", "أطول غياب متصل"], [[s.name, s.cls, s.u, s.e, s.total, s.streak]])
    + ph("أيام الغياب:") + tbl(["م", "اليوم", "التاريخ الهجري", "الميلادي", "نوع الغياب"], s.list.map((x, i) => [i + 1, x.wd != null ? DAYS[x.wd] : x.day || "—", hText(x.h), x.t != null ? gText(x.t) : "—", x.type === "u" ? "غياب بدون عذر" : "غياب بعذر"]))
    + ph("الإجراء المتخذ:") + `<div class="print-line">..............................................................................................</div>`;
  doPrint("سجل غياب طالبة", body, ["وكيلة شؤون الطالبات", "الموجهة الطلابية", "مديرة المدرسة"]);
}
async function exportExcel() {
  const X = await loadXLSX(); const c = compute();
  const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
  const add = (name, rows) => { const ws = X.utils.aoa_to_sheet(rows); ws["!cols"] = rows[0].map((_, i) => ({ wch: Math.min(40, Math.max(10, ...rows.map((r) => String(r[i] ?? "").length + 2))) })); X.utils.book_append_sheet(wb, ws, name); };
  add("الطالبات", [["اسم الطالبة", "الصف / الفصل", "بدون عذر", "بعذر", "المجموع", "أطول غياب متصل", "يتكرر في"], ...c.students.sort((a, b) => b.u - a.u || b.total - a.total).map((s) => [s.name, s.cls, s.u, s.e, s.total, s.streak, s.repeat])]);
  add("الصفوف والفصول", [["الصف / الفصل", "الطالبات", "غبن", "بدون عذر", "بعذر", "المجموع", "المعدل لكل طالبة"], ...c.classes.map((x) => [x.cls, x.n, x.absent, x.u, x.e, x.total, x.avg])]);
  add("الأسابيع", [["الأسبوع", "من", "إلى", "بدون عذر", "بعذر", "المجموع"], ...c.weeks.map((w) => [w.n, hText(w.first), hText(w.last), w.u, w.e, w.total])]);
  add("سجل الغياب", [["اسم الطالبة", "الصف / الفصل", "اليوم", "التاريخ الهجري", "الميلادي", "نوع الغياب"], ...c.students.flatMap((s) => s.list.map((x) => [s.name, s.cls, x.wd != null ? DAYS[x.wd] : x.day, hText(x.h), x.t != null ? gText(x.t) : "", x.type === "u" ? "بدون عذر" : "بعذر"]))]);
  X.writeFile(wb, "تحليل غياب الطالبات.xlsx");
}
function reportText() {
  const c = compute(); const lim = overLimit(c); const reg = c.students.filter((s) => !s.total);
  const rows = (arr, max, f) => arr.slice(0, max).map(f).join("\n") + (arr.length > max ? `\n| … | والبقية (${arr.length - max}) في ملف Excel |  |  |  |` : "");
  const t = [
    `${range(c)}        ${filterLabel()}`, "",
    "أولاً: الإحصائية", "| البيان | العدد |",
    `| عدد الطالبات الكلي | ${c.n} |`, `| عدد الطالبات اللاتي غبن | ${c.absentN} |`,
    `| أيام الغياب بدون عذر | ${c.u} |`, `| أيام الغياب بعذر | ${c.e} |`,
    `| متوسط الغياب لكل طالبة | ${c.n ? Math.round((c.total / c.n) * 10) / 10 : 0} |`, "",
    "ثانياً: الغياب حسب الصف", "| الصف / الفصل | عدد الطالبات | الغائبات | بدون عذر | بعذر | المعدل لكل طالبة |",
    ...c.classes.map((x) => `| ${x.cls} | ${x.n} | ${x.absent} | ${x.u} | ${x.e} | ${x.avg} |`), "",
    `ثالثاً: الطالبات اللاتي بلغن ${A.limit} أيام فأكثر ${A.basis === "u" ? "بدون عذر" : "(المجموع)"}`, "| م | اسم الطالبة | الفصل | بدون عذر | بعذر |",
    lim.length ? rows(lim, 60, (s, i) => `| ${i + 1} | ${s.name} | ${s.cls} | ${s.u} | ${s.e} |`) : "| - | لا يوجد |  |  |  |", "",
    "رابعاً: الانتظام الكامل (طالبات لم يغبن)", "| م | اسم الطالبة | الفصل |",
    reg.length ? rows(reg, 60, (s, i) => `| ${i + 1} | ${s.name} | ${s.cls} |`) : "| - | لا يوجد |  |", "",
    "خامساً: أبرز الملاحظات", ...notes(c).map((n) => "- " + n), "",
    "سادساً: الإجراءات المتخذة", "| الإجراء | العدد | ملاحظات |", "| التواصل مع أولياء الأمور |  |  |", "| التعهدات |  |  |", "| الإحالة للموجهة الطلابية |  |  |", "",
    "سابعاً: التوصيات", "- ",
  ].join("\n");
  return t.length > 19500 ? t.slice(0, 19500) : t;
}

// ---------------- الأحداث ----------------
async function doImport() {
  const files = [...(document.getElementById("ab-file")?.files || [])];
  const paste = document.getElementById("ab-paste")?.value || "";
  const cls = clean(document.getElementById("ab-cls")?.value || "");
  if (!files.length && !paste.trim()) { H.toast("اختاري ملف التقرير أو الصقي الجدول أولاً.", "err"); return; }
  let total = 0, studs = 0, bad = [];
  for (const f of files) {
    try { const p = parseGrid(await fileToRows(f), cls); if (!p.records.length && !p.students.length) bad.push(f.name); else { total += merge(p, f.name, cls); studs += p.students.length; } }
    catch (e) { console.error(e); bad.push(f.name); }
  }
  if (paste.trim()) { const p = parseGrid(textToRows(paste), cls); if (p.records.length || p.students.length) { total += merge(p, "جدول ملصوق", cls); studs += p.students.length; } else bad.push("الجدول الملصوق"); }
  if (bad.length) H.toast(`لم أجد بيانات غياب في: ${bad.join("، ")}. تأكّدي أنه تقرير «الغياب على مستوى الطالب».`, "err");
  if (studs || total) { H.toast(`تمت القراءة ✅ ${total} يوم غياب جديد`, "ok"); A.tab = "overview"; }
  draw();
}
const ACT = {
  import: doImport,
  tab: (d) => { A.tab = d.id; draw(); },
  sort: (d) => { A.sort = d.id; draw(); },
  limit: (d) => { A.limit = +d.id; draw(); },
  student: (d) => studentModal(d.id),
  "print-student": (d) => printStudent(d.id),
  print: printTab,
  excel: exportExcel,
  "save-report": () => {
    const today = new Date().toISOString().slice(0, 10);
    H.newReport({ section: "absence", title: "تقرير تحليل غياب الطالبات", rtype: "monthly", date: today, year: H.year, content: reportText(), school: "" });
    H.toast("راجعي التقرير ثم اضغطي «حفظ». أسماء الطالبات ستُحفظ في حسابك مع التقرير.");
  },
  clear: async () => {
    if (!(await H.confirmBox("حذف بيانات التحليل", "ستُحذف كل تقارير نور المرفوعة من هذا الجهاز. التقارير التي حفظتِها في قسم الغياب لا تتأثر.", "حذف", true))) return;
    A.data = { students: {}, records: [], files: [] }; A.f = { month: "", cls: "", type: "" }; persist(); draw();
  },
  "file-del": async (d) => {
    const f = A.data.files.find((x) => x.id === d.id); if (!f) return;
    if (!(await H.confirmBox("حذف الملف", `حذف «${f.name}» وكل غيابه من التحليل؟`, "حذف", true))) return;
    const keys = new Set(Object.keys(A.data.students).filter((k) => A.data.students[k].file === d.id));
    A.data.records = A.data.records.filter((r) => !keys.has(r.k)); keys.forEach((k) => delete A.data.students[k]);
    A.data.files = A.data.files.filter((x) => x.id !== d.id); persist(); draw();
  },
  "file-cls": async (d) => {
    const f = A.data.files.find((x) => x.id === d.id); if (!f) return;
    const v = clean((await H.promptBox("الصف والفصل لهذا الملف", "مثال: الثاني المتوسط - 2", f.cls)) || ""); if (!v) return;
    const S = A.data.students; const map = {};
    for (const k of Object.keys(S)) if (S[k].file === d.id) { const nk = S[k].name + "|" + v; map[k] = nk; S[nk] = { ...S[k], cls: v }; if (nk !== k) delete S[k]; }
    A.data.records.forEach((r) => { if (map[r.k]) r.k = map[r.k]; });
    f.cls = v; A.f.cls = ""; persist(); draw();
  },
};
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-ab]"); if (!el || !H) return;
    e.preventDefault();
    Promise.resolve(ACT[el.dataset.ab]?.(el.dataset)).catch((err) => { console.error(err); H.toast(err.message || "حدث خطأ", "err"); });
  });
  const onF = (e) => {
    const el = e.target.closest("[data-abf]"); if (!el || !H) return;
    const k = el.dataset.abf;
    if (k === "q") { if (e.type !== "input") return; A.q = el.value; const pos = el.selectionStart; draw(); const n = root.querySelector('[data-abf="q"]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
    if (e.type !== "change") return;
    if (k === "limit") A.limit = Math.max(1, Math.min(99, +el.value || 1));
    else if (k === "basis") A.basis = el.value;
    else A.f[k] = el.value;
    draw();
  };
  document.addEventListener("change", onF);
  document.addEventListener("input", onF);
}
