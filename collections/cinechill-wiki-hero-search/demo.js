const POSTER_COUNT = 65;
const ROWS = [21, 17, 13, 9, 5];

const SEARCH_ITEMS = [
  {
    title: "一条龙菜单",
    href: "#media-organize",
    breadcrumbs: ["页面教程", "媒体整理", "一条龙菜单"],
    excerpt: "CineChill 的核心自动化页：把源目录里的媒体识别、刮削、重命名、分类、整理，并触发 STRM/Emby 后续动作。",
    text: "媒体整理 一条龙 刮削 重命名 分类 STRM Emby"
  },
  {
    title: "常见问题和排查",
    href: "#troubleshooting",
    breadcrumbs: ["页面教程", "媒体整理", "一条龙菜单", "常见问题和排查"],
    excerpt: "源目录不要指向已经整理好的媒体库目录。",
    text: "失败 目录 权限 排查"
  },
  {
    title: "发现推荐",
    href: "#discover",
    breadcrumbs: ["页面教程", "媒体发现", "发现推荐"],
    excerpt: "从热门推荐和真实媒体库出发，快速找到值得订阅或整理的内容。",
    text: "订阅 推荐 TMDB 真实库"
  },
  {
    title: "115 秒传/上传",
    href: "#115-upload",
    breadcrumbs: ["页面教程", "115 工具", "115 秒传/上传"],
    excerpt: "处理 115 秒传和上传任务，把本地或外部资源快速放入 115。",
    text: "115 秒传 上传 Cookie"
  },
  {
    title: "通知配置",
    href: "#notification",
    breadcrumbs: ["页面教程", "通知自动化", "通知配置"],
    excerpt: "配置企业微信、Telegram 和 Webhook，让整理结果和异常状态及时通知。",
    text: "通知 Telegram Webhook 企业微信"
  },
  {
    title: "系统健康",
    href: "#health",
    breadcrumbs: ["页面教程", "系统配置", "系统健康"],
    excerpt: "集中查看后台服务、任务、磁盘和关键配置状态。",
    text: "健康 状态 运维 任务"
  }
];

const posterWall = document.querySelector("[data-poster-wall]");
const dialog = document.querySelector("[data-search-dialog]");
const input = document.querySelector("[data-search-input]");
const results = document.querySelector("[data-search-results]");
const clearButton = document.querySelector("[data-search-clear]");
const searchButtons = document.querySelectorAll("[data-search-open]");
const closeButtons = document.querySelectorAll("[data-search-close]");
const themeToggle = document.querySelector("[data-theme-toggle]");

let selectedIndex = -1;
let lastResults = [];

function posterName(index) {
  return `poster-${String(index).padStart(2, "0")}.jpg`;
}

function renderPosterWall() {
  if (!posterWall) return;
  let poster = 1;
  let delay = 0;
  posterWall.innerHTML = ROWS.map((count) => {
    const items = Array.from({ length: count }, () => {
      const src = `./assets/posters/${posterName(poster)}`;
      const loading = poster < 24 ? "eager" : "lazy";
      const html = `<div class="poster-item" style="animation-delay:${delay.toFixed(2)}s;"><img src="${src}" alt="" loading="${loading}" width="100" height="100"></div>`;
      poster += 1;
      delay += 0.015;
      return html;
    }).join("");
    return `<div class="poster-row">${items}</div>`;
  }).join("");
}

function normalize(value) {
  return String(value || "").trim().toLocaleLowerCase();
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[char]);
}

function chunks(query) {
  return normalize(query).split(/\s+/).filter(Boolean);
}

function highlight(text, terms) {
  let escaped = escapeHtml(text);
  terms.forEach((term) => {
    const safe = escapeHtml(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!safe) return;
    escaped = escaped.replace(new RegExp(safe, "gi"), (match) => `<mark>${match}</mark>`);
  });
  return escaped;
}

function scoreItem(item, terms) {
  const title = normalize(item.title);
  const breadcrumb = normalize((item.breadcrumbs || []).join(" "));
  const excerpt = normalize(item.excerpt);
  const text = normalize(item.text);
  let score = 0;
  for (const term of terms) {
    if (title === term) score += 120;
    else if (title.startsWith(term)) score += 90;
    else if (title.includes(term)) score += 70;
    if (breadcrumb.includes(term)) score += 42;
    if (excerpt.includes(term)) score += 24;
    if (text.includes(term)) score += 12;
    if (!title.includes(term) && !breadcrumb.includes(term) && !excerpt.includes(term) && !text.includes(term)) return 0;
  }
  return score;
}

