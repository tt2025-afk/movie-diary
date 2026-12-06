import { CONFIG } from "./config.js";
import { openStore, hasFirebase } from "./db.js";
import { hasTmdb, searchMovies, getMovie, IMG } from "./tmdb.js";
import { renderMonth, ymd } from "./calendar.js";

/* ============ 小工具 ============ */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const PEOPLE = CONFIG.people;
const other = (p) => (p === "a" ? "b" : "a");

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), 2200);
}

function starText(v) {
  v = Number(v) || 0;
  if (!v) return `<span class="star-view"><span class="off">未評分</span></span>`;
  let s = "";
  for (let i = 1; i <= 5; i++) s += v >= i ? "★" : v >= i - 0.5 ? `<span class="halfstar">★</span>` : `<span class="off">★</span>`;
  return `<span class="star-view">${s}</span> ${v}`;
}

function fmtDate(d) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${y}/${Number(m)}/${Number(day)}`;
}

/* ============ 狀態 ============ */
const state = {
  store: null,
  movies: [],
  me: localStorage.getItem("movie-diary-me") || null,
  view: "list",
  lastMain: "list",
  genre: "全部",
  search: "",
  cal: { y: new Date().getFullYear(), m: new Date().getMonth(), sel: ymd(new Date()) },
  edit: null, // { id, data }
  detailId: null,
};

/* ============ 畫面切換 ============ */
const TITLES = { list: "我們的電影日記", calendar: "觀影月曆", edit: "新增電影", detail: "" };

function show(view) {
  state.view = view;
  $$(".view").forEach((v) => v.classList.add("hidden"));
  $(`#view-${view}`).classList.remove("hidden");
  $("#pageTitle").textContent = TITLES[view] || "我們的電影日記";
  $$(".tabbar button").forEach((b) => b.classList.toggle("active", b.dataset.tab === view));
  if (view === "list" || view === "calendar") state.lastMain = view;
  window.scrollTo(0, 0);
  render();
}

function render() {
  if (state.view === "list") renderList();
  if (state.view === "calendar") renderCalendar();
  if (state.view === "detail") renderDetail();
}

/* ============ 身分 ============ */
function renderWho() {
  $("#whoBtn").textContent = state.me ? `我是 ${PEOPLE[state.me]}` : "選擇身分";
  const box = $(".who-choices");
  box.innerHTML = ["a", "b"].map((p) => `<button data-p="${p}">${esc(PEOPLE[p])}</button>`).join("");
  box.querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => {
      state.me = b.dataset.p;
      localStorage.setItem("movie-diary-me", state.me);
      $("#whoDialog").classList.add("hidden");
      renderWho();
      render();
    })
  );
}
$("#whoBtn").addEventListener("click", () => $("#whoDialog").classList.remove("hidden"));

/* ============ 房間碼（只存在這支手機） ============ */
const ROOM_KEY = "movie-diary-room";

function askRoom() {
  return new Promise((resolve) => {
    $("#roomDialog").classList.remove("hidden");
    setTimeout(() => $("#roomInput").focus(), 50);
    $("#roomForm").onsubmit = (e) => {
      e.preventDefault();
      const code = $("#roomInput").value.trim();
      const err = $("#roomError");
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(code)) {
        err.textContent = "房間碼要 8 個字以上，只能用英文、數字、- 或 _";
        err.classList.remove("hidden");
        return;
      }
      localStorage.setItem(ROOM_KEY, code);
      $("#roomDialog").classList.add("hidden");
      resolve(code);
    };
  });
}

$("#logoutBtn").addEventListener("click", () => {
  if (!confirm("確定要登出嗎？紀錄還會留在雲端，重新輸入同一個房間碼就能看到。")) return;
  localStorage.removeItem(ROOM_KEY);
  location.reload();
});

/** 自己排前面 */
const order = () => (state.me ? [state.me, other(state.me)] : ["a", "b"]);

/* ============ 片單 ============ */
function sorted(list) {
  return [...list].sort((x, y) => (y.watchedDate || "").localeCompare(x.watchedDate || "") || (y.createdAt || 0) - (x.createdAt || 0));
}

