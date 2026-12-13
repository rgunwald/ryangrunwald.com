// Scrollable timeline behaviour: start at the right end (2022-present), drag/scroll back, tooltips, reveal.
(function () {
  function init(root) {
    var view = root.querySelector(".tls-view");
    var tip = document.createElement("div"); tip.className = "tls-tip"; document.body.appendChild(tip);
    function edge() { root.classList.toggle("at-start", view.scrollLeft < 8); }
    function toEnd() { var now = root.querySelector(".tls-axis .now"), w = view.clientWidth;
      // Narrow screens: end just past the start of "Present" so the latest bars show, not an empty stretch.
      view.scrollLeft = (now && w < 420) ? now.offsetLeft - 90 - w : view.scrollWidth; edge(); }
    toEnd(); window.addEventListener("load", toEnd); window.addEventListener("resize", edge);
    view.addEventListener("scroll", edge, { passive: true });
    // vertical wheel scrolls the timeline sideways only while it can move
    view.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      var max = view.scrollWidth - view.clientWidth;
      if ((e.deltaY < 0 && view.scrollLeft > 0) || (e.deltaY > 0 && view.scrollLeft < max)) { view.scrollLeft += e.deltaY; e.preventDefault(); }
    }, { passive: false });
    var down = null;
    view.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = { x: e.clientX, s: view.scrollLeft }; view.classList.add("drag"); });
    window.addEventListener("pointermove", function (e) { if (down) view.scrollLeft = down.s - (e.clientX - down.x); });
    window.addEventListener("pointerup", function () { down = null; view.classList.remove("drag"); });
    function glide(to) { var from = view.scrollLeft, t0 = performance.now(); (function step(t) { var k = Math.min(1, (t - t0) / 700); k = 1 - Math.pow(1 - k, 3); view.scrollLeft = from + (to - from) * k; if (k < 1) requestAnimationFrame(step); })(t0); }
    var back = root.querySelector(".back"), fwd = root.querySelector(".fwd");
    if (back) back.addEventListener("click", function () { glide(0); });
    if (fwd) fwd.addEventListener("click", function () { glide(view.scrollWidth); });
    root.querySelectorAll(".tls-bar").forEach(function (b) {
      function show(e) { tip.innerHTML = b.getAttribute("data-tip"); tip.classList.add("on"); var r = b.getBoundingClientRect(); var x = e && e.clientX ? e.clientX : r.left + 10; tip.style.left = Math.min(x + 12, innerWidth - 272) + "px"; tip.style.top = (r.top - tip.offsetHeight - 10) + "px"; }
      b.addEventListener("mouseenter", show); b.addEventListener("mousemove", show); b.addEventListener("focus", show);
      b.addEventListener("mouseleave", function () { tip.classList.remove("on"); }); b.addEventListener("blur", function () { tip.classList.remove("on"); });
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { root.classList.add("in"); io.disconnect(); } }); }, { threshold: .3 });
      io.observe(root);
    } else root.classList.add("in");
  }
  function boot() { document.querySelectorAll(".tls").forEach(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
