// Phone extras: fixed header with the current section marked, and page dots under sliders.
document.addEventListener('DOMContentLoaded', () => {
  const head = document.querySelector('header.band'), top = head && head.querySelector('.top');
  if (top) {
    // On phones the header is fixed (phone.css); reserve its height and mark the section in view.
    const links = [...top.querySelectorAll('nav a[href^="#"]')];
    const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
    const size = () => document.documentElement.style.setProperty('--toph', top.offsetHeight + 'px');
    const tick = () => {
      top.classList.toggle('stuck', scrollY > 4);
      let cur = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < top.offsetHeight + 40) cur = i; });
      links.forEach((a, i) => a.classList.toggle('on', i === cur));
    };
    size(); addEventListener('resize', size); addEventListener('scroll', tick, { passive: true }); tick();
  }
  document.querySelectorAll('.slider').forEach((s) => {
    const n = s.children.length; if (n < 2) return;
    const d = document.createElement('div'); d.className = 'dots';
    for (let i = 0; i < n; i++) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Show item ' + (i + 1));
      b.onclick = () => s.scrollTo({ left: s.children[i].offsetLeft - s.children[0].offsetLeft }); d.appendChild(b); }
    s.after(d);
    const upd = () => { const w = s.children[0].getBoundingClientRect().width; let i = Math.round(s.scrollLeft / Math.max(w, 1));
      if (s.scrollLeft + s.clientWidth >= s.scrollWidth - 4) i = n - 1; [...d.children].forEach((b, j) => b.classList.toggle('on', j === i)); };
    s.addEventListener('scroll', upd, { passive: true }); upd();
  });
});