function renderList() {
  const genres = new Set();
  state.movies.forEach((m) => (m.genres || []).forEach((g) => genres.add(g)));
  if (state.genre !== "全部" && !genres.has(state.genre)) state.genre = "全部";

  const gf = $("#genreFilter");
  gf.innerHTML = ["全部", ...[...genres].sort()]
    .map((g) => `<button class="chip ${g === state.genre ? "active" : ""}" data-g="${esc(g)}">${esc(g)}</button>`)
    .join("");
  gf.querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => {
      state.genre = b.dataset.g;
      renderList();
    })
  );

  const q = state.search.trim().toLowerCase();
  const list = sorted(state.movies).filter((m) => {
    if (state.genre !== "全部" && !(m.genres || []).includes(state.genre)) return false;
    if (!q) return true;
    const hay = [m.titleZh, m.titleEn, ...(m.genres || []), m.reviews?.a, m.reviews?.b].join(" ").toLowerCase();
    return hay.includes(q);
  });

  $("#listEmpty").classList.toggle("hidden", state.movies.length > 0);
  $("#movieList").innerHTML = list
    .map((m) => {
      const img = m.backdrops?.[0] ? IMG(m.backdrops[0], "w780") : m.poster ? IMG(m.poster, "w500") : "";
      return `
      <article class="movie-card" data-id="${esc(m.id)}">
        <div class="still" style="${img ? `background-image:url('${img}')` : "background:linear-gradient(135deg,#ff6b81,#ffc65c)"}">
          <span class="date-badge">📅 ${fmtDate(m.watchedDate)}</span>
        </div>
        <div class="body">
          <h3>${esc(m.titleZh)}</h3>
          ${m.titleEn ? `<div class="en">${esc(m.titleEn)}${m.year ? ` · ${esc(m.year)}` : ""}</div>` : ""}
          <div class="tags">${(m.genres || []).map((g) => `<span class="tag">${esc(g)}</span>`).join("")}</div>
          <div class="scores">
            ${order()
              .map((p) => `<span class="score" data-p="${p}"><span class="who">${esc(PEOPLE[p])}</span> ${starText(m.ratings?.[p])}</span>`)
              .join("")}
          </div>
        </div>
      </article>`;
    })
    .join("");
  if (state.movies.length && !list.length) $("#movieList").innerHTML = `<p class="hint">沒有符合的電影</p>`;

  $$("#movieList .movie-card").forEach((c) => c.addEventListener("click", () => openDetail(c.dataset.id)));
}
$("#listSearch").addEventListener("input", (e) => {
  state.search = e.target.value;
  renderList();
});

/* ============ 月曆 ============ */
function byDateMap() {
  const map = new Map();
  sorted(state.movies).forEach((m) => {
    if (!m.watchedDate) return;
    if (!map.has(m.watchedDate)) map.set(m.watchedDate, []);
    map.get(m.watchedDate).push(m);
  });
  return map;
}

function miniCard(m) {
  const img = m.poster ? `<img src="${IMG(m.poster, "w185")}" alt="">` : `<div class="noimg"></div>`;
  return `<button class="mini-card" data-id="${esc(m.id)}">${img}
    <div><div>${esc(m.titleZh)}</div><div class="t2">${esc(m.titleEn || "")}</div></div></button>`;
}

function renderCalendar() {
  const { y, m, sel } = state.cal;
  $("#calTitle").textContent = `${y} 年 ${m + 1} 月`;
  const map = byDateMap();
  const prefix = `${y}-${String(m + 1).padStart(2, "0")}`;
  const monthCount = state.movies.filter((x) => (x.watchedDate || "").startsWith(prefix)).length;
  const yearCount = state.movies.filter((x) => (x.watchedDate || "").startsWith(`${y}-`)).length;
  $("#calStats").innerHTML = `本月 <b>${monthCount}</b> 部 · ${y} 年 <b>${yearCount}</b> 部 · 總共 <b>${state.movies.length}</b> 部`;

  renderMonth($("#calGrid"), y, m, map, sel, (d) => {
    state.cal.sel = d;
    renderCalendar();
  });

  const day = $("#calDay");
  const list = map.get(sel) || [];
  day.innerHTML =
    `<h4>${fmtDate(sel)}${list.length ? ` 看了 ${list.length} 部` : " 沒有紀錄"}</h4>` +
    list.map(miniCard).join("") +
    `<button class="ghost-btn" id="calAdd" style="height:44px;border-radius:12px">＋ 在這天新增電影</button>`;
  day.querySelectorAll(".mini-card").forEach((c) => c.addEventListener("click", () => openDetail(c.dataset.id)));
  $("#calAdd").addEventListener("click", () => startAdd(sel));
}
$("#calPrev").addEventListener("click", () => {
  const d = new Date(state.cal.y, state.cal.m - 1, 1);
  state.cal.y = d.getFullYear();
  state.cal.m = d.getMonth();
  renderCalendar();
});
$("#calNext").addEventListener("click", () => {
  const d = new Date(state.cal.y, state.cal.m + 1, 1);
  state.cal.y = d.getFullYear();
  state.cal.m = d.getMonth();
  renderCalendar();
});

