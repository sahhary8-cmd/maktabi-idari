// ===== حقيبة أعمال كنترول الاختبارات — نظام إدارة سير العمل =====
// تُدخَل البيانات مرة واحدة (اللجنة، القاعات، الطالبات، الجدول) ثم تُستخدم تلقائياً في:
// الحضور والغياب، الاختبارات البديلة، الأوراق، المحاضر، التقارير، ولوحة التحكم.
// الحفظ: في حساب المستخدمة فقط (Firestore: users/{uid}/control/{termId}) — لا تراها المشرفة ولا غيرها.
// لا يوجد أي ربط بنظام نور أو غيره؛ الحقيبة أداة تنظيم وتوثيق مساندة.

const XLSX_URL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
const SCHEMA = 1;
const TERMS = { 1: "الفصل الدراسي الأول", 2: "الفصل الدراسي الثاني", 3: "الفصل الدراسي الثالث" };
const ST = { todo: "لم تبدأ", doing: "قيد التنفيذ", done: "مكتملة", review: "تحتاج إلى مراجعة" };
const ST_CLS = { todo: "", doing: "warn", done: "ok", review: "danger" };
const SLOTS = { 1: "الفترة الأولى", 2: "الفترة الثانية", 3: "الفترة الثالثة" };
const ROLES = ["رئيسة لجنة الكنترول", "نائبة الرئيسة", "عضوة الكنترول", "مراقبة", "ملاحظة", "مسؤولة الأسئلة", "مسؤولة التصحيح والمراجعة", "مسؤولة الرصد", "أخرى"];
const KINDS = ["حالة غش", "محاولة غش", "مخالفة لتعليمات الاختبار", "ملاحظة تنظيمية", "حالة صحية", "أخرى"];
const MK = { none: "لم يُجدول", sched: "مجدول", done: "نُفّذ", na: "لا ينطبق" };
const GS = { none: "لم تُسلَّم الأوراق", recv: "استلمت المصححة الأوراق", corr: "تم التصحيح", rev: "تمت المراجعة", deliv: "سُلّمت الدرجات", noor: "رُصدت في النظام الرسمي", issue: "توجد ملاحظة — تحتاج مراجعة" };
const GS_ST = { none: "todo", recv: "doing", corr: "doing", rev: "doing", deliv: "doing", noor: "done", issue: "review" };

const PHASES = [
  { id: "p1", n: 1, ico: "🧭", name: "التخطيط والاستعداد",
    subs: [["info", "البيانات الأساسية"], ["team", "اللجنة والمهام"], ["rooms", "اللجان والقاعات"], ["students", "الطالبات وأرقام الجلوس"], ["exams", "جدول الاختبارات"], ["tasks", "المهام"], ["check", "قائمة التحقق والإغلاق"]] },
  { id: "p2", n: 2, ico: "📝", name: "تنفيذ الاختبارات",
    subs: [["today", "سير اليوم"], ["att", "الحضور والغياب"], ["papers", "الأسئلة وأوراق الإجابة"], ["makeup", "الاختبارات البديلة"], ["incidents", "الملاحظات والمخالفات"], ["tasks", "المهام"], ["check", "قائمة التحقق والإغلاق"]] },
  { id: "p3", n: 3, ico: "✅", name: "التصحيح والرصد",
    subs: [["grading", "متابعة التصحيح والرصد"], ["tasks", "المهام"], ["check", "قائمة التحقق والإغلاق"]] },
  { id: "p4", n: 4, ico: "🗄️", name: "المراجعة والإغلاق والأرشفة",
    subs: [["meetings", "الاجتماعات والتوصيات"], ["final", "التقرير الختامي"], ["tasks", "المهام"], ["check", "قائمة التحقق والإغلاق"]] },
];
const TABS = [["dash", "🏠 لوحة التحكم"], ...PHASES.map((p) => [p.id, `${p.ico} ${p.n}. ${p.name}`]), ["forms", "🧾 المحاضر والنماذج"], ["reports", "📊 التقارير والكشوف"], ["archive", "🗄️ الأرشيف والشواهد"]];

// مهام مقترحة قابلة للتعديل والحذف (قائمة تنظيمية، وليست بيانات)
const DEFAULT_TASKS = {
  p1: ["إعداد خطة الاستعداد للاختبارات واعتمادها من مديرة المدرسة", "تشكيل لجنة الاختبارات وتوزيع المهام", "حصر احتياجات الاختبارات (أوراق، مظاريف، أدوات)", "تجهيز القاعات واللجان وترقيمها", "متابعة جاهزية المرافق (التكييف، الإنارة، السلامة)", "إعداد كشوف الطالبات وأرقام الجلوس", "إعداد جدول الاختبارات وإعلانه للطالبات والمعلمات", "إعداد جدول المراقبة والملاحظة", "عقد اجتماع لجنة الاختبارات قبل البدء"],
  p2: ["استلام مظاريف الأسئلة وحفظها وفق التعليمات", "فتح المظاريف في موعدها وتوثيق المحضر", "رصد الحضور والغياب لكل اختبار", "متابعة سير الاختبارات وتوثيق الملاحظات", "استلام أوراق الإجابة من اللجان ومطابقة أعدادها", "حصر الغائبات وجدولة الاختبارات البديلة"],
  p3: ["تسليم أوراق الإجابة للمصححات بمحضر", "متابعة التصحيح والمراجعة", "استلام الدرجات من المعلمات", "متابعة رصد الدرجات في النظام الرسمي", "مراجعة الدرجات المرصودة ومطابقتها"],
  p4: ["عقد الاجتماع الختامي وتوثيق التوصيات", "إعداد التقرير الختامي واعتماده", "حفظ المحاضر والسجلات والشواهد في الأرشيف", "حفظ أوراق الإجابة وفق التعليمات المعتمدة"],
};

// ---------------- الحالة ----------------
const C = {
  terms: null, cur: null, D: null, loading: false,
  tab: "dash", sub: { p1: "info", p2: "today", p3: "grading", p4: "meetings" },
  attEx: "", attQ: "", stQ: "", stG: "", stR: "", day: "", docQ: "", mkF: "e",
  dirty: false, saving: false, again: false, timer: null, err: "",
};
let H = null; let root = null;

// ---------------- أدوات ----------------
const pad = (n) => String(n).padStart(2, "0");
const rid = () => Math.random().toString(36).slice(2, 10);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const isoT = (iso) => new Date(iso + "T12:00:00").getTime();
const dayName = (iso) => { try { return iso ? new Date(isoT(iso)).toLocaleDateString("ar-SA", { weekday: "long" }) : ""; } catch { return ""; } };
const hij = (iso) => (iso ? H.fmtHijri(isoT(iso)) : "");
const dateFull = (iso) => (iso ? `${dayName(iso)} ${hij(iso)} (${iso})` : "—");
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const e = (s) => H.esc(s);
const ro = () => !C.cur || C.cur.status === "closed";
const dis = () => (ro() ? "disabled" : "");
const byDate = (a, b) => (a.date || "9").localeCompare(b.date || "9") || String(a.slot || "").localeCompare(String(b.slot || ""));
const clip = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + "…" : String(s));
const nrm = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ً-ْ]/g, "").trim();
const cell = (v) => String(v ?? "").replace(/\|/g, "/").replace(/\n/g, " ");
const row = (...c) => "| " + c.map(cell).join(" | ") + " |";

function blank(info) {
  const tasks = [];
  for (const ph of Object.keys(DEFAULT_TASKS)) DEFAULT_TASKS[ph].forEach((t) => tasks.push({ id: rid(), ph, title: t, owner: "", due: "", st: "todo", note: "" }));
  return {
    v: SCHEMA, info: { school: "", period: "", start: "", end: "", principal: "", head: "", notes: "", ...info },
    team: [], rooms: [], students: [], exams: [], absences: [], incidents: [], grading: {}, meetings: [],
    tasks, checks: { p1: {}, p2: {}, p3: {}, p4: {} }, phases: { p1: {}, p2: {}, p3: {}, p4: {} }, log: [],
  };
}
function fix(D) {
  const b = blank({});
  for (const k of Object.keys(b)) if (D[k] == null) D[k] = b[k];
  for (const p of ["p1", "p2", "p3", "p4"]) { D.checks[p] ||= {}; D.phases[p] ||= {}; }
  return D;
}
const termLabel = (t) => `${TERMS[t.term] || ""} ${t.year}هـ`;

// ---------------- الحفظ التلقائي ----------------
function log(msg) { C.D.log.unshift({ t: Date.now(), m: msg }); if (C.D.log.length > 150) C.D.log.length = 150; }
function touch(msg) {
  if (msg) log(msg);
  C.dirty = true; ind();
  clearTimeout(C.timer); C.timer = setTimeout(save, 1200);
}
async function save() {
  if (!C.cur || !C.dirty) return;
  if (C.saving) { C.again = true; return; }
  C.saving = true; C.dirty = false; ind();
  try {
    const payload = JSON.stringify(C.D);
    if (new Blob([payload]).size > 950000) throw Object.assign(new Error("حجم بيانات هذا الفصل كبير جداً. احذفي بيانات غير لازمة أو أنشئي ملفاً لفترة اختبارات أخرى."), { code: "too-big" });
    const meta = { title: C.cur.title, year: C.cur.year, term: C.cur.term, status: C.cur.status, closedAt: C.cur.closedAt || null, schema: SCHEMA, payload };
    await H.store().updateControl(H.uid(), C.cur.id, meta);
    C.cur.payload = payload; C.err = "";
  } catch (err) {
    console.error(err); C.dirty = true;
    C.err = err.code === "permission-denied" ? "تعذّر الحفظ: ليست هناك صلاحية. إن كنتِ المشرفة فحدّثي قواعد الأمان في Firebase (راجعي دليل الإعداد)." : err.code === "too-big" ? err.message : H.arErr(err);
    H.toast(C.err, "err");
  } finally {
    C.saving = false; ind();
    if (C.again || (C.dirty && !C.err)) { C.again = false; clearTimeout(C.timer); C.timer = setTimeout(save, 1500); }
  }
}
function ind() {
  const el = document.getElementById("ct-save"); if (!el) return;
  if (C.err && C.dirty && !C.saving) el.innerHTML = `<span class="tag danger">⚠️ لم يُحفظ</span> <button class="btn btn-sm btn-ghost" data-cta="retry">إعادة المحاولة</button>`;
  else if (C.saving || C.dirty) el.innerHTML = `<span class="tag warn">⏳ جارٍ الحفظ…</span>`;
  else el.innerHTML = `<span class="tag ok">✅ محفوظ</span>`;
}
export function controlBusy() { return !!(C.dirty || C.saving); }
// عند تسجيل الخروج أو تغيّر الحساب: تُمسح بيانات الحقيبة من الذاكرة حتى لا تظهر لحساب آخر على الجهاز نفسه
export function resetControl() {
  clearTimeout(C.timer);
  Object.assign(C, { terms: null, cur: null, D: null, loading: false, tab: "dash", attEx: "", attQ: "", stQ: "", stG: "", stR: "", day: "", docQ: "", dirty: false, saving: false, again: false, err: "" });
}
export async function flushControl() { clearTimeout(C.timer); if (C.dirty) await save(); }
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (ev) => { if (controlBusy()) { save(); ev.preventDefault(); ev.returnValue = ""; } });
}

// ---------------- الحسابات المشتركة ----------------
const stById = () => new Map(C.D.students.map((s) => [s.id, s]));
const roomName = (id) => (C.D.rooms.find((r) => r.id === id) || {}).name || "غير موزعة";
const exName = (x) => (x ? `${x.subject || "مادة"}${x.grades?.length ? " — " + x.grades.join("، ") : ""}` : "—");
const findEx = (id) => C.D.exams.find((x) => x.id === id);
function grades() {
  const s = new Set(C.D.students.map((x) => x.grade).filter(Boolean));
  C.D.exams.forEach((x) => (x.grades || []).forEach((g) => s.add(g)));
  return [...s].sort((a, b) => a.localeCompare(b, "ar"));
}
const elig = (x) => (x.grades?.length ? C.D.students.filter((s) => x.grades.includes(s.grade)) : C.D.students);
function exStat(x) {
  const n = elig(x).length;
  const abs = C.D.absences.filter((a) => a.ex === x.id);
  const ae = abs.filter((a) => a.type === "e").length, au = abs.length - ae;
  const present = Math.max(0, n - abs.length);
  const t = today();
  const due = !!x.date && x.date <= t;
  const p = x.p || {};
  const papersOk = !!x.attDone && p.aCount !== "" && p.aCount != null && +p.aCount === present && !!p.to;
  return { n, abs, ae, au, present, due, papersOk };
}
function stats() {
  const D = C.D; const t = today();
  const exams = [...D.exams].sort(byDate);
  const per = exams.map((x) => ({ x, ...exStat(x) }));
  const done = per.filter((p) => p.x.attDone);
  const tested = done.reduce((s, p) => s + p.present, 0);
  const absE = D.absences.filter((a) => a.type === "e").length, absU = D.absences.length - absE;
  const mkPend = D.absences.filter((a) => a.type === "e" && (a.mk || "none") !== "done" && a.mk !== "na").length;
  const mkDone = D.absences.filter((a) => a.mk === "done").length;
  const gr = exams.map((x) => ({ x, g: D.grading[x.id] || {} }));
  const grDone = gr.filter((r) => r.g.stage === "noor").length;
  const tasks = D.tasks;
  const tDone = tasks.filter((x) => x.st === "done").length;
  const tOver = tasks.filter((x) => x.st !== "done" && x.due && x.due < t);
  const tReview = tasks.filter((x) => x.st === "review").length;
  const phases = PHASES.map((p) => phaseProgress(p.id));
  const totalUnits = phases.reduce((s, p) => s + p.total, 0), doneUnits = phases.reduce((s, p) => s + p.done, 0);
  return { exams, per, done, tested, absE, absU, mkPend, mkDone, gr, grDone, tDone, tOver, tReview, phases, overall: pct(doneUnits, totalUnits) };
}

// ---------------- قوائم التحقق ----------------
function checkItems(ph) {
  const D = C.D;
  const pastEx = () => D.exams.filter((x) => x.date && x.date <= today());
  const items = {
    p1: [
      { id: "info", text: "إدخال البيانات الأساسية (المدرسة، فترة الاختبارات، تاريخ البداية)", auto: () => !!(D.info.school && D.info.period && D.info.start) },
      { id: "team", text: "تشكيل لجنة الكنترول وتحديد مهام كل عضوة", auto: () => D.team.length > 0 && D.team.every((m) => m.name && m.role) },
      { id: "rooms", text: "إضافة اللجان / القاعات", auto: () => D.rooms.length > 0 },
      { id: "students", text: "إدخال كشوف الطالبات", auto: () => D.students.length > 0 },
      { id: "dist", text: "توزيع جميع الطالبات على اللجان وتحديد أرقام الجلوس", auto: () => D.students.length > 0 && D.students.every((s) => s.room && s.seat) },
      { id: "exams", text: "إدخال جدول الاختبارات (المادة والتاريخ والفترة)", auto: () => D.exams.length > 0 && D.exams.every((x) => x.subject && x.date) },
      { id: "plan", text: "اعتماد خطة الاستعداد من مديرة المدرسة" },
      { id: "ready", text: "التأكد من جاهزية القاعات والمرافق واحتياجات الاختبارات" },
      { id: "announce", text: "إعلان جدول الاختبارات للطالبات والمعلمات" },
    ],
    p2: [
      { id: "att", text: "رصد الحضور والغياب لكل اختبار حلّ موعده", auto: () => D.exams.length > 0 && pastEx().every((x) => x.attDone) && pastEx().length > 0 },
      { id: "papers", text: "توثيق استلام أوراق الإجابة ومطابقة أعدادها لكل اختبار منفّذ", auto: () => D.exams.some((x) => x.attDone) && D.exams.filter((x) => x.attDone).every((x) => exStat(x).papersOk) },
      { id: "makeup", text: "جدولة أو تنفيذ الاختبار البديل لكل غياب بعذر", auto: () => D.absences.filter((a) => a.type === "e").every((a) => a.mk && a.mk !== "none") },
      { id: "env", text: "توثيق محاضر فتح المظاريف وتسليم الأوراق" },
      { id: "inc", text: "توثيق الملاحظات والمخالفات ومعالجتها وفق الإجراءات المعتمدة" },
    ],
    p3: [
      { id: "handed", text: "تسليم أوراق كل الاختبارات للمصححات", auto: () => D.exams.length > 0 && D.exams.every((x) => (D.grading[x.id]?.stage || "none") !== "none") },
      { id: "corr", text: "اكتمال التصحيح والمراجعة لكل الاختبارات", auto: () => D.exams.length > 0 && D.exams.every((x) => ["rev", "deliv", "noor"].includes(D.grading[x.id]?.stage)) },
      { id: "noor", text: "رصد جميع الدرجات في النظام الرسمي", auto: () => D.exams.length > 0 && D.exams.every((x) => D.grading[x.id]?.stage === "noor") },
      { id: "match", text: "مطابقة الدرجات المرصودة مع أوراق الإجابة (قائمة مراجعة الدرجات)" },
      { id: "late", text: "معالجة حالات التأخر في التسليم وتوثيق الإجراءات التصحيحية" },
    ],
    p4: [
      { id: "prev", text: "إغلاق المراحل الثلاث السابقة", auto: () => ["p1", "p2", "p3"].every((p) => D.phases[p].closed) },
      { id: "mkdone", text: "لا توجد اختبارات بديلة معلّقة", auto: () => D.absences.every((a) => a.type !== "e" || ["done", "na"].includes(a.mk)) },
      { id: "saved", text: "حفظ محضر واحد على الأقل في أرشيف هذا الفصل", auto: () => termDocs().reports.length > 0 },
      { id: "meet", text: "عقد الاجتماع الختامي وتوثيق التوصيات" },
      { id: "final", text: "اعتماد التقرير الختامي لأعمال الكنترول" },
    ],
  }[ph];
  return items.map((it) => ({ ...it, ok: it.auto ? !!it.auto() : !!D.checks[ph][it.id] }));
}
function phaseProgress(ph) {
  const items = checkItems(ph); const tasks = C.D.tasks.filter((t) => t.ph === ph);
  const done = items.filter((i) => i.ok).length + tasks.filter((t) => t.st === "done").length;
  const total = items.length + tasks.length;
  return { ph, done, total, pct: pct(done, total), items, tasks, ready: items.every((i) => i.ok) && tasks.every((t) => t.st === "done"), closed: !!C.D.phases[ph].closed };
}

