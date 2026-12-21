// "Where I've Been" behaviour shared by every style of the friends page.
// Markup it looks for, inside an element with [data-where]:
//   [data-fmap="world"] / [data-fmap="us"]   map holders (the SVG is fetched into them)
//   [data-tab="world"] / [data-tab="us"]     tab buttons (optional)
//   [data-count="countries"|"states"|"pct"]  numbers (optional)
//   [data-list]                              names of the places on the current tab (optional)
// Shaded places get class l (lived), v (visited) or p (passed through); tiny ones also get a <circle>.
// Each map can be zoomed: + / - / reset buttons, double-click or double-tap, pinch, ctrl+scroll; drag to move around.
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
      if (Math.max(bb.width, bb.height) < w * 0.012 && arr('noDots').indexOf(code) < 0) {
        var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', bb.x + bb.width / 2); c.setAttribute('cy', bb.y + bb.height / 2); c.setAttribute('r', w * 0.0055);
        c.setAttribute('class', 'dot ' + k); c.setAttribute('data-k', k); c.setAttribute('data-n', el.getAttribute('data-n'));
        c.setAttribute('data-size', Math.max(bb.width, bb.height)); c.setAttribute('data-r', w * 0.0055);
        svg.appendChild(c);
      }
    });
    return names.sort(function (a, b) { return a.n.localeCompare(b.n); });
  }

  // ---- Zoom and pan, by changing the SVG's viewBox ----
  var css = document.createElement('style');
  css.textContent = '.fmap{position:relative}.fmap svg{overflow:hidden!important;touch-action:pan-y;user-select:none;-webkit-user-select:none}' +
    '.fmap.zoomed svg{touch-action:none;cursor:grab}.fmap.dragging svg{cursor:grabbing}' +
    '.fmap .cities{pointer-events:none}' +  // stars let hovers through to the state or country under them
    '.fmap path,.fmap circle{vector-effect:non-scaling-stroke}.fmap.zoomed path{filter:none!important}' +
    '.zoomctl{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:4px;z-index:2}' +
    '.zoomctl button{width:32px;height:32px;border:1px solid rgba(0,0,0,.25);background:rgba(255,255,255,.92);color:#222;font:600 18px/1 system-ui,sans-serif;cursor:pointer;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.15)}' +
    '.zoomctl button:hover{background:#fff}.zoomctl button[data-z="0"]{font-size:14px}.zoomctl button:disabled{opacity:.4;cursor:default}';
  document.head.appendChild(css);
  function zoomable(holder, svg) {
    var vb0 = svg.viewBox.baseVal, W = vb0.width, H = vb0.height, MAX = 12;
    var v = { x: 0, y: 0, w: W, h: H };
    var scalers = [].slice.call(svg.querySelectorAll('.cities path, .cities text')).map(function (el) {
      var b = el.getBBox(); return { el: el, cx: b.x + b.width / 2, cy: el.tagName === 'text' ? b.y + b.height : b.y + b.height / 2 };
    });
    var dots = [].slice.call(svg.querySelectorAll('circle.dot'));
    var ctl = document.createElement('div'); ctl.className = 'zoomctl';
    ctl.innerHTML = '<button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">&minus;</button><button type="button" data-z="0" aria-label="Reset zoom">&#8634;</button>';
    holder.appendChild(ctl);
    function apply() {
      var z = W / v.w;
      svg.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h);
      holder.classList.toggle('zoomed', z > 1.01);
      scalers.forEach(function (s) { s.el.setAttribute('transform', 'translate(' + s.cx + ' ' + s.cy + ') scale(' + 1 / z + ') translate(' + -s.cx + ' ' + -s.cy + ')'); });
      dots.forEach(function (d) {
        d.setAttribute('r', d.getAttribute('data-r') / Math.sqrt(z));
        d.style.display = d.getAttribute('data-size') * z > W * 0.03 ? 'none' : '';  // big enough to see: drop the dot
      });
      ctl.children[0].disabled = z >= MAX - 0.01; ctl.children[1].disabled = ctl.children[2].disabled = z <= 1.01;
    }
    function set(w, cx, cy) {  // new width, keeping the map point (cx, cy) where it is on screen
      w = Math.max(W / MAX, Math.min(W, w));
      var h = w * H / W, fx = (cx - v.x) / v.w, fy = (cy - v.y) / v.h;
      v.x = cx - fx * w; v.y = cy - fy * h; v.w = w; v.h = h;
      clamp(); apply();
    }
    function clamp() { v.x = Math.max(0, Math.min(W - v.w, v.x)); v.y = Math.max(0, Math.min(H - v.h, v.y)); }
    function pt(cx, cy) { var r = svg.getBoundingClientRect(); return { x: v.x + (cx - r.left) / r.width * v.w, y: v.y + (cy - r.top) / r.height * v.h }; }
    ctl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var d = +b.getAttribute('data-z');
      if (!d) { v = { x: 0, y: 0, w: W, h: H }; apply(); return; }
      set(d > 0 ? v.w / 2 : v.w * 2, v.x + v.w / 2, v.y + v.h / 2);
    });
    svg.addEventListener('dblclick', function (e) { e.preventDefault(); var p = pt(e.clientX, e.clientY); set(v.w / 2.5, p.x, p.y); });
    svg.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;  // plain scrolling still scrolls the page; trackpad pinch arrives as ctrl+wheel
      e.preventDefault(); var p = pt(e.clientX, e.clientY); set(v.w * Math.exp(e.deltaY * 0.01), p.x, p.y);
    }, { passive: false });
    var ptrs = {}, last = null, pinch = null, moved = false, lastTap = 0;
    svg.addEventListener('pointerdown', function (e) {
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; moved = false;
      var ids = Object.keys(ptrs);
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), w: v.w, c: pt((a.x + b.x) / 2, (a.y + b.y) / 2) };
      } else last = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch' && ids.length === 1) {
        var now = Date.now(); if (now - lastTap < 300) { var p = pt(e.clientX, e.clientY); set(v.w / 2.5, p.x, p.y); lastTap = 0; } else lastTap = now;
      }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (pinch && ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 0) set(pinch.w * pinch.d / d, pinch.c.x, pinch.c.y); moved = true; return;
      }
      if (!last || W / v.w <= 1.01) return;
      var r = svg.getBoundingClientRect(), dx = e.clientX - last.x, dy = e.clientY - last.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) { moved = true; holder.classList.add('dragging'); try { svg.setPointerCapture(e.pointerId); } catch (_) {} }
      if (!moved) return;
      v.x -= dx / r.width * v.w; v.y -= dy / r.height * v.h; clamp(); apply(); last = { x: e.clientX, y: e.clientY };
    });
    function up(e) { delete ptrs[e.pointerId]; if (Object.keys(ptrs).length < 2) pinch = null; if (!Object.keys(ptrs).length) { last = null; holder.classList.remove('dragging'); } }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); moved = false; } }, true);
    apply();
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
      // Dots that should win when they overlap (e.g. Israel over Palestine)
      if (svgs[0]) arr('frontDots').forEach(function (code) {
        var el = svgs[0].getElementById('w-' + code), n = el && el.getAttribute('data-n');
        [].slice.call(svgs[0].querySelectorAll('circle.dot')).forEach(function (c) { if (c.getAttribute('data-n') === n) svgs[0].appendChild(c); });
      });
      if (svgs[1]) lists.us = mark(svgs[1], 's-', arr('states'), arr('livedStates'), arr('passedStates'));
      // City stars sit on top of the shading
      svgs.forEach(function (svg) { var g = svg && svg.querySelector('.cities'); if (g) svg.appendChild(g); });
      if (svgs[0]) zoomable(mw, svgs[0]);
      if (svgs[1]) zoomable(mu, svgs[1]);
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
        root.querySelectorAll('[data-only]').forEach(function (el) { el.hidden = el.getAttribute('data-only') !== which; });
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
      var lbl = k === 'l' && mw && mw.contains(el) ? 'Home' : LBL[k];  // lived-in country = home
      tip.innerHTML = '<b>' + el.getAttribute('data-n') + '</b><span>' + lbl + '</span>';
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
