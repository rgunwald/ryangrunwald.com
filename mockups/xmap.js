// Tooltips for highlighted countries on the experience map.
(function () {
  function boot() {
    var tip = document.createElement("div"); tip.className = "xtip"; document.body.appendChild(tip);
    document.querySelectorAll(".xmap-c path[data-tip]").forEach(function (p) {
      p.addEventListener("mousemove", function (e) { tip.innerHTML = p.getAttribute("data-tip"); tip.classList.add("on"); tip.style.left = Math.min(e.clientX + 14, innerWidth - 272) + "px"; tip.style.top = (e.clientY - tip.offsetHeight - 12) + "px"; });
      p.addEventListener("mouseleave", function () { tip.classList.remove("on"); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
