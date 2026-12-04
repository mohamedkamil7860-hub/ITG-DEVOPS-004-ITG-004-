(function () {
  const store = AssetStore.createStore(window.localStorage);
  store.load();

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const badge = (s) => '<span class="badge ' + s.toLowerCase().replace(/\s+/g, "-") + '">' + esc(s) + "</span>";
    const ICONS = {
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    grid: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    plusbox: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/>',
    swap: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    cards: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
    updown: '<path d="M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    userplus: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3.1-7 7-7s7 3 7 7"/><path d="M19 8v6M16 11h6"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
    layers: '<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/>',
    laptop: '<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 20h20"/>',
    desktop: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 6h4M12 18h.01"/>',
    monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  function icon(name, size) {
    size = size || 18;
    return '<svg class="ico" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }
  const TYPE_ICON = { Laptop: "laptop", Desktop: "desktop", Monitor: "monitor", Other: "keyboard" };
  const ICON = { Laptop: icon("laptop", 16), Desktop: icon("desktop", 16), Monitor: icon("monitor", 16), Other: icon("keyboard", 16) };
  const ACTION_ICON = { Registered: icon("plusbox", 13), Allocated: icon("user", 13), Returned: icon("undo", 13), "Status changed": icon("wrench", 13), "Auto-returned": icon("swap", 13) };

  const PAGES = [
    ["home", "index.html", "Home", "home"], ["dashboard", "dashboard.html", "Dashboard", "grid"],
    ["register", "register.html", "Register", "plusbox"], ["allocations", "allocations.html", "Allocations", "swap"],
    ["reports", "reports.html", "Reports", "chart"], ["activity", "activity.html", "Activity", "clock"],
  ];

  /* ---------- shared layout ---------- */
  function buildChrome() {
    const page = document.body.dataset.page;
    const links = PAGES.map((p) => '<a href="' + p[1] + '"' + (p[0] === page ? ' class="active"' : "") + ">" + icon(p[3], 16) + "<span>" + p[2] + "</span></a>").join("");
    document.body.insertAdjacentHTML("afterbegin",
      '<div class="blob blob-1"></div><div class="blob blob-2"></div><div class="blob blob-3"></div>' +
      '<header class="topbar glass"><a class="brand" href="index.html"><span class="brand-logo">' + icon("bolt", 22) + '</span>' +
      "<div><h1>ITTechGenie</h1><p>IT Asset Tracking &amp; Allocation Portal</p></div></a>" +
      '<div class="top-actions"><button class="theme-toggle" id="themeToggle" type="button"></button>' +
      '<button class="burger btn ghost" id="burger" aria-label="Menu">' + icon("list", 18) + '</button></div>' +
      '<nav class="nav" id="mainNav">' + links + "</nav></header>");

    document.body.insertAdjacentHTML("beforeend",
      '<footer class="footer">© ' + new Date().getFullYear() + " ITTechGenie · IT Asset Tracking &amp; Allocation Portal" + (page === "home" ? "" : " · Built by Member 1 &amp; Member 2") + "</footer>" +
      '<div class="modal" id="detailModal"><div class="modal-card glass wide">' +
      '<h2>Asset Details <span class="chip" id="detailTitle"></span></h2><div id="detailBody"></div>' +
      '<div class="form-actions"><button class="btn ghost" data-close>Close</button></div></div></div>' +
      '<div id="toastContainer" class="toast-container"></div>');

    const burger = $("#burger"), nav = $("#mainNav");
    const setMenu = (open) => { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); };
    burger.setAttribute("aria-expanded", "false");
    burger.addEventListener("click", (e) => { e.stopPropagation(); setMenu(!nav.classList.contains("open")); });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("click", (e) => { if (!e.target.closest(".topbar")) setMenu(false); });
    window.addEventListener("resize", () => { if (window.innerWidth > 1040) setMenu(false); });

    const tt = $("#themeToggle");
    const paintToggle = () => {
      const dark = window.Theme && window.Theme.get() === "dark";
      const label = dark ? "Switch to light mode" : "Switch to dark mode";
      tt.innerHTML = icon(dark ? "sun" : "moon", 18);
      tt.setAttribute("aria-label", label); tt.title = label;
    };
    tt.addEventListener("click", () => { if (window.Theme) { window.Theme.toggle(); paintToggle(); } });
    paintToggle();
  }

  /* ---------- helpers ---------- */
  function toast(msg, type) {
    const el = document.createElement("div");
    el.className = "toast " + (type || "");
    el.textContent = msg;
    $("#toastContainer").appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 350); }, 3200);
  }
  const openModal = (sel) => $(sel).classList.add("open");
  const closeModals = () => $$(".modal").forEach((m) => m.classList.remove("open"));

  function countTo(el, to) {
    if (!el) return;
    const from = parseInt(el.textContent, 10) || 0;
    if (from === to) { el.textContent = to; return; }
    const start = performance.now(), dur = 800;
    (function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  function reveal() {
    const els = $$("[data-reveal]:not(.revealed)");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("revealed")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("revealed");
        io.unobserve(en.target);
        setTimeout(() => (en.target.style.transitionDelay = ""), 1200); // keep hover snappy afterwards
      }
    }), { threshold: 0.12 });
    els.forEach((e, i) => { e.style.transitionDelay = (i % 4) * 80 + "ms"; io.observe(e); });
  }

  function download(name, text, mime) {
    const url = URL.createObjectURL(new Blob([text], { type: mime || "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function showDetails(id) {
    const a = store.get(id);
    if (!a) return;
    $("#detailTitle").textContent = a.id;
    const who = a.employee
      ? esc(a.employee.name) + " (" + esc(a.employee.id) + ")" + (a.employee.department ? " · " + esc(a.employee.department) : "")
      : "—";
    const cells = [["Type", icon(TYPE_ICON[a.type], 16) + " " + esc(a.type)], ["Manufacturer", esc(a.manufacturer)], ["Model", esc(a.model)],
      ["Purchased", esc(a.purchaseDate)], ["Status", badge(a.status)], ["Assigned to", who]];
    $("#detailBody").innerHTML =
      '<div class="detail-grid">' + cells.map((c) => "<div><small>" + c[0] + "</small>" + c[1] + "</div>").join("") + "</div>" +
      '<h3 class="sub-title">History</h3><ul class="history">' +
      a.history.slice().reverse().map((h) => "<li><strong>" + esc(h.action) + "</strong> — " + esc(h.detail) +
        "<time>" + new Date(h.at).toLocaleString() + "</time></li>").join("") + "</ul>";
    openModal("#detailModal");
  }

  function seed() {
    if (store.getAll().length) return false;
    const rows = [
      ["Laptop", "Dell", "Latitude 5440", "2024-03-15"], ["Laptop", "HP", "EliteBook 840", "2023-11-02"],
      ["Laptop", "Lenovo", "ThinkPad T14", "2022-06-18"], ["Desktop", "Lenovo", "ThinkCentre M70", "2023-08-21"],
      ["Desktop", "Dell", "OptiPlex 7010", "2021-09-09"], ["Monitor", "LG", "UltraFine 27", "2024-01-10"],
      ["Monitor", "Samsung", "S24 Curved", "2022-02-14"], ["Other", "Logitech", "MX Keys Keyboard", "2024-05-05"],
      ["Other", "Jabra", "Evolve2 Headset", "2023-04-12"],
    ];
    const ids = rows.map((r) => store.registerAsset({ type: r[0], manufacturer: r[1], model: r[2], purchaseDate: r[3] }).id);
    store.allocate(ids[0], "EMP1001", "Priya Sharma", "Engineering");
    store.allocate(ids[5], "EMP1001", "Priya Sharma", "Engineering");
    store.allocate(ids[1], "EMP1002", "Arun Kumar", "Training");
    store.allocate(ids[3], "EMP1003", "Meena R", "HR");
    store.setStatus(ids[2], "Under Maintenance");
    store.setStatus(ids[4], "Retired");
    return true;
  }

  /* ---------- global listeners ---------- */
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target.classList.contains("modal")) closeModals();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModals(); });

  buildChrome();
  $$("[data-icon]").forEach((el) => { el.innerHTML = icon(el.dataset.icon, +el.dataset.size || 18); });
  window.App = { store, $, $$, esc, badge, ICON, ACTION_ICON, icon, TYPE_ICON, toast, openModal, closeModals, countTo, reveal, download, showDetails, seed };
  reveal();
})();