/* ============ 星星評分 ============ */
function renderStars(box, value, onChange) {
  box.innerHTML = "";
  for (let i = 1; i <= 5; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "★";
    if (value >= i) b.classList.add("full");
    else if (value >= i - 0.5) b.classList.add("half");
    // 點一下＝整顆星；再點同一顆＝半顆；再點＝取消
    b.addEventListener("click", () => {
      let v = i;
      if (value === i) v = i - 0.5;
      else if (value === i - 0.5) v = i - 1;
      onChange(v);
    });
    box.appendChild(b);
  }
  box.insertAdjacentHTML("beforeend", `<span class="val">${value ? value + " 分" : "點星星評分"}</span>`);
}

/* ============ 新增 / 編輯 ============ */
function blankMovie(date) {
  return {
    tmdbId: null,
    titleZh: "",
    titleEn: "",
    year: "",
    poster: "",
    backdrops: [],
    genres: [],
    watchedDate: date || ymd(new Date()),
    ratings: { a: 0, b: 0 },
    reviews: { a: "", b: "" },
  };
}

function startAdd(date) {
  state.edit = { id: null, data: blankMovie(date) };
  TITLES.edit = "新增電影";
  $("#tmdbQuery").value = "";
  $("#tmdbResults").innerHTML = hasTmdb() ? "" : `<p class="hint">尚未設定 TMDB 金鑰，請先手動輸入（設定方式見 README）。</p>`;
  $("#searchBox").classList.remove("hidden");
  $("#movieForm").classList.add("hidden");
  show("edit");
  if (!hasTmdb()) {
    $("#searchBox").classList.add("hidden");
    openForm();
  }
  else setTimeout(() => $("#tmdbQuery").focus(), 50);
}

function startEdit(id) {
  const m = state.movies.find((x) => x.id === id);
  if (!m) return;
  state.edit = { id, data: structuredClone({ ...blankMovie(), ...m }) };
  TITLES.edit = "編輯紀錄";
  $("#searchBox").classList.add("hidden");
  show("edit");
  openForm();
}

let searchTimer;
$("#tmdbQuery").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  const q = e.target.value.trim();
  if (!hasTmdb()) return;
  if (!q) return ($("#tmdbResults").innerHTML = "");
  searchTimer = setTimeout(() => doSearch(q), 400);
});

async function doSearch(q) {
  const box = $("#tmdbResults");
  box.innerHTML = `<p class="hint">搜尋中…</p>`;
  try {
    const results = await searchMovies(q);
    if ($("#tmdbQuery").value.trim() !== q) return; // 已經輸入別的字了
    if (!results.length) return (box.innerHTML = `<p class="hint">找不到「${esc(q)}」，試試英文片名或手動輸入</p>`);
    box.innerHTML = results
      .map(
        (r) => `<button class="tmdb-item" data-id="${r.id}">
          ${r.poster ? `<img src="${IMG(r.poster, "w92")}" alt="">` : `<div class="noimg"></div>`}
          <div><div class="t1">${esc(r.title)}</div>
          <div class="t2">${esc(r.originalTitle !== r.title ? r.originalTitle : "")} ${r.year ? `(${r.year})` : ""}</div></div>
        </button>`
      )
      .join("");
    box.querySelectorAll(".tmdb-item").forEach((b) => b.addEventListener("click", () => pickMovie(Number(b.dataset.id))));
  } catch (err) {
    box.innerHTML = `<p class="hint">${esc(err.message)}</p>`;
  }
}

