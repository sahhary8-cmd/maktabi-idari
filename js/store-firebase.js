// ===== طبقة البيانات الحقيقية: Firebase Auth + Firestore =====
// الملفات تُحفظ داخل Firestore نفسها (منطقة الدمام) مقسّمة إلى أجزاء، بدون Cloud Storage
// لأن Cloud Storage يتطلب خطة Blaze، والتسجيل فيها من السعودية يمر عبر CNTXT.
const V = "10.12.2";
const base = `https://www.gstatic.com/firebasejs/${V}`;

export async function createFirebaseStore(config) {
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const A = await import(`${base}/firebase-auth.js`);
  const F = await import(`${base}/firebase-firestore.js`);

  const app = initializeApp(config);
  const auth = A.getAuth(app);
  auth.languageCode = "ar";
  await A.setPersistence(auth, A.browserLocalPersistence);
  const db = F.getFirestore(app);
  const CHUNK = 700 * 1024; // حجم الجزء الواحد (حد المستند في Firestore = 1 ميجابايت)
  const chunksCol = (uid, fid) => F.collection(db, "users", uid, "files", fid, "chunks");

  const userDoc = (uid) => F.doc(db, "users", uid);
  const sub = (uid, name) => F.collection(db, "users", uid, name);
  const toObj = (snap) => ({ id: snap.id, ...snap.data() });
  const ts = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : v || null);
  const norm = (o) => {
    for (const k of Object.keys(o)) if (o[k] && typeof o[k].toMillis === "function") o[k] = o[k].toMillis();
    return o;
  };

  return {
    mode: "firebase",

    // ---------- الحسابات ----------
    onAuth(cb) { return A.onAuthStateChanged(auth, cb); },
    async signUp(name, email, password) {
      // نحفظ الاسم مؤقتاً لأن onAuthStateChanged ينشئ ملف الحساب مباشرة بعد التسجيل
      this._pendingName = name;
      const cred = await A.createUserWithEmailAndPassword(auth, email, password);
      await A.updateProfile(cred.user, { displayName: name }).catch(() => {});
      return cred.user;
    },
    signIn(email, password) { return A.signInWithEmailAndPassword(auth, email, password); },
    resetPassword(email) { return A.sendPasswordResetEmail(auth, email); },
    signOut() { return A.signOut(auth); },

    // ---------- الملف الشخصي ----------
    async ensureProfile(user, name) {
      const ref = userDoc(user.uid);
      const snap = await F.getDoc(ref);
      if (!snap.exists()) {
        name = name || this._pendingName;
        this._pendingName = null;
        await F.setDoc(ref, {
          name: (name || user.displayName || user.email.split("@")[0]).slice(0, 80),
          email: user.email,
          role: "user",
          plan: "free",
          status: "pending", // بانتظار تفعيل المشرفة بعد الدفع
          subscriptionEnd: null,
          storageUsed: 0,
          createdAt: F.serverTimestamp(),
          lastLogin: F.serverTimestamp(),
        });
      } else {
        await F.updateDoc(ref, { lastLogin: F.serverTimestamp() }).catch(() => {});
      }
      const fresh = await F.getDoc(ref);
      return norm({ uid: user.uid, ...fresh.data() });
    },
    async updateMyName(uid, name) { await F.updateDoc(userDoc(uid), { name }); },

    // ---------- الإعدادات العامة (الخطط) ----------
    async getSettings() {
      const snap = await F.getDoc(F.doc(db, "config", "settings"));
      return snap.exists() ? snap.data() : null;
    },
    async saveSettings(data) { await F.setDoc(F.doc(db, "config", "settings"), data, { merge: true }); },

    // ---------- المجلدات ----------
    async listFolders(uid) {
      const snap = await F.getDocs(sub(uid, "folders"));
      return snap.docs.map((d) => norm(toObj(d)));
    },
    async addFolder(uid, data) {
      const ref = await F.addDoc(sub(uid, "folders"), { ...data, createdAt: F.serverTimestamp() });
      return { id: ref.id, ...data, createdAt: Date.now() };
    },
    async updateFolder(uid, id, data) { await F.updateDoc(F.doc(db, "users", uid, "folders", id), data); },
    async deleteFolder(uid, id) { await F.deleteDoc(F.doc(db, "users", uid, "folders", id)); },

    // ---------- الملفات ----------
    async listFiles(uid) {
      const snap = await F.getDocs(sub(uid, "files"));
      return snap.docs.map((d) => norm(toObj(d)));
    },
    async uploadFile(uid, file, meta, onProgress) {
      const fileRef = F.doc(sub(uid, "files"));
      const buf = new Uint8Array(await file.arrayBuffer());
      const n = Math.max(1, Math.ceil(buf.length / CHUNK));
      const written = [];
      try {
        for (let i = 0; i < n; i++) {
          const part = buf.subarray(i * CHUNK, (i + 1) * CHUNK);
          const ref = F.doc(chunksCol(uid, fileRef.id), String(i).padStart(3, "0"));
          await F.setDoc(ref, { i, data: F.Bytes.fromUint8Array(part) });
          written.push(ref);
          onProgress && onProgress((i + 1) / (n + 1));
        }
        const rec = {
          name: file.name, size: file.size, contentType: file.type || "",
          storagePath: `users/${uid}/files/${fileRef.id}/chunks`, chunks: n,
          deleted: false, archived: false, ...meta,
          createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp(),
        };
        await F.setDoc(fileRef, rec);
        onProgress && onProgress(1);
        await F.updateDoc(userDoc(uid), { storageUsed: F.increment(file.size) }).catch(() => {});
        return { ...rec, id: fileRef.id, createdAt: Date.now(), updatedAt: Date.now() };
      } catch (e) {
        for (const r of written) await F.deleteDoc(r).catch(() => {});
        throw e;
      }
    },
    async updateFile(uid, id, data) {
      await F.updateDoc(F.doc(db, "users", uid, "files", id), { ...data, updatedAt: F.serverTimestamp() });
    },
    async deleteFileForever(uid, rec) {
      const parts = await F.getDocs(chunksCol(uid, rec.id));
      for (const d of parts.docs) await F.deleteDoc(d.ref);
      await F.deleteDoc(F.doc(db, "users", uid, "files", rec.id));
      await F.updateDoc(userDoc(uid), { storageUsed: F.increment(-(rec.size || 0)) }).catch(() => {});
    },
    async getFileBlob(rec) {
      const uid = rec.storagePath.split("/")[1];
      const snap = await F.getDocs(F.query(chunksCol(uid, rec.id), F.orderBy("i")));
      const parts = snap.docs.map((d) => d.data().data.toUint8Array());
      return new Blob(parts, { type: rec.contentType || "application/octet-stream" });
    },
    async getFileUrl(rec) { return URL.createObjectURL(await this.getFileBlob(rec)); },

    // ---------- التقارير المكتوبة ----------
    async listReports(uid) {
      const snap = await F.getDocs(sub(uid, "reports"));
      return snap.docs.map((d) => norm(toObj(d)));
    },
    async saveReport(uid, data, id) {
      if (id) {
        await F.updateDoc(F.doc(db, "users", uid, "reports", id), { ...data, updatedAt: F.serverTimestamp() });
        return { id, ...data, updatedAt: Date.now() };
      }
      const ref = await F.addDoc(sub(uid, "reports"), { ...data, deleted: false, createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() });
      return { id: ref.id, ...data, deleted: false, createdAt: Date.now(), updatedAt: Date.now() };
    },
    async deleteReport(uid, id) { await F.deleteDoc(F.doc(db, "users", uid, "reports", id)); },

    // ---------- حقيبة كنترول الاختبارات (ملف لكل فصل دراسي) ----------
    async listControl(uid) {
      const snap = await F.getDocs(sub(uid, "control"));
      return snap.docs.map((d) => norm(toObj(d)));
    },
    async createControl(uid, data) {
      const ref = await F.addDoc(sub(uid, "control"), { ...data, createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() });
      return { id: ref.id, ...data, createdAt: Date.now(), updatedAt: Date.now() };
    },
    async updateControl(uid, id, data) {
      await F.updateDoc(F.doc(db, "users", uid, "control", id), { ...data, updatedAt: F.serverTimestamp() });
    },
    async deleteControl(uid, id) { await F.deleteDoc(F.doc(db, "users", uid, "control", id)); },

    // ---------- لوحة المشرفة ----------
    async listUsers() {
      const snap = await F.getDocs(F.collection(db, "users"));
      return snap.docs.map((d) => norm({ uid: d.id, ...d.data() }));
    },
    async adminUpdateUser(uid, data) { await F.updateDoc(userDoc(uid), data); },
    _ts: ts,
  };
}
