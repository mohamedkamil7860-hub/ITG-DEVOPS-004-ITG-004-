(function () {
  const { store, $, esc, ACTION_ICON, toast, showDetails } = App;

  function render() {
    const q = $("#actSearch").value.trim().toLowerCase(), f = $("#actFilter").value;
    const rows = store.activity().filter((r) => (f === "All" || r.action === f) &&
      (!q || (r.assetId + " " + r.action + " " + r.detail).toLowerCase().includes(q)));
    $("#actCount").textContent = rows.length + " events";
    $("#timeline").innerHTML = rows.length
      ? rows.slice(0, 200).map((r, i) => '<li class="tl-item" style="animation-delay:' + Math.min(i * 35, 350) + 'ms"><span class="tl-dot">' + (ACTION_ICON[r.action] || "•") +
        '</span><button class="link-row inline" data-id="' + esc(r.assetId) + '"><strong>' + esc(r.assetId) + "</strong></button> · <em>" + esc(r.action) + "</em> — " + esc(r.detail) +
        '<time class="muted">' + new Date(r.at).toLocaleString() + "</time></li>").join("")
      : '<li class="muted">No activity found.</li>';
  }

  $("#actSearch").addEventListener("input", render);
  $("#actFilter").addEventListener("change", render);
  $("#timeline").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) showDetails(b.dataset.id); });
  $("#resetBtn").addEventListener("click", () => {
    if (!confirm("Delete ALL assets and history from this browser?")) return;
    store.clear(); toast("All data cleared", "success"); render();
  });
  render();
})();
