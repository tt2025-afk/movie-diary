# 🎬 我們的電影日記

記錄兩個人一起看過的電影：輸入片名自動帶出 **中英文片名、劇照、類型標籤**，兩人各自 **評分（可半星）＋寫短心得**，並有 **月曆** 看哪天看了什麼。可以加到 iPhone 主畫面，兩支手機即時同步。

> 什麼都不設定也能先試用：資料會只存在當下那支手機／瀏覽器，也只能手動輸入片名。

---

## 設定步驟（約 20 分鐘，全部免費）

### 步驟 1：取得 TMDB 金鑰（自動抓片名、劇照、類型）
1. 到 <https://www.themoviedb.org/signup> 註冊並驗證信箱
2. 登入後點右上角頭像 →「設定 Settings」→ 左側「API」
3. 申請「Developer」用途，表單照實填（用途寫 personal movie diary 即可）
4. 複製 **API 讀取存取權杖（Read Access Token, eyJ 開頭的很長字串）** 或 **API 金鑰（v3）**
5. 打開 `js/config.js`，貼到 `tmdbKey: "這裡"`

### 步驟 2：建立 Firebase（兩支手機同步）
1. 到 <https://console.firebase.google.com> 用 Google 帳號登入 →「新增專案」，名稱隨意（例如 movie-diary），Google Analytics 可關閉
2. 左側「建構 Build」→ **Authentication** →「開始使用」→ 登入方式選 **匿名 (Anonymous)** → 啟用 → 儲存
3. 左側「建構」→ **Firestore Database** →「建立資料庫」→ 位置選 `asia-east1 (台灣)` →「以正式版模式啟動」
4. Firestore 頁面上方切到「**規則 Rules**」，整段換成下面這段，按「發布」：
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /rooms/{room}/movies/{movieId} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```
5. 回到專案首頁，點「</>」(網頁) 圖示新增網頁應用程式，暱稱隨意，**不用**勾 Hosting → 註冊
6. 畫面會出現 `const firebaseConfig = { apiKey: "...", ... }`，把每一欄的值複製到 `js/config.js` 的 `firebase` 對應欄位
7. 順便把 `people` 改成你們的暱稱 ✨
8. 想一組「房間碼」（8 個字以上，英文、數字、- 或 _，例如 `popcorn-7f3k9q2m-love`），它就是你們片單的密碼。**不要寫進任何檔案**，第一次打開 App 時再輸入；兩支手機輸入同一組就會共用片單

### 步驟 3：放上網路（GitHub Pages）
1. 到 <https://github.com/signup> 註冊
2. 右上「＋」→「New repository」，名稱例如 `movie-diary`，選 **Public** → Create
3. 在新 repo 頁面點「uploading an existing file」，把這個資料夾裡**所有檔案和資料夾**（`index.html`、`css`、`js`、`icons`、`manifest.json`、`sw.js`）拖進去 →「Commit changes」
4. repo 上方「Settings」→ 左側「Pages」→ Source 選「Deploy from a branch」，Branch 選 `main`、`/ (root)` → Save
5. 等 1–2 分鐘，頁面上方會出現網址：`https://你的帳號.github.io/movie-diary/`
6. 回到 Firebase →「Authentication」→「設定 Settings」→「授權網域」→ 新增 `你的帳號.github.io`

> ⚠️ 網站和程式碼都是公開的，但沒有房間碼的人看不到你們的資料。`config.js` 裡的 Firebase 設定與 TMDB 金鑰本來就是給前端用的，放上去沒關係；房間碼只在手機上輸入，不要告訴別人。

### 步驟 4：加入 iPhone 主畫面（兩支手機都做）
1. 用 **Safari** 打開上面的網址
2. 點下方「分享」按鈕 ⬆️ →「加入主畫面」→「新增」
3. 從主畫面打開「電影日記」，輸入房間碼，再選擇「你是誰」——完成！🍿

> 要換房間碼或登出：點右上角「我是 ___」→「登出／更換房間碼」。紀錄會留在雲端，重新輸入同一組房間碼就會回來。

---

## 使用方式
- **＋**：輸入片名（中英文都可以）→ 選電影 → 自動帶入中英文名、劇照、類型 → 選日期、評分、寫心得 → 儲存
  - 星星：點一下＝整顆、再點同一顆＝半顆、再點＝取消
  - 標籤可以點 ✕ 移除，或自己加（例如「神作」「哭爆」）
  - 找不到的片可以「手動輸入」
- **片單**：依觀看日期排序，可搜尋、用類型標籤篩選，點卡片看劇照與兩人心得
- **月曆**：有看電影的日子會顯示海報，點日期看當天的片，或直接在那天新增
- 右上角可以切換「我是誰」

## 之後要修改
改完檔案後，到 GitHub repo 重新上傳那個檔案（同名會覆蓋）即可，手機重新打開 App 就會更新。

## 檔案說明
| 檔案 | 用途 |
|---|---|
| `index.html` | 畫面結構 |
| `css/style.css` | 外觀樣式 |
| `js/config.js` | **你要填的設定** |
| `js/app.js` | 主要功能 |
| `js/tmdb.js` | 電影資料查詢 |
| `js/db.js` | 資料儲存與同步 |
| `js/calendar.js` | 月曆 |
| `manifest.json`、`sw.js`、`icons/` | 主畫面 App 設定與圖示 |

電影資料與圖片來自 [TMDB](https://www.themoviedb.org/)。
