// ===== مكتبي الإداري الرقمي — منطق التطبيق =====
import { createDemoStore } from "./store-demo.js";

// ---------------- الثوابت ----------------
const SECTIONS = [
  { id: "admin-files", name: "ملفاتي الإدارية", ico: "🗂️" },
  { id: "reports", name: "التقارير اليومية والأسبوعية والشهرية", short: "التقارير", ico: "📊" },
  { id: "initiatives", name: "المبادرات والإنجازات", ico: "🏆" },
  { id: "safety", name: "الأمن والسلامة", ico: "🦺" },
  { id: "parents", name: "التواصل مع أولياء الأمور", ico: "👨‍👩‍👧" },
  { id: "supervision", name: "الإشراف اليومي", ico: "📋" },
  { id: "forms", name: "النماذج الإدارية", ico: "📝" },
  { id: "evidence", name: "الشواهد والمرفقات", ico: "📎" },
  // ---- التقارير المتخصصة ----
  { id: "madrasati", group: "special", reports: true, name: "تقارير منصة مدرستي", short: "منصة مدرستي", ico: "💻",
    tpl: "أولاً: بيانات عامة\n- عدد الفصول:\n- عدد المعلمات المفعّلات على المنصة:\n\nثانياً: مؤشرات الاستخدام\n- نسبة دخول الطالبات:\n- الدروس المنشورة:\n- الواجبات المسندة:\n- الاختبارات الإلكترونية:\n\nثالثاً: الملاحظات\n- \n\nرابعاً: الإجراءات والتوصيات\n- " },
  { id: "noor", group: "special", reports: true, name: "تقارير نظام نور", short: "نظام نور", ico: "🌐",
    tpl: "أولاً: العمليات المنجزة على النظام\n- رصد الغياب اليومي:\n- إدخال الدرجات:\n- تسجيل / نقل الطالبات:\n- تحديث البيانات:\n\nثانياً: الإحصائية\n- عدد الطالبات المسجلات:\n- عدد الطلبات المنجزة:\n\nثالثاً: الملاحظات والعوائق\n- \n\nرابعاً: التوصيات\n- " },
  { id: "office", group: "special", reports: true, name: "تقارير الأعمال المكتبية", short: "الأعمال المكتبية", ico: "🖨️",
    tpl: "أولاً: الصادر والوارد\n- عدد المعاملات الواردة:\n- عدد المعاملات الصادرة:\n\nثانياً: التعاميم والخطابات\n- \n\nثالثاً: الأعمال المنجزة\n- \n\nرابعاً: الأعمال قيد التنفيذ\n- \n\nخامساً: الملاحظات\n- " },
  { id: "transport", group: "special", reports: true, name: "تقارير النقل المدرسي", short: "النقل المدرسي", ico: "🚌",
    tpl: "أولاً: بيانات النقل\n- عدد الحافلات:\n- عدد السائقين:\n- عدد الطالبات المستفيدات:\n\nثانياً: الالتزام والمتابعة\n- الالتزام بمواعيد الوصول والانصراف:\n- حالات التأخر:\n\nثالثاً: السلامة\n- ملاحظات على سلامة الحافلات:\n- المرافقات:\n\nرابعاً: الإجراءات المتخذة\n- \n\nخامساً: التوصيات\n- " },
  { id: "volunteer", group: "special", reports: true, name: "تقارير منصة العمل التطوعي", short: "العمل التطوعي", ico: "🤝",
    tpl: "أولاً: بيانات الفرصة التطوعية\n- اسم الفرصة:\n- تاريخ التنفيذ:\n- مكان التنفيذ:\n\nثانياً: المشاركة\n- عدد المتطوعات:\n- عدد الساعات التطوعية:\n\nثالثاً: التوثيق في المنصة الوطنية للعمل التطوعي\n- رقم الفرصة:\n- حالة اعتماد الساعات:\n\nرابعاً: الأثر والنتائج\n- \n\nخامساً: الشواهد المرفقة\n- " },
  { id: "health", group: "special", reports: true, name: "تقارير الإرشاد الصحي", short: "الإرشاد الصحي", ico: "🩺",
    tpl: "أولاً: الحالات\n- عدد الحالات المراجِعة:\n- عدد الحالات المحالة للمركز الصحي:\n- التواصل مع أولياء الأمور:\n\nثانياً: البرامج التوعوية\n- عنوان البرنامج:\n- الفئة المستهدفة:\n\nثالثاً: غرفة الإرشاد الصحي\n- جاهزية الأدوات والإسعافات الأولية:\n- الاحتياجات:\n\nرابعاً: التوصيات\n- " },
  { id: "absence", group: "special", reports: true, name: "تقارير الغياب", short: "الغياب", ico: "📅",
    tpl: "أولاً: الإحصائية\n- عدد الطالبات الكلي:\n- عدد الغائبات:\n- عدد المتأخرات:\n- نسبة الحضور:\n\nثانياً: الغياب حسب الصف\n- \n\nثالثاً: الإجراءات المتخذة\n- التواصل مع أولياء الأمور:\n- التعهدات:\n- الإحالة للموجهة الطلابية:\n\nرابعاً: الانتظام الكامل (طالبات لم يغبن)\n- \n\nخامساً: التوصيات\n- " },
  { id: "meetings", group: "special", reports: true, name: "تقارير الاجتماعات والسكرتارية", short: "الاجتماعات والسكرتارية", ico: "🗓️",
    tpl: "أولاً: بيانات الاجتماع\n- نوع الاجتماع:\n- المكان والوقت:\n- رئيسة الاجتماع:\n\nثانياً: الحضور\n- \n\nثالثاً: جدول الأعمال\n1- \n2- \n\nرابعاً: المناقشات\n- \n\nخامساً: القرارات والتوصيات\n| القرار | المسؤولة | موعد التنفيذ |\n- \n\nسادساً: أعمال السكرتارية\n- المحاضر المنجزة:\n- المكاتبات:" },
  { id: "principal-plan", group: "special", reports: true, name: "ملف خطة عمل مديرة المدرسة", short: "خطة عمل المديرة", ico: "📘", signer: "مديرة المدرسة", approver: "",
    tpls: [
      { name: "الغلاف والمقدمة والرؤية والرسالة والأهداف", title: "خطة عمل مديرة المدرسة — المقدمة", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nأولاً: المقدمة\n- \n\nثانياً: الرؤية\n- \n\nثالثاً: الرسالة\n- \n\nرابعاً: أهداف الخطة\n1- \n2- \n3- \n4- \n5- " },
      { name: "مصادر ومرتكزات بناء الخطة", title: "خطة عمل مديرة المدرسة — مصادر ومرتكزات الخطة", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nمصادر ومرتكزات بناء الخطة:\n1- الدليل التنظيمي لمدارس التعليم العام\n2- الدليل الإجرائي\n3- التقويم الدراسي المعتمد\n4- الخطة التشغيلية للمدرسة\n5- نتائج التقويم المدرسي (الذاتي والخارجي)\n6- نتائج الاختبارات الوطنية\n7- التعاميم والأنظمة المحدثة\n8- احتياجات المدرسة ومنسوباتها\n\nكيفية الاستفادة منها:\n- " },
      { name: "بيانات مديرة المدرسة ومعلومات المدرسة", title: "خطة عمل مديرة المدرسة — البيانات والمعلومات", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nأولاً: بيانات مديرة المدرسة\n- الاسم:\n- المؤهل:\n- التخصص:\n- سنوات الخبرة:\n- الجوال:\n- البريد الإلكتروني:\n\nثانياً: معلومات المدرسة\n- اسم المدرسة:\n- الرقم الوزاري:\n- المرحلة:\n- نوع المبنى:\n- عدد الطالبات:\n- عدد الفصول:\n- عدد المعلمات:\n- عدد الإداريات:\n- عدد التخصصات المساندة:\n- العنوان:" },
      { name: "المهام والمسؤوليات الوظيفية وفق الدليل التنظيمي", title: "خطة عمل مديرة المدرسة — المهام والمسؤوليات الوظيفية", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nالمهام والمسؤوليات حسب المجال (تُكتب من الدليل التنظيمي المعتمد):\n\n1- القيادة والتخطيط:\n- \n\n2- الإشراف التعليمي والفني:\n- \n\n3- الشؤون الإدارية والتنظيمية:\n- \n\n4- شؤون الطالبات:\n- \n\n5- الشراكة الأسرية والمجتمعية:\n- \n\n6- الأمن والسلامة:\n- \n\n7- التقويم والجودة والتحسين:\n- " },
      { name: "المسؤوليات اليومية", title: "خطة عمل مديرة المدرسة — المسؤوليات اليومية", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nاليوم: ............   التاريخ: ............\n\n| م | المسؤولية / المهمة | المجال | التوقيت | منفذ / جزئي / لم ينفذ | ملاحظات |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n\nملاحظات المديرة:\n- " },
      { name: "المسؤوليات الأسبوعية", title: "خطة عمل مديرة المدرسة — المسؤوليات الأسبوعية", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nالأسبوع: ............   من: ............   إلى: ............\n\n| م | المسؤولية / المهمة | المجال | التوقيت | منفذ / جزئي / لم ينفذ | ملاحظات |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n\nملاحظات المديرة:\n- " },
      { name: "المسؤوليات الشهرية", title: "خطة عمل مديرة المدرسة — المسؤوليات الشهرية", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nالشهر: ............\n\n| م | المسؤولية / المهمة | المجال | التوقيت | منفذ / جزئي / لم ينفذ | ملاحظات |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n\nملاحظات المديرة:\n- " },
      { name: "المسؤوليات الفصلية", title: "خطة عمل مديرة المدرسة — المسؤوليات الفصلية", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\n\n| م | المسؤولية / المهمة | المجال | التوقيت | منفذ / جزئي / لم ينفذ | ملاحظات |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n\nملاحظات المديرة:\n- " },
      { name: "التوزيع الزمني لأسابيع الفصل الدراسي", title: "خطة عمل مديرة المدرسة — التوزيع الزمني لأسابيع الفصل", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\n| الأسبوع | من | إلى | المهام الرئيسة | ملاحظات |\n| الأسبوع 1 |  |  |  |  |\n| الأسبوع 2 |  |  |  |  |\n| الأسبوع 3 |  |  |  |  |\n| الأسبوع 4 |  |  |  |  |\n| الأسبوع 5 |  |  |  |  |\n| الأسبوع 6 |  |  |  |  |\n| الأسبوع 7 |  |  |  |  |\n| الأسبوع 8 |  |  |  |  |\n| الأسبوع 9 |  |  |  |  |\n| الأسبوع 10 |  |  |  |  |\n| الأسبوع 11 |  |  |  |  |\n| الأسبوع 12 |  |  |  |  |\n| الأسبوع 13 |  |  |  |  |\n| الأسبوع 14 |  |  |  |  |\n| الأسبوع 15 |  |  |  |  |\n| الأسبوع 16 |  |  |  |  |\n| الأسبوع 17 |  |  |  |  |\n| الأسبوع 18 |  |  |  |  |" },
      { name: "الخطة الزمنية لبداية الفصل الدراسي", title: "خطة عمل مديرة المدرسة — الخطة الزمنية لبداية الفصل", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nأولاً: قبل بدء الدراسة\n| المهمة | المسؤولة | الموعد | الحالة |\n|  |  |  |  |\n|  |  |  |  |\n|  |  |  |  |\n|  |  |  |  |\n\nثانياً: الأسبوع الأول\n| المهمة | المسؤولة | الموعد | الحالة |\n|  |  |  |  |\n|  |  |  |  |\n|  |  |  |  |\n|  |  |  |  |\n\nثالثاً: الأسبوع الثاني\n| المهمة | المسؤولة | الموعد | الحالة |\n|  |  |  |  |\n|  |  |  |  |\n|  |  |  |  |\n|  |  |  |  |" },
      { name: "نموذج متابعة الأعمال الأسبوعية", title: "خطة عمل مديرة المدرسة — متابعة الأعمال الأسبوعية", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\nالأسبوع: ............   من: ............   إلى: ............\n\n| م | العمل | المسؤولة | منفذ / جزئي / لم ينفذ | الشاهد | ملاحظات |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n\nأعمال تُرحّل للأسبوع القادم:\n- \n\nملاحظات المديرة:\n- " },
      { name: "مؤشرات التنفيذ والمتابعة وتوثيق الإنجاز", title: "خطة عمل مديرة المدرسة — مؤشرات التنفيذ وتوثيق الإنجاز", tpl: "العام الدراسي: ............هـ        الفصل الدراسي: ............\n\n| م | المؤشر | المستهدف | المتحقق | نسبة الإنجاز | الشاهد |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n|  |  |  |  |  |  |\n\nملخص الإنجاز:\n- \n\nالتوصيات:\n- " }
    ] },
];
SECTIONS.find((s) => s.id === "reports").reports = true;
const MAIN_SECTIONS = SECTIONS.filter((s) => s.group !== "special");
const SPECIAL_SECTIONS = SECTIONS.filter((s) => s.group === "special");
const rSec = (r) => r.section || "reports";
const EXTRA_VIEWS = [
  { id: "archive", name: "الأرشيف الإلكتروني", ico: "🗄️" },
  { id: "search", name: "البحث عن ملف", ico: "🔎" },
];
const REPORT_TYPES = { daily: "يومي", weekly: "أسبوعي", monthly: "شهري" };
const FILE_TYPES = {
  pdf: { label: "PDF", cls: "ft-pdf", txt: "PDF", ext: ["pdf"] },
  word: { label: "Word", cls: "ft-word", txt: "W", ext: ["doc", "docx", "rtf", "odt"] },
  excel: { label: "Excel", cls: "ft-excel", txt: "X", ext: ["xls", "xlsx", "csv", "ods"] },
  image: { label: "صورة", cls: "ft-image", txt: "🖼", ext: ["jpg", "jpeg", "png", "gif", "webp", "heic", "heif", "bmp"] },
};
const ACCEPT = Object.values(FILE_TYPES).flatMap((t) => t.ext.map((e) => "." + e)).join(",");
const HARD_MAX_MB = 5; // يطابق الحد في قواعد الأمان (الملفات محفوظة داخل Firestore)
const DEFAULT_SETTINGS = {
  launchFree: false,
  paymentsEnabled: false,
  plans: {
    free: { label: "مجاني", maxFileMB: 5, maxStorageMB: 100, priceSAR: 0 },
    monthly: { label: "شهري", maxFileMB: 5, maxStorageMB: 300, priceSAR: 0 },
    yearly: { label: "سنوي", maxFileMB: 5, maxStorageMB: 500, priceSAR: 0 },
  },
};

// ---------------- الحالة ----------------
const state = {
  store: null, user: null, profile: null, settings: DEFAULT_SETTINGS,
  files: [], folders: [], reports: [],
  view: "home", section: null, folderId: null,
  filters: { year: "", type: "", sort: "new" },
  searchQ: "", archiveYear: "",
};

// ---------------- أدوات مساعدة ----------------
const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtSize = (b) => {
  b = b || 0;
  if (b < 1024) return b + " بايت";
  if (b < 1048576) return (b / 1024).toFixed(1) + " ك.ب";
  if (b < 1073741824) return (b / 1048576).toFixed(1) + " م.ب";
  return (b / 1073741824).toFixed(2) + " ج.ب";
};
const fmtDate = (t) => (t ? new Date(t).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { year: "numeric", month: "short", day: "numeric" }) : "—");
const fmtHijri = (t) => { try { return new Date(t).toLocaleDateString("ar-SA-u-ca-islamic-umalqura-nu-latn", { year: "numeric", month: "long", day: "numeric" }); } catch { return ""; } };
const extOf = (name) => (name.split(".").pop() || "").toLowerCase();
const typeOf = (name) => Object.keys(FILE_TYPES).find((k) => FILE_TYPES[k].ext.includes(extOf(name))) || "other";
const sectionName = (id) => (SECTIONS.find((s) => s.id === id) || {}).name || "—";
const currentHijriYear = () => {
  try {
    const y = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { year: "numeric" }).format(new Date());
    return parseInt(y.replace(/\D/g, ""), 10) || 1448;
  } catch { return 1448; }
};
const YEARS = (() => { const c = currentHijriYear(); const a = []; for (let y = c + 1; y >= c - 5; y--) a.push(String(y)); return a; })();
const DEFAULT_YEAR = String(currentHijriYear());

function toast(msg, kind = "") {
  const el = document.createElement("div");
  el.className = "toast " + kind; el.textContent = msg;
  const box = $("#toasts"); box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 3800);
}
function arErr(e) {
  const c = (e && e.code) || "";
  const map = {
    "auth/invalid-email": "صيغة البريد الإلكتروني غير صحيحة.",
    "auth/user-not-found": "لا يوجد حساب بهذا البريد.",
    "auth/wrong-password": "كلمة المرور غير صحيحة.",
    "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة.",
    "auth/email-already-in-use": "هذا البريد مسجّل مسبقاً. جرّبي تسجيل الدخول.",
    "auth/weak-password": "كلمة المرور ضعيفة — 6 أحرف على الأقل.",
    "auth/too-many-requests": "محاولات كثيرة. انتظري قليلاً ثم حاولي مجدداً.",
    "auth/network-request-failed": "تعذّر الاتصال بالإنترنت.",
    "permission-denied": "ليست لديك صلاحية لهذه العملية.",
    "storage/unauthorized": "ليست لديك صلاحية لرفع أو فتح هذا الملف (تحقّقي من الحجم والنوع).",
    "storage/quota-exceeded": "تم تجاوز سعة التخزين المتاحة.",
    "storage/canceled": "أُلغي الرفع.",
    "resource-exhausted": "تم بلوغ الحد اليومي أو سعة التخزين المجانية للمنصة. حاولي لاحقاً أو تواصلي مع المشرفة.",
    "unavailable": "تعذّر الاتصال بالخادم. تحقّقي من الإنترنت وحاولي مجدداً.",
    "storage/retry-limit-exceeded": "انقطع الاتصال أثناء الرفع. حاولي مرة أخرى.",
  };
  return map[c] || map[c.replace("firestore/", "")] || (e && e.message) || "حدث خطأ غير متوقع.";
}
function openModal(html, wide = false) {
  $("#modal-body").innerHTML = html;
  $(".modal-box").classList.toggle("wide", wide);
  $("#modal").hidden = false;
  const first = $("#modal-body input, #modal-body textarea, #modal-body select");
  if (first) setTimeout(() => first.focus(), 50);
}
function closeModal() { $("#modal").hidden = true; $("#modal-body").innerHTML = ""; }
function confirmBox(title, text, okLabel = "تأكيد", danger = false) {
  return new Promise((resolve) => {
    openModal(`<h3>${esc(title)}</h3><p>${text}</p>
      <div class="modal-actions">
        <button class="btn ${danger ? "btn-danger" : ""}" id="cf-ok">${esc(okLabel)}</button>
        <button class="btn btn-ghost" id="cf-no">إلغاء</button></div>`);
    $("#cf-ok").onclick = () => { closeModal(); resolve(true); };
    $("#cf-no").onclick = () => { closeModal(); resolve(false); };
  });
}
function promptBox(title, label, value = "") {
  return new Promise((resolve) => {
    openModal(`<h3>${esc(title)}</h3>
      <form id="pr-form"><div class="field"><label>${esc(label)}</label>
      <input class="input" id="pr-val" value="${esc(value)}" required maxlength="150"></div>
      <div class="modal-actions"><button class="btn">حفظ</button>
      <button type="button" class="btn btn-ghost" id="pr-no">إلغاء</button></div></form>`);
    $("#pr-form").onsubmit = (e) => { e.preventDefault(); const v = $("#pr-val").value.trim(); closeModal(); resolve(v || null); };
    $("#pr-no").onclick = () => { closeModal(); resolve(null); };
  });
}

// ---------------- الخطة والصلاحيات ----------------
function planInfo() {
  const p = state.profile || {};
  const plans = { ...DEFAULT_SETTINGS.plans, ...(state.settings.plans || {}) };
  let plan = p.plan || "free";
  const expired = plan !== "free" && p.subscriptionEnd && p.subscriptionEnd < Date.now();
  if (expired) plan = "free"; // عند انتهاء الاشتراك: تبقى الملفات وتعود الحدود للمجاني
  const lim = plans[plan] || plans.free;
  return { plan, label: lim.label, maxFile: Math.min(lim.maxFileMB, HARD_MAX_MB) * 1048576, maxStorage: lim.maxStorageMB * 1048576, expired, suspended: p.status === "suspended" };
}
const usedBytes = () => state.files.reduce((s, f) => s + (f.size || 0), 0);
function canWrite() {
  const pi = planInfo();
  if (pi.suspended) { toast("الحساب موقوف مؤقتاً — يمكنك عرض ملفاتك وتنزيلها فقط.", "err"); return false; }
  return true;
}

// ---------------- الإقلاع ----------------
async function boot() {
  const cfg = window.FIREBASE_CONFIG || {};
  const configured = cfg.apiKey && !String(cfg.apiKey).startsWith("PASTE");
  try {
    if (configured) {
      const { createFirebaseStore } = await import("./store-firebase.js");
      state.store = await createFirebaseStore(cfg);
    } else {
      state.store = createDemoStore();
    }
  } catch (e) {
    console.error(e);
    $("#splash").hidden = true; app.hidden = false;
    app.innerHTML = `<div class="auth-panel"><div class="auth-card"><h2>تعذّر الاتصال بالخدمة</h2>
      <p class="sub">تأكدي من اتصال الإنترنت ومن صحة إعدادات Firebase في ملف firebase-config.js ثم أعيدي تحميل الصفحة.</p>
      <button class="btn btn-block" onclick="location.reload()">إعادة المحاولة</button></div></div>`;
    return;
  }
  state.store.onAuth(async (user) => {
    state.user = user;
    if (!user) { state.profile = null; $("#splash").hidden = true; app.hidden = false; renderAuth("login"); return; }
    try {
      state.profile = await state.store.ensureProfile(user);
      const s = await state.store.getSettings().catch(() => null);
      state.settings = mergeSettings(s);
      await loadAll();
      state.view = "home"; state.section = null; state.folderId = null;
      $("#splash").hidden = true; app.hidden = false;
      if (state.profile.status === "pending" && state.profile.role !== "admin") renderPending();
      else renderShell();
    } catch (e) {
      console.error(e);
      $("#splash").hidden = true; app.hidden = false;
      toast(arErr(e), "err");
      renderAuth("login");
    }
  });
}
function mergeSettings(s) {
  s = s || {};
  const plans = {};
  for (const k of Object.keys(DEFAULT_SETTINGS.plans)) plans[k] = { ...DEFAULT_SETTINGS.plans[k], ...((s.plans || {})[k] || {}) };
  return { ...DEFAULT_SETTINGS, ...s, plans };
}
async function loadAll() {
  const uid = state.user.uid;
  const [files, folders, reports] = await Promise.all([
    state.store.listFiles(uid), state.store.listFolders(uid), state.store.listReports(uid),
  ]);
  state.files = files; state.folders = folders; state.reports = reports;
}

// ---------------- شاشات الدخول ----------------
function renderAuth(mode) {
  const demo = state.store.mode === "demo";
  const demoNote = demo ? `<div class="demo-banner"><b>الوضع التجريبي:</b> المنصة لم تُربط بـ Firebase بعد، لذلك البيانات للمعاينة فقط وتُمسح عند إغلاق الصفحة.<br>حساب مشرفة للتجربة: admin@demo.sa / 123456</div>` : "";
  let form = "";
  if (mode === "login") {
    form = `<h2>تسجيل الدخول</h2><p class="sub">أهلاً بكِ، أدخلي بيانات حسابك</p>${demoNote}
      <form data-form="login">
        <div class="field"><label for="email">البريد الإلكتروني</label><input class="input" id="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="pw">كلمة المرور</label><input class="input" id="pw" type="password" autocomplete="current-password" required></div>
        <div id="auth-msg"></div>
        <button class="btn btn-block">دخول</button>
      </form>
      <div class="auth-links"><button class="link-btn" data-action="auth" data-mode="signup">إنشاء حساب جديد</button>
      <button class="link-btn" data-action="auth" data-mode="reset">نسيت كلمة المرور؟</button></div>`;
  } else if (mode === "signup") {
    form = `<h2>إنشاء حساب جديد</h2><p class="sub">الحساب مجاني خلال فترة الإطلاق</p>${demoNote}
      <form data-form="signup">
        <div class="field"><label for="name">الاسم</label><input class="input" id="name" required maxlength="80" autocomplete="name"></div>
        <div class="field"><label for="email">البريد الإلكتروني</label><input class="input" id="email" type="email" required autocomplete="email"></div>
        <div class="field"><label for="pw">كلمة المرور</label><input class="input" id="pw" type="password" minlength="6" required autocomplete="new-password"><span class="hint">6 أحرف أو أرقام على الأقل</span></div>
        <div class="field"><label for="pw2">تأكيد كلمة المرور</label><input class="input" id="pw2" type="password" minlength="6" required autocomplete="new-password"></div>
        <div id="auth-msg"></div>
        <button class="btn btn-block">إنشاء الحساب</button>
      </form>
      <div class="auth-links"><button class="link-btn" data-action="auth" data-mode="login">لديّ حساب — تسجيل الدخول</button></div>`;
  } else {
    form = `<h2>استعادة كلمة المرور</h2><p class="sub">سنرسل رابط تعيين كلمة مرور جديدة إلى بريدك</p>
      <form data-form="reset">
        <div class="field"><label for="email">البريد الإلكتروني</label><input class="input" id="email" type="email" required></div>
        <div id="auth-msg"></div>
        <button class="btn btn-block">إرسال الرابط</button>
      </form>
      <div class="auth-links"><button class="link-btn" data-action="auth" data-mode="login">العودة لتسجيل الدخول</button></div>`;
  }
  app.innerHTML = `<div class="auth-wrap">
    <div class="auth-hero"><div style="font-size:52px">📁</div>
      <h1>مكتبي الإداري الرقمي</h1>
      <p>مساحتك الخاصة لحفظ أعمالك وتقاريرك وشواهدك إلكترونياً — من أي جوال أو كمبيوتر.</p>
      <ul><li>حفظ سحابي دائم وآمن</li><li>ملفاتك لا يراها أحد غيرك</li><li>تقارير جاهزة للطباعة وPDF</li><li>أرشيف منظم حسب العام الدراسي</li></ul>
    </div>
    <div class="auth-panel"><div class="auth-card">${form}</div></div></div>`;
}
function authMsg(text, kind = "err") { const m = $("#auth-msg"); if (m) m.innerHTML = `<div class="alert ${kind}">${esc(text)}</div>`; }

// ---------------- شاشة انتظار التفعيل ----------------
function renderPending() {
  const p = state.profile; const s = state.settings;
  const info = (s.paymentInfo || "").trim();
  app.innerHTML = `<div class="auth-panel" style="min-height:100vh"><div class="auth-card" style="max-width:560px">
    <div style="font-size:48px;text-align:center">⏳</div>
    <h2 style="text-align:center">حسابك بانتظار التفعيل</h2>
    <p class="sub" style="text-align:center">أهلاً ${esc(p.name)}، تم إنشاء حسابك بنجاح (${esc(p.email)}).<br>سيُفعَّل حسابك من مشرفة المنصة بعد إتمام الاشتراك.</p>
    ${info ? `<div class="alert info" style="white-space:pre-wrap;line-height:1.9"><b>طريقة الاشتراك:</b>\n${esc(info)}</div>` : `<div class="alert info">تواصلي مع مشرفة المنصة لإتمام الاشتراك وتفعيل حسابك.</div>`}
    <button class="btn btn-block" data-action="recheck">🔄 تحقّقي من التفعيل</button>
    <button class="btn btn-ghost btn-block" style="margin-top:10px" data-action="logout-now">🚪 تسجيل الخروج</button>
  </div></div>`;
}

// ---------------- الهيكل الرئيسي ----------------
function renderShell() {
  const p = state.profile; const pi = planInfo();
  const isAdmin = p.role === "admin";
  const navBtn = (id, ico, name, extra = "") =>
    `<button class="nav-item ${isActive(id) ? "active" : ""}" data-action="go" data-view="${id}" ${extra}><span class="ico">${ico}</span>${esc(name)}</button>`;
  const inIframe = window.self !== window.top;
  app.innerHTML = `<div class="shell">
    <aside class="sidebar" id="sidebar">
      <div class="brand"><div class="brand-icon">📁</div><div><div class="brand-name">مكتبي الإداري الرقمي</div><div class="brand-sub">${state.store.mode === "demo" ? "وضع تجريبي" : "مساحة عمل خاصة"}</div></div></div>
      <nav class="nav">
        ${navBtn("home", "🏠", "الرئيسية")}
        <div class="nav-sep">الأقسام</div>
        ${MAIN_SECTIONS.map((s) => navBtn("sec:" + s.id, s.ico, s.short || s.name)).join("")}
        <div class="nav-sep">التقارير المتخصصة</div>
        ${SPECIAL_SECTIONS.map((s) => navBtn("sec:" + s.id, s.ico, s.short || s.name)).join("")}
        <div class="nav-sep">الأدوات</div>
        ${EXTRA_VIEWS.map((v) => navBtn(v.id, v.ico, v.name)).join("")}
        ${navBtn("trash", "🗑️", "سلة المحذوفات")}
        ${navBtn("backup", "💾", "النسخ الاحتياطي")}
        ${navBtn("account", "👤", "حسابي والاشتراك")}
        ${isAdmin ? `<div class="nav-sep">الإدارة</div>${navBtn("admin", "🛡️", "لوحة المشرفة")}` : ""}
        <div style="flex:1"></div>
        <button class="nav-item" data-action="logout"><span class="ico">🚪</span>تسجيل الخروج</button>
      </nav>
    </aside>
    <div class="backdrop" id="backdrop" hidden data-action="menu"></div>
    <div class="main">
      <header class="topbar">
        <div class="topbar-title"><button class="icon-btn menu-toggle" data-action="menu" aria-label="القائمة">☰</button><span id="view-title"></span></div>
        <div class="user-chip"><span class="plan-badge">${esc(pi.label)}</span><span class="user-name">${esc(p.name)}</span><div class="avatar">${esc((p.name || "؟").trim()[0])}</div></div>
      </header>
      ${inIframe ? `<div class="alert info" style="margin:12px 24px 0">لأفضل تجربة على الجوال: <a href="${esc(location.href)}" target="_blank" rel="noopener"><b>افتحي المنصة في نافذة مستقلة</b></a></div>` : ""}
      ${pi.suspended ? `<div class="alert warn" style="margin:12px 24px 0">حسابك موقوف مؤقتاً. ملفاتك محفوظة ويمكنك عرضها وتنزيلها، لكن لا يمكن رفع ملفات جديدة. تواصلي مع المشرفة.</div>` : ""}
      ${pi.expired ? `<div class="alert warn" style="margin:12px 24px 0">انتهى اشتراكك. ملفاتك محفوظة كما هي، وتطبّق عليك حدود الخطة المجانية حتى التجديد.</div>` : ""}
      <main class="content" id="content"></main>
    </div></div>`;
  renderView();
}
function isActive(id) {
  if (id.startsWith("sec:")) return state.view === "section" && state.section === id.slice(4);
  return state.view === id;
}
function setTitle(t) { const el = $("#view-title"); if (el) el.textContent = t; document.title = t + " — مكتبي الإداري الرقمي"; }
function refreshNav() {
  document.querySelectorAll(".nav-item[data-view]").forEach((b) => b.classList.toggle("active", isActive(b.dataset.view)));
}
function renderView() {
  refreshNav();
  const c = $("#content"); if (!c) return;
  const v = state.view;
  if (v === "home") c.innerHTML = viewHome();
  else if (v === "section") c.innerHTML = viewSection();
  else if (v === "archive") c.innerHTML = viewArchive();
  else if (v === "search") { c.innerHTML = viewSearch(); const i = $("#search-input"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  else if (v === "trash") c.innerHTML = viewTrash();
  else if (v === "backup") c.innerHTML = viewBackup();
  else if (v === "account") c.innerHTML = viewAccount();
  else if (v === "admin") { c.innerHTML = `<div class="empty"><div class="spinner dark" style="margin:auto"></div></div>`; viewAdmin().then((h) => { if (state.view === "admin") c.innerHTML = h; }); }
  window.scrollTo(0, 0);
}

// ---------------- الرئيسية ----------------
function viewHome() {
  setTitle("الرئيسية");
  const p = state.profile; const pi = planInfo();
  const live = state.files.filter((f) => !f.deleted);
  const used = usedBytes(); const pct = Math.min(100, Math.round((used / pi.maxStorage) * 100));
  const yearCount = live.filter((f) => f.year === DEFAULT_YEAR).length;
  const reports = state.reports.filter((r) => !r.deleted).length;
  const recent = [...live].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);
  const count = (sid) => live.filter((f) => f.section === sid && !f.archived).length + state.reports.filter((r) => rSec(r) === sid && !r.deleted && !r.archived).length;
  const tile = (s) => `<button class="tile" data-action="go" data-view="sec:${s.id}"><span class="ico">${s.ico}</span>${esc(s.name)}<span class="count">${count(s.id)} عنصر</span></button>`;
  return `
    <div class="card welcome"><h2>مرحباً ${esc(p.name)} 👋</h2><p>${fmtHijri(Date.now())} — العام الدراسي ${DEFAULT_YEAR}هـ</p></div>
    <div class="stats">
      <div class="stat"><div class="stat-num">${live.length}</div><div class="stat-label">ملف محفوظ</div></div>
      <div class="stat"><div class="stat-num">${reports}</div><div class="stat-label">تقرير مكتوب</div></div>
      <div class="stat"><div class="stat-num">${yearCount}</div><div class="stat-label">ملفات هذا العام</div></div>
      <div class="stat"><div class="stat-label">المساحة المستخدمة</div><div style="font-weight:800">${fmtSize(used)} من ${fmtSize(pi.maxStorage)}</div><div class="progress"><span style="width:${pct}%"></span></div></div>
    </div>
    <div class="section-title">أقسام مكتبي</div>
    <div class="tiles">
      ${MAIN_SECTIONS.map(tile).join("")}
      ${EXTRA_VIEWS.map((v) => `<button class="tile" data-action="go" data-view="${v.id}"><span class="ico">${v.ico}</span>${esc(v.name)}</button>`).join("")}
    </div>
    <div class="section-title" style="margin-top:24px">التقارير المتخصصة</div>
    <div class="tiles">${SPECIAL_SECTIONS.map(tile).join("")}</div>
    <div class="section-title" style="margin-top:24px">آخر الملفات المرفوعة</div>
    ${recent.length ? `<div class="file-list">${recent.map(fileRow).join("")}</div>` : emptyBox("📂", "لم ترفعي أي ملف بعد. اختاري قسماً من الأعلى ثم اضغطي «رفع ملفات».")}`;
}
const emptyBox = (ico, text) => `<div class="empty card"><div class="ico">${ico}</div><div>${text}</div></div>`;

// ---------------- القسم ----------------
function folderChain(fid) {
  const chain = []; let f = state.folders.find((x) => x.id === fid);
  while (f) { chain.unshift(f); f = state.folders.find((x) => x.id === f.parentId); }
  return chain;
}
function applyFilters(list) {
  const { year, type, sort } = state.filters;
  let r = list.filter((f) => (!year || f.year === year) && (!type || (f.kind === "report" ? type === "report" : typeOf(f.name) === type)));
  const key = (x) => x.createdAt || 0;
  if (sort === "new") r.sort((a, b) => key(b) - key(a));
  else if (sort === "old") r.sort((a, b) => key(a) - key(b));
  else if (sort === "name") r.sort((a, b) => (a.name || a.title || "").localeCompare(b.name || b.title || "", "ar"));
  return r;
}
function filterBar(includeReports) {
  const f = state.filters;
  return `<select class="input" data-change="filter" data-key="year"><option value="">كل الأعوام</option>${YEARS.map((y) => `<option value="${y}" ${f.year === y ? "selected" : ""}>${y}هـ</option>`).join("")}</select>
    <select class="input" data-change="filter" data-key="type"><option value="">كل الأنواع</option>
      ${Object.entries(FILE_TYPES).map(([k, t]) => `<option value="${k}" ${f.type === k ? "selected" : ""}>${t.label}</option>`).join("")}
      ${includeReports ? `<option value="report" ${f.type === "report" ? "selected" : ""}>تقرير مكتوب</option>` : ""}</select>
    <select class="input" data-change="filter" data-key="sort">
      <option value="new" ${f.sort === "new" ? "selected" : ""}>الأحدث أولاً</option>
      <option value="old" ${f.sort === "old" ? "selected" : ""}>الأقدم أولاً</option>
      <option value="name" ${f.sort === "name" ? "selected" : ""}>حسب الاسم</option></select>`;
}
function viewSection() {
  const sec = SECTIONS.find((s) => s.id === state.section);
  setTitle(sec.short || sec.name);
  const isReports = !!sec.reports;
  const fid = state.folderId || null;
  const folders = state.folders.filter((f) => f.section === sec.id && (f.parentId || null) === fid).sort((a, b) => a.name.localeCompare(b.name, "ar"));
  let items = state.files.filter((f) => f.section === sec.id && (f.folderId || null) === fid && !f.deleted && !f.archived);
  if (isReports) items = items.concat(state.reports.filter((r) => rSec(r) === sec.id && !r.deleted && !r.archived && (r.folderId || null) === fid).map((r) => ({ ...r, kind: "report", name: r.title })));
  items = applyFilters(items);
  const chain = folderChain(fid);
  return `
    <div class="row-between" style="margin-bottom:12px"><h2 style="margin:0;color:var(--navy)">${sec.ico} ${esc(sec.name)}</h2></div>
    <div class="toolbar">
      <button class="btn" data-action="upload">⬆️ رفع ملفات</button>
      ${isReports ? `<button class="btn btn-navy" data-action="new-report">✍️ كتابة تقرير</button>` : ""}
      <button class="btn btn-outline" data-action="new-folder">📁 مجلد جديد</button>
    </div>
    <div class="toolbar">${filterBar(isReports)}</div>
    <div class="breadcrumb"><button data-action="open-folder" data-id="">${esc(sec.short || sec.name)}</button>
      ${chain.map((f) => `<span>‹</span><button data-action="open-folder" data-id="${f.id}">${esc(f.name)}</button>`).join("")}</div>
    ${folders.length ? `<div class="folders">${folders.map((f) => {
      const n = state.files.filter((x) => x.folderId === f.id && !x.deleted).length + state.folders.filter((x) => x.parentId === f.id).length;
      return `<div class="folder" data-action="open-folder" data-id="${f.id}"><span class="ico">📁</span><span class="name">${esc(f.name)}<br><small class="hint">${n} عنصر</small></span>
        <button class="icon-btn more" data-action="folder-menu" data-id="${f.id}" aria-label="خيارات المجلد" title="خيارات">⋯</button></div>`;
    }).join("")}</div>` : ""}
    ${items.length ? `<div class="file-list">${items.map((x) => (x.kind === "report" ? reportRow(x) : fileRow(x))).join("")}</div>`
      : folders.length ? "" : emptyBox(sec.ico, isReports ? "لا توجد تقارير هنا بعد. اضغطي «كتابة تقرير» أو «رفع ملفات»." : "هذا المكان فارغ. اضغطي «رفع ملفات» لإضافة أول ملف.")}`;
}
function fileRow(f, opts = {}) {
  const t = FILE_TYPES[typeOf(f.name)] || { cls: "ft-other", txt: "📄", label: "ملف" };
  const folder = f.folderId ? state.folders.find((x) => x.id === f.folderId) : null;
  const actions = opts.trash
    ? `<button class="btn btn-sm" data-action="restore" data-id="${f.id}">↩️ استعادة</button>
       <button class="btn btn-sm btn-danger" data-action="purge" data-id="${f.id}">حذف نهائي</button>`
    : `<button class="btn btn-sm btn-outline" data-action="preview" data-id="${f.id}">👁️ معاينة</button>
       <button class="btn btn-sm btn-outline" data-action="download" data-id="${f.id}">⬇️ تنزيل</button>
       <button class="icon-btn" data-action="file-menu" data-id="${f.id}" title="خيارات أخرى" aria-label="خيارات أخرى">⋯</button>`;
  return `<div class="file-row"><div class="file-icon ${t.cls}">${t.txt}</div>
    <div class="file-info"><div class="file-name">${esc(f.name)}</div>
      <div class="file-meta"><span>${esc(sectionName(f.section))}${folder ? " ‹ " + esc(folder.name) : ""}</span><span>${f.year ? esc(f.year) + "هـ" : ""}</span><span>${fmtSize(f.size)}</span><span>${fmtDate(f.createdAt)}</span>${f.archived ? '<span class="tag warn">مؤرشف</span>' : ""}</div>
      ${f.note ? `<div class="hint">${esc(f.note)}</div>` : ""}</div>
    <div class="file-actions">${actions}</div></div>`;
}
function reportRow(r, opts = {}) {
  const actions = opts.trash
    ? `<button class="btn btn-sm" data-action="report-restore" data-id="${r.id}">↩️ استعادة</button>
       <button class="btn btn-sm btn-danger" data-action="report-purge" data-id="${r.id}">حذف نهائي</button>`
    : `<button class="btn btn-sm btn-outline" data-action="report-open" data-id="${r.id}">✏️ فتح</button>
       <button class="btn btn-sm btn-outline" data-action="report-print" data-id="${r.id}">🖨️ طباعة / PDF</button>
       <button class="icon-btn" data-action="report-menu" data-id="${r.id}" title="خيارات أخرى" aria-label="خيارات أخرى">⋯</button>`;
  return `<div class="file-row"><div class="file-icon ft-report">✍️</div>
    <div class="file-info"><div class="file-name">${esc(r.title)}</div>
      <div class="file-meta"><span class="tag">تقرير ${esc(REPORT_TYPES[r.rtype] || "")}</span>${state.view !== "section" ? `<span>${esc(sectionName(rSec(r)))}</span>` : ""}<span>${r.year ? esc(r.year) + "هـ" : ""}</span><span>${esc(r.date || fmtDate(r.createdAt))}</span>${r.archived ? '<span class="tag warn">مؤرشف</span>' : ""}</div></div>
    <div class="file-actions">${actions}</div></div>`;
}

// ---------------- الأرشيف ----------------
function viewArchive() {
  setTitle("الأرشيف الإلكتروني");
  const y = state.archiveYear;
  const files = state.files.filter((f) => !f.deleted && (!y || f.year === y));
  const reports = state.reports.filter((r) => !r.deleted && (!y || r.year === y)).map((r) => ({ ...r, kind: "report", name: r.title }));
  const all = files.concat(reports);
  const byYear = {};
  all.forEach((x) => { (byYear[x.year || "بدون عام"] ||= []).push(x); });
  const years = Object.keys(byYear).sort((a, b) => b.localeCompare(a));
  return `<div class="card"><h3>🗄️ الأرشيف الإلكتروني</h3>
    <p class="hint" style="margin-top:0">كل ملفاتك مرتبة حسب العام الدراسي ثم القسم. يمكنك أرشفة ملفات الأعوام السابقة من زر «⋯» بجانب أي ملف لتخفيف الأقسام.</p>
    <div class="toolbar"><select class="input" data-change="archive-year"><option value="">كل الأعوام</option>${YEARS.map((yy) => `<option value="${yy}" ${y === yy ? "selected" : ""}>${yy}هـ</option>`).join("")}</select>
    <button class="btn btn-outline" data-action="print-index">🖨️ طباعة فهرس الأرشيف</button></div></div>
    ${years.length ? years.map((yy) => {
      const list = byYear[yy];
      return `<div class="section-title">العام الدراسي ${esc(yy)}${yy === "بدون عام" ? "" : "هـ"} <span class="tag">${list.length}</span></div>
        ${SECTIONS.map((s) => {
          const inSec = list.filter((x) => (x.kind === "report" ? rSec(x) : x.section) === s.id);
          if (!inSec.length) return "";
          return `<details class="card" style="padding:14px 18px"><summary style="cursor:pointer;font-weight:800">${s.ico} ${esc(s.name)} (${inSec.length})</summary>
            <div class="file-list" style="margin-top:12px">${inSec.map((x) => (x.kind === "report" ? reportRow(x) : fileRow(x))).join("")}</div></details>`;
        }).join("")}`;
    }).join("") : emptyBox("🗄️", "لا توجد ملفات في الأرشيف لهذا الاختيار.")}`;
}

// ---------------- البحث ----------------
const norm = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ً-ْ]/g, "");
function searchResults() {
  const q = norm(state.searchQ.trim());
  if (!q) return null;
  const words = q.split(/\s+/);
  const hay = (x) => norm([x.name, x.title, x.note, x.content, sectionName(x.section), x.year, REPORT_TYPES[x.rtype], (state.folders.find((f) => f.id === x.folderId) || {}).name].join(" "));
  const match = (x) => words.every((w) => hay(x).includes(w));
  const files = state.files.filter((f) => !f.deleted && match(f));
  const reports = state.reports.filter((r) => !r.deleted && match(r)).map((r) => ({ ...r, kind: "report", name: r.title, section: rSec(r) }));
  return applyFilters(files.concat(reports));
}
function viewSearch() {
  setTitle("البحث عن ملف");
  return `<div class="card"><h3>🔎 البحث عن ملف</h3>
    <div class="field"><input class="input" id="search-input" data-input="search" placeholder="اكتبي اسم الملف أو جزءاً منه، أو اسم القسم، أو العام…" value="${esc(state.searchQ)}" style="font-size:19px;min-height:60px"></div>
    <div class="toolbar">${filterBar(true)}</div></div>
    <div id="search-results">${searchResultsHtml()}</div>`;
}
function searchResultsHtml() {
  const r = searchResults();
  if (r === null) return emptyBox("🔎", "ابدئي الكتابة وستظهر النتائج فوراً.");
  if (!r.length) return emptyBox("🤷‍♀️", "لا توجد نتائج مطابقة. جرّبي كلمة أخرى.");
  return `<p class="hint">${r.length} نتيجة</p><div class="file-list">${r.map((x) => (x.kind === "report" ? reportRow(x) : fileRow(x))).join("")}</div>`;
}

// ---------------- السلة ----------------
function viewTrash() {
  setTitle("سلة المحذوفات");
  const files = state.files.filter((f) => f.deleted);
  const reports = state.reports.filter((r) => r.deleted);
  const total = files.length + reports.length;
  return `<div class="card"><h3>🗑️ سلة المحذوفات</h3>
    <p class="hint" style="margin-top:0">الملفات المحذوفة تبقى هنا ويمكنك استعادتها في أي وقت. لا يُحذف الملف نهائياً إلا إذا ضغطتِ «حذف نهائي».</p>
    ${total ? `<button class="btn btn-danger btn-sm" data-action="empty-trash">إفراغ السلة نهائياً (${total})</button>` : ""}</div>
    ${total ? `<div class="file-list">${files.map((f) => fileRow(f, { trash: true })).join("")}${reports.map((r) => reportRow(r, { trash: true })).join("")}</div>` : emptyBox("✨", "السلة فارغة.")}`;
}

// ---------------- النسخ الاحتياطي ----------------
function viewBackup() {
  setTitle("النسخ الاحتياطي");
  const live = state.files.filter((f) => !f.deleted);
  return `<div class="card"><h3>💾 تنزيل نسخة احتياطية كاملة</h3>
    <p>ينزّل ملف مضغوط (ZIP) يحتوي كل ملفاتك مرتبة في مجلدات حسب <b>القسم ثم العام الدراسي</b>، مع تقاريرك المكتوبة وفهرس بكل الملفات.</p>
    <p class="hint">عدد الملفات: ${live.length} — الحجم التقريبي: ${fmtSize(live.reduce((s, f) => s + (f.size || 0), 0))}</p>
    <button class="btn" data-action="backup-zip">⬇️ تنزيل النسخة الاحتياطية (ZIP)</button>
    <div id="backup-progress" style="margin-top:14px"></div></div>
    <div class="card"><h3>📄 تنزيل فهرس الملفات فقط</h3>
    <p>جدول (Excel/CSV) بأسماء كل ملفاتك وأقسامها وتواريخها — مفيد للجرد والمراجعة.</p>
    <button class="btn btn-outline" data-action="backup-csv">⬇️ تنزيل الفهرس</button></div>
    <div class="card"><h3>🛡️ كيف تُحمى ملفاتك؟</h3>
    <ul style="margin:0;padding-inline-start:20px;line-height:2">
      <li>ملفاتك محفوظة في السحابة وليست على جهازك — ادخلي من أي جهاز وستجدينها كما هي.</li>
      <li>الحذف يذهب أولاً إلى <b>سلة المحذوفات</b> ويمكن الاستعادة منها.</li>
      <li>إدارة المنصة تحتفظ بنسخ احتياطية دورية لقاعدة البيانات قابلة للاستعادة.</li>
      <li>عند انتهاء الاشتراك <b>لا تُحذف ملفاتك</b>.</li></ul></div>`;
}

// ---------------- الحساب ----------------
function viewAccount() {
  setTitle("حسابي والاشتراك");
  const p = state.profile; const pi = planInfo(); const s = state.settings;
  const used = usedBytes(); const pct = Math.min(100, Math.round((used / pi.maxStorage) * 100));
  const planCards = ["monthly", "yearly"].map((k) => {
    const pl = s.plans[k];
    return `<div class="stat"><div style="font-weight:800;font-size:19px">اشتراك ${esc(pl.label)}</div>
      <div class="hint">حتى ${fmtSize(pl.maxStorageMB * 1048576)} — ملف حتى ${Math.min(pl.maxFileMB, HARD_MAX_MB)} م.ب</div>
      <div style="margin:8px 0;font-weight:800;color:var(--petrol)">${pl.priceSAR ? pl.priceSAR + " ريال" : "السعر يُعلن لاحقاً"}</div>
      <button class="btn btn-sm btn-block" data-action="subscribe" data-plan="${k}">اشترِكي</button></div>`;
  }).join("");
  return `<div class="grid-2">
    <div class="card"><h3>👤 بيانات الحساب</h3>
      <form data-form="profile"><div class="field"><label>الاسم</label><input class="input" id="pf-name" value="${esc(p.name)}" required maxlength="80"></div>
      <div class="field"><label>البريد الإلكتروني</label><input class="input" value="${esc(p.email)}" disabled></div>
      <button class="btn">حفظ الاسم</button></form>
      <hr style="border:none;border-top:1px solid var(--border);margin:18px 0">
      <button class="btn btn-outline btn-block" data-action="change-pw">🔑 تغيير كلمة المرور (رابط على بريدك)</button>
      <button class="btn btn-ghost btn-block" style="margin-top:10px" data-action="logout">🚪 تسجيل الخروج</button></div>
    <div class="card"><h3>⭐ الاشتراك</h3>
      <p>خطتك الحالية: <span class="tag ok">${esc(pi.label)}</span> ${pi.expired ? '<span class="tag warn">منتهٍ</span>' : ""} ${pi.suspended ? '<span class="tag danger">موقوف</span>' : ""}</p>
      ${p.subscriptionEnd ? `<p>ينتهي في: ${fmtDate(p.subscriptionEnd)}</p>` : ""}
      <p>المساحة: ${fmtSize(used)} من ${fmtSize(pi.maxStorage)}</p><div class="progress"><span style="width:${pct}%"></span></div>
      <p class="hint">الحد الأقصى لحجم الملف الواحد: ${fmtSize(pi.maxFile)}</p>
      ${s.launchFree ? `<div class="alert ok">🎉 المنصة مجانية خلال فترة الإطلاق.</div>` : ""}
      <div class="stats" style="grid-template-columns:1fr 1fr">${planCards}</div></div></div>`;
}

// ---------------- لوحة المشرفة ----------------
async function viewAdmin() {
  setTitle("لوحة المشرفة");
  let users = [];
  try { users = await state.store.listUsers(); } catch (e) { return `<div class="alert err">${esc(arErr(e))}</div>`; }
  state._adminUsers = users;
  const s = state.settings; const now = Date.now();
  const paid = users.filter((u) => u.plan !== "free" && (!u.subscriptionEnd || u.subscriptionEnd > now)).length;
  const susp = users.filter((u) => u.status === "suspended").length;
  const pend = users.filter((u) => u.status === "pending").length;
  const planOpts = (cur) => Object.entries(s.plans).map(([k, v]) => `<option value="${k}" ${cur === k ? "selected" : ""}>${esc(v.label)}</option>`).join("");
  const toDateInput = (t) => (t ? new Date(t).toISOString().slice(0, 10) : "");
  return `<div class="stats">
      <div class="stat"><div class="stat-num">${users.length}</div><div class="stat-label">حساب مسجّل</div></div>
      <div class="stat"><div class="stat-num">${paid}</div><div class="stat-label">اشتراك مدفوع فعّال</div></div>
      <div class="stat"><div class="stat-num" style="color:var(--warn)">${pend}</div><div class="stat-label">بانتظار التفعيل</div></div>
      <div class="stat"><div class="stat-num">${susp}</div><div class="stat-label">حساب موقوف</div></div>
      <div class="stat"><div class="stat-num">${fmtSize(users.reduce((a, u) => a + (u.storageUsed || 0), 0))}</div><div class="stat-label">إجمالي التخزين</div></div></div>
    <div class="card"><h3>👥 الحسابات والاشتراكات</h3>
      <p class="hint" style="margin-top:0">لوحة المشرفة تدير الحسابات والاشتراكات فقط — <b>لا يمكنها فتح ملفات أي إدارية</b> حفاظاً على الخصوصية.</p>
      <div class="field"><input class="input" data-input="admin-filter" placeholder="ابحثي بالاسم أو البريد…"></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>الاسم</th><th>البريد</th><th>الخطة</th><th>ينتهي في</th><th>الحالة</th><th>التخزين</th><th>آخر دخول</th><th></th></tr></thead><tbody>
      ${users.sort((a, b) => ((b.status === "pending") - (a.status === "pending")) || ((b.createdAt || 0) - (a.createdAt || 0))).map((u) => `<tr data-row="${u.uid}" data-search="${esc(norm(u.name + " " + u.email))}">
        <td><b>${esc(u.name)}</b>${u.role === "admin" ? ' <span class="tag">مشرفة</span>' : ""}</td><td>${esc(u.email)}</td>
        <td><select class="input" style="min-width:110px" data-f="plan">${planOpts(u.plan)}</select></td>
        <td><input class="input" type="date" data-f="end" value="${toDateInput(u.subscriptionEnd)}"></td>
        <td><select class="input" data-f="status"><option value="pending" ${u.status === "pending" ? "selected" : ""}>⏳ بانتظار التفعيل</option><option value="active" ${u.status === "active" ? "selected" : ""}>✅ فعّال</option><option value="suspended" ${u.status === "suspended" ? "selected" : ""}>⛔ موقوف</option></select></td>
        <td>${fmtSize(u.storageUsed)}</td><td>${fmtDate(u.lastLogin)}</td>
        <td><button class="btn btn-sm" data-action="admin-save-user" data-id="${u.uid}">حفظ</button></td></tr>`).join("")}
      </tbody></table></div></div>
    <div class="card"><h3>⚙️ إعدادات الخطط والاشتراكات</h3>
      <form data-form="settings">
        <div class="field"><label><input type="checkbox" id="st-launch" ${s.launchFree ? "checked" : ""}> فترة الإطلاق المجانية مفعّلة</label></div>
        <div class="field"><label for="st-info">طريقة الاشتراك والتحويل (تظهر للإدارية الجديدة وفي صفحة الاشتراك)</label>
          <textarea class="input" id="st-info" maxlength="1500" style="min-height:130px" placeholder="مثال:\nقيمة الاشتراك الشهري: ... ريال\nالتحويل إلى: (اسم البنك والآيبان)\nبعد التحويل أرسلي الإيصال على واتساب: 05xxxxxxxx">${esc(s.paymentInfo || "")}</textarea></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>الخطة</th><th>أقصى حجم للملف (م.ب)</th><th>المساحة الكلية (م.ب)</th><th>السعر (ريال)</th></tr></thead><tbody>
        ${Object.entries(s.plans).map(([k, v]) => `<tr><td><b>${esc(v.label)}</b></td>
          <td><input class="input" type="number" min="1" max="${HARD_MAX_MB}" id="pl-${k}-file" value="${v.maxFileMB}"></td>
          <td><input class="input" type="number" min="10" id="pl-${k}-sto" value="${v.maxStorageMB}"></td>
          <td><input class="input" type="number" min="0" step="0.01" id="pl-${k}-price" value="${v.priceSAR}" ${k === "free" ? "disabled" : ""}></td></tr>`).join("")}
        </tbody></table></div>
        <p class="hint">الحد الأعلى لحجم الملف الواحد ${HARD_MAX_MB} م.ب (مضبوط أيضاً في قواعد الأمان).</p>
        <button class="btn">حفظ الإعدادات</button></form></div>`;
}

// ---------------- رفع الملفات ----------------
function openUpload() {
  if (!canWrite()) return;
  const pi = planInfo();
  const sec = state.section;
  const folders = state.folders.filter((f) => f.section === sec);
  openModal(`<h3>⬆️ رفع ملفات إلى «${esc(sectionName(sec))}»</h3>
    <label class="dropzone" id="dz"><div class="ico">📤</div><div><b>اضغطي هنا لاختيار الملفات</b><br><span class="hint">أو اسحبيها وأفلتيها — PDF، Word، Excel، صور — حتى ${fmtSize(pi.maxFile)} للملف</span></div>
      <input type="file" id="up-input" multiple accept="${ACCEPT}" hidden></label>
    <div id="up-list"></div>
    <div class="grid-2">
      <div class="field"><label>العام الدراسي</label><select class="input" id="up-year">${YEARS.map((y) => `<option ${y === DEFAULT_YEAR ? "selected" : ""} value="${y}">${y}هـ</option>`).join("")}</select></div>
      <div class="field"><label>المجلد</label><select class="input" id="up-folder"><option value="">— بدون مجلد —</option>${folders.map((f) => `<option value="${f.id}" ${f.id === state.folderId ? "selected" : ""}>${esc(folderChain(f.id).map((x) => x.name).join(" ‹ "))}</option>`).join("")}</select></div></div>
    <div class="field"><label>ملاحظة (اختياري)</label><input class="input" id="up-note" maxlength="300" placeholder="مثال: شاهد لمبادرة اليوم الوطني"></div>
    <div class="modal-actions"><button class="btn" id="up-go" disabled>رفع</button><button class="btn btn-ghost" data-close>إغلاق</button></div>`);
  let chosen = [];
  const input = $("#up-input"), dz = $("#dz"), list = $("#up-list"), go = $("#up-go");
  const show = () => {
    list.innerHTML = chosen.map((f, i) => `<div class="upload-item" id="ui-${i}"><span style="flex:2;word-break:break-all">${esc(f.name)} <small class="hint">(${fmtSize(f.size)})</small></span><div class="progress"><span style="width:0%"></span></div><span class="st"></span></div>`).join("");
    go.disabled = !chosen.length;
  };
  const add = (files) => {
    for (const f of files) {
      if (typeOf(f.name) === "other") { toast(`نوع الملف «${f.name}» غير مدعوم.`, "err"); continue; }
      if (f.size > pi.maxFile) { toast(`«${f.name}» أكبر من الحد المسموح (${fmtSize(pi.maxFile)}).`, "err"); continue; }
      chosen.push(f);
    }
    show();
  };
  input.onchange = () => add(input.files);
  dz.ondragover = (e) => { e.preventDefault(); dz.classList.add("drag"); };
  dz.ondragleave = () => dz.classList.remove("drag");
  dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove("drag"); add(e.dataTransfer.files); };
  go.onclick = async () => {
    const total = chosen.reduce((s, f) => s + f.size, 0);
    if (usedBytes() + total > pi.maxStorage) { toast("المساحة المتاحة لا تكفي لهذه الملفات.", "err"); return; }
    go.disabled = true; go.textContent = "جارٍ الرفع…";
    const meta = { section: sec, folderId: $("#up-folder").value || null, year: $("#up-year").value, note: $("#up-note").value.trim() };
    let ok = 0;
    for (let i = 0; i < chosen.length; i++) {
      const row = $("#ui-" + i);
      try {
        const rec = await state.store.uploadFile(state.user.uid, chosen[i], meta, (p) => { if (row) row.querySelector(".progress span").style.width = Math.round(p * 100) + "%"; });
        state.files.push(rec); ok++;
        if (row) row.querySelector(".st").textContent = "✅";
      } catch (e) {
        console.error(e);
        if (row) row.querySelector(".st").textContent = "❌";
        toast(`فشل رفع «${chosen[i].name}»: ${arErr(e)}`, "err");
      }
    }
    if (ok) toast(`تم رفع ${ok} ملف بنجاح ✅`, "ok");
    setTimeout(() => { closeModal(); renderView(); }, 600);
  };
}

// ---------------- المعاينة والتنزيل ----------------
async function previewFile(f) {
  openModal(`<h3>${esc(f.name)}</h3><div class="empty"><div class="spinner dark" style="margin:auto"></div></div>`, true);
  let url;
  try { url = await state.store.getFileUrl(f); } catch (e) { $("#modal-body").innerHTML = `<h3>${esc(f.name)}</h3><div class="alert err">${esc(arErr(e))}</div>`; return; }
  const t = typeOf(f.name);
  let body;
  if (t === "image") body = `<img class="preview-img" src="${esc(url)}" alt="${esc(f.name)}">`;
  else if (t === "pdf") body = `<iframe class="preview-frame" src="${esc(url)}" title="معاينة"></iframe>`;
  else if ((t === "word" || t === "excel") && url.startsWith("https://")) body = `<iframe class="preview-frame" src="https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}" title="معاينة"></iframe><p class="hint">المعاينة عبر عارض Microsoft Office على الإنترنت. إن لم تظهر، استخدمي «تنزيل».</p>`;
  else body = `<div class="empty"><div class="ico">📄</div>لا تتوفر معاينة لهذا النوع هنا. استخدمي «تنزيل» أو «فتح في نافذة جديدة».</div>`;
  $("#modal-body").innerHTML = `<h3>${esc(f.name)}</h3>${body}
    <div class="modal-actions"><button class="btn" data-action="download" data-id="${f.id}">⬇️ تنزيل</button>
    <a class="btn btn-outline" href="${esc(url)}" target="_blank" rel="noopener">↗️ فتح في نافذة جديدة (للطباعة)</a>
    <button class="btn btn-ghost" data-close>إغلاق</button></div>`;
}
function saveBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function downloadFile(f) {
  toast("جارٍ تجهيز التنزيل…");
  try { saveBlob(await state.store.getFileBlob(f), f.name); }
  catch (e) {
    console.warn("blob download failed, opening url", e);
    try { window.open(await state.store.getFileUrl(f), "_blank", "noopener"); } catch (e2) { toast(arErr(e2), "err"); }
  }
}

// ---------------- قوائم الخيارات ----------------
function fileMenu(f) {
  openModal(`<h3>${esc(f.name)}</h3><div style="display:grid;gap:10px">
    <button class="btn btn-outline" data-action="rename" data-id="${f.id}">✏️ إعادة تسمية</button>
    <button class="btn btn-outline" data-action="move" data-id="${f.id}">📂 نقل / تغيير القسم أو العام</button>
    <button class="btn btn-outline" data-action="archive-toggle" data-id="${f.id}">${f.archived ? "📤 إخراج من الأرشيف" : "🗄️ نقل إلى الأرشيف"}</button>
    <button class="btn btn-danger" data-action="trash" data-id="${f.id}">🗑️ حذف (إلى السلة)</button>
    <button class="btn btn-ghost" data-close>إغلاق</button></div>`);
}
function moveDialog(f) {
  const opts = (sec) => state.folders.filter((x) => x.section === sec).map((x) => `<option value="${x.id}" ${x.id === f.folderId ? "selected" : ""}>${esc(folderChain(x.id).map((y) => y.name).join(" ‹ "))}</option>`).join("");
  openModal(`<h3>📂 نقل «${esc(f.name)}»</h3>
    <div class="field"><label>القسم</label><select class="input" id="mv-sec">${SECTIONS.map((s) => `<option value="${s.id}" ${s.id === f.section ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div>
    <div class="field"><label>المجلد</label><select class="input" id="mv-folder"><option value="">— بدون مجلد —</option>${opts(f.section)}</select></div>
    <div class="field"><label>العام الدراسي</label><select class="input" id="mv-year">${YEARS.map((y) => `<option value="${y}" ${y === f.year ? "selected" : ""}>${y}هـ</option>`).join("")}</select></div>
    <div class="field"><label>ملاحظة</label><input class="input" id="mv-note" value="${esc(f.note || "")}" maxlength="300"></div>
    <div class="modal-actions"><button class="btn" id="mv-go">حفظ</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  $("#mv-sec").onchange = () => { $("#mv-folder").innerHTML = `<option value="">— بدون مجلد —</option>` + opts($("#mv-sec").value); };
  $("#mv-go").onclick = async () => {
    const d = { section: $("#mv-sec").value, folderId: $("#mv-folder").value || null, year: $("#mv-year").value, note: $("#mv-note").value.trim() };
    try { await state.store.updateFile(state.user.uid, f.id, d); Object.assign(f, d); closeModal(); toast("تم الحفظ ✅", "ok"); renderView(); }
    catch (e) { toast(arErr(e), "err"); }
  };
}
async function folderMenu(fo) {
  openModal(`<h3>📁 ${esc(fo.name)}</h3><div style="display:grid;gap:10px">
    <button class="btn btn-outline" data-action="folder-rename" data-id="${fo.id}">✏️ إعادة تسمية المجلد</button>
    <button class="btn btn-danger" data-action="folder-delete" data-id="${fo.id}">🗑️ حذف المجلد</button>
    <button class="btn btn-ghost" data-close>إغلاق</button></div>`);
}
function reportMenu(r) {
  openModal(`<h3>${esc(r.title)}</h3><div style="display:grid;gap:10px">
    <button class="btn btn-outline" data-action="report-archive" data-id="${r.id}">${r.archived ? "📤 إخراج من الأرشيف" : "🗄️ نقل إلى الأرشيف"}</button>
    <button class="btn btn-danger" data-action="report-trash" data-id="${r.id}">🗑️ حذف (إلى السلة)</button>
    <button class="btn btn-ghost" data-close>إغلاق</button></div>`);
}

// ---------------- محرر التقارير ----------------
function reportEditor(r) {
  if (!r && !canWrite()) return;
  const today = new Date().toISOString().slice(0, 10);
  const secId = r ? rSec(r) : state.section || "reports";
  const secDef = SECTIONS.find((s) => s.id === secId) || {};
  const firstTpl = (secDef.tpls || [])[0];
  r = r || { title: firstTpl ? firstTpl.title : secDef.id === "reports" ? "" : secDef.name.replace(/^تقارير/, "تقرير"), rtype: "daily", date: today, year: DEFAULT_YEAR, content: firstTpl ? firstTpl.tpl : secDef.tpl || "", school: "" };
  const tplPicker = !r.id && secDef.tpls ? `<div class="field"><label>النموذج</label><select class="input" id="rp-tpl">${secDef.tpls.map((t, i) => `<option value="${i}">${i + 1}- ${esc(t.name)}</option>`).join("")}</select></div>` : "";
  openModal(`<h3>${r.id ? "✏️ تعديل تقرير" : "✍️ تقرير جديد"} — ${esc(secDef.short || secDef.name || "")}</h3>
    <form id="rp-form">${tplPicker}
      <div class="field"><label>عنوان التقرير</label><input class="input" id="rp-title" required maxlength="150" value="${esc(r.title)}" placeholder="مثال: تقرير الإشراف اليومي"></div>
      <div class="grid-2">
        <div class="field"><label>نوع التقرير</label><select class="input" id="rp-type">${Object.entries(REPORT_TYPES).map(([k, v]) => `<option value="${k}" ${r.rtype === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
        <div class="field"><label>التاريخ</label><input class="input" type="date" id="rp-date" value="${esc(r.date)}"></div>
        <div class="field"><label>العام الدراسي</label><select class="input" id="rp-year">${YEARS.map((y) => `<option value="${y}" ${y === r.year ? "selected" : ""}>${y}هـ</option>`).join("")}</select></div>
        <div class="field"><label>اسم المدرسة (اختياري)</label><input class="input" id="rp-school" maxlength="120" value="${esc(r.school || "")}"></div>
      </div>
      <div class="field"><label>نص التقرير</label><textarea class="input" id="rp-content" maxlength="20000" placeholder="اكتبي تفاصيل التقرير هنا…">${esc(r.content)}</textarea></div>
      <div class="modal-actions"><button class="btn">💾 حفظ</button>
        <button type="button" class="btn btn-outline" id="rp-print">🖨️ حفظ وطباعة / PDF</button>
        <button type="button" class="btn btn-ghost" data-close>إلغاء</button></div></form>`, true);
  if ($("#rp-tpl")) {
    let lastTpl = secDef.tpls[0];
    $("#rp-tpl").onchange = () => {
      const t = secDef.tpls[+$("#rp-tpl").value];
      const edited = $("#rp-content").value !== lastTpl.tpl;
      if (edited && !window.confirm("سيُستبدل النص الذي كتبتِه بنص النموذج الجديد. متابعة؟")) { $("#rp-tpl").value = String(secDef.tpls.indexOf(lastTpl)); return; }
      $("#rp-content").value = t.tpl; $("#rp-title").value = t.title; lastTpl = t;
    };
  }
  const collect = () => ({ title: $("#rp-title").value.trim(), rtype: $("#rp-type").value, date: $("#rp-date").value, year: $("#rp-year").value, school: $("#rp-school").value.trim(), content: $("#rp-content").value, section: secId, folderId: r.id ? r.folderId || null : state.folderId || null });
  const save = async () => {
    const d = collect();
    if (!d.title) { toast("اكتبي عنوان التقرير.", "err"); return null; }
    try {
      const saved = await state.store.saveReport(state.user.uid, d, r.id);
      const i = state.reports.findIndex((x) => x.id === saved.id);
      if (i >= 0) state.reports[i] = { ...state.reports[i], ...saved }; else state.reports.push(saved);
      toast("تم حفظ التقرير ✅", "ok");
      return state.reports.find((x) => x.id === saved.id);
    } catch (e) { toast(arErr(e), "err"); return null; }
  };
  $("#rp-form").onsubmit = async (e) => { e.preventDefault(); if (await save()) { closeModal(); renderView(); } };
  $("#rp-print").onclick = async () => { const s = await save(); if (s) { closeModal(); renderView(); printReport(s); } };
}
// نص التقرير: الأسطر التي تبدأ بـ | تتحول إلى جدول مطبوع
function reportBodyHtml(text) {
  const lines = String(text || "").split("\n"); const out = []; let buf = [];
  const flush = () => {
    if (!buf.length) return;
    const rows = buf.map((l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
    const n = Math.max(...rows.map((r) => r.length));
    out.push(`<table class="print-table"><thead><tr>${rows[0].concat(Array(n - rows[0].length).fill("")).map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.concat(Array(n - r.length).fill("")).map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
    buf = [];
  };
  for (const l of lines) { if (l.trim().startsWith("|")) buf.push(l); else { flush(); out.push(`<div class="print-line">${esc(l) || "&nbsp;"}</div>`); } }
  flush();
  return out.join("");
}
function printReport(r) {
  const p = state.profile;
  const sdef = SECTIONS.find((s) => s.id === rSec(r)) || {};
  $("#print-area").innerHTML = `<div class="print-doc">
    <div class="print-head"><div><h1>${esc(r.title)}</h1><div class="print-meta">${esc(sectionName(rSec(r)))}${sdef.tpls ? "" : " — تقرير " + esc(REPORT_TYPES[r.rtype] || "")}${r.school ? " — " + esc(r.school) : ""}</div></div>
    ${sdef.tpls ? "" : `<div class="print-meta">التاريخ: ${esc(r.date || "")}<br>${r.date ? esc(fmtHijri(r.date)) : ""}<br>العام الدراسي: ${esc(r.year || "")}هـ</div>`}</div>
    <div class="print-body">${reportBodyHtml(r.content)}</div>
    ${(() => { const sd = SECTIONS.find((s) => s.id === rSec(r)) || {}; return sd.signer
      ? `<div class="print-sign"><div>${esc(sd.signer)}: ${esc(p.name)}<br><br>التوقيع: ..................</div></div></div>`
      : `<div class="print-sign"><div>المساعدة الإدارية: ${esc(p.name)}<br><br>التوقيع: ..................</div><div>اعتماد قائدة المدرسة:<br><br>التوقيع: ..................</div></div></div>`; })()}`;
  toast("لحفظه PDF: اختاري «حفظ كـ PDF» من نافذة الطباعة.");
  setTimeout(() => window.print(), 300);
}
function printIndex() {
  const y = state.archiveYear;
  const files = state.files.filter((f) => !f.deleted && (!y || f.year === y));
  const reports = state.reports.filter((r) => !r.deleted && (!y || r.year === y));
  const rows = files.map((f) => [f.name, sectionName(f.section), f.year, fmtDate(f.createdAt)]).concat(reports.map((r) => [r.title + " (تقرير مكتوب)", sectionName(rSec(r)), r.year, r.date]));
  $("#print-area").innerHTML = `<div class="print-doc"><div class="print-head"><div><h1>فهرس الأرشيف الإلكتروني</h1><div class="print-meta">${esc(state.profile.name)}</div></div><div class="print-meta">${y ? "العام " + esc(y) + "هـ" : "كل الأعوام"}<br>${fmtDate(Date.now())}</div></div>
    <table class="table" style="font-size:13px"><thead><tr><th>#</th><th>الاسم</th><th>القسم</th><th>العام</th><th>التاريخ</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr><td>${i + 1}</td>${r.map((c) => `<td>${esc(c || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  setTimeout(() => window.print(), 300);
}

// ---------------- النسخ الاحتياطي ----------------
function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
    s.onload = () => res(window.JSZip); s.onerror = () => rej(new Error("تعذّر تحميل أداة الضغط. تحقّقي من الإنترنت."));
    document.head.appendChild(s);
  });
}
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
function indexCsv() {
  const head = ["الاسم", "القسم", "المجلد", "العام الدراسي", "النوع", "الحجم", "تاريخ الرفع", "مؤرشف", "ملاحظة"];
  const rows = state.files.filter((f) => !f.deleted).map((f) => [f.name, sectionName(f.section), (state.folders.find((x) => x.id === f.folderId) || {}).name || "", f.year, (FILE_TYPES[typeOf(f.name)] || {}).label || "ملف", fmtSize(f.size), fmtDate(f.createdAt), f.archived ? "نعم" : "لا", f.note || ""]);
  state.reports.filter((r) => !r.deleted).forEach((r) => rows.push([r.title, sectionName(rSec(r)), "", r.year, "تقرير " + (REPORT_TYPES[r.rtype] || ""), "", r.date, r.archived ? "نعم" : "لا", ""]));
  return "﻿" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}
const safeName = (s) => String(s || "").replace(/[\\/:*?"<>|]/g, "_").trim() || "بدون_اسم";
async function backupZip() {
  const box = $("#backup-progress");
  const say = (h) => { if (box) box.innerHTML = h; };
  try {
    say(`<div class="alert info">جارٍ التحضير…</div>`);
    const JSZip = await loadJSZip();
    const zip = new JSZip();
    const files = state.files.filter((f) => !f.deleted);
    const failed = [];
    const used = new Set();
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      say(`<div class="alert info">جارٍ تجميع الملفات ${i + 1} من ${files.length}…</div><div class="progress"><span style="width:${Math.round(((i + 1) / files.length) * 100)}%"></span></div>`);
      const dir = `${safeName(sectionName(f.section))}/${safeName(f.year || "بدون عام")}`;
      let path = `${dir}/${safeName(f.name)}`;
      if (used.has(path)) path = `${dir}/${f.id}_${safeName(f.name)}`;
      used.add(path);
      try { zip.file(path, await state.store.getFileBlob(f)); } catch (e) { console.warn(e); failed.push(f.name); }
    }
    state.reports.filter((r) => !r.deleted).forEach((r) => {
      const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>${esc(r.title)}</title><body style="font-family:Tahoma;line-height:2;padding:30px"><h1>${esc(r.title)}</h1><p>تقرير ${esc(REPORT_TYPES[r.rtype] || "")} — ${esc(r.date || "")} — ${esc(r.year || "")}هـ</p><div style="white-space:pre-wrap">${esc(r.content)}</div></body></html>`;
      zip.file(`${safeName(sectionName(rSec(r)))}/التقارير المكتوبة/${safeName(r.year || "بدون عام")}/${safeName(r.title)}_${r.id}.html`, html);
    });
    zip.file("فهرس الملفات.csv", indexCsv());
    say(`<div class="alert info">جارٍ ضغط الملف…</div>`);
    const blob = await zip.generateAsync({ type: "blob" });
    saveBlob(blob, `نسخة-احتياطية-مكتبي-${new Date().toISOString().slice(0, 10)}.zip`);
    say(failed.length
      ? `<div class="alert warn">تم التنزيل، لكن تعذّر تضمين ${failed.length} ملف: ${esc(failed.join("، "))}. يمكنك تنزيلها منفردة.</div>`
      : `<div class="alert ok">تم تنزيل النسخة الاحتياطية بنجاح ✅ (${files.length} ملف)</div>`);
  } catch (e) { console.error(e); say(`<div class="alert err">${esc(arErr(e))}</div>`); }
}

// ---------------- الأحداث ----------------
const findFile = (id) => state.files.find((f) => f.id === id);
const findReport = (id) => state.reports.find((r) => r.id === id);
const uid = () => state.user.uid;

const actions = {
  auth: (d) => renderAuth(d.mode),
  menu: () => { $("#sidebar").classList.toggle("open"); $("#backdrop").hidden = !$("#sidebar").classList.contains("open"); },
  go: (d) => {
    const v = d.view;
    if (v.startsWith("sec:")) { state.view = "section"; state.section = v.slice(4); state.folderId = null; }
    else state.view = v;
    state.filters = { year: "", type: "", sort: "new" };
    const sb = $("#sidebar"); if (sb) { sb.classList.remove("open"); $("#backdrop").hidden = true; }
    renderView();
  },
  logout: async () => { if (await confirmBox("تسجيل الخروج", "هل تريدين تسجيل الخروج؟ ملفاتك محفوظة وستجدينها عند الدخول من أي جهاز.", "خروج")) await state.store.signOut(); },
  upload: openUpload,
  recheck: async () => {
    const p = await state.store.ensureProfile(state.user);
    state.profile = p;
    if (p.status === "pending") { toast("لم يُفعَّل الحساب بعد. بعد تأكيد الدفع ستفعّله المشرفة.", ""); return; }
    await loadAll(); renderShell(); toast("تم تفعيل حسابك 🎉", "ok");
  },
  "logout-now": () => state.store.signOut(),
  "new-report": () => reportEditor(null),
  "new-folder": async () => {
    if (!canWrite()) return;
    const name = await promptBox("مجلد جديد", "اسم المجلد"); if (!name) return;
    try { const f = await state.store.addFolder(uid(), { name, section: state.section, parentId: state.folderId || null }); state.folders.push(f); toast("تم إنشاء المجلد ✅", "ok"); renderView(); }
    catch (e) { toast(arErr(e), "err"); }
  },
  "open-folder": (d) => { state.folderId = d.id || null; renderView(); },
  "folder-menu": (d) => folderMenu(state.folders.find((f) => f.id === d.id)),
  "folder-rename": async (d) => {
    const fo = state.folders.find((f) => f.id === d.id);
    const name = await promptBox("إعادة تسمية المجلد", "الاسم الجديد", fo.name); if (!name) return;
    try { await state.store.updateFolder(uid(), fo.id, { name }); fo.name = name; toast("تم ✅", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  "folder-delete": async (d) => {
    const fo = state.folders.find((f) => f.id === d.id);
    const hasFiles = state.files.some((f) => f.folderId === fo.id && !f.deleted) || state.reports.some((r) => r.folderId === fo.id && !r.deleted);
    const hasSub = state.folders.some((f) => f.parentId === fo.id);
    if (hasFiles || hasSub) { closeModal(); toast("المجلد ليس فارغاً. انقلي ما بداخله أو احذفيه أولاً.", "err"); return; }
    if (!(await confirmBox("حذف المجلد", `هل تريدين حذف المجلد «${esc(fo.name)}»؟`, "حذف", true))) return;
    try {
      await state.store.deleteFolder(uid(), fo.id);
      state.folders = state.folders.filter((f) => f.id !== fo.id);
      state.files.filter((f) => f.folderId === fo.id).forEach((f) => { f.folderId = null; state.store.updateFile(uid(), f.id, { folderId: null }).catch(() => {}); });
      toast("تم حذف المجلد", "ok"); renderView();
    } catch (e) { toast(arErr(e), "err"); }
  },
  preview: (d) => previewFile(findFile(d.id)),
  download: (d) => downloadFile(findFile(d.id)),
  "file-menu": (d) => fileMenu(findFile(d.id)),
  rename: async (d) => {
    const f = findFile(d.id);
    const ext = extOf(f.name); const baseName = f.name.slice(0, f.name.length - ext.length - 1);
    let name = await promptBox("إعادة تسمية الملف", "الاسم الجديد", baseName); if (!name) return;
    if (!name.toLowerCase().endsWith("." + ext)) name += "." + ext;
    try { await state.store.updateFile(uid(), f.id, { name }); f.name = name; toast("تمت إعادة التسمية ✅", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  move: (d) => moveDialog(findFile(d.id)),
  "archive-toggle": async (d) => {
    const f = findFile(d.id);
    try { await state.store.updateFile(uid(), f.id, { archived: !f.archived }); f.archived = !f.archived; closeModal(); toast(f.archived ? "نُقل إلى الأرشيف 🗄️" : "أُخرج من الأرشيف", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  trash: async (d) => {
    const f = findFile(d.id);
    try { await state.store.updateFile(uid(), f.id, { deleted: true, deletedAt: Date.now() }); f.deleted = true; closeModal(); toast("نُقل إلى سلة المحذوفات — يمكنك استعادته من هناك.", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  restore: async (d) => {
    const f = findFile(d.id);
    try { await state.store.updateFile(uid(), f.id, { deleted: false, deletedAt: null }); f.deleted = false; toast("تمت الاستعادة ✅", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  purge: async (d) => {
    const f = findFile(d.id);
    if (!(await confirmBox("حذف نهائي", `سيُحذف «${esc(f.name)}» نهائياً ولا يمكن استعادته. متأكدة؟`, "حذف نهائي", true))) return;
    try { await state.store.deleteFileForever(uid(), f); state.files = state.files.filter((x) => x.id !== f.id); toast("حُذف نهائياً", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  "empty-trash": async () => {
    const files = state.files.filter((f) => f.deleted); const reps = state.reports.filter((r) => r.deleted);
    if (!(await confirmBox("إفراغ السلة", `سيُحذف ${files.length + reps.length} عنصر نهائياً. لا يمكن التراجع. متأكدة؟`, "إفراغ نهائي", true))) return;
    for (const f of files) { try { await state.store.deleteFileForever(uid(), f); state.files = state.files.filter((x) => x.id !== f.id); } catch (e) { toast(arErr(e), "err"); } }
    for (const r of reps) { try { await state.store.deleteReport(uid(), r.id); state.reports = state.reports.filter((x) => x.id !== r.id); } catch (e) { toast(arErr(e), "err"); } }
    toast("تم إفراغ السلة", "ok"); renderView();
  },
  "report-open": (d) => reportEditor(findReport(d.id)),
  "report-print": (d) => printReport(findReport(d.id)),
  "report-menu": (d) => reportMenu(findReport(d.id)),
  "report-archive": async (d) => {
    const r = findReport(d.id);
    try { await state.store.saveReport(uid(), { archived: !r.archived }, r.id); r.archived = !r.archived; closeModal(); toast(r.archived ? "نُقل إلى الأرشيف 🗄️" : "أُخرج من الأرشيف", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  "report-trash": async (d) => {
    const r = findReport(d.id);
    try { await state.store.saveReport(uid(), { deleted: true, deletedAt: Date.now() }, r.id); r.deleted = true; closeModal(); toast("نُقل إلى سلة المحذوفات", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  "report-restore": async (d) => {
    const r = findReport(d.id);
    try { await state.store.saveReport(uid(), { deleted: false, deletedAt: null }, r.id); r.deleted = false; toast("تمت الاستعادة ✅", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  "report-purge": async (d) => {
    const r = findReport(d.id);
    if (!(await confirmBox("حذف نهائي", `سيُحذف التقرير «${esc(r.title)}» نهائياً. متأكدة؟`, "حذف نهائي", true))) return;
    try { await state.store.deleteReport(uid(), r.id); state.reports = state.reports.filter((x) => x.id !== r.id); toast("حُذف نهائياً", "ok"); renderView(); } catch (e) { toast(arErr(e), "err"); }
  },
  "print-index": printIndex,
  "backup-zip": backupZip,
  "backup-csv": () => saveBlob(new Blob([indexCsv()], { type: "text/csv;charset=utf-8" }), `فهرس-ملفاتي-${new Date().toISOString().slice(0, 10)}.csv`),
  "change-pw": async () => {
    try { await state.store.resetPassword(state.profile.email); toast("أرسلنا رابط تغيير كلمة المرور إلى بريدك 📧", "ok"); } catch (e) { toast(arErr(e), "err"); }
  },
  subscribe: (d) => {
    const s = state.settings;
    openModal(`<h3>⭐ الاشتراك ${esc(s.plans[d.plan].label)}</h3>
      ${(s.paymentInfo || "").trim() ? `<div class="alert info" style="white-space:pre-wrap;line-height:1.9">${esc(s.paymentInfo)}</div><p class="hint">بعد التحويل ستفعّل المشرفة اشتراكك يدوياً.</p>` : `<div class="alert info">للاشتراك تواصلي مع مشرفة المنصة، وستفعّل اشتراكك يدوياً بعد الدفع.</div>`}
      <div class="modal-actions"><button class="btn" data-close>حسناً</button></div>`);
  },
  "admin-save-user": async (d) => {
    const row = document.querySelector(`tr[data-row="${d.id}"]`);
    const end = row.querySelector('[data-f="end"]').value;
    const data = { plan: row.querySelector('[data-f="plan"]').value, status: row.querySelector('[data-f="status"]').value, subscriptionEnd: end ? new Date(end + "T23:59:59").getTime() : null };
    try { await state.store.adminUpdateUser(d.id, data); toast("تم حفظ بيانات الحساب ✅", "ok"); if (d.id === uid()) Object.assign(state.profile, data); } catch (e) { toast(arErr(e), "err"); }
  },
};

document.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]") || e.target.id === "modal") { closeModal(); return; }
  const el = e.target.closest("[data-action]");
  if (!el) return;
  e.preventDefault(); e.stopPropagation();
  const fn = actions[el.dataset.action];
  if (fn) Promise.resolve(fn(el.dataset, el)).catch((err) => { console.error(err); toast(arErr(err), "err"); });
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });

document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-change]"); if (!el) return;
  if (el.dataset.change === "filter") { state.filters[el.dataset.key] = el.value; if (state.view === "search") $("#search-results").innerHTML = searchResultsHtml(); else renderView(); }
  if (el.dataset.change === "archive-year") { state.archiveYear = el.value; renderView(); }
});
document.addEventListener("input", (e) => {
  const el = e.target.closest("[data-input]"); if (!el) return;
  if (el.dataset.input === "search") { state.searchQ = el.value; $("#search-results").innerHTML = searchResultsHtml(); }
  if (el.dataset.input === "admin-filter") {
    const q = norm(el.value);
    document.querySelectorAll("tr[data-row]").forEach((tr) => { tr.hidden = q && !tr.dataset.search.includes(q); });
  }
});

document.addEventListener("submit", async (e) => {
  const form = e.target.closest("[data-form]"); if (!form) return;
  e.preventDefault();
  const btn = form.querySelector("button:not([type=button])");
  const kind = form.dataset.form;
  const busy = (on) => { if (btn) { btn.disabled = on; btn.dataset.label ||= btn.textContent; btn.textContent = on ? "لحظة…" : btn.dataset.label; } };
  busy(true);
  try {
    if (kind === "login") {
      await state.store.signIn($("#email").value.trim(), $("#pw").value);
      return;
    } else if (kind === "signup") {
      if ($("#pw").value !== $("#pw2").value) { authMsg("كلمتا المرور غير متطابقتين."); return; }
      await state.store.signUp($("#name").value.trim(), $("#email").value.trim(), $("#pw").value);
      return;
    } else if (kind === "reset") {
      await state.store.resetPassword($("#email").value.trim());
      authMsg("إذا كان البريد مسجّلاً، فستصلك رسالة خلال دقائق. تحقّقي أيضاً من مجلد الرسائل غير المرغوب فيها (Spam).", "ok");
    } else if (kind === "profile") {
      const name = $("#pf-name").value.trim();
      await state.store.updateMyName(uid(), name); state.profile.name = name; toast("تم حفظ الاسم ✅", "ok"); renderShell(); return;
    } else if (kind === "settings") {
      const plans = {};
      for (const k of Object.keys(state.settings.plans)) {
        plans[k] = { label: state.settings.plans[k].label, maxFileMB: Math.min(HARD_MAX_MB, Math.max(1, +$(`#pl-${k}-file`).value || 1)), maxStorageMB: Math.max(10, +$(`#pl-${k}-sto`).value || 10), priceSAR: k === "free" ? 0 : Math.max(0, +$(`#pl-${k}-price`).value || 0) };
      }
      const data = { launchFree: $("#st-launch").checked, paymentsEnabled: false, paymentInfo: $("#st-info").value.slice(0, 1500), plans };
      await state.store.saveSettings(data); state.settings = mergeSettings(data); toast("تم حفظ الإعدادات ✅", "ok");
    }
  } catch (err) {
    console.error(err);
    if (["login", "signup", "reset"].includes(kind)) {
      // لأمان أكبر: لا نكشف ما إذا كان البريد مسجّلاً عند الاستعادة
      if (kind === "reset" && err.code === "auth/user-not-found") authMsg("إذا كان البريد مسجّلاً، فستصلك رسالة خلال دقائق.", "ok");
      else authMsg(arErr(err));
    } else toast(arErr(err), "err");
  } finally { busy(false); }
});

boot();
