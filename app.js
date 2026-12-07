const STORAGE_KEY = "grid-diary-entries-v1";
const SETTINGS_KEY = "grid-diary-settings-v1";

const monthLabel = document.getElementById("month-label");
const dayGrid = document.getElementById("day-grid");
const selectedDateLabel = document.getElementById("selected-date-label");
const entryLocation = document.getElementById("entry-location");
const entryTitle = document.getElementById("entry-title");
const entryBody = document.getElementById("entry-body");
const saveBtn = document.getElementById("save-btn");
const clearBtn = document.getElementById("clear-btn");
const saveStatus = document.getElementById("save-status");
const starBtn = document.getElementById("star-btn");
const feelDots = [...document.querySelectorAll(".feel-dot")];
const desk = document.querySelector(".desk");
const summaryView = document.getElementById("summary-view");
const summaryBody = document.getElementById("summary-body");
const summaryEmpty = document.getElementById("summary-empty");
const summaryCount = document.getElementById("summary-count");
const summaryFilter = document.getElementById("summary-filter");
const summaryMood = document.getElementById("summary-mood");
const summaryStar = document.getElementById("summary-star");
const summarySort = document.getElementById("summary-sort");
const summaryToggle = document.getElementById("summary-toggle");
const readToggle = document.getElementById("read-toggle");
const settingsToggle = document.getElementById("settings-toggle");
const settingsView = document.getElementById("settings-view");
const settingFont = document.getElementById("setting-font");
const settingSize = document.getElementById("setting-size");
const settingGoogleClient = document.getElementById("setting-google-client");
const settingGoogleApi = document.getElementById("setting-google-api");
const settingsReset = document.getElementById("settings-reset");
const driveSyncBtn = document.getElementById("drive-sync-btn");
const readView = document.getElementById("read-view");
const readPrev = document.getElementById("read-prev");
const readNext = document.getElementById("read-next");
const readProgress = document.getElementById("read-progress");
const readDate = document.getElementById("read-date");
const readStar = document.getElementById("read-star");
const readLocation = document.getElementById("read-location");
const readMood = document.getElementById("read-mood");
const readTitle = document.getElementById("read-title");
const readBody = document.getElementById("read-body");
const readEmpty = document.getElementById("read-empty");

let viewYear;
let viewMonth; // 0-11
let selectedKey = null;
let selectedFeeling = null;
let selectedImportant = false;
let readPages = [];
let readIndex = 0;

const MOOD_ORDER = { green: 0, yellow: 1, red: 2 };
const MOOD_LABEL = { green: "Good", yellow: "Okay", red: "Hard" };

const DEFAULT_SETTINGS = {
  font: "hand",
  size: "m",
  desk: "slate",
  paper: "cream",
  googleClientId: "",
  googleApiKey: "",
  driveFileId: "",
};

const FONT_MAP = {
  hand: '"Caveat", "Segoe Print", cursive',
  casual: '"Patrick Hand", "Segoe Print", cursive',
  book: '"Literata", Georgia, serif',
  clean: '"Outfit", system-ui, sans-serif',
};

const SIZE_MAP = {
  s: { title: "1.35rem", body: "1.2rem", readTitle: "1.4rem", readBody: "1.2rem" },
  m: { title: "1.65rem", body: "1.45rem", readTitle: "1.7rem", readBody: "1.4rem" },
  l: { title: "1.9rem", body: "1.7rem", readTitle: "1.95rem", readBody: "1.65rem" },
};

const DESK_MAP = {
  slate: { desk: "#3d4a52", deep: "#2a343a", glow: "rgba(255,255,255,0.08)" },
  forest: { desk: "#2f4a3c", deep: "#1c3028", glow: "rgba(140,190,160,0.1)" },
  ink: { desk: "#1a1f2a", deep: "#0e1218", glow: "rgba(140,160,200,0.08)" },
  dusk: { desk: "#4a3f55", deep: "#2e2736", glow: "rgba(200,170,220,0.1)" },
  sand: { desk: "#6b5e4e", deep: "#433a31", glow: "rgba(255,230,190,0.1)" },
};

