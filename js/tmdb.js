// TMDB 電影資料庫查詢
import { CONFIG } from "./config.js?v=4";

const API = "https://api.themoviedb.org/3";
export const IMG = (path, size = "w500") => (path ? `https://image.tmdb.org/t/p/${size}${path}` : "");

// TMDB 類型代碼 → 繁體中文（TMDB 的 zh-TW 類型名稱常是簡體字）
const GENRES = {
  28: "動作", 12: "冒險", 16: "動畫", 35: "喜劇", 80: "犯罪", 99: "紀錄片",
  18: "劇情", 10751: "家庭", 14: "奇幻", 36: "歷史", 27: "恐怖", 10402: "音樂",
  9648: "懸疑", 10749: "愛情", 878: "科幻", 10770: "電視電影", 53: "驚悚",
  10752: "戰爭", 37: "西部",
};

export const hasTmdb = () => Boolean(CONFIG.tmdbKey && CONFIG.tmdbKey.trim());

async function get(path, params = {}) {
  const key = CONFIG.tmdbKey.trim();
  const url = new URL(API + path);
  const headers = { accept: "application/json" };
  // v4 讀取權杖是很長的 JWT（eyJ 開頭），v3 金鑰是 32 字元
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url, { headers });
  if (!res.ok) {
    if (res.status === 401) throw new Error("TMDB 金鑰無效，請檢查 config.js");
    throw new Error(`TMDB 錯誤 (${res.status})`);
  }
  return res.json();
}

/** 搜尋電影，回傳候選清單 */
export async function searchMovies(query) {
  const data = await get("/search/movie", { query, language: "zh-TW", include_adult: "false" });
  return (data.results || []).slice(0, 12).map((m) => ({
    id: m.id,
    title: m.title,
    originalTitle: m.original_title,
    year: (m.release_date || "").slice(0, 4),
    poster: m.poster_path,
  }));
}

/** 取得單部電影完整資料：中英文片名、類型、劇照 */
export async function getMovie(id) {
  const [zh, en, images] = await Promise.all([
    get(`/movie/${id}`, { language: "zh-TW" }),
    get(`/movie/${id}`, { language: "en-US" }),
    // 無文字的劇照優先，再來英文/中文
    get(`/movie/${id}/images`, { include_image_language: "null,en,zh" }),
  ]);

  const backdrops = (images.backdrops || [])
    .sort((x, y) => (x.iso_639_1 ? 1 : 0) - (y.iso_639_1 ? 1 : 0) || y.vote_average - x.vote_average)
    .slice(0, 6)
    .map((b) => b.file_path);
  if (!backdrops.length && zh.backdrop_path) backdrops.push(zh.backdrop_path);

  return {
    tmdbId: id,
    titleZh: zh.title || en.title,
    titleEn: en.title || zh.original_title,
    year: (zh.release_date || "").slice(0, 4),
    poster: zh.poster_path || en.poster_path || "",
    backdrops,
    genres: (zh.genres || []).map((g) => GENRES[g.id] || g.name),
  };
}
