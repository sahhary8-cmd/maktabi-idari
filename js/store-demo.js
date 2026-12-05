// ===== الوضع التجريبي: يحاكي Firebase داخل الذاكرة فقط (للمعاينة، لا يحفظ شيئاً بعد إغلاق الصفحة) =====
export function createDemoStore() {
  const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
  const id = () => Math.random().toString(36).slice(2, 12);
  const err = (code, message) => Object.assign(new Error(message || code), { code });

  const accounts = {}; // email -> {uid, password}
  const users = {};    // uid -> profile
  const data = {};     // uid -> {files:{}, folders:{}, reports:{}}
  const blobs = {};    // storagePath -> Blob
  let settings = null;
  let current = null;
  const listeners = new Set();
  const emit = () => listeners.forEach((cb) => cb(current));
  const bucket = (uid) => (data[uid] ||= { files: {}, folders: {}, reports: {}, control: {} });

  // حساب مشرفة جاهز للتجربة
  const adminUid = "demo-admin";
  accounts["admin@demo.sa"] = { uid: adminUid, password: "123456" };
  users[adminUid] = { name: "المشرفة (تجريبي)", email: "admin@demo.sa", role: "admin", plan: "yearly", status: "active", subscriptionEnd: null, storageUsed: 0, createdAt: Date.now(), lastLogin: Date.now() };

  // صلاحية الوصول: لا تصل أي مستخدمة إلا لبياناتها (محاكاة قواعد الأمان)
  const guard = (uid) => {
    if (!current) throw err("permission-denied", "يجب تسجيل الدخول");
    if (current.uid !== uid) throw err("permission-denied", "غير مسموح بالوصول لبيانات مستخدمة أخرى");
  };
  const guardAdmin = () => {
    if (!current || users[current.uid]?.role !== "admin") throw err("permission-denied", "للمشرفة فقط");
  };

  return {
    mode: "demo",
    onAuth(cb) { listeners.add(cb); setTimeout(() => cb(current), 0); return () => listeners.delete(cb); },
    async signUp(name, email, password) {
      await wait();
      email = email.trim().toLowerCase();
      if (accounts[email]) throw err("auth/email-already-in-use");
      if (password.length < 6) throw err("auth/weak-password");
      const uid = "u-" + id();
      accounts[email] = { uid, password };
      current = { uid, email, displayName: name };
      await this.ensureProfile(current, name);
      emit();
      return current;
    },
    async signIn(email, password) {
      await wait();
      const a = accounts[email.trim().toLowerCase()];
      if (!a || a.password !== password) throw err("auth/invalid-credential");
      current = { uid: a.uid, email: email.trim().toLowerCase(), displayName: users[a.uid]?.name };
      emit();
    },
    async resetPassword(email) { await wait(); if (!accounts[email.trim().toLowerCase()]) throw err("auth/user-not-found"); },
    async signOut() { current = null; emit(); },

    async ensureProfile(user, name) {
      if (!users[user.uid]) {
        users[user.uid] = { name: name || user.email.split("@")[0], email: user.email, role: "user", plan: "free", status: "pending", subscriptionEnd: null, storageUsed: 0, createdAt: Date.now(), lastLogin: Date.now() };
      }
      users[user.uid].lastLogin = Date.now();
      return { uid: user.uid, ...users[user.uid] };
    },
    async updateMyName(uid, name) { guard(uid); users[uid].name = name; },

    async getSettings() { return settings; },
    async saveSettings(d) { guardAdmin(); settings = { ...(settings || {}), ...d }; },

    async listFolders(uid) { guard(uid); await wait(60); return Object.values(bucket(uid).folders).map((f) => ({ ...f })); },
    async addFolder(uid, d) { guard(uid); const f = { id: id(), ...d, createdAt: Date.now() }; bucket(uid).folders[f.id] = f; return { ...f }; },
    async updateFolder(uid, fid, d) { guard(uid); Object.assign(bucket(uid).folders[fid], d); },
    async deleteFolder(uid, fid) { guard(uid); delete bucket(uid).folders[fid]; },

    async listFiles(uid) { guard(uid); await wait(60); return Object.values(bucket(uid).files).map((f) => ({ ...f })); },
    uploadFile(uid, file, meta, onProgress) {
      guard(uid);
      return new Promise((resolve) => {
        let p = 0;
        const t = setInterval(() => {
          p = Math.min(1, p + 0.25); onProgress && onProgress(p);
          if (p >= 1) {
            clearInterval(t);
            const fid = id();
            const path = `users/${uid}/files/${fid}/${file.name}`;
            blobs[path] = file;
            const rec = { id: fid, name: file.name, size: file.size, contentType: file.type || "", storagePath: path, deleted: false, archived: false, ...meta, createdAt: Date.now(), updatedAt: Date.now() };
            bucket(uid).files[fid] = rec;
            users[uid].storageUsed += file.size;
            resolve({ ...rec });
          }
        }, 80);
      });
    },
    async updateFile(uid, fid, d) { guard(uid); Object.assign(bucket(uid).files[fid], d, { updatedAt: Date.now() }); },
    async deleteFileForever(uid, rec) {
      guard(uid);
      delete blobs[rec.storagePath]; delete bucket(uid).files[rec.id];
      users[uid].storageUsed = Math.max(0, users[uid].storageUsed - (rec.size || 0));
    },
    async getFileUrl(rec) {
      const owner = rec.storagePath.split("/")[1]; guard(owner);
      return URL.createObjectURL(blobs[rec.storagePath]);
    },
    async getFileBlob(rec) { const owner = rec.storagePath.split("/")[1]; guard(owner); return blobs[rec.storagePath]; },

    async listReports(uid) { guard(uid); return Object.values(bucket(uid).reports).map((r) => ({ ...r })); },
    async saveReport(uid, d, rid) {
      guard(uid);
      if (rid) { Object.assign(bucket(uid).reports[rid], d, { updatedAt: Date.now() }); return { ...bucket(uid).reports[rid] }; }
      const r = { id: id(), ...d, deleted: false, createdAt: Date.now(), updatedAt: Date.now() };
      bucket(uid).reports[r.id] = r; return { ...r };
    },
    async deleteReport(uid, rid) { guard(uid); delete bucket(uid).reports[rid]; },

    async listControl(uid) { guard(uid); await wait(60); return Object.values(bucket(uid).control).map((c) => ({ ...c })); },
    async createControl(uid, d) {
      guard(uid);
      if (users[uid]?.status !== "active") throw err("permission-denied", "الحساب غير مفعّل");
      const c = { id: id(), ...d, createdAt: Date.now(), updatedAt: Date.now() }; bucket(uid).control[c.id] = c; return { ...c };
    },
    async updateControl(uid, cid, d) { guard(uid); await wait(80); Object.assign(bucket(uid).control[cid], d, { updatedAt: Date.now() }); },
    async deleteControl(uid, cid) { guard(uid); delete bucket(uid).control[cid]; },

    async listUsers() { guardAdmin(); return Object.entries(users).map(([uid, u]) => ({ uid, ...u })); },
    async adminUpdateUser(uid, d) { guardAdmin(); Object.assign(users[uid], d); },

    // للاختبار فقط: محاولة قراءة ملفات مستخدمة أخرى
    async _tryReadOther(uid) { return this.listFiles(uid); },
  };
}