const PAPER_MAP = {
  cream: { paper: "#f3f1e8", grid: "rgba(70,110,140,0.22)" },
  white: { paper: "#fafafa", grid: "rgba(80,90,100,0.16)" },
  mint: { paper: "#e8f0ea", grid: "rgba(60,110,80,0.18)" },
  blush: { paper: "#f3e9ea", grid: "rgba(120,80,90,0.16)" },
  fog: { paper: "#e8ecef", grid: "rgba(70,90,110,0.18)" },
};

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function applySettings(settings) {
  const root = document.documentElement;
  const deskTheme = DESK_MAP[settings.desk] || DESK_MAP.slate;
  const paperTheme = PAPER_MAP[settings.paper] || PAPER_MAP.cream;
  const size = SIZE_MAP[settings.size] || SIZE_MAP.m;

  root.style.setProperty("--font-hand", FONT_MAP[settings.font] || FONT_MAP.hand);
  root.style.setProperty("--desk", deskTheme.desk);
  root.style.setProperty("--desk-deep", deskTheme.deep);
  root.style.setProperty("--desk-glow", deskTheme.glow);
  root.style.setProperty("--paper", paperTheme.paper);
  root.style.setProperty("--grid-line", paperTheme.grid);
  root.style.setProperty("--write-title-size", size.title);
  root.style.setProperty("--write-body-size", size.body);
  root.style.setProperty("--read-title-size", size.readTitle);
  root.style.setProperty("--read-body-size", size.readBody);

  settingFont.value = settings.font;
  settingSize.value = settings.size;
  if (settingGoogleClient) settingGoogleClient.value = settings.googleClientId || "";
  if (settingGoogleApi) settingGoogleApi.value = settings.googleApiKey || "";

  document.querySelectorAll("[data-desk]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.desk === settings.desk);
  });
  document.querySelectorAll("[data-paper]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.paper === settings.paper);
  });
}

function updateSetting(partial) {
  const next = { ...loadSettings(), ...partial };
  saveSettings(next);
  applySettings(next);
}

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function dateKey(y, m, d) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function formatLong(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function setFeeling(feeling) {
  selectedFeeling = feeling;
  feelDots.forEach((dot) => {
    dot.classList.toggle("is-active", dot.dataset.feeling === feeling);
  });
}

function setImportant(on) {
  selectedImportant = Boolean(on);
  starBtn.classList.toggle("is-active", selectedImportant);
  starBtn.setAttribute("aria-pressed", String(selectedImportant));
  starBtn.textContent = selectedImportant ? "★" : "☆";
}

function setEditorEnabled(on) {
  entryLocation.disabled = !on;
  entryTitle.disabled = !on;
  entryBody.disabled = !on;
  saveBtn.disabled = !on;
  clearBtn.disabled = !on;
  starBtn.disabled = !on;
  feelDots.forEach((dot) => {
    dot.disabled = !on;
  });
}

function entryHasContent(entry) {
  if (!entry) return false;
  return Boolean(
    entry.title ||
      entry.body ||
      entry.location ||
      entry.feeling ||
      entry.important
  );
}

function openDay(key) {
  selectedKey = key;
  const entries = loadEntries();
  const entry = entries[key] || {};
  selectedDateLabel.textContent = formatLong(key);
  entryLocation.value = entry.location || "";
  entryTitle.value = entry.title || "";
  entryBody.value = entry.body || "";
  setFeeling(entry.feeling || null);
  setImportant(Boolean(entry.important));
  saveStatus.textContent = entryHasContent(entry) ? "ink dried" : "";
  setEditorEnabled(true);
  renderGrid();
  entryBody.focus();
}

function renderGrid() {
  const entries = loadEntries();
  const first = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const startPad = (first.getDay() + 6) % 7;
  const today = new Date();
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());

  monthLabel.textContent = first.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  dayGrid.innerHTML = "";

  for (let i = 0; i < startPad; i++) {
    const empty = document.createElement("button");
    empty.type = "button";
    empty.className = "day-cell";
    empty.disabled = true;
    empty.setAttribute("aria-hidden", "true");
    dayGrid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const key = dateKey(viewYear, viewMonth, d);
    const entry = entries[key];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "day-cell";
    if (key === todayKey) btn.classList.add("today");
    if (key === selectedKey) btn.classList.add("selected");
    if (entryHasContent(entry)) btn.classList.add("has-entry");

    const top = document.createElement("span");
    top.className = "day-top";

    const n = document.createElement("span");
    n.className = "n";
    n.textContent = String(d);
    top.appendChild(n);

    if (entry?.important) {
      const star = document.createElement("span");
      star.className = "star-mark";
      star.textContent = "★";
      star.setAttribute("aria-label", "Important");
      top.appendChild(star);
    }

    btn.appendChild(top);

    if (entry?.title || entry?.body) {
      const snippet = document.createElement("span");
      snippet.className = "snippet";
      snippet.textContent = entry.title || entry.body;
      btn.appendChild(snippet);
    }

    if (entry?.feeling) {
      const mark = document.createElement("span");
      mark.className = `feel-mark ${entry.feeling}`;
      mark.setAttribute("aria-hidden", "true");
      btn.appendChild(mark);
    }

    btn.addEventListener("click", () => openDay(key));
    dayGrid.appendChild(btn);
  }
}

