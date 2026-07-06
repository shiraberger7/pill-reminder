(() => {
  "use strict";

  const STORAGE_KEY = "pill-reminder:v1";
  const REMINDER_HOUR = 7;

  const defaultData = () => ({
    config: null, // { startDate: "YYYY-MM-DD", activeCount: N, placeboCount: M }
    taken: {}     // { "YYYY-MM-DD": true }
  });

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      if (!("config" in parsed) || !("taken" in parsed)) return defaultData();
      return parsed;
    } catch (e) {
      return defaultData();
    }
  }

  let data = loadData();

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  // ---------- date helpers (local time, not UTC) ----------

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function dateKeyOf(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function daysBetween(fromStr, toStr) {
    const [y1, m1, d1] = fromStr.split("-").map(Number);
    const [y2, m2, d2] = toStr.split("-").map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  }

  function fmtDateHe(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" });
  }

  function bindDateDisplay(input, display) {
    const update = () => { display.textContent = fmtDateHe(input.value) || "בחר תאריך"; };
    input.addEventListener("change", update);
    update();
    return update;
  }

  // ---------- pill cycle logic ----------

  function getPillInfo(dateStr) {
    const cfg = data.config;
    if (!cfg) return null;
    const offset = daysBetween(cfg.startDate, dateStr);
    if (offset < 0) return null;
    const packSize = cfg.activeCount + cfg.placeboCount;
    if (packSize <= 0) return null;
    const dayInCycle = offset % packSize;
    if (dayInCycle < cfg.activeCount) {
      return { type: "active", num: dayInCycle + 1 };
    }
    return { type: "placebo", num: dayInCycle - cfg.activeCount + 1 };
  }

  function pillLabel(info) {
    if (!info) return "";
    return info.type === "active" ? `גלולה מס' ${info.num}` : `גלולה לבנה מס' ${info.num}`;
  }

  // ---------- toast ----------

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), 1800);
  }

  // ---------- navigation ----------

  const views = document.querySelectorAll(".view");
  const tabs = document.querySelectorAll(".tab");

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.view;
      views.forEach(v => v.classList.toggle("active", v.id === "view-" + target));
      if (target === "today") renderToday();
      if (target === "calendar") renderCalendar();
    });
  });

  // ---------- settings modal ----------

  const settingsModal = document.getElementById("settings-modal");

  function openSettingsModal() {
    renderSettings();
    settingsModal.classList.remove("hidden");
  }

  function closeSettingsModal() {
    settingsModal.classList.add("hidden");
  }

  document.getElementById("open-settings-btn").addEventListener("click", openSettingsModal);
  document.getElementById("close-settings-btn").addEventListener("click", closeSettingsModal);
  document.getElementById("goto-settings-btn").addEventListener("click", openSettingsModal);
  settingsModal.addEventListener("click", e => {
    if (e.target === settingsModal) closeSettingsModal();
  });

  // ---------- today view ----------

  const todayCard = document.getElementById("today-card");
  const todayEmpty = document.getElementById("today-empty");
  const todayDateLabel = document.getElementById("today-date-label");
  const todayPillBadge = document.getElementById("today-pill-badge");
  const todayStatus = document.getElementById("today-status");
  const todayTakeBtn = document.getElementById("today-take-btn");
  const todayUndoBtn = document.getElementById("today-undo-btn");

  function markTaken(dateStr, taken) {
    if (taken) data.taken[dateStr] = true;
    else delete data.taken[dateStr];
    save();
  }

  function renderToday() {
    const key = todayStr(0);
    const info = getPillInfo(key);

    if (!info) {
      todayCard.classList.add("hidden");
      todayEmpty.classList.remove("hidden");
      return;
    }

    todayCard.classList.remove("hidden");
    todayEmpty.classList.add("hidden");

    todayDateLabel.textContent = fmtDateHe(key);
    todayPillBadge.classList.toggle("placebo", info.type === "placebo");
    todayPillBadge.innerHTML = `
      <div class="num">${info.num}</div>
      <div class="label">${info.type === "active" ? "גלולה רגילה" : "גלולה לבנה"}</div>
    `;

    const isTaken = !!data.taken[key];
    todayStatus.textContent = isTaken ? "✓ נלקחה היום" : "עוד לא נלקחה היום";
    todayStatus.className = "today-status " + (isTaken ? "taken" : "pending");
    todayTakeBtn.classList.toggle("hidden", isTaken);
    todayUndoBtn.classList.toggle("hidden", !isTaken);
  }

  todayTakeBtn.addEventListener("click", () => {
    markTaken(todayStr(0), true);
    renderToday();
    toast("נרשם שלקחת היום ✓");
  });

  todayUndoBtn.addEventListener("click", () => {
    markTaken(todayStr(0), false);
    renderToday();
  });

  // ---------- calendar ----------

  let calMonth = new Date();
  calMonth.setDate(1);

  document.getElementById("cal-prev").addEventListener("click", () => {
    calMonth.setMonth(calMonth.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById("cal-next").addEventListener("click", () => {
    calMonth.setMonth(calMonth.getMonth() + 1);
    renderCalendar();
  });

  function renderCalendar() {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    document.getElementById("cal-month-label").textContent =
      calMonth.toLocaleDateString("he-IL", { month: "long", year: "numeric" });

    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayKey = todayStr(0);

    let html = "";
    for (let i = 0; i < startOffset; i++) {
      html += `<div class="cal-cell empty"></div>`;
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const key = dateKeyOf(year, month, day);
      const info = getPillInfo(key);

      if (!info) {
        html += `<div class="cal-cell empty-day"><div class="cal-day-num">${day}</div></div>`;
        continue;
      }

      const isToday = key === todayKey;
      const isFuture = key > todayKey;
      const isTaken = !!data.taken[key];

      const classes = ["cal-cell"];
      if (info.type === "placebo") classes.push("placebo");
      if (isToday) classes.push("today");
      if (isFuture) {
        classes.push("future");
      } else {
        classes.push(isTaken ? "taken" : "missed");
        classes.push("clickable");
      }

      html += `
        <div class="${classes.join(" ")}" data-date="${key}">
          <div class="cal-day-num">${day}</div>
          <div class="cal-pill-num">${info.type === "active" ? info.num : "ל" + info.num}</div>
        </div>
      `;
    }

    document.getElementById("cal-grid").innerHTML = html;

    document.querySelectorAll(".cal-cell.clickable").forEach(cell => {
      cell.addEventListener("click", () => {
        const key = cell.dataset.date;
        markTaken(key, !data.taken[key]);
        renderCalendar();
        if (key === todayStr(0)) renderToday();
      });
    });
  }

  // ---------- settings ----------

  const settingsForm = document.getElementById("settings-form");
  const sStart = document.getElementById("s-start");
  const sActive = document.getElementById("s-active");
  const sPlacebo = document.getElementById("s-placebo");
  const sPreview = document.getElementById("s-preview");
  const updateSStartDisplay = bindDateDisplay(sStart, document.getElementById("s-start-display"));

  function updateSettingsPreview() {
    const active = Number(sActive.value) || 0;
    const placebo = Number(sPlacebo.value) || 0;
    const packSize = active + placebo;
    if (!sStart.value || packSize <= 0) {
      sPreview.innerHTML = "מלאי את הפרטים כדי לראות תצוגה מקדימה";
      return;
    }
    sPreview.innerHTML = `
      <div>חבילה בת <b>${packSize}</b> ימים (${active} רגילות + ${placebo} לבנות)</div>
    `;
  }
  [sStart, sActive, sPlacebo].forEach(el => el.addEventListener("input", updateSettingsPreview));

  function renderSettings() {
    if (data.config) {
      sStart.value = data.config.startDate;
      sActive.value = data.config.activeCount;
      sPlacebo.value = data.config.placeboCount;
    } else {
      sStart.value = todayStr(0);
      sActive.value = 21;
      sPlacebo.value = 7;
    }
    updateSStartDisplay();
    updateSettingsPreview();
  }

  settingsForm.addEventListener("submit", e => {
    e.preventDefault();
    const active = Number(sActive.value);
    const placebo = Number(sPlacebo.value);
    if (!sStart.value || !active || active < 1 || placebo < 0) {
      toast("נא למלא את כל השדות כראוי");
      return;
    }
    data.config = {
      startDate: sStart.value,
      activeCount: active,
      placeboCount: placebo
    };
    save();
    toast("ההגדרות נשמרו ✓");
    closeSettingsModal();
    renderToday();
    renderCalendar();
  });

  document.getElementById("reset-history-btn").addEventListener("click", () => {
    if (!confirm("לאפס את כל היסטוריית הסימונים (לקחתי/לא לקחתי)?")) return;
    data.taken = {};
    save();
    toast("ההיסטוריה אופסה");
    renderToday();
    renderCalendar();
  });

  // ---------- mandatory morning reminder ----------

  function showReminder(info) {
    if (document.querySelector(".reminder-overlay")) return;
    const overlay = document.createElement("div");
    overlay.className = "reminder-overlay";
    overlay.innerHTML = `
      <div class="reminder-icon">
        <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="10.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"></rect>
          <line x1="12" y1="8" x2="12" y2="16" transform="rotate(-35 12 12)"></line>
        </svg>
      </div>
      <div class="reminder-text">הגיע הזמן לקחת<br>את הגלולה של היום</div>
      <div class="reminder-sub">${pillLabel(info)}</div>
      <button type="button" class="reminder-btn" id="reminder-take-btn">לקחתי!</button>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#reminder-take-btn").addEventListener("click", () => {
      markTaken(todayStr(0), true);
      overlay.remove();
      renderToday();
      renderCalendar();
      toast("נרשם שלקחת היום ✓");
    });
  }

  function checkReminder() {
    const forceTest = new URLSearchParams(location.search).has("testreminder");
    const key = todayStr(0);
    const info = getPillInfo(key);
    if (!info) return;
    if (data.taken[key] && !forceTest) return;
    const now = new Date();
    if (now.getHours() < REMINDER_HOUR && !forceTest) return;
    showReminder(info);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkReminder();
  });
  window.addEventListener("pageshow", checkReminder);

  // ---------- init ----------

  renderToday();
  if (!data.config) openSettingsModal();
  checkReminder();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