async function pickMovie(id) {
  $("#tmdbResults").innerHTML = `<p class="hint">載入電影資料中…</p>`;
  try {
    const info = await getMovie(id);
    Object.assign(state.edit.data, info);
    $("#searchBox").classList.add("hidden");
    openForm();
  } catch (err) {
    $("#tmdbResults").innerHTML = `<p class="hint">${esc(err.message)}</p>`;
  }
}

$("#manualBtn").addEventListener("click", () => {
  const q = $("#tmdbQuery").value.trim();
  if (q && !state.edit.data.titleZh) state.edit.data.titleZh = q;
  $("#searchBox").classList.add("hidden");
  openForm();
});

function openForm() {
  const d = state.edit.data;
  $("#movieForm").classList.remove("hidden");

  const hero = $("#formHero");
  const img = d.backdrops?.[0] ? IMG(d.backdrops[0], "w780") : "";
  hero.style.backgroundImage = img ? `url('${img}')` : "";
  hero.innerHTML = img && !state.edit.id ? `<button type="button" class="change">重新選片</button>` : img ? " " : "";
  hero.querySelector(".change")?.addEventListener("click", () => startAdd(d.watchedDate));

  $("#fTitleZh").value = d.titleZh;
  $("#fTitleEn").value = d.titleEn;
  $("#fDate").value = d.watchedDate;
  renderTags();

  ["a", "b"].forEach((p) => {
    const block = $(`.person-block[data-p="${p}"]`);
    block.style.order = state.me && p !== state.me ? 1 : 0;
    block.querySelector(".person-name").textContent = `${PEOPLE[p]}${p === state.me && PEOPLE[p] !== "我" ? "（我）" : ""}的評分與心得`;
    block.querySelector("textarea").value = d.reviews?.[p] || "";
    const draw = () => renderStars(block.querySelector(".stars"), d.ratings[p] || 0, (v) => ((d.ratings[p] = v), draw()));
    draw();
  });
}

function renderTags() {
  const box = $("#fTags");
  const g = state.edit.data.genres;
  box.innerHTML = g.length
    ? g.map((t, i) => `<button type="button" class="chip" data-i="${i}">${esc(t)}<span class="x">✕</span></button>`).join("")
    : `<span class="hint" style="padding:0">選片後會自動帶入類型，也可以自己加</span>`;
  box.querySelectorAll(".chip").forEach((c) =>
    c.addEventListener("click", () => {
      g.splice(Number(c.dataset.i), 1);
      renderTags();
    })
  );
}

function addTag() {
  const input = $("#fTagInput");
  const t = input.value.trim();
  if (t && !state.edit.data.genres.includes(t)) state.edit.data.genres.push(t);
  input.value = "";
  renderTags();
}
$("#fTagAddBtn").addEventListener("click", addTag);
$("#fTagInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addTag();
  }
});

$("#cancelBtn").addEventListener("click", () => {
  if (state.edit?.id) openDetail(state.edit.id);
  else show(state.lastMain);
});

$("#movieForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const d = state.edit.data;
  d.titleZh = $("#fTitleZh").value.trim();
  d.titleEn = $("#fTitleEn").value.trim();
  d.watchedDate = $("#fDate").value;
  ["a", "b"].forEach((p) => (d.reviews[p] = $(`textarea[data-p="${p}"]`).value.trim()));
  if (!d.titleZh) return toast("請輸入片名");

  const payload = {
    tmdbId: d.tmdbId ?? null,
    titleZh: d.titleZh,
    titleEn: d.titleEn,
    year: d.year || "",
    poster: d.poster || "",
    backdrops: d.backdrops || [],
    genres: d.genres || [],
    watchedDate: d.watchedDate,
    ratings: { a: d.ratings.a || 0, b: d.ratings.b || 0 },
    reviews: { a: d.reviews.a || "", b: d.reviews.b || "" },
  };
  try {
    let id = state.edit.id;
    if (id) await state.store.update(id, payload);
    else id = await state.store.add(payload);
    toast("已儲存 🎬");
    const [y, m] = d.watchedDate.split("-").map(Number);
    state.cal = { y, m: m - 1, sel: d.watchedDate };
    openDetail(id);
  } catch (err) {
    toast("儲存失敗：" + err.message);
  }
});

