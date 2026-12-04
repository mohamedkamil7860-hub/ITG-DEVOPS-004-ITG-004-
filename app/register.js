(function () {
  const { store, $, $$, esc, badge, ICON, toast, showDetails } = App;
  const form = $("#assetForm");
  $("#purchaseDate").max = new Date().toISOString().split("T")[0];

  function syncCards() {
    $$(".cat-pick").forEach((c) => c.classList.toggle("selected", c.dataset.type === $("#assetType").value));
  }

  function updatePreview() {
    const type = $("#assetType").value;
    $("#assetId").value = store.generateId(type);
    $("#pvId").textContent = $("#assetId").value;
    $("#pvIcon").innerHTML = App.icon(App.TYPE_ICON[type], 30);
    $("#pvTitle").textContent = ($("#manufacturer").value + " " + $("#model").value).trim() || "Manufacturer Model";
    $("#pvDate").textContent = $("#purchaseDate").value || "Purchase date";
    syncCards();
  }

  function renderRecent() {
    const list = store.getAll().slice(-5).reverse();
    $("#recentList").innerHTML = list.length
      ? list.map((a) => '<li><button class="link-row" data-id="' + esc(a.id) + '"><span>' + ICON[a.type] + " <strong>" + esc(a.id) + "</strong> " +
        esc(a.manufacturer + " " + a.model) + "</span>" + badge(a.status) + "</button></li>").join("")
      : '<li class="muted">Nothing registered yet.</li>';
  }

  $$(".cat-pick").forEach((c) => c.addEventListener("click", () => { $("#assetType").value = c.dataset.type; updatePreview(); }));
  ["assetType", "manufacturer", "model", "purchaseDate"].forEach((id) => $("#" + id).addEventListener("input", updatePreview));
  $("#recentList").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) showDetails(b.dataset.id); });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ["manufacturer", "model", "purchaseDate"].forEach((id) => $("#" + id).classList.toggle("invalid", !$("#" + id).value.trim()));
    try {
      const a = store.registerAsset({
        type: $("#assetType").value, manufacturer: $("#manufacturer").value,
        model: $("#model").value, purchaseDate: $("#purchaseDate").value,
      });
      toast("Registered " + a.id, "success");
      form.reset();
      const card = $("#previewCard");
      card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
      renderRecent();
    } catch (err) { toast(err.message, "error"); }
  });
  form.addEventListener("reset", () => setTimeout(updatePreview, 0));

  updatePreview();
  renderRecent();
})();
