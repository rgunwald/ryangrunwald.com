// Experience map: hovering a shaded country lights every country in its group and shows one tooltip.
(function () {
  function boot() {
    var tip = document.createElement("div"); tip.className = "xtip"; document.body.appendChild(tip);
    document.querySelectorAll(".xmap").forEach(function (map) {
      function set(g, on) { map.classList.toggle("hov", on); map.querySelectorAll('[data-g="' + g + '"]').forEach(function (n) { n.classList.toggle("on", on); }); }
      map.querySelectorAll(".xmap-c path[data-g]").forEach(function (p) {
        var g = p.getAttribute("data-g");
        p.addEventListener("mouseenter", function () { set(g, true); tip.innerHTML = p.getAttribute("data-tip"); tip.classList.add("on"); });
        p.addEventListener("mousemove", function (e) { tip.style.left = Math.min(e.clientX + 14, innerWidth - 272) + "px"; tip.style.top = (e.clientY - tip.offsetHeight - 12) + "px"; });
        p.addEventListener("mouseleave", function () { set(g, false); tip.classList.remove("on"); });
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