function selectResult(index) {
  selectedIndex = index;
  results?.querySelectorAll(".result").forEach((node, nodeIndex) => {
    node.classList.toggle("selected", nodeIndex === selectedIndex);
    if (nodeIndex === selectedIndex) node.scrollIntoView({ block: "nearest" });
  });
}

function renderResults(query) {
  if (!results) return;
  const terms = chunks(query);
  if (!terms.length) {
    lastResults = [];
    selectedIndex = -1;
    results.hidden = true;
    results.innerHTML = "";
    clearButton?.setAttribute("disabled", "");
    return;
  }

  clearButton?.removeAttribute("disabled");
  lastResults = SEARCH_ITEMS
    .map((item) => ({ ...item, score: scoreItem(item, terms) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "zh-CN"))
    .slice(0, 24);

  results.hidden = false;

  if (!lastResults.length) {
    selectedIndex = -1;
    results.innerHTML = `<div class="no-results">No results for "${escapeHtml(query)}"</div>`;
    return;
  }

  results.innerHTML = lastResults.map((item, index) => {
    const parts = (item.breadcrumbs || []).map((part, partIndex) => {
      const main = partIndex === (item.breadcrumbs || []).length - 1 ? " main" : "";
      const icon = partIndex === 0 ? "<span class=\"title-icon\">#</span>" : "<span class=\"title-icon\">›</span>";
      return `<span class="title${main}">${icon}<span>${highlight(part, terms)}</span></span>`;
    }).join("");
    return `<button type="button" class="result${index === 0 ? " selected" : ""}" data-search-result="${index}"><div><div class="titles">${parts}</div><div class="excerpt-wrapper"><div class="excerpt">${highlight(item.excerpt, terms)}</div><div class="excerpt-gradient-bottom"></div></div></div></button>`;
  }).join("");
  selectedIndex = 0;
}

function openSearch(seed = "") {
  if (!dialog || !input) return;
  dialog.hidden = false;
  document.documentElement.classList.add("search-open");
  input.value = seed;
  renderResults(input.value);
  requestAnimationFrame(() => input.focus());
}

function closeSearch() {
  if (!dialog || dialog.hidden) return;
  dialog.hidden = true;
  document.documentElement.classList.remove("search-open");
  input.value = "";
  renderResults("");
  searchButtons[0]?.focus();
}

function applyTheme() {
  const dark = document.documentElement.classList.contains("dark");
  themeToggle?.setAttribute("aria-checked", String(dark));
}

renderPosterWall();
applyTheme();

searchButtons.forEach((button) => button.addEventListener("click", () => openSearch()));
closeButtons.forEach((button) => button.addEventListener("click", closeSearch));
clearButton?.addEventListener("click", () => {
  input.value = "";
  renderResults("");
  input.focus();
});
input?.addEventListener("input", () => renderResults(input.value));

results?.addEventListener("click", (event) => {
  const item = event.target.closest("[data-search-result]");
  if (!item) return;
  const result = lastResults[Number(item.dataset.searchResult)];
  if (result?.href) window.location.href = result.href;
});

themeToggle?.addEventListener("click", () => {
  document.documentElement.classList.toggle("dark");
  applyTheme();
});

document.addEventListener("keydown", (event) => {
  const isOpen = dialog && !dialog.hidden;
  const keyName = event.key.toLowerCase();
  if ((event.metaKey || event.ctrlKey) && keyName === "k") {
    event.preventDefault();
    openSearch();
    return;
  }
  if (!isOpen && event.key === "/" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) {
    event.preventDefault();
    openSearch();
    return;
  }
  if (!isOpen) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeSearch();
  } else if (event.key === "ArrowDown" && lastResults.length) {
    event.preventDefault();
    selectResult((selectedIndex + 1) % lastResults.length);
  } else if (event.key === "ArrowUp" && lastResults.length) {
    event.preventDefault();
    selectResult((selectedIndex - 1 + lastResults.length) % lastResults.length);
  } else if (event.key === "Enter" && selectedIndex >= 0 && lastResults[selectedIndex]?.href) {
    event.preventDefault();
    window.location.href = lastResults[selectedIndex].href;
  }
});

const initialSearch = new URLSearchParams(window.location.search).get("search");
if (initialSearch) {
  requestAnimationFrame(() => openSearch(initialSearch));
}
