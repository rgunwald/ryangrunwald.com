// Phone extras: condensed header bar with the current section, and page dots under sliders.
document.addEventListener('DOMContentLoaded', () => {
  const head = document.querySelector('header.band'), top = head && head.querySelector('.top');
  if (top) {
    const bar = document.createElement('div'); bar.className = 'mbar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = top.querySelector('.name').outerHTML + top.querySelector('nav').outerHTML;
    bar.querySelectorAll('a').forEach((a) => a.tabIndex = -1);
    document.body.appendChild(bar);
    const links = [...bar.querySelectorAll('nav a')];
    const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
    const tick = () => {
      bar.classList.toggle('on', head.getBoundingClientRect().bottom < 0);
      let cur = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 140) cur = i; });
      links.forEach((a, i) => a.classList.toggle('on', i === cur));
      const on = links[cur], nav = on && on.parentNode; if (on && (on.offsetLeft < nav.scrollLeft || on.offsetLeft + on.offsetWidth > nav.scrollLeft + nav.clientWidth)) nav.scrollLeft = on.offsetLeft - 20;
    };
    addEventListener('scroll', tick, { passive: true }); tick();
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
