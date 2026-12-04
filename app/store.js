(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AssetStore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const STORAGE_KEY = "ittechgenie.assets.v1";
  const TYPE_PREFIX = { Laptop: "LAP", Desktop: "DSK", Monitor: "MON", Other: "OTH" };
  const TYPES = Object.keys(TYPE_PREFIX);
  const STATUSES = ["Available", "Allocated", "Under Maintenance", "Retired"];

  function createStore(storage) {
    let assets = [];

    function load() {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        assets = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        assets = [];
      }
      return assets;
    }
    function save() { storage.setItem(STORAGE_KEY, JSON.stringify(assets)); }
    function log(asset, action, detail) { asset.history.push({ action, detail, at: new Date().toISOString() }); }
    function find(id) {
      const asset = assets.find((a) => a.id === id);
      if (!asset) throw new Error("Asset " + id + " not found");
      return asset;
    }
    function clear() { assets = []; save(); }

    /* ---------- Member 1: registration, ID generation, search ---------- */
    function generateId(type) {
      const prefix = TYPE_PREFIX[type];
      if (!prefix) throw new Error("Invalid asset type: " + type);
      const max = assets
        .filter((a) => a.id.startsWith(prefix + "-"))
        .map((a) => parseInt(a.id.split("-")[1], 10) || 0)
        .reduce((m, n) => Math.max(m, n), 0);
      return prefix + "-" + String(max + 1).padStart(4, "0");
    }

    function registerAsset(data) {
      const type = data.type;
      const manufacturer = (data.manufacturer || "").trim();
      const model = (data.model || "").trim();
      const purchaseDate = (data.purchaseDate || "").trim();

      if (!TYPES.includes(type)) throw new Error("Select a valid asset type");
      if (!manufacturer) throw new Error("Manufacturer is required");
      if (!model) throw new Error("Model is required");
      if (!purchaseDate || isNaN(Date.parse(purchaseDate))) throw new Error("A valid purchase date is required");
      if (new Date(purchaseDate) > new Date()) throw new Error("Purchase date cannot be in the future");

      const asset = {
        id: generateId(type), type, manufacturer, model, purchaseDate,
        status: "Available", employee: null, history: [], createdAt: new Date().toISOString(),
      };
      log(asset, "Registered", type + " " + manufacturer + " " + model);
      assets.push(asset);
      save();
      return asset;
    }

    function search(query, status) {
      const q = (query || "").trim().toLowerCase();
      return assets.filter((a) => {
        if (status && status !== "All" && a.status !== status) return false;
        if (!q) return true;
        const hay = [a.id, a.type, a.manufacturer, a.model, a.status, a.purchaseDate,
          a.employee ? a.employee.id : "", a.employee ? a.employee.name : ""].join(" ").toLowerCase();
        return hay.includes(q);
      });
    }

    /* ---------- Member 2: allocation, return, status, employee mapping ---------- */
    function allocate(id, employeeId, employeeName, department) {
      const asset = find(id);
      const empId = (employeeId || "").trim().toUpperCase();
      const empName = (employeeName || "").trim();
      const dept = (department || "").trim();
      if (!empId) throw new Error("Employee ID is required");
      if (!empName) throw new Error("Employee name is required");

      if (asset.status === "Allocated") {
        throw new Error(asset.id + " is already allocated to " + asset.employee.name + " (" + asset.employee.id + ")");
      }
      if (asset.status !== "Available") {
        throw new Error(asset.id + " is " + asset.status + " and cannot be allocated");
      }
      asset.status = "Allocated";
      asset.employee = { id: empId, name: empName };
      if (dept) asset.employee.department = dept;
      log(asset, "Allocated", "To " + empName + " (" + empId + ")" + (dept ? " · " + dept : ""));
      save();
      return asset;
    }

    function returnAsset(id) {
      const asset = find(id);
      if (asset.status !== "Allocated") throw new Error(asset.id + " is not currently allocated");
      const who = asset.employee;
      asset.status = "Available";
      asset.employee = null;
      log(asset, "Returned", "By " + who.name + " (" + who.id + ")");
      save();
      return asset;
    }

    function setStatus(id, newStatus) {
      const asset = find(id);
      if (!STATUSES.includes(newStatus)) throw new Error("Invalid status: " + newStatus);
      if (newStatus === "Allocated") throw new Error("Use the Allocate action to allocate an asset to an employee");
      if (asset.status === "Retired") throw new Error(asset.id + " is retired and cannot change status");
      if (asset.status === newStatus) return asset;

      if (asset.status === "Allocated") {
        log(asset, "Auto-returned", "From " + asset.employee.name + " (" + asset.employee.id + ") due to status change");
        asset.employee = null;
      }
      log(asset, "Status changed", asset.status + " → " + newStatus);
      asset.status = newStatus;
      save();
      return asset;
    }

    function assetsByEmployee(query) {
      const t = (query || "").trim().toLowerCase();
      return assets.filter((a) => a.status === "Allocated" && (!t ||
        a.employee.id.toLowerCase().includes(t) ||
        a.employee.name.toLowerCase().includes(t) ||
        (a.employee.department || "").toLowerCase().includes(t)));
    }

    /* ---------- summaries, activity, export ---------- */
    function summary() {
      const counts = { total: assets.length };
      STATUSES.forEach((s) => (counts[s] = assets.filter((a) => a.status === s).length));
      counts.byType = {};
      TYPES.forEach((t) => {
        const list = assets.filter((a) => a.type === t);
        counts.byType[t] = {
          total: list.length,
          available: list.filter((a) => a.status === "Available").length,
          allocated: list.filter((a) => a.status === "Allocated").length,
        };
      });
      return counts;
    }

    function activity() {
      const rows = [];
      assets.forEach((a) => a.history.forEach((h) =>
        rows.push({ assetId: a.id, type: a.type, action: h.action, detail: h.detail, at: h.at })));
      rows.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
      return rows.reverse();
    }

    function toCSV(list) {
      const data = list || assets;
      const cols = ["Asset ID", "Type", "Manufacturer", "Model", "Purchase Date", "Status", "Employee ID", "Employee Name", "Department"];
      const q = (v) => {
        let s = String(v == null ? "" : v);
        if (/^[=+\-@]/.test(s)) s = "'" + s; // CSV formula-injection guard
        return '"' + s.replace(/"/g, '""') + '"';
      };
      const lines = [cols.map(q).join(",")].concat(data.map((a) => [
        a.id, a.type, a.manufacturer, a.model, a.purchaseDate, a.status,
        a.employee ? a.employee.id : "", a.employee ? a.employee.name : "",
        a.employee ? a.employee.department || "" : "",
      ].map(q).join(",")));
      return lines.join("\n");
    }

    return {
      load, save, clear, generateId, registerAsset, search,
      allocate, returnAsset, setStatus, assetsByEmployee,
      summary, activity, toCSV,
      getAll: () => assets.slice(),
      get: (id) => assets.find((a) => a.id === id),
    };
  }

  return { createStore, STORAGE_KEY, TYPES, STATUSES, TYPE_PREFIX };
});
