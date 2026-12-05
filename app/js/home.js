(function () {
  const { store, $, esc, ACTION_ICON, countTo } = App;

  function render() {
    const s = store.summary();
    countTo($("#homeTotal"), s.total);
    countTo($("#homeAvailable"), s["Available"]);
    countTo($("#homeAllocated"), s["Allocated"]);
    countTo($("#homeMaintenance"), s["Under Maintenance"]);

    const rows = store.activity().slice(0, 5);
    $("#homeActivity").innerHTML = rows.length
      ? rows.map((r, i) => '<li class="tl-item" style="animation-delay:' + i * 70 + 'ms"><span class="tl-dot">' + (ACTION_ICON[r.action] || "•") + "</span>" +
        "<strong>" + esc(r.assetId) + "</strong> · " + esc(r.action) + " — " + esc(r.detail) +
        '<time class="muted">' + new Date(r.at).toLocaleString() + "</time></li>").join("")
      : '<li class="muted">No activity yet. Register an asset to get started.</li>';
  }

  render();
})();
