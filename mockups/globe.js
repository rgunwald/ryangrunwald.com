// Slowly turning engraved-style globe for hero backgrounds.
// Usage: <div class="globe" data-globe data-cx=".62" data-cy="1.02" data-r=".88"></div>
// cx, cy: centre as a fraction of the box; r: radius as a fraction of min(width * 1.3, height).
// data-r-sm / data-cx-sm / data-cy-sm override them under 700px wide.
// data-shade: hatch (default) | tint | ocean | stipple | sphere — how land and water are shaded.
// A ?shade=... query string overrides data-shade, for previewing.
// data-sats: number of low-orbit satellites (0-5, default 0). data-period: seconds per turn (default 360).
// Colours come from CSS: --globe-ink (lines) and --globe-paper (page colour behind the globe).
//
// Land and water are filled per pixel from an equirectangular mask, so the fill can never flip
// when a continent crosses the edge of the globe; coastlines and grid lines are drawn as vectors.
(function () {
  var D = Math.PI / 180, DATA = null, MASK = null, TW = 4096, TH = 2048, waiting = [];
  var SRC = (document.currentScript && document.currentScript.src || '').replace(/globe\.js.*$/, '') + 'maps/globe-land.json';
  function load(cb) {
    if (DATA) return cb();
    waiting.push(cb); if (waiting.length > 1) return;
    fetch(SRC).then(function (r) { return r.json(); }).then(function (j) { DATA = j; MASK = buildMask(j); waiting.forEach(function (f) { f(); }); });
  }
  function buildMask(j) {   // 1 = land, 0 = water (oceans, Caspian and the largest lakes)
    var c = document.createElement('canvas'); c.width = TW; c.height = TH;
    var g = c.getContext('2d'), sx = TW / 360, sy = TH / 180;
    function path(rings) { g.beginPath(); rings.forEach(function (r) { r.forEach(function (p, i) { var x = (p[0] + 180) * sx, y = (90 - p[1]) * sy; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }); }
    g.fillStyle = '#fff'; path(j.land); g.fill();
    g.globalCompositeOperation = 'destination-out'; path(j.lakes); g.fill();
    var d = g.getImageData(0, 0, TW, TH).data, m = new Uint8Array(TW * TH);
    for (var i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    return m;
  }
  function rgb(col) {
    var c = document.createElement('canvas').getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 1, 1);
    var d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]];
  }
  function Globe(el) {
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), fill = document.createElement('canvas'), fctx = fill.getContext('2d');
    cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv);
    var cs = getComputedStyle(el), ink = (cs.getPropertyValue('--globe-ink') || '#1f3a5f').trim(), paper = (cs.getPropertyValue('--globe-paper') || '#fdfcf9').trim();
    var INK = rgb(ink), PAPER = rgb(paper), shade = (location.search.match(/[?&]shade=(\w+)/) || [])[1] || el.dataset.shade || 'hatch', nSats = Math.min(8, parseInt(el.dataset.sats || 0, 10));
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lon0 = parseFloat(el.dataset.lon || -88), tilt = parseFloat(el.dataset.tilt || 20) * D;
    var speed = 360 / parseFloat(el.dataset.period || 360);
    var W, H, R, CX, CY, dpr, fs, img, cols, rows, inside, latp, lonr, gpx, HS, HY, HK, bx, by, bw, bh, visible = true, last = 0, raf = 0, t0 = performance.now(), lastDraw = 0;
    // low orbits just above the surface (LEO): radius, inclination, node, seconds per orbit
    var sats = [[1.045, 53, 20, 55], [1.06, 97, 140, 66], [1.05, 70, 250, 60], [1.07, 43, 320, 74], [1.055, 87, 80, 63], [1.065, 28, 200, 70], [1.05, 63, 290, 58], [1.075, 98, 40, 77]].slice(0, nSats);

    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = el.clientWidth; H = el.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var sm = W < 700, ds = el.dataset;
      R = parseFloat((sm && ds.rSm) || ds.r || .88) * Math.min(W * 1.3, H); CX = parseFloat((sm && ds.cxSm) || ds.cx || .62) * W; CY = parseFloat((sm && ds.cySm) || ds.cy || 1.02) * H;
      // pixel grid for the fill layer: the globe's box, cut to the canvas, at up to 1.5x
      fs = Math.min(dpr, 1.5);
      var x0 = Math.max(0, CX - R), y0 = Math.max(0, CY - R), x1 = Math.min(W, CX + R), y1 = Math.min(H, CY + R);
      bx = x0; by = y0; bw = Math.max(1, Math.ceil((x1 - x0) * fs)); bh = Math.max(1, Math.ceil((y1 - y0) * fs));
      fill.width = bw; fill.height = bh; img = fctx.createImageData(bw, bh);
      var n = bw * bh; cols = new Int32Array(n); rows = new Int32Array(n); inside = new Float32Array(n); latp = new Float32Array(n); lonr = new Float32Array(n);
      var st = Math.sin(tilt), ct = Math.cos(tilt);
      for (var j = 0; j < bh; j++) for (var i = 0; i < bw; i++) {
        var k = j * bw + i, x = ((bx + (i + .5) / fs) - CX) / R, y = (CY - (by + (j + .5) / fs)) / R, rr = x * x + y * y;
        if (rr >= 1) { inside[k] = -1; continue; }
        var z = Math.sqrt(1 - rr), lat = Math.asin(y * ct + z * st), lon = Math.atan2(x, z * ct - y * st);
        cols[k] = Math.floor((lon / D + 180) / 360 * TW); rows[k] = Math.min(TH - 1, Math.floor((90 - lat / D) / 180 * TH)); inside[k] = rr;
        // surface coordinates in screen-sized units, so hatching is fixed to the land and turns with it
        latp[k] = lat; lonr[k] = lon;
      }
      // hatch spacing in screen pixels at each point (it shrinks toward the rim), so lines keep one width and fade where they would crowd
      var TP = 2 * Math.PI; HS = Math.max(3, Math.round(4.5 * fs)); HY = R * fs / HS; HK = Math.max(4, Math.round(.5 * TP * HY)) / TP;
      gpx = new Float32Array(n);
      for (var j = 0; j < bh; j++) for (var i = 0; i < bw; i++) {
        var k = j * bw + i; if (inside[k] < 0) continue;
        var kx = i + 1 < bw && inside[k + 1] >= 0 ? k + 1 : (i > 0 && inside[k - 1] >= 0 ? k - 1 : k), ky = j + 1 < bh && inside[k + bw] >= 0 ? k + bw : (j > 0 && inside[k - bw] >= 0 ? k - bw : k);
        var dlx = lonr[kx] - lonr[k], dly = lonr[ky] - lonr[k];
        if (dlx > Math.PI) dlx -= TP; else if (dlx < -Math.PI) dlx += TP; if (dly > Math.PI) dly -= TP; else if (dly < -Math.PI) dly += TP;
        var gx = Math.abs(dlx * HK + (latp[kx] - latp[k]) * HY), gy = Math.abs(dly * HK + (latp[ky] - latp[k]) * HY), g = Math.sqrt(gx * gx + gy * gy);
        gpx[k] = g > 0 ? 1 / g : HS;
      }
    }
    function paintFill() {
      var shift = Math.round(lon0 / 360 * TW), d = img.data, n = bw * bh, L0 = lon0 * D;
      var hs = Math.round(7 * fs), ds = Math.max(3, Math.round(4 * fs)), lw = Math.max(1, Math.round(.9 * fs));
      for (var k = 0; k < n; k++) {
        var o = k * 4, rr = inside[k];
        if (rr < 0) { d[o + 3] = 0; continue; }
        var i = k % bw, j = (k - i) / bw, c = ((cols[k] + shift) % TW + TW) % TW, land = MASK[rows[k] * TW + c], a = 0, col = INK;
        if (shade === 'hatch') { var h = (lonr[k] + L0) * HK + latp[k] * HY; h -= Math.floor(h); if (land) { var sp = gpx[k], cov = Math.min(1, Math.max(0, .5 + .6 * fs - Math.min(h, 1 - h) * sp)) * Math.min(1, Math.max(0, (sp - 2) / 3)) * .62; col = [PAPER[0] + (INK[0] - PAPER[0]) * cov, PAPER[1] + (INK[1] - PAPER[1]) * cov, PAPER[2] + (INK[2] - PAPER[2]) * cov]; a = 255; } }
        else if (shade === 'tint') a = land ? 46 : 0;
        else if (shade === 'ocean') { if (land) { col = PAPER; a = 255; } else a = (j % ds) < lw ? 34 + 70 * rr : 0; }
        else if (shade === 'stipple') { a = land && (j % ds) === 0 && ((i + ((j / ds | 0) % 2) * (ds >> 1)) % ds) === 0 ? 210 : 0; if (land && !a) { col = PAPER; a = 255; } }
        else if (shade === 'sphere') a = land ? 60 + 40 * rr : 10 + 70 * rr * rr;
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = a;
      }
      fctx.putImageData(img, 0, 0);
    }
    function proj(lon, lat, o) {
      var l = (lon - lon0) * D, p = lat * D, cp = Math.cos(p);
      o[0] = CX + R * cp * Math.sin(l); o[1] = CY - R * (Math.cos(tilt) * Math.sin(p) - Math.sin(tilt) * cp * Math.cos(l));
      return Math.sin(tilt) * Math.sin(p) + Math.cos(tilt) * cp * Math.cos(l);
    }
    function line(pts) {   // stroke only the visible parts of a lon/lat line
      var o = [0, 0], pen = false;
      for (var i = 0; i < pts.length; i++) { if (proj(pts[i][0], pts[i][1], o) > 0) { pen ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); pen = true; } else pen = false; }
    }
    function coasts() { DATA.land.forEach(line); DATA.lakes.forEach(line); }
    function satellites(t, front) {
      sats.forEach(function (s, n) {
        var inc = s[1] * D, node = s[2] * D, r = s[0] * R, th = (t / 1000 / s[3]) * 2 * Math.PI + n * 1.7;
        function pos(a) {   // orbit in its plane, tilted by inclination, turned by node, then by the view tilt
          var x = Math.cos(a), y = Math.sin(a) * Math.sin(inc), z = Math.sin(a) * Math.cos(inc);
          var X = x * Math.cos(node) + z * Math.sin(node), Z = -x * Math.sin(node) + z * Math.cos(node);
          var Y2 = y * Math.cos(tilt) - Z * Math.sin(tilt), Z2 = y * Math.sin(tilt) + Z * Math.cos(tilt);
          return [CX + r * X, CY - r * Y2, Z2];
        }
        function hidden(p) { return p[2] < 0 && Math.hypot(p[0] - CX, p[1] - CY) < R; }
        // a short fading trail behind the satellite, then the satellite with small panels
        for (var k = 1; k <= 14; k++) {
          var p1 = pos(th - (k - 1) * .02), p2 = pos(th - k * .02);
          if (hidden(p1) || hidden(p2) || ((p1[2] >= 0) !== front)) continue;
          ctx.globalAlpha = .22 * (1 - k / 15); ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
        }
        var q = pos(th);
        if (!hidden(q) && ((q[2] >= 0) === front)) {
          var q2 = pos(th + .01), ang = Math.atan2(q2[1] - q[1], q2[0] - q[0]) + Math.PI / 2, cx = Math.cos(ang), sy = Math.sin(ang);
          ctx.globalAlpha = .14; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(q[0] - 2.2 * cx, q[1] - 2.2 * sy); ctx.lineTo(q[0] + 2.2 * cx, q[1] + 2.2 * sy); ctx.stroke();   // panels across the direction of travel
          ctx.globalAlpha = .6; ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(q[0], q[1], 2, 0, 2 * Math.PI); ctx.fill();
        }
      });
    }
    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (sats.length) satellites(t, false);
      ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, R, 0, 2 * Math.PI); ctx.clip();
      ctx.strokeStyle = ink; ctx.lineWidth = .6; ctx.globalAlpha = .35; ctx.beginPath();
      for (var lo = -180; lo < 180; lo += 15) { var m = []; for (var la = -90; la <= 90; la += 3) m.push([lo, la]); line(m); }
      for (var la2 = -75; la2 <= 75; la2 += 15) { var p = []; for (var lo2 = -180; lo2 <= 180; lo2 += 3) p.push([lo2, la2]); line(p); }
      ctx.stroke();
      if (shade === 'hatch' || shade === 'stipple') {   // soft water lines around the coasts
        [[9, .10], [5, .16], [2.2, .28]].forEach(function (w) { ctx.globalAlpha = w[1]; ctx.lineWidth = w[0]; ctx.beginPath(); coasts(); ctx.stroke(); });
      }
      paintFill(); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.drawImage(fill, bx, by, bw / fs, bh / fs);
      ctx.globalAlpha = .9; ctx.lineWidth = .9; ctx.beginPath(); coasts(); ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = .7; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(CX, CY, R, 0, 2 * Math.PI); ctx.stroke();
      ctx.globalAlpha = .35; ctx.lineWidth = .6; ctx.beginPath(); ctx.arc(CX, CY, R + 6, 0, 2 * Math.PI); ctx.stroke();
      if (sats.length) satellites(t, true);
      ctx.globalAlpha = 1;
    }
    function frame(t) {
      raf = 0; if (!visible || document.hidden) return;
      if (last) lon0 -= speed * Math.min(t - last, 100) / 1000;
      last = t;
      if (t - lastDraw > 45) { draw(t - t0); lastDraw = t; }   // ~20 frames a second is plenty at this speed
      if (!still) raf = requestAnimationFrame(frame);
    }
    function go() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    load(function () {
      size(); draw(0); if (still) return;
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) go(); }).observe(el);
      document.addEventListener('visibilitychange', go); go();
    });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (DATA) { size(); draw(performance.now() - t0); } }, 150); });
  }
  function init() { document.querySelectorAll('[data-globe]').forEach(Globe); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