// ---------------- التحميل ----------------
export function renderControl(container, helpers) {
  H = helpers; root = container; H.setTitle("حقيبة أعمال كنترول الاختبارات");
  if (C.terms === null) {
    if (!C.loading) {
      C.loading = true;
      H.store().listControl(H.uid()).then((list) => {
        C.terms = list.sort((a, b) => String(b.year).localeCompare(String(a.year)) || String(b.term).localeCompare(String(a.term)));
        let last = null; try { last = localStorage.getItem("maktabi-control-last"); } catch { /* */ }
        const pick = C.terms.find((t) => t.id === last) || C.terms.find((t) => t.status !== "closed") || C.terms[0];
        if (pick) openTerm(pick.id, true);
      }).catch((err) => { console.error(err); C.terms = []; C.err = err.code === "permission-denied" ? "permission" : H.arErr(err); })
        .finally(() => { C.loading = false; draw(); });
    }
    root.innerHTML = `<div class="empty"><div class="spinner dark" style="margin:auto"></div><div>جارٍ تحميل الحقيبة…</div></div>`;
    return;
  }
  draw();
}
function openTerm(id, silent) {
  const t = C.terms.find((x) => x.id === id); if (!t) return;
  if (C.cur && C.dirty) save();
  let D = null;
  try { D = JSON.parse(t.payload || "null"); } catch { D = null; }
  C.cur = t; C.D = fix(D || blank({})); C.dirty = false; C.err = "";
  C.attEx = ""; C.stQ = ""; C.stG = ""; C.stR = "";
  try { localStorage.setItem("maktabi-control-last", id); } catch { /* */ }
  if (!silent) { C.tab = "dash"; draw(); }
}

// ---------------- الرسم ----------------
function draw() {
  if (!root || !root.isConnected) return;
  if (C.err === "permission" && !C.terms?.length) {
    root.innerHTML = `<div class="card"><h3>🗃️ حقيبة أعمال كنترول الاختبارات</h3><div class="alert warn">تعذّر فتح الحقيبة لعدم وجود صلاحية. إن كنتِ مشرفة المنصة، فحدّثي «قواعد الأمان» في Firebase بالملف الجديد firestore.rules (الخطوات في دليل الإعداد) ثم أعيدي تحميل الصفحة.</div>
      <button class="btn" onclick="location.reload()">🔄 إعادة التحميل</button></div>`;
    return;
  }
  if (!C.cur) { root.innerHTML = welcome(); return; }
  const s = stats();
  const tabBadge = (id) => { if (id === "dash") { const n = alerts(s).filter((a) => a.k !== "info").length; return n ? ` <span class="ct-badge">${n}</span>` : ""; } const p = s.phases.find((x) => x.ph === id); return p ? (p.closed ? " 🔒" : ` <small>${p.pct}%</small>`) : ""; };
  root.innerHTML = `
    <div class="card ct-head">
      <div class="row-between">
        <div><div class="ct-title">🗃️ حقيبة أعمال كنترول الاختبارات</div>
          <div class="hint">${e(C.cur.title)} — ${e(termLabel(C.cur))} ${C.cur.status === "closed" ? '<span class="tag warn">🔒 مغلق ومؤرشف (للعرض فقط)</span>' : '<span class="tag ok">مفتوح</span>'}</div></div>
        <div class="ct-head-act"><span id="ct-save"></span>
          <select class="input ct-term" data-ctc="term" aria-label="اختيار الفصل">${C.terms.map((t) => `<option value="${t.id}" ${t.id === C.cur.id ? "selected" : ""}>${e(termLabel(t))} — ${e(clip(t.title, 40))}${t.status === "closed" ? " 🔒" : ""}</option>`).join("")}</select>
          <button class="btn btn-sm btn-outline" data-cta="new-term">➕ فترة اختبارات جديدة</button></div>
      </div>
      <div class="ct-prog"><div class="progress"><span style="width:${s.overall}%"></span></div><b>${s.overall}%</b><span class="hint">نسبة إنجاز أعمال الكنترول</span></div>
    </div>
    <div class="ab-tabs ct-tabs" role="tablist">${TABS.map(([id, n]) => `<button class="ab-tab ${C.tab === id ? "on" : ""}" data-cta="tab" data-id="${id}">${n}${tabBadge(id)}</button>`).join("")}</div>
    <div id="ct-body">${body(s)}</div>`;
  ind();
}
function body(s) {
  if (C.tab === "dash") return dash(s);
  const ph = PHASES.find((p) => p.id === C.tab);
  if (ph) return phaseView(ph, s);
  if (C.tab === "forms") return formsView(s);
  if (C.tab === "reports") return reportsView(s);
  if (C.tab === "archive") return archiveView();
  return "";
}
function welcome() {
  return `<div class="card welcome"><h2>🗃️ حقيبة أعمال كنترول الاختبارات</h2><p>نظام لإدارة سير أعمال الكنترول بمراحل مترابطة: تُدخلين البيانات مرة واحدة، فتُستخدم تلقائياً في الحضور والمحاضر والتقارير.</p></div>
    <div class="ct-steps">${PHASES.map((p) => `<div class="ct-step"><div class="ct-step-n">${p.n}</div><div><b>${p.ico} ${p.name}</b><div class="hint">${p.subs.filter((x) => !["tasks", "check"].includes(x[0])).map((x) => x[1]).join(" · ")}</div></div></div>`).join("")}</div>
    <div class="card"><h3>ابدئي بإنشاء ملف لفترة الاختبارات</h3>
      <p class="hint" style="margin-top:0">لكل فصل دراسي وعام دراسي ملف مستقل يُحفظ في الأرشيف ويمكن الرجوع إليه لاحقاً.</p>
      <button class="btn" data-cta="new-term">➕ إنشاء ملف اختبارات جديد</button></div>
    <div class="alert info">🔒 بيانات الطالبات والدرجات تُحفظ في حسابك فقط، ولا يطّلع عليها أحد غيرك — ولا حتى مشرفة المنصة. الحقيبة أداة تنظيم ومتابعة مساندة، ولا ترتبط بنظام نور.</div>`;
}

// ---------------- لوحة التحكم ----------------
function alerts(s) {
  const out = []; const t = today(); const D = C.D;
  const todayEx = s.per.filter((p) => p.x.date === t);
  if (todayEx.length) out.push({ k: "info", ico: "📅", txt: `اختبارات اليوم: ${todayEx.map((p) => exName(p.x)).join("، ")}`, go: "p2", sub: "today" });
  const noAtt = s.per.filter((p) => p.due && !p.x.attDone);
  if (noAtt.length) out.push({ k: "warn", ico: "🧾", txt: `${noAtt.length} اختبار حلّ موعده ولم يُعتمد رصد حضوره`, go: "p2", sub: "att" });
  const noPapers = s.per.filter((p) => p.x.attDone && !p.papersOk);
  if (noPapers.length) out.push({ k: "warn", ico: "📦", txt: `${noPapers.length} اختبار لم يكتمل توثيق استلام أوراق الإجابة وتسليمها`, go: "p2", sub: "papers" });
  const mk = D.absences.filter((a) => a.type === "e" && (a.mk || "none") === "none").length;
  if (mk) out.push({ k: "warn", ico: "🔁", txt: `${mk} غياب بعذر لم يُجدول له اختبار بديل`, go: "p2", sub: "makeup" });
  const lateG = s.gr.filter((r) => r.g.deadline && r.g.deadline < t && r.g.stage !== "noor");
  if (lateG.length) out.push({ k: "danger", ico: "⏰", txt: `${lateG.length} مادة تأخر رصد درجاتها عن الموعد المحدد`, go: "p3", sub: "grading" });
  const issue = s.gr.filter((r) => r.g.stage === "issue").length;
  if (issue) out.push({ k: "danger", ico: "⚠️", txt: `${issue} مادة عليها ملاحظة تحتاج مراجعة في التصحيح والرصد`, go: "p3", sub: "grading" });
  if (s.tOver.length) out.push({ k: "danger", ico: "⏳", txt: `${s.tOver.length} مهمة متأخرة عن موعدها`, go: s.tOver[0].ph, sub: "tasks" });
  if (s.tReview) out.push({ k: "warn", ico: "🔍", txt: `${s.tReview} مهمة تحتاج إلى مراجعة`, go: D.tasks.find((x) => x.st === "review").ph, sub: "tasks" });
  if (!D.students.length) out.push({ k: "warn", ico: "👩‍🎓", txt: "لم تُدخل كشوف الطالبات بعد", go: "p1", sub: "students" });
  else if (D.students.some((x) => !x.room)) out.push({ k: "warn", ico: "🪑", txt: `${D.students.filter((x) => !x.room).length} طالبة غير موزعة على اللجان`, go: "p1", sub: "students" });
  if (!D.exams.length) out.push({ k: "warn", ico: "🗓️", txt: "لم يُدخل جدول الاختبارات بعد", go: "p1", sub: "exams" });
  return out;
}
function dash(s) {
  const D = C.D; const t = today();
  const al = alerts(s);
  const kpi = (n, l, cls = "") => `<div class="stat ${cls}"><div class="stat-num">${n}</div><div class="stat-label">${l}</div></div>`;
  const next = s.per.filter((p) => p.x.date && p.x.date >= t).slice(0, 4);
  return `
    <div class="ct-steps">${s.phases.map((p, i) => `<button class="ct-step ${p.closed ? "closed" : ""}" data-cta="tab" data-id="${p.ph}">
      <div class="ct-step-n">${p.closed ? "🔒" : PHASES[i].n}</div>
      <div style="flex:1"><b>${PHASES[i].name}</b><div class="progress"><span style="width:${p.pct}%"></span></div>
      <div class="hint">${p.closed ? "مرحلة مغلقة" : `${p.done} من ${p.total} — ${p.pct}%`}</div></div></button>`).join("")}</div>
    <div class="stats">
      ${kpi(s.overall + "%", "نسبة الإنجاز الكلية")}
      ${kpi(`${s.tDone}/${D.tasks.length}`, "مهام مكتملة")}
      ${kpi(D.tasks.length - s.tDone, "مهام متبقية")}
      ${kpi(s.tOver.length, "مهام متأخرة", s.tOver.length ? "ct-bad" : "")}
      ${kpi(`${s.done.length}/${D.exams.length}`, "اختبارات منفذة")}
      ${kpi(s.tested, "طالبة اختُبرت (مجموع الحضور)")}
      ${kpi(`${s.absE} / ${s.absU}`, "غياب بعذر / بدون عذر")}
      ${kpi(`${s.mkDone} / ${s.mkPend}`, "بديل منفذ / معلّق")}
      ${kpi(`${s.grDone}/${D.exams.length}`, "مواد رُصدت درجاتها")}
      ${kpi(D.incidents.length, "ملاحظات ومخالفات موثقة")}
    </div>
    <div class="grid-2">
      <div class="card"><h3>🔔 التنبيهات</h3>
        ${al.length ? `<div class="ct-alerts">${al.map((a) => `<button class="ct-alert ${a.k}" data-cta="goto" data-id="${a.go}" data-sub="${a.sub}"><span>${a.ico}</span><span>${e(a.txt)}</span><span>‹</span></button>`).join("")}</div>` : `<div class="alert ok" style="margin:0">لا توجد تنبيهات — كل شيء في مساره ✅</div>`}
      </div>
      <div class="card"><h3>📆 ملخص اليوم — ${e(dayName(t))} ${e(hij(t))}</h3>
        ${dailyStats(t).html}
        <div class="toolbar" style="margin:12px 0 0"><button class="btn btn-sm" data-cta="form" data-kind="daily" data-ref="${t}">🧾 محضر سير الاختبارات اليوم</button>
        <button class="btn btn-sm btn-outline" data-cta="goto" data-id="p2" data-sub="att">✍️ رصد الحضور</button></div>
      </div>
    </div>
    <div class="card"><h3>🗓️ الاختبارات القادمة</h3>
      ${next.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>اليوم والتاريخ</th><th>الفترة</th><th>المادة والصفوف</th><th>المقيدات</th></tr></thead><tbody>
        ${next.map((p) => `<tr><td>${e(dayName(p.x.date))}<br><small class="hint">${e(hij(p.x.date))}</small></td><td>${e(SLOTS[p.x.slot] || "")}</td><td>${e(exName(p.x))}</td><td>${p.n}</td></tr>`).join("")}</tbody></table></div>`
        : `<p class="hint">لا توجد اختبارات قادمة في الجدول.</p>`}
    </div>`;
}
function dailyStats(day) {
  const list = C.D.exams.filter((x) => x.date === day).sort(byDate).map((x) => ({ x, ...exStat(x) }));
  const inc = C.D.incidents.filter((i) => i.date === day).length;
  const html = list.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>المادة</th><th>المقيدات</th><th>حاضرات</th><th>غياب</th><th>الرصد</th></tr></thead><tbody>
      ${list.map((p) => `<tr><td>${e(exName(p.x))}</td><td>${p.n}</td><td>${p.present}</td><td>${p.abs.length}</td><td>${p.x.attDone ? '<span class="tag ok">معتمد</span>' : '<span class="tag warn">لم يُعتمد</span>'}</td></tr>`).join("")}</tbody></table></div>
      ${inc ? `<p class="hint">ملاحظات ومخالفات موثقة اليوم: <b>${inc}</b></p>` : ""}`
    : `<p class="hint">لا توجد اختبارات مجدولة في هذا اليوم.</p>`;
  return { list, inc, html };
}

// ---------------- المراحل ----------------
function phaseView(ph, s) {
  const sub = C.sub[ph.id]; const pp = s.phases.find((x) => x.ph === ph.id);
  const map = { info: vInfo, team: vTeam, rooms: vRooms, students: vStudents, exams: vExams, tasks: () => vTasks(ph.id), check: () => vCheck(ph, pp, s),
    today: vToday, att: vAtt, papers: vPapers, makeup: vMakeup, incidents: vIncidents, grading: vGrading, meetings: vMeetings, final: () => vFinal(s) };
  return `
    <div class="row-between" style="margin-bottom:8px"><h2 class="ct-h2">${ph.ico} المرحلة ${ph.n}: ${ph.name}</h2>
      <span class="hint">${pp.closed ? '<span class="tag warn">🔒 مرحلة مغلقة</span>' : `الإنجاز: <b>${pp.pct}%</b>`}</span></div>
    <div class="ct-subs">${ph.subs.map(([id, n]) => `<button class="ct-sub ${sub === id ? "on" : ""}" data-cta="sub" data-ph="${ph.id}" data-id="${id}">${n}${id === "tasks" ? ` <small>(${pp.tasks.filter((x) => x.st === "done").length}/${pp.tasks.length})</small>` : id === "check" ? ` <small>(${pp.items.filter((x) => x.ok).length}/${pp.items.length})</small>` : ""}</button>`).join("")}</div>
    ${ro() ? `<div class="alert warn">ملف هذا الفصل مغلق ومؤرشف — البيانات للعرض والطباعة فقط. لإعادة فتحه: تبويب «الأرشيف والشواهد».</div>` : ""}
    <div>${(map[sub] || (() => ""))()}</div>`;
}
const inp = (coll, id, f, v, attrs = "") => `<input class="input" data-ct="${coll}|${id}|${f}" value="${e(v ?? "")}" ${attrs} ${dis()}>`;
const sel = (coll, id, f, v, opts, attrs = "") => `<select class="input" data-ct="${coll}|${id}|${f}" ${attrs} ${dis()}>${opts.map(([k, l]) => `<option value="${e(k)}" ${String(v ?? "") === String(k) ? "selected" : ""}>${e(l)}</option>`).join("")}</select>`;
const del = (coll, id) => ro() ? "" : `<button class="icon-btn ct-del" data-cta="del" data-coll="${coll}" data-id="${id}" title="حذف" aria-label="حذف">✕</button>`;
const teamList = () => `<datalist id="ct-team">${C.D.team.filter((m) => m.name).map((m) => `<option value="${e(m.name)}">`).join("")}</datalist>`;
const dateHint = (iso) => (iso ? `<span class="hint ct-dh">${e(dayName(iso))} — ${e(hij(iso))}</span>` : "");

