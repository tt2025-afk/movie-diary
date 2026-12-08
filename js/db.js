// 資料儲存：有 Firebase 設定就用雲端即時同步，沒有就存在本機（試用模式）
import { CONFIG } from "./config.js?v=4";

const FB_VER = "10.12.2";
const FB = `https://www.gstatic.com/firebasejs/${FB_VER}`;

export const hasFirebase = () => Boolean(CONFIG.firebase && CONFIG.firebase.apiKey && CONFIG.firebase.projectId);

/* ---------------- 本機模式 ---------------- */
function localStore() {
  const KEY = "movie-diary-local";
  let listeners = [];
  const read = () => JSON.parse(localStorage.getItem(KEY) || "[]");
  const write = (list) => {
    localStorage.setItem(KEY, JSON.stringify(list));
    listeners.forEach((fn) => fn(read()));
  };
  // 其他分頁修改時同步
  window.addEventListener("storage", (e) => e.key === KEY && listeners.forEach((fn) => fn(read())));

  return {
    mode: "local",
    subscribe(fn) {
      listeners.push(fn);
      fn(read());
      return () => (listeners = listeners.filter((l) => l !== fn));
    },
    async add(movie) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      write([...read(), { ...movie, id, createdAt: Date.now() }]);
      return id;
    },
    async update(id, data) {
      // 跟 Firestore 一樣支援 "ratings.a" 這種只改一格的寫法
      write(
        read().map((m) => {
          if (m.id !== id) return m;
          const next = structuredClone(m);
          for (const [k, v] of Object.entries(data)) {
            const [top, sub] = k.split(".");
            if (sub) next[top] = { ...(next[top] || {}), [sub]: v };
            else next[k] = v;
          }
          return next;
        })
      );
    },
    async remove(id) {
      write(read().filter((m) => m.id !== id));
    },
  };
}

/* ---------------- Firebase 模式 ---------------- */
async function firebaseStore(roomCode) {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`${FB}/firebase-app.js`),
    import(`${FB}/firebase-auth.js`),
    import(`${FB}/firebase-firestore.js`),
  ]);

  const app = initializeApp(CONFIG.firebase);
  const a = auth.getAuth(app);
  await auth.signInAnonymously(a);

  const db = fs.initializeFirestore(app, {
    localCache: fs.persistentLocalCache(), // 離線也能看、恢復網路後自動上傳
  });
  const col = fs.collection(db, "rooms", roomCode, "movies");

  return {
    mode: "firebase",
    subscribe(fn, onError) {
      return fs.onSnapshot(
        col,
        (snap) => fn(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => onError && onError(err)
      );
    },
    async add(movie) {
      const ref = await fs.addDoc(col, { ...movie, createdAt: Date.now() });
      return ref.id;
    },
    async update(id, data) {
      await fs.updateDoc(fs.doc(col, id), data);
    },
    async remove(id) {
      await fs.deleteDoc(fs.doc(col, id));
    },
  };
}

export async function openStore(roomCode, forceLocal = false) {
  if (forceLocal || !hasFirebase() || !roomCode) return localStore();
  return firebaseStore(roomCode);
}
