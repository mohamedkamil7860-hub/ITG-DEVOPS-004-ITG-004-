(function () {
  const { store, $, $$, esc, toast, countTo, download, seed, icon, TYPE_ICON } = App;
  const PAGE_SIZE = 9;
  const SORTS = { newest: "Newest added", oldest: "Oldest added", id: "Asset ID", manufacturer: "Manufacturer", purchase: "Purchase date", status: "Status", employee: "Assigned to" };
  const state = { q: "", status: "All", type: "All", sort: "newest", page: 1, selected: null };

  /* ---------- small helpers ---------- */
  const slug = (s) => s.toLowerCase().replace(/\s+/g, "-");
  const status = (s) => '<span class="status s-' + slug(s) + '"><i></i>' + esc(s) + "</span>";
  const who = (a) => a.employee ? esc(a.employee.name) + " <small>(" + esc(a.employee.id) + ")</small>" : '<span class="dash">—</span>';
  const typeTile = (t, size) => '<span class="type-ico">' + icon(TYPE_ICON[t], size || 16) + "</span>";
  const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

  const COMPARE = {
    id: (a, b) => a.id.localeCompare(b.id),
    manufacturer: (a, b) => a.manufacturer.localeCompare(b.manufacturer),
    purchase: (a, b) => b.purchaseDate.localeCompare(a.purchaseDate),
    status: (a, b) => a.status.localeCompare(b.status),
    employee: (a, b) => (a.employee ? a.employee.name : "~").localeCompare(b.employee ? b.employee.name : "~"),
  };
  function filtered() {
    let list = store.search(state.q, state.status);
    if (state.type !== "All") list = list.filter((a) => a.type === state.type);
    if (state.sort === "newest") list.reverse();
    else if (COMPARE[state.sort]) list.sort(COMPARE[state.sort]);
    return list;
  }

  /* ---------- cards / empty state ---------- */
  function cardHtml(a, i) {
    const id = esc(a.id);
    const quick = a.status === "Available"
      ? '<button class="link-btn" data-act="allocate" data-id="' + id + '">' + icon("userplus", 15) + "Allocate</button>"
      : a.status === "Allocated"
        ? '<button class="link-btn" data-act="return" data-id="' + id + '">' + icon("undo", 15) + "Return</button>" : "";
    return '<article class="asset-card glass hover-card' + (state.selected === a.id ? " selected" : "") + '" tabindex="0" data-row data-id="' + id +
      '" style="animation-delay:' + Math.min(i * 40, 320) + 'ms">' +
      '<div class="ac-top"><span class="type-cell">' + typeTile(a.type) + '<span class="asset-id">' + id + "</span></span>" + status(a.status) + "</div>" +
      "<h3>" + esc(a.manufacturer + " " + a.model) + '</h3><p class="muted">' + esc(a.type) + " · Purchased " + esc(a.purchaseDate) + "</p>" +
      '<p class="ac-who">' + who(a) + '</p><div class="ac-foot">' + quick +
      '<button class="link-btn" data-act="view" data-id="' + id + '">View details</button></div></article>';
  }

  function emptyHtml() {
    if (!store.getAll().length) {
      return '<div class="empty-state"><span class="empty-art">' + icon("layers", 28) + "</span><strong>No assets registered yet</strong>" +
        "<p>Register your first asset, or load sample data to explore the dashboard.</p>" +
        '<div class="empty-actions"><a class="btn primary" href="register.html">Register asset</a><button class="btn ghost" id="seedInline">Load sample data</button></div></div>';
    }
    return '<div class="empty-state"><span class="empty-art">' + icon("search", 28) + "</span><strong>No assets match your filters</strong>" +
      '<p>Try a different search term, or clear the filters.</p><div class="empty-actions"><button class="btn ghost" data-clear="all">Clear filters</button></div></div>';
  }

  /* ---------- summary strip ---------- */
  function renderKpis() {
    const s = store.summary(), total = s.total || 1;
    countTo($("#dsTotal"), s.total); countTo($("#dsAvailable"), s["Available"]); countTo($("#dsAllocated"), s["Allocated"]);
    countTo($("#dsMaintenance"), s["Under Maintenance"]); countTo($("#dsRetired"), s["Retired"]);
    $$(".kpi[data-status]").forEach((k) => {
      const st = k.dataset.status, n = st === "All" ? s.total : s[st];
      k.querySelector(".kpi-bar span").style.width = (st === "All" ? (s.total ? 100 : 0) : Math.round((n / total) * 100)) + "%";
      k.classList.toggle("active", state.status === st);
      k.setAttribute("aria-pressed", state.status === st);
    });
    const usable = s["Allocated"] + s["Available"], pct = usable ? Math.round((s["Allocated"] / usable) * 100) : 0;
    $("#gaugeValue").textContent = pct + "%";
    $("#gaugeArc").setAttribute("stroke-dasharray", pct + " 100");
    $$("#typeChips .tab").forEach((t) => {
      t.querySelector("em").textContent = t.dataset.type === "All" ? s.total : s.byType[t.dataset.type].total;
      t.classList.toggle("active", t.dataset.type === state.type);
    });
  }

  function renderActiveFilters() {
    const chips = [];
    if (state.status !== "All") chips.push(["status", "Status: " + state.status]);
    if (state.type !== "All") chips.push(["type", "Type: " + state.type]);
    if (state.q.trim()) chips.push(["q", "Search: “" + state.q.trim() + "”"]);
    if (state.sort !== "newest") chips.push(["sort", "Sorted by " + SORTS[state.sort]]);
    const box = $("#activeFilters");
    box.hidden = !chips.length;
    box.innerHTML = chips.map((c) => '<button class="fchip" data-clear="' + c[0] + '">' + esc(c[1]) + icon("x", 12) + "</button>").join("") +
      '<button class="link-btn" data-clear="all">Clear all</button>';
  }

  /* ---------- main render ---------- */
  function render() {
    renderKpis();
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * PAGE_SIZE, slice = list.slice(start, start + PAGE_SIZE);
    $("#resultCount").textContent = list.length ? "Showing " + (start + 1) + "–" + (start + slice.length) + " of " + list.length : "0 assets";
    $("#cardView").innerHTML = slice.length ? slice.map(cardHtml).join("") : emptyHtml();
    $("#pager").innerHTML = pages > 1
      ? '<button class="btn sm ghost" id="prevPage"' + (state.page === 1 ? " disabled" : "") + '>Previous</button><span class="muted">Page ' +
        state.page + " of " + pages + '</span><button class="btn sm ghost" id="nextPage"' + (state.page === pages ? " disabled" : "") + ">Next</button>"
      : "";
    $("#searchClear").hidden = !state.q;
    $("#sortSelect").value = state.sort;
    renderActiveFilters();
  }
  function refresh() { render(); if (state.selected) renderDrawer(); }

  /* ---------- centred detail card ---------- */
  function renderDrawer() {
    const a = store.get(state.selected);
    if (!a) { $("#drawerBody").innerHTML = ""; return; }
    const dept = a.employee && a.employee.department ? " · " + esc(a.employee.department) : "";
    let action;
    if (a.status === "Available") {
      action = '<form id="dwAlloc" class="dw-form" novalidate>' +
        '<label>Employee ID *<input id="dwEmpId" placeholder="e.g. EMP1024" autocomplete="off" /></label>' +
        '<label>Employee name *<input id="dwEmpName" placeholder="e.g. Priya Sharma" autocomplete="off" /></label>' +
        '<label>Department<input id="dwDept" placeholder="e.g. Engineering" autocomplete="off" /></label>' +
        '<button class="btn primary" type="submit">Allocate asset</button></form>' +
        '<p class="dw-note">' + icon("info", 15) + "<span>An asset can have only one holder at a time. Every change is recorded in the history.</span></p>";
    } else if (a.status === "Allocated") {
      action = '<div class="holder-card"><span class="avatar">' + esc(initials(a.employee.name)) + "</span><div><strong>" + esc(a.employee.name) +
        "</strong><small>" + esc(a.employee.id) + dept + '</small></div></div><button class="btn ghost" data-dw="return">' + icon("undo", 16) + "Return asset</button>";
    } else if (a.status === "Under Maintenance") {
      action = '<p class="dw-note">' + icon("info", 15) + "<span>This asset is being serviced and cannot be allocated. Mark it Available once it is ready.</span></p>";
    } else {
      action = '<p class="dw-note">' + icon("info", 15) + "<span>Retired assets are read-only. They cannot be allocated or changed.</span></p>";
    }
    let statusBlock = "";
    if (a.status !== "Retired") {
      const opts = ["Available", "Under Maintenance", "Retired"].filter((s) => s !== a.status).map((s) => "<option>" + s + "</option>").join("");
      statusBlock = '<div class="dw-section"><h4>Change status</h4><div class="dw-inline"><select id="dwStatus">' + opts + '</select><button class="btn ghost" data-dw="status">Update</button></div>' +
        (a.status === "Allocated" ? '<p class="dw-note">' + icon("alert", 15) + "<span>Changing the status will automatically return this asset.</span></p>" : "") + "</div>";
    }
    const title = a.status === "Available" ? "Allocate" : a.status === "Allocated" ? "Current allocation" : "Availability";
    $("#drawerBody").innerHTML =
      '<div class="dw-head"><div class="dw-title"><span class="dw-tile">' + icon(TYPE_ICON[a.type], 22) + '</span><div><div class="asset-id">' + esc(a.id) +
      "</div><h3>" + esc(a.manufacturer + " " + a.model) + "</h3>" + status(a.status) + "</div></div>" +
      '<button class="icon-btn" data-drawer-close aria-label="Close">' + icon("x", 18) + "</button></div>" +
      '<div class="dw-section"><h4>Details</h4><dl class="dl"><dt>Type</dt><dd>' + esc(a.type) + "</dd><dt>Purchase date</dt><dd>" + esc(a.purchaseDate) +
      "</dd><dt>Registered</dt><dd>" + esc(new Date(a.createdAt).toLocaleDateString()) + "</dd><dt>Assigned to</dt><dd>" + who(a) + "</dd></dl></div>" +
      '<div class="dw-section"><h4>' + title + "</h4>" + action + "</div>" + statusBlock +
      '<div class="dw-section"><h4>History</h4><ul class="hist">' +
      a.history.slice().reverse().map((h) => "<li><strong>" + esc(h.action) + "</strong> — " + esc(h.detail) + "<time>" + new Date(h.at).toLocaleString() + "</time></li>").join("") +
      "</ul></div>";
  }

  function openDrawer(id, focusAllocate) {
    state.selected = id;
    render(); renderDrawer();
    $("#drawer").classList.add("open");
    $("#drawer").setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (focusAllocate) setTimeout(() => { const f = $("#dwEmpId"); if (f) f.focus(); }, 380);
  }
  function closeDrawer() {
    state.selected = null;
    $("#drawer").classList.remove("open");
    $("#drawer").setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    render();
  }

  $("#drawer").addEventListener("click", (e) => {
    if (e.target.closest("[data-drawer-close]")) return closeDrawer();
    const b = e.target.closest("[data-dw]"); if (!b) return;
    const id = state.selected;
    try {
      if (b.dataset.dw === "return") { store.returnAsset(id); toast(id + " returned and available", "success"); }
      if (b.dataset.dw === "status") { const v = $("#dwStatus").value; store.setStatus(id, v); toast(id + " → " + v, "success"); }
    } catch (err) { toast(err.message, "error"); }
    refresh();
  });
  $("#drawer").addEventListener("submit", (e) => {
    if (e.target.id !== "dwAlloc") return;
    e.preventDefault();
    ["dwEmpId", "dwEmpName"].forEach((f) => $("#" + f).classList.toggle("invalid", !$("#" + f).value.trim()));
    try {
      store.allocate(state.selected, $("#dwEmpId").value, $("#dwEmpName").value, $("#dwDept").value);
      toast(state.selected + " allocated to " + $("#dwEmpName").value.trim(), "success");
    } catch (err) { toast(err.message, "error"); }
    refresh();
  });

  /* ---------- controls ---------- */
  $("#kpiStrip").addEventListener("click", (e) => {
    const k = e.target.closest(".kpi[data-status]"); if (!k) return;
    state.status = k.dataset.status === state.status ? "All" : k.dataset.status;
    state.page = 1; render();
  });
  $("#typeChips").addEventListener("click", (e) => {
    const t = e.target.closest("[data-type]"); if (!t) return;
    state.type = t.dataset.type; state.page = 1; render();
  });
  $("#searchInput").addEventListener("input", (e) => { state.q = e.target.value; state.page = 1; render(); });
  $("#searchClear").addEventListener("click", () => { state.q = ""; $("#searchInput").value = ""; state.page = 1; render(); $("#searchInput").focus(); });
  $("#sortSelect").addEventListener("change", (e) => { state.sort = e.target.value; state.page = 1; render(); });
  $("#exportBtn").addEventListener("click", () => {
    const list = filtered();
    if (!list.length) return toast("Nothing to export", "error");
    download("assets.csv", store.toCSV(list), "text/csv");
    toast("Exported " + list.length + " asset" + (list.length === 1 ? "" : "s"), "success");
  });

  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-clear]");
    if (c) {
      const k = c.dataset.clear;
      if (k === "status" || k === "all") state.status = "All";
      if (k === "type" || k === "all") state.type = "All";
      if (k === "q" || k === "all") { state.q = ""; $("#searchInput").value = ""; }
      if (k === "sort" || k === "all") state.sort = "newest";
      state.page = 1; render(); return;
    }
    const act = e.target.closest("[data-act]");
    if (act && act.closest("#cardView")) {
      const id = act.dataset.id;
      if (act.dataset.act === "view") openDrawer(id);
      if (act.dataset.act === "allocate") openDrawer(id, true);
      if (act.dataset.act === "return") {
        try { store.returnAsset(id); toast(id + " returned and available", "success"); } catch (err) { toast(err.message, "error"); }
        refresh();
      }
      return;
    }
    const card = e.target.closest("[data-row]");
    if (card && card.closest("#cardView") && !e.target.closest("button, a")) { openDrawer(card.dataset.id); return; }
    if (e.target.id === "prevPage") { state.page--; render(); }
    if (e.target.id === "nextPage") { state.page++; render(); }
    if (e.target.id === "seedInline") { seed(); toast("Sample data loaded", "success"); render(); }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.selected) closeDrawer();
    const el = document.activeElement;
    if (e.key === "Enter" && el && el.matches && el.matches(".asset-card[data-row]")) openDrawer(el.dataset.id);
    if (e.key === "/" && !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) { e.preventDefault(); $("#searchInput").focus(); }
  });

  render();
  setTimeout(() => document.body.classList.add("settled"), 900); // entry animation only on first load
})();