function vInfo() {
  const i = C.D.info;
  return `<div class="card"><h3>📋 البيانات الأساسية لفترة الاختبارات</h3>
    <p class="hint" style="margin-top:0">تُستخدم هذه البيانات تلقائياً في ترويسة كل المحاضر والتقارير.</p>
    <div class="grid-2">
      <div class="field"><label>اسم المدرسة</label>${inp("info", "-", "school", i.school, 'maxlength="120"')}</div>
      <div class="field"><label>فترة الاختبارات</label>${inp("info", "-", "period", i.period, 'maxlength="120" placeholder="مثال: اختبارات نهاية الفصل الدراسي الأول"')}</div>
      <div class="field"><label>تاريخ البداية</label>${inp("info", "-", "start", i.start, 'type="date" data-rr="1"')}${dateHint(i.start)}</div>
      <div class="field"><label>تاريخ النهاية</label>${inp("info", "-", "end", i.end, 'type="date" data-rr="1"')}${dateHint(i.end)}</div>
      <div class="field"><label>مديرة المدرسة</label>${inp("info", "-", "principal", i.principal, 'maxlength="80"')}</div>
      <div class="field"><label>رئيسة لجنة الكنترول</label>${inp("info", "-", "head", i.head, 'maxlength="80" list="ct-team"')}</div>
    </div>
    <div class="field"><label>ملاحظات عامة</label><textarea class="input" data-ct="info|-|notes" maxlength="2000" ${dis()}>${e(i.notes)}</textarea></div>
    ${teamList()}
    <div class="row-between"><span class="hint">العام الدراسي: ${e(C.cur.year)}هـ — ${e(TERMS[C.cur.term])}</span>
      ${ro() ? "" : `<button class="btn btn-sm btn-ghost" data-cta="rename-term">✏️ تعديل اسم الملف</button>`}</div></div>`;
}
function vTeam() {
  const T = C.D.team;
  return `<div class="card"><div class="row-between"><h3>👥 لجنة الاختبارات وتوزيع المهام</h3>${ro() ? "" : `<button class="btn btn-sm" data-cta="add" data-coll="team">➕ إضافة عضوة</button>`}</div>
    <p class="hint" style="margin-top:0">أسماء العضوات تظهر تلقائياً في المحاضر (خانات التوقيع) وفي قوائم اختيار المسؤولة عن المهام.</p>
    ${T.length ? `<div class="table-wrap"><table class="table ct-tbl"><thead><tr><th>م</th><th>الاسم</th><th>الصفة</th><th>المهام المسندة</th><th></th></tr></thead><tbody>
      ${T.map((m, i) => `<tr><td>${i + 1}</td><td>${inp("team", m.id, "name", m.name, 'maxlength="80"')}</td><td>${sel("team", m.id, "role", m.role, [["", "— اختاري —"], ...ROLES.map((r) => [r, r])])}</td><td>${inp("team", m.id, "task", m.task, 'maxlength="300"')}</td><td>${del("team", m.id)}</td></tr>`).join("")}
      </tbody></table></div>` : `<div class="empty">لم تُضف عضوات بعد.</div>`}
    <div class="toolbar" style="margin:12px 0 0"><button class="btn btn-sm btn-outline" data-cta="print" data-kind="team">🖨️ طباعة تشكيل اللجنة</button></div></div>`;
}
function vRooms() {
  const R = C.D.rooms; const S = C.D.students;
  return `<div class="card"><div class="row-between"><h3>🚪 اللجان والقاعات</h3>${ro() ? "" : `<button class="btn btn-sm" data-cta="add" data-coll="rooms">➕ إضافة لجنة</button>`}</div>
    ${R.length ? `<div class="table-wrap"><table class="table ct-tbl"><thead><tr><th>م</th><th>اسم اللجنة</th><th>المكان</th><th>السعة</th><th>الملاحِظة / المراقِبة</th><th>الموزعات</th><th></th></tr></thead><tbody>
      ${R.map((r, i) => { const n = S.filter((x) => x.room === r.id).length; return `<tr><td>${i + 1}</td><td>${inp("rooms", r.id, "name", r.name, 'maxlength="60"')}</td><td>${inp("rooms", r.id, "place", r.place, 'maxlength="80"')}</td><td style="width:90px">${inp("rooms", r.id, "cap", r.cap, 'type="number" min="0" max="999" data-rr="1"')}</td><td>${inp("rooms", r.id, "obs", r.obs, 'maxlength="120" list="ct-team"')}</td><td><span class="tag ${r.cap && n > +r.cap ? "danger" : ""}">${n}</span></td><td>${del("rooms", r.id)}</td></tr>`; }).join("")}
      </tbody></table></div>${teamList()}` : `<div class="empty">لم تُضف لجان بعد. أضيفي اللجان ثم وزّعي الطالبات عليها تلقائياً من تبويب «الطالبات».</div>`}</div>`;
}
function vStudents() {
  const S = C.D.students; const G = grades();
  const q = nrm(C.stQ);
  const list = S.filter((s) => (!C.stG || s.grade === C.stG) && (!C.stR || (C.stR === "-" ? !s.room : s.room === C.stR)) && (!q || nrm(s.name).includes(q) || String(s.seat || "").includes(q)));
  const shown = list.slice(0, 400);
  const roomOpts = [["", "— غير موزعة —"], ...C.D.rooms.map((r) => [r.id, r.name || "لجنة"])];
  return `<div class="card"><div class="row-between"><h3>👩‍🎓 كشوف الطالبات (${S.length})</h3>
      ${ro() ? "" : `<div class="toolbar" style="margin:0"><button class="btn btn-sm" data-cta="import-st">📥 استيراد / لصق الكشوف</button><button class="btn btn-sm btn-outline" data-cta="add" data-coll="students">➕ طالبة</button><button class="btn btn-sm btn-navy" data-cta="distribute">🪑 توزيع تلقائي على اللجان</button></div>`}</div>
    <div class="alert info">🔒 لا تُدخلي أرقام الهوية أو بيانات غير لازمة. يكفي الاسم والصف والفصل ورقم الجلوس.</div>
    <div class="toolbar">
      <input class="input grow" data-ctf="stQ" placeholder="🔎 بحث بالاسم أو رقم الجلوس" value="${e(C.stQ)}">
      <select class="input" data-ctf="stG"><option value="">كل الصفوف</option>${G.map((g) => `<option ${C.stG === g ? "selected" : ""}>${e(g)}</option>`).join("")}</select>
      <select class="input" data-ctf="stR"><option value="">كل اللجان</option><option value="-" ${C.stR === "-" ? "selected" : ""}>غير موزعة</option>${C.D.rooms.map((r) => `<option value="${r.id}" ${C.stR === r.id ? "selected" : ""}>${e(r.name || "لجنة")}</option>`).join("")}</select>
    </div>
    ${S.length ? `<div class="table-wrap"><table class="table ct-tbl"><thead><tr><th>م</th><th>اسم الطالبة</th><th>الصف</th><th>الفصل</th><th>رقم الجلوس</th><th>اللجنة</th><th></th></tr></thead><tbody>
      ${shown.map((s, i) => `<tr><td>${i + 1}</td><td>${inp("students", s.id, "name", s.name, 'maxlength="100"')}</td><td>${inp("students", s.id, "grade", s.grade, 'maxlength="40" list="ct-grades"')}</td><td style="width:90px">${inp("students", s.id, "cls", s.cls, 'maxlength="20"')}</td><td style="width:110px">${inp("students", s.id, "seat", s.seat, 'maxlength="12"')}</td><td>${sel("students", s.id, "room", s.room, roomOpts)}</td><td>${del("students", s.id)}</td></tr>`).join("")}
      </tbody></table></div>${list.length > shown.length ? `<p class="hint">يُعرض أول ${shown.length} من ${list.length} — استخدمي البحث أو التصفية.</p>` : ""}
      <datalist id="ct-grades">${G.map((g) => `<option value="${e(g)}">`).join("")}</datalist>`
      : `<div class="empty"><div class="ico">📋</div>لا توجد طالبات بعد. اضغطي «استيراد / لصق الكشوف» لإضافتهن دفعة واحدة من ملف Excel أو بالنسخ واللصق.</div>`}
    <div class="toolbar" style="margin:12px 0 0"><button class="btn btn-sm btn-outline" data-cta="print" data-kind="seats">🖨️ كشوف اللجان وأرقام الجلوس</button>
      ${ro() || !S.length ? "" : `<button class="btn btn-sm btn-ghost" data-cta="clear-st">🗑️ حذف كل الطالبات</button>`}</div></div>`;
}
function vExams() {
  const X = [...C.D.exams].sort(byDate); const G = grades();
  return `<div class="card"><div class="row-between"><h3>🗓️ جدول الاختبارات</h3>${ro() ? "" : `<button class="btn btn-sm" data-cta="add" data-coll="exams">➕ إضافة اختبار</button>`}</div>
    <p class="hint" style="margin-top:0">اليوم والتاريخ الهجري يُحسبان تلقائياً. اختاري الصفوف لكل اختبار ليُحسب عدد المقيدات وكشوف الحضور تلقائياً (بدون اختيار = كل الطالبات).</p>
    ${X.length ? `<div class="ct-cards">${X.map((x) => { const n = elig(x).length; return `<div class="ct-card">
      <div class="row-between"><b>${e(x.subject || "اختبار جديد")}</b><span>${x.attDone ? '<span class="tag ok">منفذ</span>' : x.date && x.date < today() ? '<span class="tag warn">لم يُرصد حضوره</span>' : ""} ${del("exams", x.id)}</span></div>
      <div class="grid-2 ct-g">
        <div class="field"><label>المادة</label>${inp("exams", x.id, "subject", x.subject, 'maxlength="60" data-rr="1"')}</div>
        <div class="field"><label>التاريخ</label>${inp("exams", x.id, "date", x.date, 'type="date" data-rr="1"')}${dateHint(x.date)}</div>
        <div class="field"><label>الفترة</label>${sel("exams", x.id, "slot", x.slot, Object.entries(SLOTS))}</div>
        <div class="field"><label>وقت البداية والمدة</label><div class="ct-inline">${inp("exams", x.id, "start", x.start, 'type="time"')}${inp("exams", x.id, "dur", x.dur, 'maxlength="20" placeholder="مثال: ساعتان"')}</div></div>
        <div class="field"><label>معلمة المادة (للتصحيح)</label>${inp("exams", x.id, "teacher", x.teacher, 'maxlength="80"')}</div>
        <div class="field"><label>المراقبات / الملاحظات</label>${inp("exams", x.id, "observers", x.observers, 'maxlength="200"')}</div>
      </div>
      <div class="field"><label>الصفوف المختبِرة — المقيدات: <b>${n}</b></label><div class="ct-chips">${G.length ? G.map((g) => `<label class="ct-chip"><input type="checkbox" data-ctg="${x.id}" value="${e(g)}" ${(x.grades || []).includes(g) ? "checked" : ""} ${dis()}> ${e(g)}</label>`).join("") : '<span class="hint">أدخلي الطالبات أولاً لتظهر الصفوف هنا.</span>'}</div></div>
    </div>`; }).join("")}</div>` : `<div class="empty">لم يُدخل الجدول بعد.</div>`}
    <div class="toolbar" style="margin:12px 0 0"><button class="btn btn-sm btn-outline" data-cta="print" data-kind="sched-st">🖨️ جدول الاختبارات للطالبات</button><button class="btn btn-sm btn-outline" data-cta="print" data-kind="sched-staff">🖨️ جدول الاختبارات للمعلمات والمراقبات</button></div></div>`;
}
function vTasks(ph) {
  const T = C.D.tasks.filter((t) => t.ph === ph); const t0 = today();
  return `<div class="card"><div class="row-between"><h3>📌 مهام المرحلة</h3>${ro() ? "" : `<button class="btn btn-sm" data-cta="add" data-coll="tasks" data-ph="${ph}">➕ مهمة</button>`}</div>
    <p class="hint" style="margin-top:0">مهام مقترحة قابلة للتعديل والحذف. غيّري الحالة بلمسة واحدة: لم تبدأ ← قيد التنفيذ ← مكتملة، أو «تحتاج إلى مراجعة».</p>
    ${T.length ? `<div class="ct-tasks">${T.map((t) => { const late = t.st !== "done" && t.due && t.due < t0; return `<div class="ct-task ${t.st} ${late ? "late" : ""}">
      <div class="ct-task-top">${inp("tasks", t.id, "title", t.title, 'maxlength="200"')}${del("tasks", t.id)}</div>
      <div class="ct-seg">${Object.entries(ST).map(([k, l]) => `<button class="${t.st === k ? "on " + k : ""}" data-cta="task-st" data-id="${t.id}" data-st="${k}" ${dis()}>${l}</button>`).join("")}</div>
      <div class="ct-task-meta"><label>المسؤولة ${inp("tasks", t.id, "owner", t.owner, 'maxlength="80" list="ct-team"')}</label>
        <label>الموعد ${inp("tasks", t.id, "due", t.due, 'type="date" data-rr="1"')}</label>
        <label class="grow">ملاحظة ${inp("tasks", t.id, "note", t.note, 'maxlength="300"')}</label></div>
      ${late ? `<div class="ct-late">⏰ متأخرة — كان موعدها ${e(dayName(t.due))} ${e(hij(t.due))}</div>` : ""}
    </div>`; }).join("")}</div>${teamList()}` : `<div class="empty">لا توجد مهام في هذه المرحلة.</div>`}
    <div class="toolbar" style="margin:12px 0 0"><button class="btn btn-sm btn-outline" data-cta="print" data-kind="tasks">🖨️ طباعة سجل المهام</button></div></div>`;
}
function vCheck(ph, pp) {
  const idx = PHASES.indexOf(ph); const prev = idx > 0 ? PHASES[idx - 1] : null;
  const prevOpen = prev && !C.D.phases[prev.id].closed;
  const pendingTasks = pp.tasks.filter((t) => t.st !== "done");
  return `<div class="card"><h3>☑️ قائمة التحقق — ${ph.name}</h3>
    <p class="hint" style="margin-top:0">البنود المعلَّمة «تلقائي» يتحقق منها النظام من بياناتك، والبقية تؤكدينها بنفسك بعد المراجعة.</p>
    <div class="ct-checks">${pp.items.map((it) => `<label class="ct-check ${it.ok ? "ok" : ""}">
      ${it.auto ? `<span class="ct-box">${it.ok ? "✅" : "⬜"}</span>` : `<input type="checkbox" data-ctk="${ph.id}|${it.id}" ${it.ok ? "checked" : ""} ${dis()} ${pp.closed ? "disabled" : ""}>`}
      <span>${e(it.text)}</span>${it.auto ? '<span class="tag">تلقائي</span>' : ""}</label>`).join("")}</div>
    ${pendingTasks.length ? `<div class="alert warn" style="margin-top:14px">مهام غير مكتملة في هذه المرحلة (${pendingTasks.length}): ${pendingTasks.map((t) => e(t.title)).join("، ")}</div>` : ""}
    <div class="toolbar" style="margin:14px 0 0">
      ${pp.closed ? `<span class="tag warn">🔒 أُغلقت المرحلة ${C.D.phases[ph.id].at ? "في " + e(H.fmtHijri(C.D.phases[ph.id].at)) : ""}</span>${ro() ? "" : `<button class="btn btn-sm btn-ghost" data-cta="reopen-phase" data-ph="${ph.id}">🔓 إعادة فتح المرحلة</button>`}`
        : ro() ? "" : `<button class="btn ${pp.ready && !prevOpen ? "" : "btn-ghost"}" data-cta="close-phase" data-ph="${ph.id}">${ph.id === "p4" ? "🔒 إغلاق أعمال الكنترول وأرشفة الفصل" : "🔒 إغلاق المرحلة"}</button>
          ${prevOpen ? `<span class="hint">يلزم إغلاق المرحلة السابقة «${prev.name}» أولاً.</span>` : pp.ready ? '<span class="hint">كل المتطلبات مكتملة ✅</span>' : '<span class="hint">لا يمكن الإغلاق قبل اكتمال كل البنود والمهام.</span>'}`}
    </div></div>`;
}

