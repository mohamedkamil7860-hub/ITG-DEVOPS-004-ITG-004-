/* Loaded in <head> on every page so the saved theme is applied before the page paints. */
(function () {
  var KEY = "ittechgenie.theme";
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage unavailable */ }
  root.setAttribute("data-theme", saved === "dark" ? "dark" : "light");

  window.Theme = {
    get: function () { return root.getAttribute("data-theme"); },
    set: function (mode) {
      root.setAttribute("data-theme", mode === "dark" ? "dark" : "light");
      try { localStorage.setItem(KEY, this.get()); } catch (e) { /* ignore */ }
    },
    toggle: function () { this.set(this.get() === "dark" ? "light" : "dark"); }
  };
})();
