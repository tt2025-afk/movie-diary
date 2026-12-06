// ============================================================
//  設定檔：照 README.md 的步驟，把你的資料填進下面引號裡
// ============================================================

export const CONFIG = {
  // 1) 兩個人的暱稱（會顯示在評分與心得欄位）
  people: {
    a: "踢踢",
    b: "寧寧",
  },

  // 2) TMDB API 金鑰（themoviedb.org → 設定 → API）
  //    可以貼「API 金鑰 (v3)」或「API 讀取存取權杖 (v4, eyJ 開頭的長字串)」其中一個
  tmdbKey: "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIzMDVhMDg4ZWUxMzFhNjQ4NWVlMWE4ODBhZTRmMmQxNyIsIm5iZiI6MTc5NjU2ODYzOC4wODMwMDAyLCJzdWIiOiI2YjE1NzYzZTM5MWRlMWRhMWQ0ZDM1NzIiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.IYrjPs-H9-bK23iR6P1_sCoAInTVPBlQMV6kLzEv4Q0",

  // 3) Firebase 設定（Firebase 主控台 → 專案設定 → 你的應用程式 → SDK 設定）
  //    沒填的話，資料只會存在這支手機上（試用模式）
  firebase: {
    apiKey: "AIzaSyBkAkhd-Xw9ZbU8HRx-pazB9ZCnu5khBEk",
    authDomain: "movie-diary-5476c.firebaseapp.com",
    projectId: "movie-diary-5476c",
    storageBucket: "movie-diary-5476c.firebasestorage.app",
    messagingSenderId: "771491510586",
    appId: "1:771491510586:web:be99698bb367cf85b43803",
  },

  // 房間碼「不要」寫在這裡：這個檔案是公開的。
  // 第一次打開 App 時會要你輸入房間碼，只會記在那支手機上。
};