// ---------- المرحلة 2 ----------
function vToday() {
  const d = C.day || today();
  const ds = dailyStats(d);
  return `<div class="card"><div class="row-between"><h3>📆 سير الاختبارات</h3>
      <div class="ct-inline"><input class="input" type="date" data-ctf="day" value="${e(d)}"><span class="hint">${e(dayName(d))} ${e(hij(d))}</span></div></div>
    ${ds.html}
    ${ds.list.length ? `<div class="ct-cards" style="margin-top:12px">${ds.list.map((p) => `<div class="ct-card"><b>${e(exName(p.x))}</b> <span class="hint">${e(SLOTS[p.x.slot] || "")}${p.x.start ? " — " + e(p.x.start) : ""}</span>
      <div class="toolbar" style="margin:10px 0 0">
        <button class="btn btn-sm" data-cta="att-open" data-id="${p.x.id}">✍️ الحضور والغياب</button>
        <button class="btn btn-sm btn-outline" data-cta="form" data-kind="env" data-ref="${p.x.id}">محضر فتح المظاريف</button>
        <button class="btn btn-sm btn-outline" data-cta="form" data-kind="handover" data-ref="${p.x.id}">محضر تسليم الأوراق</button>
        <button class="btn btn-sm btn-outline" data-cta="print" data-kind="att-sheet" data-ref="${p.x.id}">🖨️ كشف التوقيع</button></div></div>`).join("")}</div>` : ""}
    <div class="toolbar" style="margin:12px 0 0"><button class="btn" data-cta="form" data-kind="daily" data-ref="${d}">🧾 محضر سير الاختبارات اليومي</button>
      <button class="btn btn-outline" data-cta="form" data-kind="absence-day" data-ref="${d}">محضر غياب الطالبات لهذا اليوم</button></div></div>`;
}
function examPicker(cur, key) {
  const X = [...C.D.exams].sort(byDate);
  return `<select class="input" data-ctf="${key}">${X.map((x) => `<option value="${x.id}" ${cur === x.id ? "selected" : ""}>${e(x.date ? dayName(x.date) + " " + x.date : "بدون تاريخ")} — ${e(exName(x))}</option>`).join("")}</select>`;
}
function defaultExam() {
  const X = [...C.D.exams].sort(byDate); const t = today();
  return (X.find((x) => x.date === t) || X.find((x) => x.date && x.date <= t && !x.attDone) || X.find((x) => x.date >= t) || X[0] || {}).id || "";
}
function vAtt() {
  if (!C.D.exams.length) return `<div class="card empty">أدخلي جدول الاختبارات أولاً من المرحلة 1.</div>`;
  if (!findEx(C.attEx)) C.attEx = defaultExam();
  const x = findEx(C.attEx); const st = exStat(x);
  const absBy = new Map(st.abs.map((a) => [a.sid, a]));
  const q = nrm(C.attQ);
  const list = elig(x).filter((s) => !q || nrm(s.name).includes(q) || String(s.seat || "").includes(q));
  const groups = {};
  list.forEach((s) => { (groups[s.room || ""] ||= []).push(s); });
  const keys = Object.keys(groups).sort((a, b) => roomName(a).localeCompare(roomName(b), "ar"));
  const lock = x.attDone || ro();
  return `<div class="card"><h3>✍️ رصد الحضور والغياب</h3>
    <div class="toolbar">${examPicker(x.id, "attEx")}<input class="input grow" data-ctf="attQ" placeholder="🔎 بحث بالاسم أو رقم الجلوس" value="${e(C.attQ)}"></div>
    <div class="hint" style="margin-bottom:8px">${e(dateFull(x.date))} — ${e(SLOTS[x.slot] || "")}</div>
    <div class="stats ct-mini">${[["المقيدات", st.n], ["الحاضرات", st.present], ["غياب بعذر", st.ae], ["غياب بدون عذر", st.au]].map(([l, n]) => `<div class="stat"><div class="stat-num">${n}</div><div class="stat-label">${l}</div></div>`).join("")}</div>
    ${!st.n ? `<div class="alert warn">لا توجد طالبات مقيدات لهذا الاختبار. تحققي من الصفوف المختارة في الجدول.</div>` : ""}
    <p class="hint">الأصل أن كل الطالبات حاضرات — سجّلي الغائبات فقط بلمسة واحدة.</p>
    ${keys.map((k) => `<details class="ct-room" open><summary><b>${e(roomName(k))}</b> <span class="hint">(${groups[k].length})</span></summary>
      ${groups[k].map((s) => { const a = absBy.get(s.id); return `<div class="ct-att ${a ? "abs-" + a.type : ""}">
        <div class="ct-att-name"><b>${e(s.name)}</b><small class="hint">${e(s.grade || "")} ${e(s.cls || "")} ${s.seat ? "· جلوس " + e(s.seat) : ""}</small></div>
        <div class="ct-seg sm">${[["p", "حاضرة"], ["e", "غائبة بعذر"], ["u", "بدون عذر"]].map(([k2, l]) => `<button class="${(a ? a.type : "p") === k2 ? "on " + k2 : ""}" data-cta="att" data-ex="${x.id}" data-sid="${s.id}" data-v="${k2}" ${lock ? "disabled" : ""}>${l}</button>`).join("")}</div>
        ${a ? `<input class="input ct-reason" data-ct="absences|${a.id}|reason" value="${e(a.reason || "")}" placeholder="سبب الغياب / العذر" maxlength="200" ${lock ? "disabled" : ""}>` : ""}
      </div>`; }).join("")}</details>`).join("")}
    <div class="toolbar" style="margin:14px 0 0">
      ${ro() ? "" : x.attDone ? `<span class="tag ok">✅ تم اعتماد رصد الحضور</span><button class="btn btn-sm btn-ghost" data-cta="att-done" data-id="${x.id}" data-v="0">🔓 تعديل الرصد</button>`
        : `<button class="btn" data-cta="att-done" data-id="${x.id}" data-v="1">✅ اعتماد رصد الحضور لهذا الاختبار</button>`}
      <button class="btn btn-outline" data-cta="form" data-kind="absence" data-ref="${x.id}">🧾 محضر غياب الطالبات</button>
      <button class="btn btn-outline" data-cta="print" data-kind="att-sheet" data-ref="${x.id}">🖨️ كشف الحضور والتوقيع</button></div></div>`;
}
function vPapers() {
  const X = [...C.D.exams].sort(byDate);
  if (!X.length) return `<div class="card empty">أدخلي جدول الاختبارات أولاً.</div>`;
  return `<div class="card"><h3>📦 الأسئلة وأوراق الإجابة</h3>
    <p class="hint" style="margin-top:0">عدد أوراق الإجابة المتوقع = عدد الحاضرات (يُحسب تلقائياً من رصد الحضور). عند التطابق والتسليم يكتمل البند تلقائياً.</p>
    <div class="ct-cards">${X.map((x) => { const st = exStat(x); const p = x.p || {}; const mism = p.aCount !== "" && p.aCount != null && x.attDone && +p.aCount !== st.present; return `<div class="ct-card">
      <div class="row-between"><b>${e(exName(x))}</b><span class="hint">${e(x.date ? dayName(x.date) + " " + hij(x.date) : "")}</span>${st.papersOk ? '<span class="tag ok">مكتمل</span>' : x.attDone ? '<span class="tag warn">غير مكتمل</span>' : '<span class="tag">لم يُنفذ</span>'}</div>
      <div class="grid-2 ct-g">
        <div class="field"><label>عدد مظاريف الأسئلة</label>${inp("exams", x.id, "p.env", p.env, 'type="number" min="0" max="999"')}</div>
        <div class="field"><label>وقت فتح المظروف</label>${inp("exams", x.id, "p.openAt", p.openAt, 'type="time"')}</div>
        <div class="field"><label>فتحته (بحضور اللجنة)</label>${inp("exams", x.id, "p.openBy", p.openBy, 'maxlength="80" list="ct-team"')}</div>
        <div class="field"><label>عدد أوراق الأسئلة المسلّمة للجان</label>${inp("exams", x.id, "p.qCount", p.qCount, `type="number" min="0" max="9999" placeholder="المقيدات: ${st.n}"`)}</div>
        <div class="field"><label>عدد أوراق الإجابة المستلمة من اللجان</label>${inp("exams", x.id, "p.aCount", p.aCount, `type="number" min="0" max="9999" data-rr="1" placeholder="الحاضرات: ${st.present}"`)}
          ${mism ? `<span class="ct-late">⚠️ لا يطابق عدد الحاضرات (${st.present})</span>` : ""}</div>
        <div class="field"><label>سُلّمت أوراق الإجابة إلى (المصححة)</label>${inp("exams", x.id, "p.to", p.to || "", `maxlength="80" data-rr="1" placeholder="${e(x.teacher || "")}"`)}</div>
        <div class="field"><label>تاريخ التسليم للتصحيح</label>${inp("exams", x.id, "p.toAt", p.toAt, 'type="date"')}</div>
      </div>
      <div class="toolbar" style="margin:6px 0 0"><button class="btn btn-sm btn-outline" data-cta="form" data-kind="env" data-ref="${x.id}">🧾 محضر فتح المظاريف</button><button class="btn btn-sm btn-outline" data-cta="form" data-kind="handover" data-ref="${x.id}">🧾 محضر التسليم والاستلام</button></div>
    </div>`; }).join("")}</div>${teamList()}</div>`;
}
function vMakeup() {
  const sm = stById(); const A = C.D.absences.filter((a) => C.mkF === "all" || a.type === C.mkF);
  return `<div class="card"><h3>🔁 الاختبارات البديلة</h3>
    <p class="hint" style="margin-top:0">تُنشأ القائمة تلقائياً من رصد الغياب — لا حاجة لإعادة إدخال الأسماء. تُطبَّق أحكام الاختبار البديل وفق التعليمات المعتمدة.</p>
    <div class="toolbar"><select class="input" data-ctf="mkF"><option value="e" ${C.mkF === "e" ? "selected" : ""}>الغياب بعذر</option><option value="u" ${C.mkF === "u" ? "selected" : ""}>الغياب بدون عذر</option><option value="all" ${C.mkF === "all" ? "selected" : ""}>الكل</option></select>
      <button class="btn btn-sm btn-outline" data-cta="form" data-kind="makeup" data-ref="all">🧾 محضر الاختبارات البديلة</button></div>
    ${A.length ? `<div class="table-wrap"><table class="table ct-tbl"><thead><tr><th>الطالبة</th><th>المادة</th><th>تاريخ الغياب</th><th>النوع</th><th>الحالة</th><th>موعد البديل</th><th>ملاحظة</th></tr></thead><tbody>
      ${A.map((a) => { const s = sm.get(a.sid) || {}; const x = findEx(a.ex) || {}; return `<tr><td><b>${e(s.name || "—")}</b><br><small class="hint">${e(s.grade || "")} ${e(s.cls || "")}</small></td><td>${e(x.subject || "")}</td><td>${e(x.date || "")}</td><td>${a.type === "e" ? "بعذر" : "بدون عذر"}${a.reason ? `<br><small class="hint">${e(a.reason)}</small>` : ""}</td>
        <td>${sel("absences", a.id, "mk", a.mk || "none", Object.entries(MK), 'data-rr="1"')}</td><td>${inp("absences", a.id, "mkDate", a.mkDate, 'type="date"')}</td><td>${inp("absences", a.id, "mkNote", a.mkNote, 'maxlength="200"')}</td></tr>`; }).join("")}
      </tbody></table></div>` : `<div class="empty">لا توجد حالات غياب مسجلة لهذا الاختيار.</div>`}</div>`;
}
function vIncidents() {
  const sm = stById(); const I = C.D.incidents;
  const exOpts = [["", "— الاختبار —"], ...[...C.D.exams].sort(byDate).map((x) => [x.id, exName(x)])];
  return `<div class="card"><div class="row-between"><h3>⚠️ الملاحظات والمخالفات</h3>${ro() ? "" : `<button class="btn btn-sm" data-cta="add" data-coll="incidents">➕ توثيق حالة</button>`}</div>
    <div class="alert info">التوثيق هنا للتنظيم فقط؛ تُتبع في معالجة أي حالة الإجراءات والنماذج الرسمية المعتمدة.</div>
    ${I.length ? `<div class="ct-cards">${I.map((i) => { const ss = elig(findEx(i.ex) || { grades: [] }); return `<div class="ct-card">
      <div class="row-between"><b>${e(i.kind || "حالة")}</b><span>${del("incidents", i.id)}</span></div>
      <div class="grid-2 ct-g">
        <div class="field"><label>التاريخ والوقت</label><div class="ct-inline">${inp("incidents", i.id, "date", i.date, 'type="date"')}${inp("incidents", i.id, "time", i.time, 'type="time"')}</div></div>
        <div class="field"><label>النوع</label>${sel("incidents", i.id, "kind", i.kind, KINDS.map((k) => [k, k]), 'data-rr="1"')}</div>
        <div class="field"><label>الاختبار</label>${sel("incidents", i.id, "ex", i.ex, exOpts, 'data-rr="1"')}</div>
        <div class="field"><label>الطالبة (إن وجدت)</label>${sel("incidents", i.id, "sid", i.sid, [["", "— لا يوجد —"], ...ss.map((s) => [s.id, `${s.name} (${s.grade || ""} ${s.cls || ""})`])])}</div>
      </div>
      <div class="field"><label>وصف الحالة</label><textarea class="input" data-ct="incidents|${i.id}|desc" maxlength="1500" ${dis()}>${e(i.desc || "")}</textarea></div>
      <div class="field"><label>الإجراء المتخذ</label><textarea class="input" data-ct="incidents|${i.id}|act" maxlength="1500" ${dis()}>${e(i.act || "")}</textarea></div>
      <div class="row-between"><span class="hint">${sm.get(i.sid) ? e(sm.get(i.sid).name) : ""}</span><button class="btn btn-sm btn-outline" data-cta="form" data-kind="incident" data-ref="${i.id}">🧾 محضر الحالة</button></div>
    </div>`; }).join("")}</div>` : `<div class="empty">لم تُوثق أي حالة.</div>`}</div>`;
}

// ---------- المرحلة 3 ----------
function vGrading() {
  const X = [...C.D.exams].sort(byDate); const t = today();
  if (!X.length) return `<div class="card empty">أدخلي جدول الاختبارات أولاً.</div>`;
  return `<div class="card"><h3>✅ متابعة التصحيح والرصد</h3>
    <p class="hint" style="margin-top:0">الرصد الفعلي يتم في النظام الرسمي؛ هنا تتابعين المراحل فقط. اختاري المرحلة التي وصلت إليها كل مادة.</p>
    <div class="table-wrap"><table class="table ct-tbl"><thead><tr><th>المادة</th><th>المصححة</th><th>المرحلة</th><th>آخر موعد للرصد</th><th>ملاحظة / إجراء تصحيحي</th><th>الحالة</th></tr></thead><tbody>
    ${X.map((x) => { const g = C.D.grading[x.id] || {}; const stg = g.stage || "none"; const late = g.deadline && g.deadline < t && stg !== "noor"; const st = GS_ST[stg];
      return `<tr class="${late ? "ct-row-late" : ""}"><td><b>${e(exName(x))}</b><br><small class="hint">${e(x.date || "")}</small></td>
        <td>${inp("grading", x.id, "teacher", g.teacher ?? x.teacher ?? "", 'maxlength="80"')}</td>
        <td>${sel("grading", x.id, "stage", stg, Object.entries(GS), 'data-rr="1"')}${g.at ? `<br><small class="hint">آخر تحديث: ${e(H.fmtHijri(g.at))}</small>` : ""}</td>
        <td>${inp("grading", x.id, "deadline", g.deadline, 'type="date" data-rr="1"')}</td>
        <td>${inp("grading", x.id, "note", g.note, 'maxlength="300"')}</td>
        <td><span class="tag ${late ? "danger" : ST_CLS[st]}">${late ? "متأخرة" : ST[st]}</span></td></tr>`; }).join("")}
    </tbody></table></div>
    <div class="toolbar" style="margin:12px 0 0"><button class="btn btn-sm btn-outline" data-cta="print" data-kind="grading">🖨️ سجل متابعة التصحيح والرصد</button>
      <button class="btn btn-sm btn-outline" data-cta="print" data-kind="grade-review">🖨️ قائمة مراجعة الدرجات</button></div></div>`;
}

