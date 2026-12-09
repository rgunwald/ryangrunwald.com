// Floating bar to flip between the home page mockups. Not part of the final site.
(function () {
  var looks = [
    ["dark", "A"], ["light", "B"], ["bold", "C"],
    ["journal", "D · Journal"], ["swiss", "E · Swiss grid"], ["atlas", "F · Atlas"],
    ["journal-tiles", "G · Tiles"], ["journal-tiles-full", "G · Before"], ["broadsheet", "H · Broadsheet"], ["folio", "I · Folio"],
    ["journal-pinned", "J · Pinned"], ["institute", "K · Institute"], ["hybrid", "L · Hybrid"], ["atlas-plate", "M · Atlas plate"]
  ];
  var here = location.pathname.split("/").filter(Boolean).pop();
  var bar = document.createElement("nav");
  bar.setAttribute("aria-label", "Mockup switcher");
  bar.style.cssText =
    "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;" +
    "display:flex;gap:4px;padding:5px;border-radius:999px;background:rgba(20,20,20,.88);" +
    "backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 24px rgba(0,0,0,.35);" +
    "font:500 13px/1 system-ui,-apple-system,sans-serif;white-space:nowrap;max-width:calc(100vw - 24px);overflow-x:auto";
  var all = document.createElement("a");
  all.href = "/mockups/"; all.textContent = "All";
  all.style.cssText = "padding:9px 12px;border-radius:999px;text-decoration:none;color:#999;";
  bar.appendChild(all);
  looks.forEach(function (l) {
    var a = document.createElement("a");
    a.href = "/mockups/" + l[0] + "/";
    a.textContent = l[1];
    var on = here === l[0];
    a.style.cssText =
      "padding:9px 13px;border-radius:999px;text-decoration:none;" +
      (on ? "background:#fff;color:#111;" : "color:#ddd;");
    bar.appendChild(a);
  });
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(bar); });
})();
