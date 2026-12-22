// Slowly turning engraved-style globe for hero backgrounds.
// Usage: <div class="globe" data-globe data-cx=".62" data-cy="1.02" data-r=".88"></div>
// cx, cy: centre as a fraction of the box; r: radius as a fraction of min(width * 1.3, height).
// data-r-sm / data-cx-sm / data-cy-sm override them under 700px wide.
// Colours come from CSS: --globe-ink (lines) and --globe-paper (page colour behind the globe).
(function () {
  var D = Math.PI / 180, DATA = null, waiting = [];
  var SRC = (document.currentScript && document.currentScript.src || '').replace(/globe\.js.*$/, '') + 'maps/globe-land.json';
  function load(cb) {
    if (DATA) return cb(DATA);
    waiting.push(cb); if (waiting.length > 1) return;
    fetch(SRC).then(function (r) { return r.json(); }).then(function (j) { DATA = j; waiting.forEach(function (f) { f(j); }); });
  }
  function hatch(ctx, ink, dpr) {
    var s = Math.round(7 * dpr), c = document.createElement('canvas'); c.width = c.height = s;
    var g = c.getContext('2d'); g.strokeStyle = ink; g.globalAlpha = .55; g.lineWidth = Math.max(1, .8 * dpr);
    g.beginPath(); g.moveTo(0, s); g.lineTo(s, 0); g.moveTo(-s / 2, s / 2); g.lineTo(s / 2, -s / 2); g.moveTo(s / 2, s * 1.5); g.lineTo(s * 1.5, s / 2); g.stroke();
    return ctx.createPattern(c, 'repeat');
  }
  function Globe(el) {
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv);
    var cs = getComputedStyle(el), ink = (cs.getPropertyValue('--globe-ink') || '#1f3a5f').trim(), paper = (cs.getPropertyValue('--globe-paper') || '#fdfcf9').trim();
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lon0 = parseFloat(el.dataset.lon || -88), tilt = parseFloat(el.dataset.tilt || 20) * D;   // starts over the Americas
    var speed = 360 / parseFloat(el.dataset.period || 240);                                         // degrees per second
    var W, H, R, CX, CY, dpr, pat, visible = true, last = 0, raf = 0;
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = el.clientWidth; H = el.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var sm = W < 700, ds = el.dataset;
      R = parseFloat((sm && ds.rSm) || ds.r || .88) * Math.min(W * 1.3, H); CX = parseFloat((sm && ds.cxSm) || ds.cx || .62) * W; CY = parseFloat((sm && ds.cySm) || ds.cy || 1.02) * H;
      pat = hatch(ctx, ink, dpr);
    }
    function proj(lon, lat, out) {
      var l = (lon - lon0) * D, p = lat * D, cp = Math.cos(p), x = cp * Math.sin(l), y = Math.cos(tilt) * Math.sin(p) - Math.sin(tilt) * cp * Math.cos(l);
      var z = Math.sin(tilt) * Math.sin(p) + Math.cos(tilt) * cp * Math.cos(l);
      if (z < 0) { var n = Math.hypot(x, y) || 1; x /= n; y /= n; }   // clamp hidden points to the rim for fills
      out[0] = CX + R * x; out[1] = CY - R * y; return z;
    }
    function ring(pts, fill) {
      var o = [0, 0], any = false, pen = false;
      for (var i = 0; i < pts.length; i++) {
        var z = proj(pts[i][0], pts[i][1], o);
        if (fill) { if (z > 0) any = true; i ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); }
        else if (z > 0) { pen ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); pen = true; } else pen = false;
      }
      return any;
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, R, 0, 2 * Math.PI); ctx.clip();
      // graticule
      ctx.strokeStyle = ink; ctx.lineWidth = .6; ctx.globalAlpha = .35; ctx.beginPath();
      for (var lo = -180; lo < 180; lo += 15) { var m = []; for (var la = -90; la <= 90; la += 3) m.push([lo, la]); ring(m, false); }
      for (var la2 = -75; la2 <= 75; la2 += 15) { var p = []; for (var lo2 = -180; lo2 <= 180; lo2 += 3) p.push([lo2, la2]); ring(p, false); }
      ctx.stroke();
      // water lines around the coasts, then hatched land
      var land = DATA.land;
      [[9, .10], [5, .16], [2.2, .28]].forEach(function (w) {
        ctx.globalAlpha = w[1]; ctx.lineWidth = w[0]; ctx.beginPath(); land.forEach(function (r) { ring(r, false); }); ctx.stroke();
      });
      ctx.globalAlpha = 1; ctx.fillStyle = paper; ctx.beginPath(); land.forEach(function (r) { ring(r, true); }); ctx.fill();
      ctx.fillStyle = pat; ctx.globalAlpha = .7; ctx.fill();
      ctx.globalAlpha = .9; ctx.lineWidth = .9; ctx.beginPath(); land.forEach(function (r) { ring(r, false); }); ctx.stroke();
      ctx.restore();
      // rim
      ctx.globalAlpha = .7; ctx.lineWidth = 1.2; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(CX, CY, R, 0, 2 * Math.PI); ctx.stroke();
      ctx.globalAlpha = .35; ctx.lineWidth = .6; ctx.beginPath(); ctx.arc(CX, CY, R + 6, 0, 2 * Math.PI); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function frame(t) {
      raf = 0; if (!visible || document.hidden) return;
      if (last) lon0 -= speed * Math.min(t - last, 100) / 1000;
      last = t; draw(); if (!still) raf = requestAnimationFrame(frame);
    }
    function go() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    load(function () {
      size(); draw(); if (still) return;
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) go(); }).observe(el);
      document.addEventListener('visibilitychange', go); go();
    });
    addEventListener('resize', function () { if (DATA) { size(); draw(); } });
  }
  function init() { document.querySelectorAll('[data-globe]').forEach(Globe); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
