document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-slider]').forEach((ctl) => {
    const s = document.getElementById(ctl.dataset.slider); if (!s) return;
    const [prev, next] = ctl.querySelectorAll('button');
    const step = () => s.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(s).columnGap || 0);
    prev.addEventListener('click', () => s.scrollBy({ left: -step() }));
    next.addEventListener('click', () => s.scrollBy({ left: step() }));
    const update = () => { prev.disabled = s.scrollLeft < 4; next.disabled = s.scrollLeft + s.clientWidth >= s.scrollWidth - 4; };
    s.addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update();
  });
});
