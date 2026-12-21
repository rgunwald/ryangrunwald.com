// "Where I've Been" behaviour shared by every style of the friends page.
// Markup it looks for, inside an element with [data-where]:
//   [data-fmap="world"] / [data-fmap="us"]   map holders (the SVG is fetched into them)
//   [data-tab="world"] / [data-tab="us"]     tab buttons (optional)
//   [data-count="countries"|"states"|"pct"]  numbers (optional)
//   [data-list]                              names of the places on the current tab (optional)
// Shaded places get class l (lived), v (visited) or p (passed through); tiny ones also get a <circle>.
(function () {
  var base = new URL('.', document.currentScript.src).href;
  var P = window.PLACES || {};
  var LBL = { l: 'Lived here', v: 'Visited', p: 'Passed through', c: 'Lived here' };
  function arr(k) { return P[k] || []; }
  function kind(code, all, lived, passed) {
    if (lived.indexOf(code) > -1) return 'l';
    if (passed.indexOf(code) > -1) return 'p';
    if (all.indexOf(code) > -1) return 'v';
    return '';
  }
  function mark(svg, prefix, all, lived, passed) {
    var names = [], codes = all.concat(lived, passed), w = svg.viewBox.baseVal.width;
    codes.forEach(function (code) {
      var el = svg.getElementById ? svg.getElementById(prefix + code) : svg.querySelector('#' + prefix + code);
      if (!el || el.getAttribute('data-k')) return;
      var k = kind(code, all, lived, passed);
      el.setAttribute('data-k', k); el.classList.add(k);
      names.push({ n: el.getAttribute('data-n'), k: k, code: code });
      var bb = el.getBBox();
      if (Math.max(bb.width, bb.height) < w * 0.012) {
        var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', bb.x + bb.width / 2); c.setAttribute('cy', bb.y + bb.height / 2); c.setAttribute('r', w * 0.0055);
        c.setAttribute('class', 'dot ' + k); c.setAttribute('data-k', k); c.setAttribute('data-n', el.getAttribute('data-n'));
        svg.appendChild(c);
      }
    });
    return names.sort(function (a, b) { return a.n.localeCompare(b.n); });
  }
  function load(holder, file) {
    return fetch(base + file).then(function (r) { return r.text(); }).then(function (t) { holder.innerHTML = t; return holder.querySelector('svg'); });
  }

  document.querySelectorAll('[data-where]').forEach(function (root) {
    var mw = root.querySelector('[data-fmap="world"]'), mu = root.querySelector('[data-fmap="us"]');
    var skip = arr('notCounted');
    var lists = {};
    var tip = root.querySelector('[data-tip]');
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('data-tip', ''); root.appendChild(tip); }
    if (getComputedStyle(root).position === 'static') root.style.position = 'relative';

    Promise.all([mw ? load(mw, 'map-world.svg') : null, mu ? load(mu, 'map-us.svg') : null]).then(function (svgs) {
      if (svgs[0]) lists.world = mark(svgs[0], 'w-', arr('countries'), arr('livedCountries'), arr('passedCountries'));
      // Territories drawn like the country they belong to (e.g. Puerto Rico as the US)
      var partOf = P.partOf || {};
      Object.keys(partOf).forEach(function (code) {
        var el = svgs[0] && svgs[0].getElementById('w-' + code), owner = svgs[0] && svgs[0].getElementById('w-' + partOf[code]);
        if (!el || !owner || !owner.getAttribute('data-k')) return;
        var k = owner.getAttribute('data-k');
        el.setAttribute('data-k', k); el.classList.add(k);
        el.setAttribute('data-n', el.getAttribute('data-n') + ' (' + owner.getAttribute('data-n') + ')');
      });
      if (svgs[1]) lists.us = mark(svgs[1], 's-', arr('states'), arr('livedStates'), arr('passedStates'));
      // City stars sit on top of the shading
      svgs.forEach(function (svg) { var g = svg && svg.querySelector('.cities'); if (g) svg.appendChild(g); });
      var nc = (lists.world || []).filter(function (x) { return skip.indexOf(x.code) < 0; }).length;
      var ns = (lists.us || []).filter(function (x) { return skip.indexOf(x.code) < 0; }).length;
      root.querySelectorAll('[data-count]').forEach(function (el) {
        var t = el.getAttribute('data-count');
        el.textContent = t === 'countries' ? nc : t === 'states' ? ns : Math.round(nc / 195 * 100) + '%';
      });
      if (mu && mw) mu.hidden = true;
      var tabs = root.querySelectorAll('[data-tab]');
      function pick(which) {
        tabs.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === which); });
        if (mw) mw.hidden = which !== 'world';
        if (mu) mu.hidden = which !== 'us';
        tip.classList.remove('on');
        root.setAttribute('data-showing', which);
        root.querySelectorAll('[data-list]').forEach(function (el) {
          var only = el.getAttribute('data-list');
          var items = lists[only || which] || [];
          el.innerHTML = items.map(function (x) { return '<span class="pl ' + x.k + '">' + x.n + '</span>'; }).join(el.hasAttribute('data-sep') ? el.getAttribute('data-sep') : ', ');
        });
      }
      tabs.forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-tab')); }); });
      pick(location.hash === '#us' && mu ? 'us' : mw ? 'world' : 'us');
      root.classList.add('ready');
    });

    function show(e) {
      var el = e.target, k = el.getAttribute && el.getAttribute('data-k');
      if (!k) { tip.classList.remove('on'); return; }
      var r = root.getBoundingClientRect();
      tip.innerHTML = '<b>' + el.getAttribute('data-n') + '</b><span>' + LBL[k] + '</span>';
      tip.className = 'tip on k-' + k;
      tip.style.left = Math.max(70, Math.min(r.width - 70, e.clientX - r.left)) + 'px';
      tip.style.top = (e.clientY - r.top) + 'px';
    }
    [mw, mu].forEach(function (m) {
      if (!m) return;
      m.addEventListener('mousemove', show);
      m.addEventListener('click', show);
      m.addEventListener('mouseleave', function () { tip.classList.remove('on'); });
    });
  });
})();
