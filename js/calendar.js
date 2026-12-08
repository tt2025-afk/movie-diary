// 月曆元件
import { IMG } from "./tmdb.js?v=4";

export const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * 畫出某月份
 * @param {HTMLElement} grid
 * @param {number} year
 * @param {number} month 0-11
 * @param {Map<string, object[]>} byDate 日期 → 當天電影
 * @param {string|null} selected 已選日期
 * @param {(date: string) => void} onPick
 */
export function renderMonth(grid, year, month, byDate, selected, onPick) {
  grid.innerHTML = "";
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const today = ymd(new Date());

  for (let i = 0; i < first.getDay(); i++) {
    const blank = document.createElement("div");
    blank.className = "cal-cell blank";
    grid.appendChild(blank);
  }

  for (let d = 1; d <= days; d++) {
    const key = `${year}-${pad(month + 1)}-${pad(d)}`;
    const list = byDate.get(key) || [];
    const cell = document.createElement("button");
    cell.className = "cal-cell";
    cell.innerHTML = `<span class="d">${d}</span>`;
    if (list.length) {
      cell.classList.add("has");
      const m = list[0];
      const img = m.poster ? IMG(m.poster, "w185") : m.backdrops?.[0] ? IMG(m.backdrops[0], "w300") : "";
      if (img) cell.style.backgroundImage = `url("${img}")`;
      else cell.style.background = "linear-gradient(135deg, #ff6b81, #ffc65c)";
      if (list.length > 1) cell.insertAdjacentHTML("beforeend", `<span class="n">${list.length}</span>`);
    }
    if (key === today) cell.classList.add("today");
    if (key === selected) cell.classList.add("selected");
    cell.addEventListener("click", () => onPick(key));
    grid.appendChild(cell);
  }
}