// ---------- المرحلة 4 ----------
function vMeetings() {
  const M = C.D.meetings;
  return `<div class="card"><div class="row-between"><h3>🗣️ الاجتماعات والتوصيات</h3>${ro() ? "" : `<button class="btn btn-sm" data-cta="add" data-coll="meetings">➕ اجتماع</button>`}</div>
    ${M.length ? `<div class="ct-cards">${M.map((m) => `<div class="ct-card">
      <div class="row-between"><b>${e(m.title || "اجتماع")}</b>${del("meetings", m.id)}</div>
      <div class="grid-2 ct-g"><div class="field"><label>العنوان</label>${inp("meetings", m.id, "title", m.title, 'maxlength="120" data-rr="1"')}</div>
        <div class="field"><label>التاريخ</label>${inp("meetings", m.id, "date", m.date, 'type="date" data-rr="1"')}${dateHint(m.date)}</div></div>
      <div class="field"><label>الحاضرات (اسم في كل سطر — تُضاف عضوات اللجنة تلقائياً إن تُرك فارغاً)</label><textarea class="input" data-ct="meetings|${m.id}|att" maxlength="2000" ${dis()}>${e(m.att || "")}</textarea></div>
      <div class="field"><label>ما تمت مناقشته</label><textarea class="input" data-ct="meetings|${m.id}|notes" maxlength="3000" ${dis()}>${e(m.notes || "")}</textarea></div>
      <div class="field"><label>التوصيات (توصية في كل سطر)</label><textarea class="input" data-ct="meetings|${m.id}|recs" maxlength="3000" ${dis()}>${e(m.recs || "")}</textarea></div>
      <button class="btn btn-sm btn-outline" data-cta="form" data-kind="meeting" data-ref="${m.id}">🧾 محضر الاجتماع</button></div>`).join("")}</div>` : `<div class="empty">لم يُسجل أي اجتماع.</div>`}</div>`;
}
function vFinal(s) {
  return `<div class="card"><h3>📑 التقرير الختامي لأعمال الكنترول</h3>
    <p>يُنشأ التقرير تلقائياً من كل البيانات المدخلة (الاختبارات، الحضور، البديل، الأوراق، التصحيح، المهام، التوصيات). يفتح في المحرر لتعديله قبل الحفظ والطباعة.</p>
    <div class="stats ct-mini">${[["الإنجاز", s.overall + "%"], ["اختبارات منفذة", s.done.length], ["طالبات اختُبرن", s.tested], ["مواد رُصدت", s.grDone]].map(([l, n]) => `<div class="stat"><div class="stat-num">${n}</div><div class="stat-label">${l}</div></div>`).join("")}</div>
    <div class="toolbar"><button class="btn" data-cta="form" data-kind="final" data-ref="-">📑 إنشاء التقرير الختامي</button>
      <button class="btn btn-outline" data-cta="form" data-kind="close" data-ref="-">🧾 محضر إغلاق أعمال الاختبارات</button></div></div>`;
}

// ---------------- المحاضر والنماذج ----------------
function formsView() {
  const X = [...C.D.exams].sort(byDate);
  const exSel = (k) => `<select class="input" id="fm-${k}">${X.map((x) => `<option value="${x.id}">${e((x.date || "") + " — " + exName(x))}</option>`).join("")}</select>`;
  const days = [...new Set(X.map((x) => x.date).filter(Boolean))].sort();
  const card = (k, ico, name, picker, hint) => `<div class="ct-card"><b>${ico} ${name}</b><div class="hint">${hint}</div>
    <div class="ct-inline" style="margin-top:8px">${picker || ""}<button class="btn btn-sm" data-cta="form-pick" data-kind="${k}">إنشاء</button></div></div>`;
  return `<div class="card"><h3>🧾 المحاضر والسجلات</h3>
    <div class="alert info">تُعبّأ المحاضر تلقائياً من البيانات المدخلة، وتفتح في محرر قابل للتعديل قبل الحفظ والطباعة. هذه صيغ تنظيمية مساندة — إن توفر لديكِ النموذج الرسمي المعتمد من إدارة التعليم فطابقي الصيغة معه قبل الاعتماد.</div>
    <div class="ct-cards ct-forms">
      ${card("env", "📨", "محضر فتح مظاريف الأسئلة", X.length ? exSel("env") : "", "يتضمن بيانات الاختبار وعدد المظاريف ووقت الفتح وعضوات اللجنة.")}
      ${card("handover", "🔄", "محضر تسليم واستلام أوراق الأسئلة والإجابة", X.length ? exSel("handover") : "", "أعداد كل لجنة تُحسب تلقائياً من التوزيع والحضور.")}
      ${card("daily", "📆", "محضر سير الاختبارات اليومي", days.length ? `<select class="input" id="fm-daily">${days.map((d) => `<option value="${d}" ${d === today() ? "selected" : ""}>${e(dayName(d) + " " + d)}</option>`).join("")}</select>` : "", "اختبارات اليوم والحضور والغياب والملاحظات.")}
      ${card("incident", "⚠️", "محضر حالة غش أو مخالفة", C.D.incidents.length ? `<select class="input" id="fm-incident">${C.D.incidents.map((i) => `<option value="${i.id}">${e((i.date || "") + " — " + (i.kind || ""))}</option>`).join("")}</select>` : "", "من الحالات الموثقة في المرحلة 2.")}
      ${card("absence", "🚫", "محضر غياب الطالبات", X.length ? exSel("absence") : "", "قائمة الغائبات للاختبار مع نوع الغياب.")}
      ${card("makeup", "🔁", "محضر الاختبارات البديلة", "", "كل حالات الغياب بعذر وموعد البديل وحالته.")}
      ${card("close", "🔒", "محضر إغلاق أعمال الاختبارات", "", "ملخص ختامي بالأرقام وتوقيعات اللجنة.")}
      ${card("meeting", "🗣️", "سجل الاجتماعات والتوصيات", C.D.meetings.length ? `<select class="input" id="fm-meeting">${C.D.meetings.map((m) => `<option value="${m.id}">${e((m.date || "") + " — " + (m.title || "اجتماع"))}</option>`).join("")}</select>` : "", "من الاجتماعات المسجلة في المرحلة 4.")}
    </div></div>`;
}

// ---------------- التقارير والكشوف ----------------
function reportsView(s) {
  const X = [...C.D.exams].sort(byDate);
  const btn = (kind, label, ref = "") => `<button class="btn btn-sm btn-outline" data-cta="print" data-kind="${kind}" ${ref ? `data-ref="${ref}"` : ""}>${label}</button>`;
  return `<div class="card"><h3>📊 التقارير</h3>
      <div class="toolbar"><button class="btn" data-cta="form" data-kind="final" data-ref="-">📑 التقرير الختامي (تلقائي)</button>
      <button class="btn btn-outline" data-cta="form" data-kind="daily" data-ref="${today()}">📆 الملخص اليومي</button>
      <button class="btn btn-navy" data-cta="excel">📊 تصدير كل البيانات Excel</button></div>
      <p class="hint" style="margin:0">لحفظ أي تقرير PDF: اختاري «حفظ كـ PDF» من نافذة الطباعة.</p></div>
    <div class="card"><h3>🖨️ الكشوف الجاهزة للطباعة</h3>
      <div class="toolbar">${btn("seats", "كشوف اللجان وأرقام الجلوس")}${btn("sched-st", "جدول الاختبارات للطالبات")}${btn("sched-staff", "جدول المعلمات والمراقبات")}${btn("team", "تشكيل لجنة الكنترول")}
        ${btn("absences", "كشف الغائبات")}${btn("makeups", "كشف الاختبارات البديلة")}${btn("grading", "سجل متابعة التصحيح والرصد")}${btn("grade-review", "قائمة مراجعة الدرجات")}${btn("tasks", "سجل المهام")}${btn("stats", "إحصائية أعمال الاختبارات")}</div>
      ${X.length ? `<div class="ct-inline"><label class="hint">كشف الحضور والتوقيع لاختبار:</label>${examPicker(X[0].id, "_sheet").replace('data-ctf="_sheet"', 'id="rp-sheet"')}<button class="btn btn-sm" data-cta="print-sheet">🖨️ طباعة</button></div>` : ""}</div>
    <div class="card"><h3>💾 النسخ الاحتياطي</h3>
      <p class="hint" style="margin-top:0">نسخة كاملة من بيانات هذا الفصل في ملف واحد. احفظيه في مكان آمن لأنه يحتوي بيانات الطالبات.</p>
      <div class="toolbar" style="margin:0"><button class="btn btn-outline" data-cta="backup">⬇️ تنزيل نسخة احتياطية</button>
      ${C.cur.status === "closed" ? "" : `<label class="btn btn-ghost">⬆️ استعادة من نسخة احتياطية<input type="file" accept=".json,application/json" data-ctfile="restore" hidden></label>`}</div></div>`;
}

