// ===== اختبار قواعد الأمان على المحاكي المحلي (Firebase Emulator) =====
// التشغيل (من مجلد المشروع):
//   cd tests && npm install
//   npx firebase emulators:exec --only firestore,storage --project demo-maktabi "node --test rules.test.mjs"
import { test, before, after } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, updateDoc, collection, getDocs } from "firebase/firestore";
import { ref, uploadBytes, getBytes, deleteObject } from "firebase/storage";

let env;
const PROFILE = (email) => ({ name: "إدارية", email, role: "user", plan: "free", status: "active", subscriptionEnd: null, storageUsed: 0, createdAt: 1, lastLogin: 1 });
const FILE = (uid, id) => ({ name: "تقرير.pdf", size: 1000, contentType: "application/pdf", storagePath: `users/${uid}/files/${id}/تقرير.pdf`, deleted: false, archived: false, section: "reports", folderId: null, year: "1448", note: "", createdAt: 1, updatedAt: 1 });
const pdf = new Uint8Array([37, 80, 68, 70]);

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-maktabi",
    firestore: { rules: readFileSync("../firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
    storage: { rules: readFileSync("../storage.rules", "utf8"), host: "127.0.0.1", port: 9199 },
  });
  // تجهيز: حسابان (نورة وسارة) + مشرفة
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/noura"), PROFILE("noura@x.sa"));
    await setDoc(doc(db, "users/sara"), PROFILE("sara@x.sa"));
    await setDoc(doc(db, "users/boss"), { ...PROFILE("boss@x.sa"), role: "admin" });
    await setDoc(doc(db, "users/noura/files/f1"), FILE("noura", "f1"));
    await uploadBytes(ref(ctx.storage(), "users/noura/files/f1/تقرير.pdf"), pdf);
  });
});
after(async () => { await env.cleanup(); });

const as = (uid, email) => env.authenticatedContext(uid, { email });
const noura = () => as("noura", "noura@x.sa");
const sara = () => as("sara", "sara@x.sa");
const boss = () => as("boss", "boss@x.sa");

