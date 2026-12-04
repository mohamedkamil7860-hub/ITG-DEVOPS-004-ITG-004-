(function () {
  const { store, $, esc, ICON, toast, showDetails } = App;

  function refreshLists() {
    const all = store.getAll();
    $("#assetList").innerHTML = all.map((a) => '<option value="' + esc(a.id) + '">' + esc(a.manufacturer + " " + a.model + " — " + a.status) + "</option>").join("");
    const keep = $("#statusAsset").value;
    $("#statusAsset").innerHTML = all.filter((a) => a.status !== "Retired")
      .map((a) => '<option value="' + esc(a.id) + '">' + esc(a.id + " · " + a.manufacturer + " " + a.model) + "</option>").join("") || "<option value=''>No assets</option>";
    if (keep) $("#statusAsset").value = keep;
    showCurrentStatus();
  }

  function showCurrentStatus() {
    const a = store.get($("#statusAsset").value);
    $("#currentStatus").value = a ? a.status : "";
  }

  function renderAllocated() {
    const list = store.assetsByEmployee($("#employeeLookup").value);
    $("#allocCount").textContent = store.summary()["Allocated"];
    $("#allocatedBody").innerHTML = list.length
      ? list.map((a, i) => '<tr style="animation-delay:' + Math.min(i * 40, 320) + 'ms"><td><strong>' + esc(a.id) + "</strong></td><td>" + ICON[a.type] + " " + esc(a.type) +
        "</td><td>" + esc(a.manufacturer + " " + a.model) + "</td><td>" + esc(a.employee.name) + " <small>(" + esc(a.employee.id) + ")</small></td><td>" +
        esc(a.employee.department || "—") + '</td><td class="right"><div class="row-actions"><button class="icon-btn" data-return="' + esc(a.id) + '" data-tip="Return asset" aria-label="Return asset">' + App.icon("undo", 16) + '</button><button class="icon-btn" data-id="' + esc(a.id) + '" data-tip="View details" aria-label="View details">' + App.icon("eye", 16) + '</button></div></td></tr>').join("")
      : '<tr><td colspan="6" class="empty">No allocated assets found.</td></tr>';
  }

  function render() { refreshLists(); renderAllocated(); }

  $("#allocAssetId").addEventListener("input", (e) => {
    const a = store.get(e.target.value.trim().toUpperCase());
    const hint = $("#allocHint");
    if (!e.target.value.trim()) { hint.textContent = ""; hint.className = "hint"; return; }
    if (!a) { hint.textContent = "No such asset"; hint.className = "hint bad"; return; }
    const ok = a.status === "Available";
    hint.textContent = a.manufacturer + " " + a.model + " — " + a.status + (a.employee ? " (" + a.employee.name + ")" : "");
    hint.className = "hint " + (ok ? "ok" : "bad");
  });

  $("#allocForm").addEventListener("submit", (e) => {
    e.preventDefault();
    ["allocAssetId", "employeeId", "employeeName"].forEach((id) => $("#" + id).classList.toggle("invalid", !$("#" + id).value.trim()));
    const id = $("#allocAssetId").value.trim().toUpperCase();
    try {
      store.allocate(id, $("#employeeId").value, $("#employeeName").value, $("#department").value);
      toast(id + " allocated to " + $("#employeeName").value.trim(), "success");
      e.target.reset(); $("#allocHint").textContent = "";
    } catch (err) { toast(err.message, "error"); }
    render();
  });

  $("#statusAsset").addEventListener("change", showCurrentStatus);
  $("#statusForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = $("#statusAsset").value;
    if (!id) return toast("Select an asset", "error");
    try { store.setStatus(id, $("#newStatus").value); toast(id + " → " + $("#newStatus").value, "success"); }
    catch (err) { toast(err.message, "error"); }
    render();
  });

  $("#employeeLookup").addEventListener("input", renderAllocated);
  $("#allocatedBody").addEventListener("click", (e) => {
    const r = e.target.closest("[data-return]");
    if (r) {
      try { store.returnAsset(r.dataset.return); toast(r.dataset.return + " returned and available", "success"); }
      catch (err) { toast(err.message, "error"); }
      render();
    }
    const d = e.target.closest("[data-id]"); if (d) showDetails(d.dataset.id);
  });

  render();
})();
