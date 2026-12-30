const STORAGE_KEY = "game-library-links-v1";
const form = document.querySelector("#add-form");
const urlInput = document.querySelector("#site-url");
const nameInput = document.querySelector("#site-name");
const iconInput = document.querySelector("#site-icon");
const message = document.querySelector("#form-message");
const grid = document.querySelector("#game-grid");
const search = document.querySelector("#search");
const filter = document.querySelector("#filter");
const empty = document.querySelector("#empty-state");
const count = document.querySelector("#game-count");

let games = loadGames();
let selectedIcon = "";

function loadGames() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
function saveGames() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
}
function validUrl(value) {
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
  } catch { return ""; }
}
function domainOf(value) {
  try { return new URL(value).hostname.replace(/^www\./, ""); }
  catch { return value; }
}
function faviconFor(url) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(url))}&sz=128`;
}
function makeButton(label, title, className, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.title = title;
  button.setAttribute("aria-label", title);
  button.addEventListener("click", action);
  return button;
}
function render() {
  const query = search.value.trim().toLowerCase();
  const visible = games.filter(game => {
    const matches = `${game.name} ${game.url}`.toLowerCase().includes(query);
    return matches && (filter.value !== "favorites" || game.favorite);
  });
  count.textContent = `${games.length} saved website${games.length === 1 ? "" : "s"}`;
  grid.replaceChildren();
  empty.classList.toggle("visible", visible.length === 0);
  empty.querySelector("h2").textContent = games.length && query ? "No matching links" : "Your library is waiting";
  empty.querySelector("p").textContent = games.length && query ? "Try a different search." : "Add your first gaming website above.";

  visible.forEach(game => {
    const card = document.createElement("article");
    card.className = "game-card";
    const art = document.createElement("div");
    art.className = "card-art";
    const img = document.createElement("img");
    img.alt = "";
    img.src = game.icon || faviconFor(game.url);
    img.onerror = () => { art.textContent = "🎮"; };
    art.append(img);

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = game.name;
    const domain = document.createElement("p");
    domain.className = "card-domain";
    domain.textContent = domainOf(game.url);
    const actions = document.createElement("div");
    actions.className = "card-actions";

    const open = document.createElement("a");
    open.className = "primary open-link";
    open.textContent = "Open ↗";
    open.href = game.url;
    open.target = "_blank";
    open.rel = "noopener noreferrer";

    const favorite = makeButton(game.favorite ? "★" : "☆", "Toggle favourite", "icon-button", () => {
      game.favorite = !game.favorite;
      saveGames(); render();
    });
    const remove = makeButton("×", "Remove website", "icon-button", () => {
      if (!confirm(`Remove ${game.name} from your library?`)) return;
      games = games.filter(item => item.id !== game.id);
      saveGames(); render();
    });
    actions.append(open, favorite, remove);
    card.append(art, title, domain, actions);
    grid.append(card);
  });
}

iconInput.addEventListener("change", () => {
  const file = iconInput.files?.[0];
  if (!file) { selectedIcon = ""; return; }
  if (!file.type.startsWith("image/")) {
    message.textContent = "Please choose an image file.";
    iconInput.value = ""; selectedIcon = ""; return;
  }
  if (file.size > 1024 * 1024) {
    message.textContent = "Please choose an image smaller than 1 MB.";
    iconInput.value = ""; selectedIcon = ""; return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    selectedIcon = reader.result;
    message.textContent = "Custom icon ready.";
  };
  reader.readAsDataURL(file);
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const url = validUrl(urlInput.value.trim());
  if (!url) { message.textContent = "Enter a valid URL starting with https://"; return; }
  if (games.some(game => game.url === url)) {
    message.textContent = "That website is already in your library."; return;
  }
  const name = nameInput.value.trim() || domainOf(url);
  games.unshift({
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    name, url, icon: selectedIcon || faviconFor(url), favorite: false
  });
  saveGames();
  form.reset();
  selectedIcon = "";
  message.textContent = "Added to your library!";
  render();
});

search.addEventListener("input", render);
filter.addEventListener("change", render);
render();