// ---------------- الأرشيف والشواهد ----------------
function termDocs() {
  const id = C.cur.id;
  return {
    reports: H.reports().filter((r) => r.section === "control" && r.folderId === id && !r.deleted),
    files: H.files().filter((f) => f.section === "control" && f.folderId === id && !f.deleted),
  };
}
function archiveView() {
  const d = termDocs(); const q = nrm(C.docQ);
  const rs = d.reports.filter((r) => !q || nrm(r.title).includes(q)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const fs = d.files.filter((f) => !q || nrm(f.name + " " + (f.note || "")).includes(q)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const years = {};
  C.terms.forEach((t) => { (years[t.year] ||= []).push(t); });
  return `<div class="card"><div class="row-between"><h3>📂 محاضر وشواهد هذا الفصل</h3>
      ${ro() ? "" : `<button class="btn btn-sm" data-action="upload" data-sec="control" data-folder="${C.cur.id}" data-year="${e(C.cur.year)}">⬆️ رفع مرفقات / صور / شواهد</button>`}</div>
      <input class="input" data-ctf="docQ" placeholder="🔎 بحث في المحاضر والمرفقات" value="${e(C.docQ)}" style="margin-bottom:12px">
      <div class="section-title" style="font-size:17px">المحاضر والتقارير المحفوظة (${rs.length})</div>
      ${rs.length ? `<div class="file-list">${rs.map((r) => H.reportRow(r)).join("")}</div>` : `<p class="hint">لا توجد محاضر محفوظة بعد. أنشئي محضراً من «المحاضر والنماذج» ثم اضغطي «حفظ».</p>`}
      <div class="section-title" style="font-size:17px;margin-top:18px">المرفقات والشواهد (${fs.length})</div>
      ${fs.length ? `<div class="file-list">${fs.map((f) => H.fileRow(f)).join("")}</div>` : `<p class="hint">لا توجد مرفقات بعد.</p>`}
    </div>
    <div class="card"><h3>🗄️ أرشيف الأعوام والفصول</h3>
      ${Object.keys(years).sort((a, b) => b.localeCompare(a)).map((y) => `<div class="section-title" style="font-size:17px">العام الدراسي ${e(y)}هـ</div>
        <div class="file-list">${years[y].map((t) => `<div class="file-row"><div class="file-icon ft-report">🗃️</div><div class="file-info"><div class="file-name">${e(t.title)}</div>
          <div class="file-meta"><span>${e(TERMS[t.term] || "")}</span>${t.status === "closed" ? '<span class="tag warn">🔒 مغلق</span>' : '<span class="tag ok">مفتوح</span>'}${t.id === C.cur.id ? '<span class="tag">المعروض الآن</span>' : ""}</div></div>
          <div class="file-actions">${t.id === C.cur.id ? "" : `<button class="btn btn-sm btn-outline" data-cta="open-term" data-id="${t.id}">فتح</button>`}</div></div>`).join("")}</div>`).join("")}
      <div class="toolbar" style="margin:14px 0 0">
        ${C.cur.status === "closed" ? `<button class="btn btn-outline" data-cta="reopen-term">🔓 إعادة فتح ملف هذا الفصل للتعديل</button>` : ""}
        <button class="btn btn-ghost" data-cta="delete-term">🗑️ حذف ملف هذا الفصل نهائياً</button></div></div>
    <details class="card"><summary><b>🕘 سجل العمليات</b></summary>
      <div class="ct-log">${C.D.log.slice(0, 80).map((l) => `<div><span class="hint">${e(H.fmtDate(l.t))}</span> — ${e(l.m)}</div>`).join("") || '<p class="hint">لا يوجد.</p>'}</div></details>`;
}

// ---------------- توليد المحاضر (نص قابل للتعديل) ----------------
const signRows = (extra = 3) => {
  const m = C.D.team.filter((x) => x.name);
  const rows = m.map((x, i) => row(i + 1, x.name, x.role || "", ""));
  for (let i = 0; i < extra; i++) rows.push(row(m.length + i + 1, "", "", ""));
  return ["| م | الاسم | الصفة | التوقيع |", ...rows];
};
const head = () => [`${C.D.info.period || "أعمال الاختبارات"} — ${termLabel(C.cur)}`, ""];
const exInfo = (x, st) => ["| البيان | التفاصيل |", row("المادة", x.subject || ""), row("الصفوف", (x.grades || []).join("، ") || "جميع الصفوف"), row("اليوم والتاريخ", x.date ? `${dayName(x.date)} ${hij(x.date)} الموافق ${x.date}` : ""), row("الفترة", SLOTS[x.slot] || ""), row("عدد الطالبات المقيدات", st.n)];
function genForm(kind, ref) {
  const D = C.D; const sm = stById();
  if (kind === "env") {
    const x = findEx(ref); if (!x) return null; const st = exStat(x); const p = x.p || {};
    return { title: `محضر فتح مظاريف الأسئلة — ${exName(x)}`, date: x.date, content: [...head(),
      "أولاً: بيانات الاختبار", ...exInfo(x, st), row("عدد مظاريف الأسئلة", p.env || ""), row("وقت فتح المظروف", p.openAt || ""), row("فتحته", p.openBy || ""), "",
      "ثانياً: إثبات الحال",
      `في يوم ${dayName(x.date) || "........"} الموافق ${hij(x.date) || "........"}، وفي تمام الساعة ${p.openAt || "........"}، تم فتح مظروف/مظاريف أسئلة مادة (${x.subject || "........"}) بحضور الموقعات أدناه، بعد التأكد من سلامة المظروف وأختامه.`,
      "حالة المظروف عند الفتح: ............................", "ملاحظات: ............................", "",
      "ثالثاً: الحاضرات", ...signRows()].join("\n") };
  }
  if (kind === "handover") {
    const x = findEx(ref); if (!x) return null; const st = exStat(x); const p = x.p || {};
    const absIds = new Set(st.abs.map((a) => a.sid));
    const per = {}; elig(x).forEach((s) => { const k = s.room || ""; per[k] ||= { n: 0, pr: 0 }; per[k].n++; if (!absIds.has(s.id)) per[k].pr++; });
    const rooms = Object.keys(per).sort((a, b) => roomName(a).localeCompare(roomName(b), "ar"));
    return { title: `محضر تسليم واستلام أوراق الأسئلة والإجابة — ${exName(x)}`, date: x.date, content: [...head(),
      "أولاً: بيانات الاختبار", ...exInfo(x, st), "",
      "ثانياً: تسليم أوراق الأسئلة للجان واستلام أوراق الإجابة",
      "| اللجنة | الملاحِظة | المقيدات | أوراق أسئلة مسلّمة | الحاضرات | أوراق إجابة مستلمة | توقيع الملاحِظة |",
      ...rooms.map((k) => row(roomName(k), (D.rooms.find((r) => r.id === k) || {}).obs || "", per[k].n, "", x.attDone ? per[k].pr : "", "", "")),
      row("المجموع", "", st.n, p.qCount || "", x.attDone ? st.present : "", p.aCount || "", ""), "",
      "ثالثاً: تسليم أوراق الإجابة للتصحيح",
      "| البيان | التفاصيل |", row("عدد أوراق الإجابة", p.aCount || ""), row("سُلّمت إلى", p.to || x.teacher || ""), row("تاريخ التسليم", p.toAt ? `${dayName(p.toAt)} ${hij(p.toAt)}` : ""), row("توقيع المستلمة", ""), "",
      "رابعاً: لجنة الكنترول", ...signRows(1)].join("\n") };
  }
  if (kind === "daily" || kind === "absence-day") {
    const d = ref || today(); const ds = dailyStats(d);
    const absRows = []; ds.list.forEach((p) => p.abs.forEach((a) => { const s = sm.get(a.sid) || {}; absRows.push(row(absRows.length + 1, s.name || "", `${s.grade || ""} ${s.cls || ""}`, roomName(s.room), p.x.subject || "", a.type === "e" ? "بعذر" : "بدون عذر", a.reason || "")); }));
    const inc = D.incidents.filter((i) => i.date === d);
    const absTable = ["| م | اسم الطالبة | الصف / الفصل | اللجنة | المادة | نوع الغياب | السبب |", ...(absRows.length ? absRows : [row("-", "لا يوجد غياب", "", "", "", "", "")])];
    if (kind === "absence-day") return { title: `محضر غياب الطالبات — ${dayName(d)} ${d}`, date: d, content: [...head(), `اليوم: ${dayName(d)} ${hij(d)} الموافق ${d}`, "", "أولاً: الغائبات", ...absTable, "", "ثانياً: الإجراء", "- ", "", "ثالثاً: لجنة الكنترول", ...signRows(1)].join("\n") };
    return { title: `محضر سير الاختبارات اليومي — ${dayName(d)} ${d}`, date: d, content: [...head(),
      `اليوم: ${dayName(d)} ${hij(d)} الموافق ${d}`, "",
      "أولاً: الاختبارات المنفذة",
      "| المادة | الصفوف | الفترة | المقيدات | الحاضرات | غياب بعذر | غياب بدون عذر | الأوراق |",
      ...(ds.list.length ? ds.list.map((p) => row(p.x.subject || "", (p.x.grades || []).join("، ") || "الكل", SLOTS[p.x.slot] || "", p.n, p.x.attDone ? p.present : "لم يُرصد", p.ae, p.au, p.papersOk ? "مكتملة" : "")) : [row("لا توجد اختبارات", "", "", "", "", "", "", "")]), "",
      "ثانياً: الغائبات", ...absTable, "",
      "ثالثاً: الملاحظات والمخالفات",
      "| م | الوقت | النوع | الوصف | الإجراء |", ...(inc.length ? inc.map((i, n) => row(n + 1, i.time || "", i.kind || "", i.desc || "", i.act || "")) : [row("-", "", "لا يوجد", "", "")]), "",
      "رابعاً: ملاحظات عامة على سير الاختبارات", "- ", "",
      "خامساً: لجنة الكنترول", ...signRows(1)].join("\n") };
  }
  if (kind === "absence") {
    const x = findEx(ref); if (!x) return null; const st = exStat(x);
    return { title: `محضر غياب الطالبات — ${exName(x)}`, date: x.date, content: [...head(),
      "أولاً: بيانات الاختبار", ...exInfo(x, st), row("عدد الحاضرات", x.attDone ? st.present : "لم يُعتمد الرصد"), row("الغياب بعذر", st.ae), row("الغياب بدون عذر", st.au), "",
      "ثانياً: الغائبات", "| م | اسم الطالبة | الصف / الفصل | رقم الجلوس | اللجنة | نوع الغياب | السبب |",
      ...(st.abs.length ? st.abs.map((a, i) => { const s = sm.get(a.sid) || {}; return row(i + 1, s.name || "", `${s.grade || ""} ${s.cls || ""}`, s.seat || "", roomName(s.room), a.type === "e" ? "بعذر" : "بدون عذر", a.reason || ""); }) : [row("-", "لا يوجد غياب", "", "", "", "", "")]), "",
      "ثالثاً: لجنة الكنترول", ...signRows(1)].join("\n") };
  }
  if (kind === "makeup") {
    const A = D.absences.filter((a) => a.type === "e");
    return { title: `محضر الاختبارات البديلة — ${termLabel(C.cur)}`, date: today(), content: [...head(),
      "أولاً: الإحصائية", "| البيان | العدد |", row("حالات الغياب بعذر", A.length), row("بديل منفذ", A.filter((a) => a.mk === "done").length), row("بديل مجدول", A.filter((a) => a.mk === "sched").length), row("لم يُجدول", A.filter((a) => (a.mk || "none") === "none").length), "",
      "ثانياً: البيان التفصيلي", "| م | اسم الطالبة | الصف / الفصل | المادة | تاريخ الاختبار الأصلي | سبب الغياب | موعد البديل | الحالة |",
      ...(A.length ? A.map((a, i) => { const s = sm.get(a.sid) || {}; const x = findEx(a.ex) || {}; return row(i + 1, s.name || "", `${s.grade || ""} ${s.cls || ""}`, x.subject || "", x.date || "", a.reason || "", a.mkDate || "", MK[a.mk || "none"]); }) : [row("-", "لا يوجد", "", "", "", "", "", "")]), "",
      "ثالثاً: لجنة الكنترول", ...signRows(1)].join("\n") };
  }
  if (kind === "incident") {
    const i = D.incidents.find((x) => x.id === ref); if (!i) return null; const x = findEx(i.ex) || {}; const s = sm.get(i.sid) || {};
    return { title: `محضر ${i.kind || "حالة"} — ${i.date || ""}`, date: i.date, content: [...head(),
      "أولاً: بيانات الحالة", "| البيان | التفاصيل |", row("نوع الحالة", i.kind || ""), row("اليوم والتاريخ", i.date ? `${dayName(i.date)} ${hij(i.date)} الموافق ${i.date}` : ""), row("الوقت", i.time || ""), row("الاختبار", x.subject ? exName(x) : ""),
      row("اسم الطالبة", s.name || ""), row("الصف / الفصل", s.name ? `${s.grade || ""} ${s.cls || ""}` : ""), row("اللجنة", s.name ? roomName(s.room) : ""), "",
      "ثانياً: وصف الحالة", i.desc || "- ", "",
      "ثالثاً: الإجراء المتخذ", i.act || "- ", "",
      "رابعاً: الشهود والتوقيعات", ...signRows(2)].join("\n") };
  }
  if (kind === "meeting") {
    const m = D.meetings.find((x) => x.id === ref); if (!m) return null;
    const att = (m.att || "").split("\n").map((x) => x.trim()).filter(Boolean);
    const recs = (m.recs || "").split("\n").map((x) => x.trim()).filter(Boolean);
    return { title: `محضر اجتماع — ${m.title || "لجنة الاختبارات"}`, date: m.date, content: [...head(),
      "أولاً: بيانات الاجتماع", "| البيان | التفاصيل |", row("الموضوع", m.title || ""), row("اليوم والتاريخ", m.date ? `${dayName(m.date)} ${hij(m.date)} الموافق ${m.date}` : ""), "",
      "ثانياً: الحاضرات", ...(att.length ? ["| م | الاسم | التوقيع |", ...att.map((a, n) => row(n + 1, a, ""))] : signRows(2)), "",
      "ثالثاً: ما تمت مناقشته", ...((m.notes || "").split("\n").filter((l) => l.trim()).map((l) => "- " + l.trim())), "",
      "رابعاً: التوصيات", "| م | التوصية | المسؤولة | موعد التنفيذ |", ...(recs.length ? recs.map((r, n) => row(n + 1, r, "", "")) : [row(1, "", "", ""), row(2, "", "", "")])].join("\n") };
  }
  if (kind === "close" || kind === "final") return kind === "final" ? finalReport() : closeMinute();
  return null;
}
function closeMinute() {
  const s = stats();
  return { title: `محضر إغلاق أعمال الاختبارات — ${termLabel(C.cur)}`, date: today(), content: [...head(),
    `في يوم ${dayName(today())} الموافق ${hij(today())}، اجتمعت لجنة الكنترول لإغلاق أعمال ${C.D.info.period || "الاختبارات"}، وتمت مراجعة ما يلي:`, "",
    "| البيان | العدد / الحالة |", row("الاختبارات المنفذة", `${s.done.length} من ${C.D.exams.length}`), row("مجموع حضور الطالبات في الاختبارات", s.tested),
    row("حالات الغياب بعذر / بدون عذر", `${s.absE} / ${s.absU}`), row("الاختبارات البديلة المنفذة / المعلقة", `${s.mkDone} / ${s.mkPend}`),
    row("المواد المرصودة درجاتها", `${s.grDone} من ${C.D.exams.length}`), row("الملاحظات والمخالفات الموثقة", C.D.incidents.length), row("المهام المنجزة", `${s.tDone} من ${C.D.tasks.length}`), row("نسبة إنجاز أعمال الكنترول", s.overall + "%"), "",
    "وبناءً عليه تُغلق أعمال الاختبارات، وتُحفظ المحاضر والسجلات في الأرشيف.", "",
    "ملاحظات:", "- ", "", "لجنة الكنترول:", ...signRows(1)].join("\n") };
}
function finalReport() {
  const s = stats(); const D = C.D; const sm = stById();
  const byG = {};
  D.students.forEach((st) => { const g = st.grade || "غير محدد"; byG[g] ||= { n: 0, e: 0, u: 0 }; byG[g].n++; });
  D.absences.forEach((a) => { const g = (sm.get(a.sid) || {}).grade || "غير محدد"; byG[g] ||= { n: 0, e: 0, u: 0 }; byG[g][a.type]++; });
  const kinds = {}; D.incidents.forEach((i) => { kinds[i.kind || "أخرى"] = (kinds[i.kind || "أخرى"] || 0) + 1; });
  const recs = D.meetings.flatMap((m) => (m.recs || "").split("\n").map((x) => x.trim()).filter(Boolean));
  const t = [...head(),
    "أولاً: بيانات عامة", "| البيان | التفاصيل |", row("المدرسة", D.info.school || ""), row("الفترة", `${D.info.start ? hij(D.info.start) : "...."} — ${D.info.end ? hij(D.info.end) : "...."}`),
    row("عدد الطالبات", D.students.length), row("عدد اللجان", D.rooms.length), row("عدد عضوات لجنة الكنترول", D.team.length), row("عدد الاختبارات في الجدول", D.exams.length), "",
    "ثانياً: إحصائية تنفيذ الاختبارات", "| البيان | العدد |", row("الاختبارات المنفذة", s.done.length), row("مجموع حضور الطالبات في الاختبارات", s.tested), row("الغياب بعذر", s.absE), row("الغياب بدون عذر", s.absU),
    row("الاختبارات البديلة المنفذة", s.mkDone), row("الاختبارات البديلة المعلقة", s.mkPend), row("الملاحظات والمخالفات الموثقة", D.incidents.length), "",
    "ثالثاً: الحضور والغياب حسب الصف", "| الصف | عدد الطالبات | غياب بعذر | غياب بدون عذر |", ...Object.keys(byG).sort((a, b) => a.localeCompare(b, "ar")).map((g) => row(g, byG[g].n, byG[g].e, byG[g].u)), "",
    "رابعاً: الاختبارات", "| المادة | التاريخ | المقيدات | الحاضرات | الغياب | التصحيح والرصد |", ...s.per.slice(0, 80).map((p) => row(exName(p.x), p.x.date || "", p.n, p.x.attDone ? p.present : "لم يُرصد", p.abs.length, GS[(D.grading[p.x.id] || {}).stage || "none"])), "",
    "خامساً: الملاحظات والمخالفات (حسب النوع)", "| النوع | العدد |", ...(Object.keys(kinds).length ? Object.entries(kinds).map(([k, n]) => row(k, n)) : [row("لا يوجد", 0)]), "",
    "سادساً: إنجاز المهام حسب المرحلة", "| المرحلة | المنجز | الإجمالي | النسبة |", ...s.phases.map((p, i) => row(PHASES[i].name, p.done, p.total, p.pct + "%")), row("الإجمالي", "", "", s.overall + "%"), "",
    "سابعاً: أبرز الإيجابيات", "- ", "",
    "ثامناً: الصعوبات والمعالجات", "- ", "",
    "تاسعاً: التوصيات", ...(recs.length ? recs.map((r) => "- " + r) : ["- "])].join("\n");
  return { title: `التقرير الختامي لأعمال الكنترول — ${termLabel(C.cur)}`, date: today(), content: t.length > 19500 ? t.slice(0, 19500) : t };
}
function openForm(kind, ref) {
  const f = genForm(kind, ref);
  if (!f) { H.toast("اختاري العنصر المطلوب أولاً (أضيفي البيانات في المرحلة المناسبة).", "err"); return; }
  if (f.content.length > 19500) f.content = f.content.slice(0, 19500);
  H.newReport({ section: "control", folderId: C.cur.id, title: clip(f.title, 150), rtype: "daily", date: f.date || today(), year: C.cur.year, school: C.D.info.school || "", content: f.content });
  H.toast("راجعي المحضر وعدّليه، ثم «حفظ» لأرشفته أو «حفظ وطباعة».");
}

// ---------------- الطباعة المباشرة للكشوف ----------------
const tbl = (h, rows) => `<table class="print-table"><thead><tr>${h.map((x) => `<th>${e(x)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${e(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const ph = (t) => `<div class="print-line ph-h">${e(t)}</div>`;
function doPrint(title, body, signs) {
  const pa = document.getElementById("print-area");
  pa.innerHTML = `<div class="print-doc">${H.officialHead(title, `${C.D.info.period || ""} — ${termLabel(C.cur)}`, [C.D.info.school ? e(C.D.info.school) : "", "تاريخ الطباعة: " + e(H.fmtHijri(Date.now()))])}
    <div class="print-body">${body}</div>
    ${signs === false ? "" : `<div class="print-sign">${(signs || ["رئيسة لجنة الكنترول", "مديرة المدرسة"]).map((l) => `<div class="ps"><b>${e(l)}</b><span>الاسم: ............................</span><span>التوقيع: ..................</span></div>`).join("")}</div>`}<div class="ph-foot"></div></div>`;
  H.toast("لحفظه PDF: اختاري «حفظ كـ PDF» من نافذة الطباعة.");
  const img = pa.querySelector(".ph-logo"); let done = false;
  const go = () => { if (!done) { done = true; setTimeout(() => window.print(), 200); } };
  if (img && !img.complete) { img.onload = img.onerror = go; setTimeout(go, 2500); } else go();
}
function printKind(kind, ref) {
  const D = C.D; const sm = stById(); const X = [...D.exams].sort(byDate);
  if (kind === "seats") {
    const rooms = [...D.rooms, { id: "", name: "غير موزعات" }];
    const parts = rooms.map((r) => { const L = D.students.filter((s) => (s.room || "") === r.id).sort((a, b) => String(a.seat || "").localeCompare(String(b.seat || ""), "ar", { numeric: true })); if (!L.length) return ""; return `<div class="ct-pb">${ph(`${r.name || "لجنة"}${r.place ? " — " + r.place : ""} (${L.length} طالبة)`)}${tbl(["م", "رقم الجلوس", "اسم الطالبة", "الصف", "الفصل"], L.map((s, i) => [i + 1, s.seat || "", s.name, s.grade || "", s.cls || ""]))}</div>`; }).join("");
    return doPrint("كشوف اللجان وأرقام الجلوس", parts || ph("لا توجد طالبات."), false);
  }
  if (kind === "att-sheet") {
    const x = findEx(ref || document.getElementById("rp-sheet")?.value); if (!x) return;
    const st = exStat(x); const absBy = new Map(st.abs.map((a) => [a.sid, a]));
    const groups = {}; elig(x).forEach((s) => { (groups[s.room || ""] ||= []).push(s); });
    const parts = Object.keys(groups).sort((a, b) => roomName(a).localeCompare(roomName(b), "ar")).map((k) => `<div class="ct-pb">${ph(`${roomName(k)} — ${exName(x)} — ${dayName(x.date)} ${hij(x.date)}`)}${tbl(["م", "رقم الجلوس", "اسم الطالبة", "الصف / الفصل", "الحالة", "توقيع الطالبة"], groups[k].sort((a, b) => String(a.seat || "").localeCompare(String(b.seat || ""), "ar", { numeric: true })).map((s, i) => { const a = absBy.get(s.id); return [i + 1, s.seat || "", s.name, `${s.grade || ""} ${s.cls || ""}`, a ? (a.type === "e" ? "غائبة بعذر" : "غائبة") : "", ""]; }))}</div>`).join("");
    return doPrint("كشف الحضور والتوقيع", parts, ["الملاحِظة", "رئيسة لجنة الكنترول"]);
  }
  if (kind === "sched-st" || kind === "sched-staff") {
    const staff = kind === "sched-staff";
    const h = ["اليوم", "التاريخ الهجري", "الميلادي", "الفترة", "المادة", "الصفوف", "الزمن"].concat(staff ? ["معلمة المادة", "المراقبات"] : []);
    return doPrint(staff ? "جدول الاختبارات — للمعلمات والمراقبات" : "جدول الاختبارات", tbl(h, X.map((x) => [dayName(x.date), hij(x.date), x.date || "", SLOTS[x.slot] || "", x.subject || "", (x.grades || []).join("، ") || "الكل", [x.start, x.dur].filter(Boolean).join(" — ")].concat(staff ? [x.teacher || "", x.observers || ""] : []))), staff ? undefined : ["مديرة المدرسة"]);
  }
  if (kind === "team") return doPrint("تشكيل لجنة الاختبارات وتوزيع المهام", tbl(["م", "الاسم", "الصفة", "المهام المسندة", "التوقيع بالعلم"], D.team.map((m, i) => [i + 1, m.name || "", m.role || "", m.task || "", ""])), ["مديرة المدرسة"]);
  if (kind === "tasks") return doPrint("سجل مهام أعمال الكنترول", PHASES.map((p) => ph(`المرحلة ${p.n}: ${p.name}`) + tbl(["م", "المهمة", "المسؤولة", "الموعد", "الحالة", "ملاحظة"], D.tasks.filter((t) => t.ph === p.id).map((t, i) => [i + 1, t.title, t.owner || "", t.due ? hij(t.due) : "", ST[t.st], t.note || ""]))).join(""));
  if (kind === "absences") return doPrint("كشف الطالبات الغائبات عن الاختبارات", tbl(["م", "اسم الطالبة", "الصف / الفصل", "اللجنة", "المادة", "التاريخ", "النوع", "السبب"], D.absences.map((a, i) => { const s = sm.get(a.sid) || {}; const x = findEx(a.ex) || {}; return [i + 1, s.name || "", `${s.grade || ""} ${s.cls || ""}`, roomName(s.room), x.subject || "", x.date || "", a.type === "e" ? "بعذر" : "بدون عذر", a.reason || ""]; })));
  if (kind === "makeups") return doPrint("كشف الاختبارات البديلة", tbl(["م", "اسم الطالبة", "الصف / الفصل", "المادة", "تاريخ الغياب", "موعد البديل", "الحالة", "ملاحظة"], D.absences.filter((a) => a.type === "e").map((a, i) => { const s = sm.get(a.sid) || {}; const x = findEx(a.ex) || {}; return [i + 1, s.name || "", `${s.grade || ""} ${s.cls || ""}`, x.subject || "", x.date || "", a.mkDate || "", MK[a.mk || "none"], a.mkNote || ""]; })));
  if (kind === "grading") return doPrint("سجل متابعة التصحيح والرصد", tbl(["م", "المادة", "التاريخ", "المصححة", "المرحلة", "آخر موعد", "ملاحظة"], X.map((x, i) => { const g = D.grading[x.id] || {}; return [i + 1, exName(x), x.date || "", g.teacher || x.teacher || "", GS[g.stage || "none"], g.deadline || "", g.note || ""]; })));
  if (kind === "grade-review") return doPrint("قائمة مراجعة الدرجات", tbl(["م", "المادة", "المصححة", "اكتمال التصحيح", "مراجعة الجمع والنقل", "مطابقة المرصود مع الأوراق", "توقيع المراجِعة"], X.map((x, i) => [i + 1, exName(x), (D.grading[x.id] || {}).teacher || x.teacher || "", "", "", "", ""])), ["مسؤولة المراجعة", "رئيسة لجنة الكنترول"]);
  if (kind === "stats") {
    const s = stats();
    return doPrint("إحصائية أعمال الاختبارات", tbl(["البيان", "العدد"], [["الاختبارات المنفذة", `${s.done.length} من ${D.exams.length}`], ["مجموع حضور الطالبات", s.tested], ["الغياب بعذر", s.absE], ["الغياب بدون عذر", s.absU], ["البديل المنفذ", s.mkDone], ["البديل المعلق", s.mkPend], ["المواد المرصودة", `${s.grDone} من ${D.exams.length}`], ["الملاحظات والمخالفات", D.incidents.length], ["المهام المنجزة", `${s.tDone} من ${D.tasks.length}`], ["نسبة الإنجاز", s.overall + "%"]])
      + ph("حسب الاختبار") + tbl(["المادة", "التاريخ", "المقيدات", "الحاضرات", "بعذر", "بدون عذر"], s.per.map((p) => [exName(p.x), p.x.date || "", p.n, p.x.attDone ? p.present : "—", p.ae, p.au])));
  }
}

// ---------------- Excel والنسخ الاحتياطي ----------------
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = XLSX_URL; s.onload = () => res(window.XLSX); s.onerror = () => rej(new Error("تعذّر تحميل أداة Excel. تحقّقي من الإنترنت.")); document.head.appendChild(s); });
}
async function exportExcel() {
  const X = await loadXLSX(); const D = C.D; const sm = stById(); const s = stats();
  const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
  const add = (name, rows) => { const ws = X.utils.aoa_to_sheet(rows); ws["!cols"] = rows[0].map((_, i) => ({ wch: Math.min(45, Math.max(10, ...rows.map((r) => String(r[i] ?? "").length + 2))) })); ws["!views"] = [{ RTL: true }]; X.utils.book_append_sheet(wb, ws, name); };
  add("الملخص", [["البيان", "القيمة"], ["الملف", C.cur.title], ["الفصل", termLabel(C.cur)], ["المدرسة", D.info.school], ["نسبة الإنجاز", s.overall + "%"], ["الاختبارات المنفذة", s.done.length], ["مجموع حضور الطالبات", s.tested], ["الغياب بعذر", s.absE], ["الغياب بدون عذر", s.absU], ["البديل المنفذ", s.mkDone], ["البديل المعلق", s.mkPend], ["المواد المرصودة", s.grDone], ["المهام المنجزة", s.tDone], ["المهام المتأخرة", s.tOver.length]]);
  add("اللجنة", [["الاسم", "الصفة", "المهام"], ...D.team.map((m) => [m.name, m.role, m.task])]);
  add("اللجان", [["اللجنة", "المكان", "السعة", "الملاحظة", "الموزعات"], ...D.rooms.map((r) => [r.name, r.place, r.cap, r.obs, D.students.filter((x) => x.room === r.id).length])]);
  add("الطالبات", [["اسم الطالبة", "الصف", "الفصل", "رقم الجلوس", "اللجنة"], ...D.students.map((x) => [x.name, x.grade, x.cls, x.seat, roomName(x.room)])]);
  add("جدول الاختبارات", [["اليوم", "التاريخ الهجري", "الميلادي", "الفترة", "المادة", "الصفوف", "المقيدات", "الحاضرات", "غياب بعذر", "غياب بدون عذر", "الرصد"], ...s.per.map((p) => [dayName(p.x.date), hij(p.x.date), p.x.date, SLOTS[p.x.slot] || "", p.x.subject, (p.x.grades || []).join("، "), p.n, p.x.attDone ? p.present : "", p.ae, p.au, p.x.attDone ? "معتمد" : "لم يُعتمد"])]);
  add("الغياب والبديل", [["اسم الطالبة", "الصف", "الفصل", "المادة", "التاريخ", "النوع", "السبب", "البديل", "موعد البديل"], ...D.absences.map((a) => { const st = sm.get(a.sid) || {}; const x = findEx(a.ex) || {}; return [st.name, st.grade, st.cls, x.subject, x.date, a.type === "e" ? "بعذر" : "بدون عذر", a.reason, MK[a.mk || "none"], a.mkDate]; })]);
  add("الأوراق", [["المادة", "التاريخ", "المظاريف", "وقت الفتح", "فتحته", "أسئلة مسلّمة", "إجابات مستلمة", "سُلّمت إلى", "تاريخ التسليم"], ...s.per.map((p) => { const q = p.x.p || {}; return [exName(p.x), p.x.date, q.env, q.openAt, q.openBy, q.qCount, q.aCount, q.to, q.toAt]; })]);
  add("الملاحظات والمخالفات", [["التاريخ", "الوقت", "النوع", "الاختبار", "الطالبة", "الوصف", "الإجراء"], ...D.incidents.map((i) => [i.date, i.time, i.kind, exName(findEx(i.ex)), (sm.get(i.sid) || {}).name || "", i.desc, i.act])]);
  add("التصحيح والرصد", [["المادة", "المصححة", "المرحلة", "آخر موعد", "ملاحظة"], ...s.per.map((p) => { const g = D.grading[p.x.id] || {}; return [exName(p.x), g.teacher || p.x.teacher, GS[g.stage || "none"], g.deadline, g.note]; })]);
  add("المهام", [["المرحلة", "المهمة", "المسؤولة", "الموعد", "الحالة", "ملاحظة"], ...D.tasks.map((t) => [PHASES.find((p) => p.id === t.ph).name, t.title, t.owner, t.due, ST[t.st], t.note])]);
  add("الاجتماعات", [["التاريخ", "الموضوع", "الحاضرات", "التوصيات"], ...D.meetings.map((m) => [m.date, m.title, m.att, m.recs])]);
  X.writeFile(wb, `كنترول الاختبارات - ${C.cur.year} - ف${C.cur.term}.xlsx`);
  H.toast("تم تصدير الملف ✅ — احفظيه في مكان آمن لأنه يحتوي بيانات الطالبات.", "ok");
}
function backup() {
  const data = { app: "maktabi-control", schema: SCHEMA, exportedAt: new Date().toISOString(), meta: { title: C.cur.title, year: C.cur.year, term: C.cur.term, status: C.cur.status }, data: C.D };
  H.saveBlob(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }), `نسخة احتياطية - كنترول ${C.cur.year} ف${C.cur.term}.json`);
  H.toast("تم تنزيل النسخة الاحتياطية ✅", "ok");
}
async function restore(file) {
  let obj;
  try { obj = JSON.parse(await file.text()); } catch { H.toast("الملف غير صالح.", "err"); return; }
  if (!obj || obj.app !== "maktabi-control" || !obj.data || !Array.isArray(obj.data.students)) { H.toast("هذا الملف ليس نسخة احتياطية لحقيبة الكنترول.", "err"); return; }
  const ok = await H.confirmBox("استعادة نسخة احتياطية", `سيُنشأ ملف جديد باسم «${e((obj.meta?.title || "نسخة مستعادة") + " (مستعادة)")}» من النسخة، ولن يتأثر الملف الحالي.`, "استعادة");
  if (!ok) return;
  await createTerm({ title: clip((obj.meta?.title || "نسخة مستعادة") + " (مستعادة)", 150), year: String(obj.meta?.year || H.year), term: String(obj.meta?.term || "1") }, fix(obj.data));
}