function saveCurrent() {
  if (!selectedKey) return;
  const entries = loadEntries();
  const title = entryTitle.value.trim();
  const body = entryBody.value.trim();
  const location = entryLocation.value.trim();
  const feeling = selectedFeeling;
  const important = selectedImportant;

  const next = {
    title,
    body,
    location,
    feeling,
    important,
    updatedAt: new Date().toISOString(),
  };

  if (!entryHasContent(next)) {
    delete entries[selectedKey];
  } else {
    entries[selectedKey] = next;
  }

  saveEntries(entries);
  saveStatus.textContent = "ink dried";
  renderGrid();
  if (!summaryView.hidden) renderSummary();
}

function clearCurrent() {
  if (!selectedKey) return;
  if (!confirm("Tear out this page?")) return;
  entryLocation.value = "";
  entryTitle.value = "";
  entryBody.value = "";
  setFeeling(null);
  setImportant(false);
  const entries = loadEntries();
  delete entries[selectedKey];
  saveEntries(entries);
  saveStatus.textContent = "torn out";
  renderGrid();
  if (!summaryView.hidden) renderSummary();
}

function formatShort(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getSummaryRows() {
  const entries = loadEntries();
  return Object.keys(entries)
    .filter((key) => entryHasContent(entries[key]))
    .map((key) => {
      const e = entries[key];
      return {
        key,
        date: key,
        location: (e.location || "").trim(),
        title: (e.title || "").trim(),
        feeling: e.feeling || null,
        important: Boolean(e.important),
      };
    });
}

function renderSummary() {
  const q = summaryFilter.value.trim().toLowerCase();
  const mood = summaryMood.value;
  const starFilter = summaryStar.value;
  const sort = summarySort.value;

  let rows = getSummaryRows();

  if (mood === "none") rows = rows.filter((r) => !r.feeling);
  else if (mood !== "all") rows = rows.filter((r) => r.feeling === mood);

  if (starFilter === "starred") rows = rows.filter((r) => r.important);
  else if (starFilter === "unstarred") rows = rows.filter((r) => !r.important);

  if (q) {
    rows = rows.filter((r) => {
      const hay = `${r.date} ${formatShort(r.date)} ${r.location} ${r.title} ${
        MOOD_LABEL[r.feeling] || ""
      } ${r.important ? "important starred" : ""}`.toLowerCase();
      return hay.includes(q);
    });
  }

  rows.sort((a, b) => {
    if (sort === "date-asc") return a.date.localeCompare(b.date);
    if (sort === "date-desc") return b.date.localeCompare(a.date);
    if (sort === "starred") {
      return Number(b.important) - Number(a.important) || b.date.localeCompare(a.date);
    }
    if (sort === "location-asc") return a.location.localeCompare(b.location) || b.date.localeCompare(a.date);
    if (sort === "location-desc") return b.location.localeCompare(a.location) || b.date.localeCompare(a.date);
    if (sort === "title-asc") return a.title.localeCompare(b.title) || b.date.localeCompare(a.date);
    if (sort === "title-desc") return b.title.localeCompare(a.title) || b.date.localeCompare(a.date);
    if (sort === "mood") {
      const am = a.feeling == null ? 3 : MOOD_ORDER[a.feeling];
      const bm = b.feeling == null ? 3 : MOOD_ORDER[b.feeling];
      return am - bm || b.date.localeCompare(a.date);
    }
    return b.date.localeCompare(a.date);
  });

  summaryBody.innerHTML = "";
  summaryEmpty.hidden = rows.length > 0;
  summaryCount.textContent = `${rows.length} entr${rows.length === 1 ? "y" : "ies"}`;

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    tr.tabIndex = 0;

    const starTd = document.createElement("td");
    if (row.important) {
      const star = document.createElement("span");
      star.className = "star-mark";
      star.textContent = "★";
      star.setAttribute("aria-label", "Important");
      starTd.appendChild(star);
    } else {
      starTd.innerHTML = `<span class="muted-dash">·</span>`;
    }

    const dateTd = document.createElement("td");
    dateTd.textContent = formatShort(row.date);

    const locTd = document.createElement("td");
    locTd.textContent = row.location || "—";
    if (!row.location) locTd.className = "muted-dash";

    const titleTd = document.createElement("td");
    titleTd.textContent = row.title || "—";
    if (!row.title) titleTd.className = "muted-dash";

    const moodTd = document.createElement("td");
    if (row.feeling) {
      const wrap = document.createElement("span");
      wrap.className = "mood-cell";
      const mark = document.createElement("span");
      mark.className = `feel-mark ${row.feeling}`;
      const label = document.createElement("span");
      label.textContent = MOOD_LABEL[row.feeling] || row.feeling;
      wrap.append(mark, label);
      moodTd.appendChild(wrap);
    } else {
      moodTd.textContent = "—";
      moodTd.className = "muted-dash";
    }

    tr.append(starTd, dateTd, locTd, titleTd, moodTd);
    tr.addEventListener("click", () => {
      closeSummary();
      const [y, m] = row.key.split("-").map(Number);
      viewYear = y;
      viewMonth = m - 1;
      openDay(row.key);
    });
    tr.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        tr.click();
      }
    });
    summaryBody.appendChild(tr);
  });
}

