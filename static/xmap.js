// Experience map: hovering a country, marker, flight line end or key item lights every member of its group.
(function () {
  function boot() {
    var tip = document.createElement("div"); tip.className = "xtip"; document.body.appendChild(tip);
    document.querySelectorAll(".xmap [data-tip*='img']").forEach(function (el) { var m = /src="([^"]+)"/.exec(el.getAttribute("data-tip")); if (m) new Image().src = m[1]; });
    document.querySelectorAll(".xmap").forEach(function (map) {
      var scope = map.closest(".mapB") || map;
      function set(g, on) { map.classList.toggle("hov", on); scope.querySelectorAll('[data-g="' + g + '"]').forEach(function (n) { n.classList.toggle("on", on); }); }
      scope.querySelectorAll(".xmap-c path[data-g], .gm, .ge, .mlist li").forEach(function (el) {
        var g = el.getAttribute("data-g");
        el.addEventListener("mouseenter", function () { set(g, true); var t = el.getAttribute("data-tip"); if (t) { tip.innerHTML = t; tip.classList.add("on"); } });
        el.addEventListener("mousemove", function (e) { tip.style.left = Math.min(e.clientX + 14, innerWidth - 272) + "px"; var y = e.clientY - tip.offsetHeight - 12; tip.style.top = (y < 40 ? e.clientY + 44 : y) + "px"; });
        el.addEventListener("mouseleave", function () { if (tip.pinned) return; set(g, false); tip.classList.remove("on"); });
        // Touch screens: a tap shows the tooltip at the tap point; tapping elsewhere hides it.
        el.addEventListener("click", function (e) { if (e.pointerType === "mouse") return;
          e.stopPropagation(); tip.pinned = true; document.querySelectorAll(".xmap .on").forEach(function (n) { n.classList.remove("on"); }); set(g, true);
          var t = el.getAttribute("data-tip"); if (!t) return; tip.innerHTML = t; tip.classList.add("on");
          tip.style.left = Math.max(8, Math.min(e.clientX - 130, innerWidth - 268)) + "px";
          var y = e.clientY - tip.offsetHeight - 14; tip.style.top = (y < 40 ? e.clientY + 44 : y) + "px"; });
      });
    });
  }
  document.addEventListener("click", function () { var t = document.querySelector(".xtip.on"); if (t) { t.pinned = false; t.classList.remove("on"); document.querySelectorAll(".xmap.hov").forEach(function (m) { m.classList.remove("hov"); m.querySelectorAll(".on").forEach(function (n) { n.classList.remove("on"); }); }); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
