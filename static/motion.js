// Shared motion for mockups G-I: staggered reveal on load and on scroll.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { document.documentElement.classList.add("no-motion"); return; }
  document.documentElement.classList.add("motion");
  function go() {
    var els = document.querySelectorAll("[data-reveal]");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, d = +(el.dataset.delay || 0);
        setTimeout(function () { el.classList.add("in"); }, d);
        io.unobserve(el);
      });
    }, { threshold: 0.12 });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