function setModeButtons({ summary = false, read = false, settings = false, sync = false } = {}) {
  summaryToggle.disabled = summary;
  readToggle.disabled = read;
  settingsToggle.disabled = settings;
  if (driveSyncBtn) driveSyncBtn.disabled = sync;
}

function openSummary() {
  closeRead(false);
  closeSettings(false);
  summaryView.hidden = false;
  desk.classList.add("is-summary");
  summaryToggle.setAttribute("aria-expanded", "true");
  summaryToggle.textContent = "Back to diary";
  setModeButtons({ read: true, settings: true, sync: true });
  renderSummary();
  summaryFilter.focus();
}

function closeSummary() {
  summaryView.hidden = true;
  desk.classList.remove("is-summary");
  summaryToggle.setAttribute("aria-expanded", "false");
  summaryToggle.textContent = "Summary";
  setModeButtons();
}

function getReadPages() {
  const entries = loadEntries();
  return Object.keys(entries)
    .filter((key) => entryHasContent(entries[key]))
    .sort((a, b) => a.localeCompare(b))
    .map((key) => ({ key, ...entries[key] }));
}

function renderReadPage() {
  const pageEl = document.querySelector(".read-page");
  if (pageEl) {
    pageEl.style.animation = "none";
    // reflow to restart animation
    void pageEl.offsetWidth;
    pageEl.style.animation = "";
  }

  if (!readPages.length) {
    readProgress.textContent = "";
    readDate.textContent = "";
    readStar.hidden = true;
    readLocation.textContent = "";
    readMood.innerHTML = "";
    readTitle.textContent = "";
    readBody.textContent = "";
    readEmpty.hidden = false;
    readPrev.disabled = true;
    readNext.disabled = true;
    return;
  }

  readEmpty.hidden = true;
  const page = readPages[readIndex];
  readProgress.textContent = `Page ${readIndex + 1} of ${readPages.length}`;
  readDate.textContent = formatLong(page.key);
  readStar.hidden = !page.important;
  readLocation.textContent = page.location ? page.location : "";
  readTitle.textContent = page.title || "";
  readBody.textContent = page.body || "";

  readMood.innerHTML = "";
  if (page.feeling) {
    const wrap = document.createElement("span");
    wrap.className = "mood-cell";
    const mark = document.createElement("span");
    mark.className = `feel-mark ${page.feeling}`;
    const label = document.createElement("span");
    label.textContent = MOOD_LABEL[page.feeling] || page.feeling;
    wrap.append(mark, label);
    readMood.appendChild(wrap);
  }

  readPrev.disabled = readIndex <= 0;
  readNext.disabled = readIndex >= readPages.length - 1;
}

function openRead() {
  closeSummary();
  closeSettings(false);
  readPages = getReadPages();
  readIndex = 0;
  if (selectedKey) {
    const idx = readPages.findIndex((p) => p.key === selectedKey);
    if (idx >= 0) readIndex = idx;
    else if (readPages.length) readIndex = readPages.length - 1;
  } else if (readPages.length) {
    readIndex = readPages.length - 1;
  }

  readView.hidden = false;
  desk.classList.add("is-reading");
  readToggle.setAttribute("aria-expanded", "true");
  readToggle.textContent = "Back to diary";
  setModeButtons({ summary: true, settings: true, sync: true });
  renderReadPage();
}

function closeRead(restoreButtons = true) {
  readView.hidden = true;
  desk.classList.remove("is-reading");
  readToggle.setAttribute("aria-expanded", "false");
  readToggle.textContent = "Read";
  if (restoreButtons) setModeButtons();
}

