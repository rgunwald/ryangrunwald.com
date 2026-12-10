// Map motifs for the mockups: procedural topographic contours and a waypoint route chart.
// Usage:
//   <canvas data-topo data-color="#1f3a5f" data-alpha="0.12" data-seed="7"></canvas>  (fills its parent)
//   <div data-route data-color="#1f3a5f" data-accent="#a3312a"></div>
(function () {
  // ---------- Topographic contours (value noise + marching squares) ----------
  function makeNoise(seed) {
    var p = [], i, r = seed || 1;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    for (i = 0; i < 256; i++) p[i] = rnd();
    function h(x, y) { return p[(x * 73 + y * 151 + ((x * y) & 255)) & 255]; }
    function s(t) { return t * t * (3 - 2 * t); }
    function n(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      var u = s(xf), v = s(yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    return function (x, y) {
      var t = 0, amp = 1, f = 1, norm = 0;
      for (var o = 0; o < 4; o++) { t += n(x * f, y * f) * amp; norm += amp; amp *= 0.5; f *= 2; }
      return t / norm;
    };
  }

  function drawTopo(cv) {
    var parent = cv.parentElement, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = parent.clientWidth, H = parent.clientHeight;
    if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0";
    var ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    var noise = makeNoise(+(cv.dataset.seed || 7));
    var cell = 6, scale = +(cv.dataset.scale || 0.0045), levels = +(cv.dataset.levels || 14);
    var cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1, g = [];
    for (var y = 0; y < rows; y++) { g[y] = []; for (var x = 0; x < cols; x++) g[y][x] = noise(x * cell * scale, y * cell * scale); }
    ctx.strokeStyle = cv.dataset.color || "#000";
    var baseAlpha = +(cv.dataset.alpha || 0.12);
    for (var l = 1; l < levels; l++) {
      var t = 0.2 + (l / levels) * 0.65;
      ctx.globalAlpha = l % 5 === 0 ? baseAlpha * 1.8 : baseAlpha;
      ctx.lineWidth = l % 5 === 0 ? 1.2 : 0.8;
      ctx.beginPath();
      for (y = 0; y < rows - 1; y++) for (x = 0; x < cols - 1; x++) {
        var a = g[y][x], b = g[y][x + 1], c = g[y + 1][x + 1], d = g[y + 1][x];
        var idx = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (d > t ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        var px = x * cell, py = y * cell;
        var top = [px + cell * (t - a) / (b - a), py], right = [px + cell, py + cell * (t - b) / (c - b)];
        var bot = [px + cell * (t - d) / (c - d), py + cell], left = [px, py + cell * (t - a) / (d - a)];
        var segs = {1:[left,bot],2:[bot,right],3:[left,right],4:[top,right],5:[left,top,bot,right],6:[top,bot],7:[left,top],
                    8:[left,top],9:[top,bot],10:[left,bot,top,right],11:[top,right],12:[left,right],13:[bot,right],14:[left,bot]}[idx];
        for (var k = 0; k < segs.length; k += 2) { ctx.moveTo(segs[k][0], segs[k][1]); ctx.lineTo(segs[k + 1][0], segs[k + 1][1]); }
      }
      ctx.stroke();
    }
  }

  // ---------- Route chart (aviation-chart style, real lat/long) ----------
  var WAYPOINTS = [
    { code: "MSN", name: "Madison, WI", lat: 43.07, lon: -89.40, note: "UW–Madison · 2011–15" },
    { code: "TUS", name: "Tucson, AZ", lat: 32.22, lon: -110.97, note: "55th Electronic Combat Group · 2016–22" },
    { code: "BOS", name: "Cambridge, MA", lat: 42.37, lon: -71.12, note: "Harvard Kennedy School · 2022–24" },
    { code: "DCA", name: "Washington, DC", lat: 38.90, lon: -77.04, note: "American Enterprise Institute · 2023" }
  ];
  function drawRoute(el) {
    var color = el.dataset.color || "currentColor", accent = el.dataset.accent || color;
    var font = el.dataset.font || "ui-monospace, SFMono-Regular, Menlo, monospace";
    var W = 1000, H = 440, lon0 = -125, lon1 = -62, lat0 = 24, lat1 = 50, pad = 30;
    var cosLat = Math.cos(37 * Math.PI / 180);
    function X(lon) { return pad + (lon - lon0) / (lon1 - lon0) * (W - 2 * pad); }
    function Y(lat) { return H - pad - (lat - lat0) / (lat1 - lat0) * (H - 2 * pad); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Route map: Madison, Tucson, Cambridge, Washington" style="display:block;font-family:' + font + '">';
    // graticule
    s += '<g stroke="' + color + '" stroke-opacity=".18" stroke-width="1">';
    for (var lo = -120; lo <= -65; lo += 5) s += '<line x1="' + X(lo) + '" y1="' + pad + '" x2="' + X(lo) + '" y2="' + (H - pad) + '"/>';
    for (var la = 25; la <= 50; la += 5) s += '<line x1="' + pad + '" y1="' + Y(la) + '" x2="' + (W - pad) + '" y2="' + Y(la) + '"/>';
    s += '</g><g fill="' + color + '" fill-opacity=".5" font-size="11">';
    for (lo = -120; lo <= -70; lo += 10) s += '<text x="' + (X(lo) + 4) + '" y="' + (H - pad - 6) + '">' + (-lo) + '°W</text>';
    for (la = 30; la <= 45; la += 5) s += '<text x="' + (pad + 4) + '" y="' + (Y(la) - 5) + '">' + la + '°N</text>';
    s += '</g>';
    // compass rose
    var cx = W - 90, cy = H - 95;
    s += '<g stroke="' + color + '" stroke-opacity=".5" fill="none"><circle cx="' + cx + '" cy="' + cy + '" r="34"/><circle cx="' + cx + '" cy="' + cy + '" r="26" stroke-dasharray="2 4"/></g>';
    s += '<path d="M' + cx + ' ' + (cy - 44) + ' L' + (cx + 6) + ' ' + cy + ' L' + cx + ' ' + (cy + 44) + ' L' + (cx - 6) + ' ' + cy + 'Z" fill="' + color + '" fill-opacity=".55"/>';
    s += '<text x="' + cx + '" y="' + (cy - 50) + '" text-anchor="middle" font-size="12" fill="' + color + '">N</text>';
    // legs
    var pts = WAYPOINTS.map(function (w) { return [X(w.lon), Y(w.lat)]; });
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy), bow = Math.min(90, len * 0.22);
      var qx = mx + (dy / len) * -bow, qy = my + (-dx / len) * -bow;
      if (qy > my) { qx = mx + (dy / len) * bow; qy = my + (-dx / len) * bow; }
      s += '<path class="leg" d="M' + a[0] + ' ' + a[1] + ' Q' + qx + ' ' + qy + ' ' + b[0] + ' ' + b[1] + '" fill="none" stroke="' + accent + '" stroke-width="2" stroke-dasharray="6 6" style="animation:leg 1.2s ' + (0.3 + i * 0.6) + 's ease-out both"/>';
    }
    // waypoints
    var anchors = { MSN: ["start", 12, -10], TUS: ["start", 14, 18], BOS: ["end", -14, -12], DCA: ["end", -14, 22] };
    WAYPOINTS.forEach(function (w, i) {
      var p = pts[i], an = anchors[w.code];
      s += '<g><circle cx="' + p[0] + '" cy="' + p[1] + '" r="11" fill="none" stroke="' + accent + '" stroke-opacity=".4"/>';
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="' + accent + '"/>';
      s += '<text x="' + (p[0] + an[1]) + '" y="' + (p[1] + an[2]) + '" text-anchor="' + an[0] + '" font-size="15" font-weight="600" fill="' + color + '">' + w.code + ' · ' + w.name + '</text>';
      s += '<text x="' + (p[0] + an[1]) + '" y="' + (p[1] + an[2] + 17) + '" text-anchor="' + an[0] + '" font-size="12" fill="' + color + '" fill-opacity=".65">' + w.note + '</text></g>';
    });
    s += '<style>@keyframes leg{from{stroke-dashoffset:400;opacity:0}to{stroke-dashoffset:0;opacity:1}}</style></svg>';
    el.innerHTML = s;
  }

  function inlineSvg(el) {
    fetch(el.dataset.svg).then(function (r) { return r.text(); }).then(function (t) {
      el.innerHTML = t;
      if (el.hasAttribute("data-draw")) {
        // Let the engraving "draw itself" in: normalise every line so a dash animation can reveal it.
        Array.prototype.forEach.call(el.querySelectorAll(".e-shore,.e-wl,.e-river,.e-road,.e-street,.e-art,.e-hwy,.e-grat,.e-eq,.e-neat,.e-neat2"), function (p) { p.setAttribute("pathLength", "1"); });
        if (el.getAttribute("data-draw") === "view" && "IntersectionObserver" in window) {
          var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { el.classList.add("drawn"); io.disconnect(); } }, { threshold: 0.25 });
          io.observe(el);
        } else requestAnimationFrame(function () { el.classList.add("drawn"); });
      }
      el.dispatchEvent(new CustomEvent("svgready", { bubbles: true }));
    });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-svg]"), inlineSvg);
    Array.prototype.forEach.call(document.querySelectorAll("[data-route]"), drawRoute);
    var topos = document.querySelectorAll("canvas[data-topo]");
    Array.prototype.forEach.call(topos, drawTopo);
    var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { Array.prototype.forEach.call(topos, drawTopo); }, 150); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
