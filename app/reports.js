(function () {
  const { store, $, esc, countTo, toast, download } = App;
  const COLORS = { Available: "var(--chart-available)", Allocated: "var(--chart-allocated)", "Under Maintenance": "var(--chart-maint)", Retired: "var(--chart-retired)" };

  function render() {
    const s = store.summary(), all = store.getAll();
    countTo($("#rpTotal"), s.total); countTo($("#rpAvailable"), s["Available"]); countTo($("#rpAllocated"), s["Allocated"]);
    countTo($("#rpMaintenance"), s["Under Maintenance"]); countTo($("#rpRetired"), s["Retired"]);

    /* donut */
    let acc = 0;
    const stops = AssetStore.STATUSES.filter((k) => s[k] > 0).map((k) => {
      const from = (acc / s.total) * 100; acc += s[k]; const to = (acc / s.total) * 100;
      return COLORS[k] + " " + from + "% " + to + "%";
    });
    $("#donut").style.background = s.total ? "conic-gradient(" + stops.join(",") + ")" : "conic-gradient(#e2e8f0 0 100%)";
    const usable = s["Allocated"] + s["Available"];
    $("#donutValue").textContent = (usable ? Math.round((s["Allocated"] / usable) * 100) : 0) + "%";
    $("#legend").innerHTML = AssetStore.STATUSES.map((k) => '<li><i style="background:' + COLORS[k] + '"></i>' + k + " <strong>" + s[k] + "</strong></li>").join("");

    /* category bars */
    $("#categoryBars").innerHTML = AssetStore.TYPES.map((t) => {
      const c = s.byType[t], other = c.total - c.available - c.allocated, d = c.total || 1;
      return '<div class="cat"><div class="cat-head"><span>' + App.ICON[t] + " " + t + "</span><span>" + c.total + '</span></div><div class="stack">' +
        '<span style="width:' + (c.allocated / d) * 100 + '%;background:var(--chart-allocated)"></span>' +
        '<span style="width:' + (c.available / d) * 100 + '%;background:var(--chart-available)"></span>' +
        '<span style="width:' + (other / d) * 100 + '%;background:var(--chart-other)"></span></div>' +
        "<small>" + c.allocated + " allocated · " + c.available + " available · " + other + " other</small></div>";
    }).join("");

    /* purchase years */
    const years = {};
    all.forEach((a) => { const y = a.purchaseDate.slice(0, 4); years[y] = (years[y] || 0) + 1; });
    const keys = Object.keys(years).sort(), max = Math.max.apply(null, keys.map((k) => years[k]).concat([1]));
    $("#yearCols").innerHTML = keys.length
      ? keys.map((k) => '<div class="col"><strong>' + years[k] + '</strong><div class="b" data-h="' + (years[k] / max) * 100 + '"></div><small>' + k + "</small></div>").join("")
      : '<p class="muted">No data yet.</p>';
    requestAnimationFrame(() => document.querySelectorAll(".col .b").forEach((b) => (b.style.height = b.dataset.h + "%")));

    /* top holders */
    const holders = {};
    all.filter((a) => a.employee).forEach((a) => {
      const h = holders[a.employee.id] || (holders[a.employee.id] = { name: a.employee.name, dept: a.employee.department || "", n: 0 });
      h.n++;
    });
    const top = Object.keys(holders).map((k) => ({ id: k, ...holders[k] })).sort((a, b) => b.n - a.n).slice(0, 5);
    $("#topHolders").innerHTML = top.length
      ? top.map((h) => '<li class="holder"><span><strong>' + esc(h.name) + "</strong> <small>(" + esc(h.id) + ")" + (h.dept ? " · " + esc(h.dept) : "") + "</small></span><span class='chip'>" + h.n + "</span></li>").join("")
      : '<li class="muted">No allocated assets.</li>';
  }

  $("#exportBtn").addEventListener("click", () => {
    if (!store.getAll().length) return toast("Nothing to export", "error");
    download("asset-report.csv", store.toCSV(), "text/csv");
    toast("Report exported", "success");
  });
  $("#printBtn").addEventListener("click", () => window.print());
  render();
})();