/* ============ 詳情 ============ */
function openDetail(id) {
  state.detailId = id;
  show("detail");
}

function renderDetail() {
  const m = state.movies.find((x) => x.id === state.detailId);
  const box = $("#view-detail");
  if (!m) {
    box.innerHTML = `<button class="back-btn">‹ 返回</button><p class="hint">這部電影已被刪除</p>`;
    box.querySelector(".back-btn").addEventListener("click", () => show(state.lastMain));
    return;
  }
  $("#pageTitle").textContent = m.titleZh;
  const shots = m.backdrops || [];
  box.innerHTML = `
    <button class="back-btn">‹ 返回</button>
    ${shots.length ? `<div class="gallery">${shots.map((s) => `<img src="${IMG(s, "w780")}" alt="劇照" loading="lazy">`).join("")}</div>
      ${shots.length > 1 ? `<div class="gallery-dots">← 左右滑動看劇照（${shots.length} 張）→</div>` : ""}` : ""}
    <div class="detail-head">
      ${m.poster ? `<img src="${IMG(m.poster, "w185")}" alt="海報">` : ""}
      <div>
        <h2>${esc(m.titleZh)}</h2>
        ${m.titleEn ? `<div class="en">${esc(m.titleEn)}</div>` : ""}
        <div class="meta">📅 ${fmtDate(m.watchedDate)} 一起看${m.year ? ` · ${esc(m.year)} 年上映` : ""}</div>
        <div class="tags">${(m.genres || []).map((g) => `<span class="tag">${esc(g)}</span>`).join("")}</div>
      </div>
    </div>
    ${order()
      .map(
        (p) => `<div class="review" data-p="${p}">
          <div class="top"><span class="who">${esc(PEOPLE[p])}</span><span>${starText(m.ratings?.[p])}</span></div>
          ${m.reviews?.[p] ? `<p>${esc(m.reviews[p])}</p>` : `<p class="none">還沒寫心得</p>`}
        </div>`
      )
      .join("")}
    <div class="detail-actions">
      <button class="danger-btn" id="delBtn">刪除</button>
      <button class="primary-btn" id="editBtn">編輯 / 寫心得</button>
    </div>`;
  box.querySelector(".back-btn").addEventListener("click", () => show(state.lastMain));
  $("#editBtn").addEventListener("click", () => startEdit(m.id));
  $("#delBtn").addEventListener("click", async () => {
    if (!confirm(`確定要刪除「${m.titleZh}」的紀錄嗎？`)) return;
    await state.store.remove(m.id);
    toast("已刪除");
    show(state.lastMain);
  });
}

/* ============ 分頁列 ============ */
$$(".tabbar button").forEach((b) =>
  b.addEventListener("click", () => {
    const t = b.dataset.tab;
    if (t === "add") startAdd(state.lastMain === "calendar" ? state.cal.sel : null);
    else show(t);
  })
);

/* ============ 啟動 ============ */
async function init() {
  renderWho();

  let room = localStorage.getItem(ROOM_KEY);
  if (hasFirebase()) {
    $("#logoutBtn").classList.remove("hidden");
    if (!room) room = await askRoom();
  }
  if (!state.me) $("#whoDialog").classList.remove("hidden");

  const notes = [];
  try {
    state.store = await openStore(room);
  } catch (err) {
    console.error(err);
    notes.push("⚠️ 連不上 Firebase（" + esc(err.message) + "），暫時改用本機模式。");
    state.store = await openStore(null, true);
  }
  if (state.store.mode === "local") {
    if (!notes.length) notes.push("目前是<b>試用模式</b>：資料只存在這支手機。照 README 設定 Firebase 後，兩人的手機就會同步。");
  }
  if (!hasTmdb()) notes.push("尚未設定 TMDB 金鑰，無法自動抓片名與劇照。");
  if (notes.length) {
    $("#banner").innerHTML = notes.join("<br>");
    $("#banner").classList.remove("hidden");
  }

  state.store.subscribe(
    (list) => {
      state.movies = list;
      render();
    },
    (err) => {
      $("#banner").innerHTML = "⚠️ 同步失敗：" + esc(err.message) + "（請檢查 Firestore 規則與房間碼）";
      $("#banner").classList.remove("hidden");
    }
  );
  show("list");
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

init();