function openSettings() {
  closeSummary();
  closeRead(false);
  settingsView.hidden = false;
  desk.classList.add("is-settings");
  settingsToggle.setAttribute("aria-expanded", "true");
  settingsToggle.textContent = "Back to diary";
  setModeButtons({ summary: true, read: true });
  applySettings(loadSettings());
  if (settingGoogleClient) settingGoogleClient.focus();
}

function closeSettings(restoreButtons = true) {
  settingsView.hidden = true;
  desk.classList.remove("is-settings");
  settingsToggle.setAttribute("aria-expanded", "false");
  settingsToggle.textContent = "Settings";
  if (restoreButtons) setModeButtons();
}

function turnRead(delta) {
  if (!readPages.length) return;
  const next = readIndex + delta;
  if (next < 0 || next >= readPages.length) return;
  readIndex = next;
  renderReadPage();
}

document.getElementById("prev-month").addEventListener("click", () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  renderGrid();
});

document.getElementById("next-month").addEventListener("click", () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderGrid();
});

saveBtn.addEventListener("click", saveCurrent);
clearBtn.addEventListener("click", clearCurrent);

summaryToggle.addEventListener("click", () => {
  if (summaryView.hidden) openSummary();
  else closeSummary();
});

readToggle.addEventListener("click", () => {
  if (readView.hidden) openRead();
  else closeRead();
});

settingsToggle.addEventListener("click", () => {
  if (settingsView.hidden) openSettings();
  else closeSettings();
});

settingFont.addEventListener("change", () => updateSetting({ font: settingFont.value }));
settingSize.addEventListener("change", () => updateSetting({ size: settingSize.value }));

document.querySelectorAll("[data-desk]").forEach((btn) => {
  btn.addEventListener("click", () => updateSetting({ desk: btn.dataset.desk }));
});

document.querySelectorAll("[data-paper]").forEach((btn) => {
  btn.addEventListener("click", () => updateSetting({ paper: btn.dataset.paper }));
});

settingsReset.addEventListener("click", () => {
  const current = loadSettings();
  saveSettings({
    ...DEFAULT_SETTINGS,
    googleClientId: current.googleClientId || "",
    googleApiKey: current.googleApiKey || "",
    driveFileId: current.driveFileId || "",
  });
  applySettings(loadSettings());
});

settingGoogleClient.addEventListener("change", () => {
  updateSetting({ googleClientId: settingGoogleClient.value.trim() });
  if (typeof maybeInitDriveClient === "function") maybeInitDriveClient();
});
settingGoogleClient.addEventListener("blur", () => {
  updateSetting({ googleClientId: settingGoogleClient.value.trim() });
});

settingGoogleApi.addEventListener("change", () => {
  updateSetting({ googleApiKey: settingGoogleApi.value.trim() });
  if (typeof maybeInitDriveClient === "function") maybeInitDriveClient();
});
settingGoogleApi.addEventListener("blur", () => {
  updateSetting({ googleApiKey: settingGoogleApi.value.trim() });
});

driveSyncBtn.addEventListener("click", () => {
  if (typeof syncToDrive === "function") syncToDrive();
});

readPrev.addEventListener("click", () => turnRead(-1));
readNext.addEventListener("click", () => turnRead(1));

document.addEventListener("keydown", (ev) => {
  if (readView.hidden) return;
  if (ev.key === "ArrowLeft") {
    ev.preventDefault();
    turnRead(-1);
  }
  if (ev.key === "ArrowRight") {
    ev.preventDefault();
    turnRead(1);
  }
});

summaryFilter.addEventListener("input", renderSummary);
summaryMood.addEventListener("change", renderSummary);
summaryStar.addEventListener("change", renderSummary);
summarySort.addEventListener("change", renderSummary);

starBtn.addEventListener("click", () => {
  setImportant(!selectedImportant);
  saveStatus.textContent = "writing…";
  saveCurrent();
});

feelDots.forEach((dot) => {
  dot.addEventListener("click", () => {
    const next = selectedFeeling === dot.dataset.feeling ? null : dot.dataset.feeling;
    setFeeling(next);
    saveStatus.textContent = "writing…";
    saveCurrent();
  });
});

let debounce;
[entryTitle, entryBody, entryLocation].forEach((el) => {
  el.addEventListener("input", () => {
    saveStatus.textContent = "writing…";
    clearTimeout(debounce);
    debounce = setTimeout(saveCurrent, 600);
  });
});

applySettings(loadSettings());

const now = new Date();
viewYear = now.getFullYear();
viewMonth = now.getMonth();
setEditorEnabled(false);
renderGrid();
openDay(dateKey(viewYear, viewMonth, now.getDate()));