test("1) الحسابان مستقلان: نورة ترى ملفاتها", async () => {
  await assertSucceeds(getDocs(collection(noura().firestore(), "users/noura/files")));
});
test("2) سارة لا ترى ملفات نورة (قاعدة البيانات)", async () => {
  await assertFails(getDocs(collection(sara().firestore(), "users/noura/files")));
  await assertFails(getDoc(doc(sara().firestore(), "users/noura/files/f1")));
});
test("3) سارة لا تستطيع تنزيل ملف نورة (التخزين)", async () => {
  await assertFails(getBytes(ref(sara().storage(), "users/noura/files/f1/تقرير.pdf")));
});
test("4) نورة تنزّل ملفها — يحاكي الدخول من جهاز آخر بالحساب نفسه", async () => {
  await assertSucceeds(getBytes(ref(noura().storage(), "users/noura/files/f1/تقرير.pdf")));
});
test("5) سارة لا تستطيع الرفع أو الحذف في مساحة نورة", async () => {
  await assertFails(uploadBytes(ref(sara().storage(), "users/noura/files/x/a.pdf"), pdf));
  await assertFails(deleteObject(ref(sara().storage(), "users/noura/files/f1/تقرير.pdf")));
  await assertFails(setDoc(doc(sara().firestore(), "users/noura/files/x"), FILE("noura", "x")));
});
test("6) زائر غير مسجّل لا يصل لأي شيء", async () => {
  const anon = env.unauthenticatedContext();
  await assertFails(getDoc(doc(anon.firestore(), "users/noura")));
  await assertFails(getBytes(ref(anon.storage(), "users/noura/files/f1/تقرير.pdf")));
});
test("7) الإدارية لا تستطيع ترقية نفسها أو جعل نفسها مشرفة", async () => {
  await assertFails(updateDoc(doc(noura().firestore(), "users/noura"), { plan: "yearly" }));
  await assertFails(updateDoc(doc(noura().firestore(), "users/noura"), { role: "admin" }));
  await assertSucceeds(updateDoc(doc(noura().firestore(), "users/noura"), { name: "نورة" }));
});
test("8) التسجيل الجديد يبدأ «بانتظار التفعيل» وبخطة مجانية فقط", async () => {
  const neu = as("neu", "neu@x.sa").firestore();
  await assertFails(setDoc(doc(neu, "users/neu"), { ...PROFILE("neu@x.sa"), role: "admin", status: "pending" }));
  await assertFails(setDoc(doc(neu, "users/neu"), PROFILE("neu@x.sa"))); // لا يمكن البدء كحساب مفعّل
  await assertSucceeds(setDoc(doc(neu, "users/neu"), { ...PROFILE("neu@x.sa"), status: "pending" }));
});
test("9) المشرفة تعدّل الاشتراك لكنها لا ترى الملفات", async () => {
  await assertSucceeds(updateDoc(doc(boss().firestore(), "users/sara"), { plan: "monthly", subscriptionEnd: Date.now() + 864e5 }));
  await assertFails(getDocs(collection(boss().firestore(), "users/noura/files")));
  await assertFails(getBytes(ref(boss().storage(), "users/noura/files/f1/تقرير.pdf")));
});
test("10) الحذف إلى السلة ثم الاستعادة", async () => {
  const db = noura().firestore();
  await assertSucceeds(updateDoc(doc(db, "users/noura/files/f1"), { deleted: true, deletedAt: Date.now() }));
  await assertSucceeds(updateDoc(doc(db, "users/noura/files/f1"), { deleted: false, deletedAt: null }));
});
test("11) رفض الملفات الكبيرة جداً أو غير المسموحة", async () => {
  const big = new Uint8Array(21 * 1024 * 1024);
  await assertFails(uploadBytes(ref(noura().storage(), "users/noura/files/b/big.pdf"), big));
  await assertFails(uploadBytes(ref(noura().storage(), "users/noura/files/c/virus.exe"), pdf));
  await assertSucceeds(uploadBytes(ref(noura().storage(), "users/noura/files/d/صورة.jpg"), pdf));
});
test("12) الحساب الموقوف لا يرفع ملفات جديدة، وملفاته باقية", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => updateDoc(doc(ctx.firestore(), "users/sara"), { status: "suspended" }));
  await assertFails(setDoc(doc(sara().firestore(), "users/sara/files/z"), FILE("sara", "z")));
  await assertSucceeds(getDocs(collection(sara().firestore(), "users/sara/files")));
});

// ---------- حقيبة كنترول الاختبارات ----------
const CONTROL = { title: "اختبارات نهاية الفصل", year: "1448", term: "1", status: "open", payload: "{}", schema: 1, closedAt: null, createdAt: 1, updatedAt: 1 };
test("13) حقيبة الكنترول: صاحبة الحساب تنشئ وتعدّل ملف الفصل", async () => {
  const db = noura().firestore();
  await assertSucceeds(setDoc(doc(db, "users/noura/control/t1"), CONTROL));
  await assertSucceeds(updateDoc(doc(db, "users/noura/control/t1"), { payload: '{"students":[]}', status: "closed", closedAt: Date.now() }));
  await assertSucceeds(getDoc(doc(db, "users/noura/control/t1")));
});
test("14) حقيبة الكنترول: لا تراها إدارية أخرى ولا المشرفة", async () => {
  await assertFails(getDoc(doc(sara().firestore(), "users/noura/control/t1")));
  await assertFails(getDocs(collection(boss().firestore(), "users/noura/control")));
  await assertFails(setDoc(doc(sara().firestore(), "users/noura/control/x"), CONTROL));
});
test("15) حقيبة الكنترول: رفض البيانات غير الصالحة", async () => {
  const db = noura().firestore();
  await assertFails(setDoc(doc(db, "users/noura/control/t2"), { ...CONTROL, term: "4" }));
  await assertFails(setDoc(doc(db, "users/noura/control/t3"), { ...CONTROL, status: "hacked" }));
  await assertFails(setDoc(doc(db, "users/noura/control/t4"), { ...CONTROL, role: "admin" }));
});