// ---------------- استيراد وتوزيع الطالبات ----------------
function parseRows(text) {
  return text.split(/\r?\n/).map((l) => (l.includes("\t") ? l.split("\t") : l.split(/[,;]/)).map((c) => c.trim())).filter((r) => r.some(Boolean));
}
function rowsToStudents(rows, defGrade, defCls) {
  if (!rows.length) return [];
  const hd = rows[0].map(nrm);
  const find = (...keys) => hd.findIndex((h) => keys.some((k) => h.includes(k)));
  let iN = find("اسم"), iG = find("الصف", "صف"), iC = find("الفصل", "فصل", "الشعبه"), iS = find("الجلوس", "رقم الجلوس");
  let data = rows;
  if (iN >= 0) { data = rows.slice(1); if (iG === iC && iG >= 0) iC = -1; } else { iN = 0; iG = rows[0].length > 1 ? 1 : -1; iC = rows[0].length > 2 ? 2 : -1; iS = rows[0].length > 3 ? 3 : -1; }
  return data.map((r) => ({ name: (r[iN] || "").replace(/\s+/g, " ").trim(), grade: (iG >= 0 ? r[iG] : "") || defGrade || "", cls: (iC >= 0 ? r[iC] : "") || defCls || "", seat: iS >= 0 ? r[iS] || "" : "" }))
    .filter((s) => s.name && s.name.length > 2 && !/^\d+$/.test(s.name));
}
function importDialog() {
  H.openModal(`<h3>📥 استيراد كشوف الطالبات</h3>
    <ol class="ab-steps"><li>من ملف Excel (مثل كشف من نظام نور): ارفعيه مباشرة، أو انسخي الأعمدة والصقيها.</li><li>يُتعرف تلقائياً على أعمدة: الاسم، الصف، الفصل، رقم الجلوس.</li><li>إن كانت القائمة أسماء فقط، اكتبي الصف والفصل في الخانتين.</li></ol>
    <div class="field"><label>ملف Excel أو CSV (اختياري)</label><input class="input" type="file" id="ct-imp-file" accept=".xlsx,.xls,.csv"></div>
    <div class="field"><label>أو الصقي هنا</label><textarea class="input" id="ct-imp-text" style="min-height:140px" placeholder="الاسم	الصف	الفصل"></textarea></div>
    <div class="grid-2"><div class="field"><label>الصف (لمن لا صف لها)</label><input class="input" id="ct-imp-g" maxlength="40" list="ct-grades2"></div><div class="field"><label>الفصل (لمن لا فصل لها)</label><input class="input" id="ct-imp-c" maxlength="20"></div></div>
    <datalist id="ct-grades2">${grades().map((g) => `<option value="${e(g)}">`).join("")}</datalist>
    <div id="ct-imp-msg"></div>
    <div class="modal-actions"><button class="btn" id="ct-imp-go">📥 استيراد</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`, true);
  document.getElementById("ct-imp-go").onclick = async () => {
    const msg = document.getElementById("ct-imp-msg");
    const g = document.getElementById("ct-imp-g").value.trim(), c = document.getElementById("ct-imp-c").value.trim();
    let rows = [];
    try {
      const f = document.getElementById("ct-imp-file").files[0];
      if (f) {
        if (/\.csv$/i.test(f.name)) rows = parseRows(await f.text());
        else { const X = await loadXLSX(); const wb = X.read(await f.arrayBuffer(), { type: "array" }); wb.SheetNames.forEach((n) => { rows = rows.concat(X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: "" }).map((r) => r.map((x) => String(x).trim())).filter((r) => r.some(Boolean))); }); }
        rows = trimToHeader(rows);
      }
      const txt = document.getElementById("ct-imp-text").value;
      let list = rowsToStudents(rows, g, c);
      if (txt.trim()) list = list.concat(rowsToStudents(parseRows(txt), g, c));
      const have = new Set(C.D.students.map((s) => nrm(s.name) + "|" + nrm(s.grade) + "|" + nrm(s.cls)));
      let added = 0, dup = 0;
      list.forEach((s) => { const k = nrm(s.name) + "|" + nrm(s.grade) + "|" + nrm(s.cls); if (have.has(k)) { dup++; return; } have.add(k); C.D.students.push({ id: rid(), room: "", ...s }); added++; });
      if (!added) { msg.innerHTML = `<div class="alert err">لم أجد أسماء جديدة. ${dup ? `(${dup} مكررة مسبقاً)` : "تأكدي من وجود عمود الأسماء."}</div>`; return; }
      touch(`استيراد ${added} طالبة`); H.closeModal(); H.toast(`تمت إضافة ${added} طالبة ✅${dup ? ` — تجاهلتُ ${dup} مكررة` : ""}`, "ok"); draw();
    } catch (err) { console.error(err); msg.innerHTML = `<div class="alert err">${e(err.message || "تعذّرت القراءة")}</div>`; }
  };
}
function trimToHeader(rows) {
  const i = rows.findIndex((r) => r.some((c) => /اسم/.test(c)));
  return i > 0 ? rows.slice(i) : rows;
}
function distributeDialog() {
  if (!C.D.rooms.length) { H.toast("أضيفي اللجان أولاً من تبويب «اللجان والقاعات».", "err"); return; }
  if (!C.D.students.length) { H.toast("أدخلي الطالبات أولاً.", "err"); return; }
  const un = C.D.students.filter((s) => !s.room).length;
  H.openModal(`<h3>🪑 التوزيع التلقائي على اللجان</h3>
    <p class="hint">تُرتب الطالبات حسب الصف ثم الفصل ثم الاسم، وتُملأ اللجان بالترتيب حسب سعتها (أو بالتساوي إن لم تُحدد السعة).</p>
    <div class="field"><label>من أوزّع؟</label><select class="input" id="ds-who"><option value="un">غير الموزعات فقط (${un})</option><option value="all">إعادة توزيع الجميع (${C.D.students.length})</option></select></div>
    <div class="grid-2"><div class="field"><label>أرقام الجلوس</label><select class="input" id="ds-seat"><option value="empty">ترقيم من ليس لها رقم فقط</option><option value="all">إعادة ترقيم الموزعات</option><option value="none">بدون ترقيم</option></select></div>
    <div class="field"><label>يبدأ الترقيم من</label><input class="input" id="ds-start" type="number" value="1001" min="1"></div></div>
    <div class="modal-actions"><button class="btn" id="ds-go">توزيع</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  document.getElementById("ds-go").onclick = () => {
    const who = document.getElementById("ds-who").value, seat = document.getElementById("ds-seat").value; let n = +document.getElementById("ds-start").value || 1;
    const L = C.D.students.filter((s) => who === "all" || !s.room).sort((a, b) => String(a.grade).localeCompare(String(b.grade), "ar", { numeric: true }) || String(a.cls).localeCompare(String(b.cls), "ar", { numeric: true }) || a.name.localeCompare(b.name, "ar"));
    if (!L.length) { H.toast("لا توجد طالبات للتوزيع.", "err"); return; }
    const R = C.D.rooms;
    const used = {}; R.forEach((r) => { used[r.id] = who === "all" ? 0 : C.D.students.filter((s) => s.room === r.id).length; });
    const hasCap = R.every((r) => +r.cap > 0);
    let over = 0;
    if (hasCap) {
      let ri = 0;
      L.forEach((s) => { while (ri < R.length && used[R[ri].id] >= +R[ri].cap) ri++; const r = R[Math.min(ri, R.length - 1)]; if (ri >= R.length) over++; s.room = r.id; used[r.id]++; });
    } else {
      const per = Math.ceil((L.length + Object.values(used).reduce((a, b) => a + b, 0)) / R.length); let ri = 0;
      L.forEach((s) => { while (ri < R.length - 1 && used[R[ri].id] >= per) ri++; s.room = R[ri].id; used[R[ri].id]++; });
    }
    if (seat !== "none") {
      const nums = C.D.students.map((s) => parseInt(s.seat, 10)).filter((x) => !isNaN(x));
      if (seat === "empty" && nums.length) n = Math.max(n, Math.max(...nums) + 1);
      const order = R.flatMap((r) => L.filter((s) => s.room === r.id));
      order.forEach((s) => { if (seat === "all" || !s.seat) s.seat = String(n++); });
    }
    touch(`توزيع ${L.length} طالبة على اللجان`); H.closeModal();
    H.toast(over ? `تم التوزيع، لكن ${over} طالبة زادت عن سعة اللجان ووُضعت في آخر لجنة — راجعي السعات.` : `تم توزيع ${L.length} طالبة ✅`, over ? "err" : "ok"); draw();
  };
}

// ---------------- إنشاء ملف فصل ----------------
async function createTerm(meta, D) {
  if (!H.canWrite()) return;
  try {
    const payload = JSON.stringify(D);
    const rec = await H.store().createControl(H.uid(), { title: meta.title, year: meta.year, term: meta.term, status: "open", closedAt: null, schema: SCHEMA, payload });
    C.terms.unshift(rec); openTerm(rec.id, true); log("إنشاء ملف الفصل"); touch();
    C.tab = "dash"; H.closeModal(); H.toast("تم إنشاء ملف الاختبارات ✅", "ok"); draw();
  } catch (err) { console.error(err); H.toast(err.code === "permission-denied" ? "تعذّر الإنشاء: ليست هناك صلاحية (قد يلزم تحديث قواعد الأمان، أو أن الحساب غير مفعّل)." : H.arErr(err), "err"); }
}
function newTermDialog() {
  if (!H.canWrite()) return;
  const hdr = H.printHeader(); const prev = C.terms || [];
  H.openModal(`<h3>➕ ملف اختبارات جديد</h3>
    <div class="grid-2">
      <div class="field"><label>العام الدراسي</label><select class="input" id="nt-year">${H.years.map((y) => `<option ${y === H.year ? "selected" : ""} value="${y}">${y}هـ</option>`).join("")}</select></div>
      <div class="field"><label>الفصل الدراسي</label><select class="input" id="nt-term">${Object.entries(TERMS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
    </div>
    <div class="field"><label>فترة الاختبارات</label><input class="input" id="nt-period" maxlength="120" value="اختبارات نهاية الفصل الدراسي" required></div>
    <div class="grid-2">
      <div class="field"><label>تاريخ البداية</label><input class="input" type="date" id="nt-start"></div>
      <div class="field"><label>تاريخ النهاية</label><input class="input" type="date" id="nt-end"></div>
    </div>
    <div class="field"><label>اسم المدرسة</label><input class="input" id="nt-school" maxlength="120" value="${e(hdr.school || C.D?.info.school || "")}"></div>
    ${prev.length ? `<div class="field"><label>نسخ بيانات من ملف سابق (لتجنب إعادة الإدخال)</label><select class="input" id="nt-from"><option value="">— بدون نسخ —</option>${prev.map((t) => `<option value="${t.id}">${e(termLabel(t) + " — " + t.title)}</option>`).join("")}</select>
      <div class="ct-chips" style="margin-top:6px"><label class="ct-chip"><input type="checkbox" id="nt-c-team" checked> اللجنة</label><label class="ct-chip"><input type="checkbox" id="nt-c-rooms" checked> اللجان والقاعات</label><label class="ct-chip"><input type="checkbox" id="nt-c-st" checked> الطالبات وتوزيعهن</label><label class="ct-chip"><input type="checkbox" id="nt-c-tasks"> المهام (تبدأ كلها «لم تبدأ»)</label></div></div>` : ""}
    <div class="modal-actions"><button class="btn" id="nt-go">إنشاء</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  document.getElementById("nt-go").onclick = () => {
    const v = (id) => document.getElementById(id)?.value?.trim() || "";
    const year = v("nt-year"), term = v("nt-term"), period = v("nt-period") || "اختبارات";
    const D = blank({ school: v("nt-school"), period, start: v("nt-start"), end: v("nt-end") });
    const from = v("nt-from");
    if (from) {
      const src = C.terms.find((t) => t.id === from); let S = null; try { S = fix(JSON.parse(src.payload)); } catch { S = null; }
      if (S) {
        const ck = (id) => document.getElementById(id)?.checked;
        if (ck("nt-c-team")) D.team = S.team.map((x) => ({ ...x }));
        if (ck("nt-c-rooms") || ck("nt-c-st")) D.rooms = S.rooms.map((x) => ({ ...x }));
        if (ck("nt-c-st")) D.students = S.students.map((x) => ({ ...x }));
        if (ck("nt-c-tasks")) D.tasks = S.tasks.map((x) => ({ ...x, id: rid(), st: "todo", due: "", note: "" }));
        D.info.principal = S.info.principal; D.info.head = S.info.head;
      }
    }
    createTerm({ title: clip(period, 150), year, term }, D);
  };
}

// ---------------- الأحداث ----------------
function setPath(o, path, v) { const ks = path.split("."); let x = o; for (let i = 0; i < ks.length - 1; i++) x = x[ks[i]] ||= {}; x[ks[ks.length - 1]] = v; }
function target(coll, id) {
  if (coll === "info") return C.D.info;
  if (coll === "grading") return (C.D.grading[id] ||= {});
  return (C.D[coll] || []).find((x) => x.id === id);
}
function guard() { if (ro()) { H.toast("ملف هذا الفصل مغلق — أعيدي فتحه من «الأرشيف والشواهد» للتعديل.", "err"); return false; } return H.canWrite(); }
const ADD = {
  team: () => ({ id: rid(), name: "", role: "", task: "" }),
  rooms: () => ({ id: rid(), name: `لجنة ${C.D.rooms.length + 1}`, place: "", cap: "", obs: "" }),
  students: () => ({ id: rid(), name: "", grade: C.stG || "", cls: "", seat: "", room: "" }),
  exams: () => { const last = [...C.D.exams].sort(byDate).pop(); let d = last?.date || C.D.info.start || today(); if (last?.date) { const t = new Date(isoT(d)); do { t.setDate(t.getDate() + 1); } while ([5, 6].includes(t.getDay())); d = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; } return { id: rid(), date: d, slot: "1", subject: "", grades: [], start: "", dur: "", teacher: "", observers: "", attDone: false, p: {} }; },
  incidents: () => ({ id: rid(), date: today(), time: nowTime(), kind: KINDS[0], ex: (C.D.exams.find((x) => x.date === today()) || {}).id || "", sid: "", desc: "", act: "" }),
  meetings: () => ({ id: rid(), date: today(), title: "اجتماع لجنة الاختبارات", att: C.D.team.filter((m) => m.name).map((m) => m.name).join("\n"), notes: "", recs: "" }),
  tasks: (d) => ({ id: rid(), ph: d.ph, title: "مهمة جديدة", owner: "", due: "", st: "todo", note: "" }),
};
const NAMES = { team: "عضوة", rooms: "لجنة", students: "طالبة", exams: "اختبار", incidents: "حالة", meetings: "اجتماع", tasks: "مهمة" };
const ACT = {
  retry: () => { C.err = ""; C.dirty = true; save(); },
  tab: (d) => { C.tab = d.id; draw(); window.scrollTo(0, 0); },
  sub: (d) => { C.sub[d.ph] = d.id; draw(); },
  goto: (d) => { C.tab = d.id; if (d.sub) C.sub[d.id] = d.sub; draw(); window.scrollTo(0, 0); },
  "new-term": newTermDialog,
  "open-term": (d) => { openTerm(d.id); window.scrollTo(0, 0); },
  "rename-term": async () => { if (!guard()) return; const v = await H.promptBox("اسم ملف الاختبارات", "الاسم", C.cur.title); if (!v) return; C.cur.title = clip(v, 150); touch("تعديل اسم الملف"); draw(); },
  add: (d) => {
    if (!guard()) return;
    const it = ADD[d.coll](d); C.D[d.coll].push(it);
    if (d.coll === "students") { C.stQ = ""; C.stR = ""; }
    touch(`إضافة ${NAMES[d.coll]}`); draw();
    setTimeout(() => { const el = root.querySelector(`[data-ct^="${d.coll}|${it.id}|"]`); if (el) { el.focus(); el.scrollIntoView({ block: "center", behavior: "smooth" }); } }, 30);
  },
  del: async (d) => {
    if (!guard()) return;
    const it = target(d.coll, d.id); if (!it) return;
    let extra = "";
    if (d.coll === "students") extra = " وسيُحذف غيابها المسجل.";
    if (d.coll === "exams") extra = " وسيُحذف معه رصد الحضور والغياب ومتابعة التصحيح الخاصة به.";
    if (d.coll === "rooms") extra = " وستصبح طالباتها «غير موزعات».";
    const label = it.name || it.title || it.subject || it.kind || "";
    if (!(await H.confirmBox("حذف", `حذف ${NAMES[d.coll]} ${label ? "«" + e(label) + "»" : ""}؟${extra}`, "حذف", true))) return;
    C.D[d.coll] = C.D[d.coll].filter((x) => x.id !== d.id);
    if (d.coll === "students") { C.D.absences = C.D.absences.filter((a) => a.sid !== d.id); C.D.incidents.forEach((i) => { if (i.sid === d.id) i.sid = ""; }); }
    if (d.coll === "exams") { C.D.absences = C.D.absences.filter((a) => a.ex !== d.id); delete C.D.grading[d.id]; C.D.incidents.forEach((i) => { if (i.ex === d.id) i.ex = ""; }); }
    if (d.coll === "rooms") C.D.students.forEach((s) => { if (s.room === d.id) s.room = ""; });
    touch(`حذف ${NAMES[d.coll]} ${label}`); draw();
  },
  "clear-st": async () => {
    if (!guard()) return;
    if (!(await H.confirmBox("حذف كل الطالبات", `سيُحذف ${C.D.students.length} طالبة وكل غياب مسجل لهن. متأكدة؟`, "حذف الكل", true))) return;
    C.D.students = []; C.D.absences = []; C.D.incidents.forEach((i) => { i.sid = ""; }); touch("حذف كل الطالبات"); draw();
  },
  "import-st": () => { if (guard()) importDialog(); },
  distribute: () => { if (guard()) distributeDialog(); },
  "task-st": (d) => {
    if (!guard()) return;
    const t = C.D.tasks.find((x) => x.id === d.id); if (!t || t.st === d.st) return;
    t.st = d.st; touch(`المهمة «${t.title}»: ${ST[d.st]}`); draw();
  },
  "att-open": (d) => { C.attEx = d.id; C.tab = "p2"; C.sub.p2 = "att"; draw(); window.scrollTo(0, 0); },
  att: (d) => {
    if (!guard()) return;
    const x = findEx(d.ex); if (!x || x.attDone) return;
    const i = C.D.absences.findIndex((a) => a.ex === d.ex && a.sid === d.sid);
    if (d.v === "p") { if (i >= 0) C.D.absences.splice(i, 1); }
    else if (i >= 0) C.D.absences[i].type = d.v;
    else C.D.absences.push({ id: rid(), ex: d.ex, sid: d.sid, type: d.v, reason: "", mk: d.v === "e" ? "none" : "na", mkDate: "", mkNote: "" });
    if (i >= 0 && d.v !== "p") C.D.absences[i].mk = d.v === "e" ? (C.D.absences[i].mk === "na" ? "none" : C.D.absences[i].mk || "none") : "na";
    const y = window.scrollY; touch(); draw(); window.scrollTo(0, y);
  },
  "att-done": (d) => {
    if (!guard()) return;
    const x = findEx(d.id); x.attDone = d.v === "1"; x.attAt = Date.now();
    touch(`${x.attDone ? "اعتماد" : "إلغاء اعتماد"} رصد حضور ${exName(x)}`); draw();
    if (x.attDone) H.toast("تم اعتماد الرصد ✅ — تحدّثت الإحصاءات والمحاضر تلقائياً.", "ok");
  },
  "close-phase": async (d) => {
    if (!guard()) return;
    const idx = PHASES.findIndex((p) => p.id === d.ph); const pp = phaseProgress(d.ph);
    if (idx > 0 && !C.D.phases[PHASES[idx - 1].id].closed) { H.toast(`أغلقي المرحلة السابقة «${PHASES[idx - 1].name}» أولاً.`, "err"); return; }
    if (!pp.ready) {
      const miss = pp.items.filter((i) => !i.ok).map((i) => i.text).concat(pp.tasks.filter((t) => t.st !== "done").map((t) => "مهمة: " + t.title));
      H.openModal(`<h3>⛔ لا يمكن إغلاق المرحلة بعد</h3><p>المتطلبات التالية لم تكتمل:</p><ul class="ab-notes">${miss.map((m) => `<li>${e(m)}</li>`).join("")}</ul><div class="modal-actions"><button class="btn" data-close>حسناً</button></div>`);
      return;
    }
    const last = d.ph === "p4";
    if (!(await H.confirmBox(last ? "إغلاق أعمال الكنترول" : "إغلاق المرحلة", last ? "سيُغلق ملف هذا الفصل ويُؤرشف ويصبح للعرض والطباعة فقط (يمكن إعادة فتحه لاحقاً). متابعة؟" : "بعد الإغلاق تُعتمد بنود هذه المرحلة. يمكنك إعادة فتحها لاحقاً إن لزم.", "إغلاق"))) return;
    C.D.phases[d.ph] = { closed: true, at: Date.now() };
    if (last) { C.cur.status = "closed"; C.cur.closedAt = Date.now(); }
    touch(last ? "إغلاق أعمال الكنترول وأرشفة الفصل" : `إغلاق المرحلة: ${PHASES[idx].name}`); await save(); draw();
    H.toast(last ? "أُغلق الفصل وأُرشف 🔒" : "أُغلقت المرحلة ✅", "ok");
  },
  "reopen-phase": async (d) => {
    if (!guard()) return;
    if (!(await H.confirmBox("إعادة فتح المرحلة", "ستُتاح بنود هذه المرحلة للتعديل مجدداً. متابعة؟", "إعادة فتح"))) return;
    PHASES.slice(PHASES.findIndex((p) => p.id === d.ph)).forEach((p) => { C.D.phases[p.id] = {}; });
    touch("إعادة فتح مرحلة"); draw();
  },
  "reopen-term": async () => {
    if (!H.canWrite()) return;
    if (!(await H.confirmBox("إعادة فتح ملف الفصل", "سيصبح الملف قابلاً للتعديل، وتُفتح المرحلة الأخيرة. متابعة؟", "إعادة فتح"))) return;
    C.cur.status = "open"; C.cur.closedAt = null; C.D.phases.p4 = {}; touch("إعادة فتح ملف الفصل"); await save(); draw();
  },
  "delete-term": async () => {
    if (!H.canWrite()) return;
    const name = await H.promptBox("حذف ملف الفصل نهائياً", "للتأكيد اكتبي كلمة: حذف"); if (name !== "حذف") { if (name) H.toast("لم يُحذف — كلمة التأكيد غير صحيحة.", "err"); return; }
    try {
      clearTimeout(C.timer); C.dirty = false;
      await H.store().deleteControl(H.uid(), C.cur.id);
      C.terms = C.terms.filter((t) => t.id !== C.cur.id); C.cur = null; C.D = null;
      if (C.terms[0]) openTerm(C.terms[0].id, true);
      H.toast("حُذف ملف الفصل. المحاضر المحفوظة والمرفقات بقيت في الأرشيف العام.", "ok"); draw();
    } catch (err) { H.toast(H.arErr(err), "err"); }
  },
  form: (d) => openForm(d.kind, d.ref),
  "form-pick": (d) => { const el = document.getElementById("fm-" + d.kind); openForm(d.kind, el ? el.value : "-"); },
  print: (d) => printKind(d.kind, d.ref),
  "print-sheet": () => printKind("att-sheet"),
  excel: () => exportExcel().catch((err) => H.toast(err.message, "err")),
  backup,
};
if (typeof document !== "undefined") {
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-cta]"); if (!el || !H || !root || !root.contains(el) && !el.closest("#modal")) return;
    ev.preventDefault();
    Promise.resolve(ACT[el.dataset.cta]?.(el.dataset)).catch((err) => { console.error(err); H.toast(err.message || "حدث خطأ", "err"); });
  });
  document.addEventListener("change", (ev) => {
    if (!H || !root || !root.contains(ev.target)) return;
    const el = ev.target;
    if (el.dataset.ct) {
      if (!guard()) { draw(); return; }
      const [coll, id, f] = el.dataset.ct.split("|"); const it = target(coll, id); if (!it) return;
      let v = el.type === "number" ? (el.value === "" ? "" : String(Math.max(0, +el.value))) : el.value.trim();
      setPath(it, f, v);
      if (coll === "grading" && f === "stage") it.at = Date.now();
      touch(); if (el.dataset.rr) draw();
    } else if (el.dataset.ctg) {
      if (!guard()) { draw(); return; }
      const x = findEx(el.dataset.ctg); const set = new Set(x.grades || []);
      el.checked ? set.add(el.value) : set.delete(el.value); x.grades = [...set];
      touch(); draw();
    } else if (el.dataset.ctk) {
      if (!guard()) { draw(); return; }
      const [ph, id] = el.dataset.ctk.split("|"); C.D.checks[ph][id] = el.checked; touch(); draw();
    } else if (el.dataset.ctc === "term") { openTerm(el.value); }
    else if (el.dataset.ctfile === "restore") { const f = el.files[0]; el.value = ""; if (f) restore(f); }
    else if (el.dataset.ctf && el.tagName === "SELECT" || el.dataset.ctf === "day") { C[el.dataset.ctf] = el.value; draw(); }
  });
  document.addEventListener("input", (ev) => {
    if (!H || !root || !root.contains(ev.target)) return;
    const el = ev.target; const k = el.dataset.ctf;
    if (!k || el.tagName !== "INPUT" || el.type === "date") return;
    C[k] = el.value; const pos = el.selectionStart;
    clearTimeout(C.qt); C.qt = setTimeout(() => { draw(); const n = root.querySelector(`[data-ctf="${k}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } } }, 250);
  });
}
