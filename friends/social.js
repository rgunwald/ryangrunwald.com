// Friends page extras: profile song, "so far this year" counter, Poke button and the Wall.
// The Wall and pokes are stored by api/friends.js.
(function () {
  var API = '/api/friends';
  var $ = function (s) { return document.querySelector(s); };

  // ---- So far this year
  var Y = window.YEAR || {};
  document.querySelectorAll('[data-year]').forEach(function (el) {
    var k = el.getAttribute('data-year');
    el.textContent = k === 'year' ? (Y.year || new Date().getFullYear()) : (Y[k] == null ? '\u2014' : Number(Y[k]).toLocaleString());
  });
  // No numbers yet: say so instead of a row of dashes.
  var yb = $('.year .b');
  if (yb && !Object.keys(Y).some(function (k) { return k !== 'year' && Y[k] != null; })) {
    yb.innerHTML = '<p class="soon">coming soon</p>';
  }

  // ---- Profile song: plays on arrival where the browser allows sound, otherwise on the first click or key press.
  var S = window.SONG || {}, player = $('.player');
  if (player) {
    var btn = player.querySelector('button'), label = player.querySelector('.now');
    if (!S.file) {
      label.textContent = 'profile song coming soon';
      btn.disabled = true;
    } else {
      label.textContent = (S.title || '') + (S.artist ? ' \u2014 ' + S.artist : '');
      var a = new Audio(S.file); a.loop = true; a.volume = 0.6;
      var sync = function () { player.classList.toggle('playing', !a.paused); btn.innerHTML = a.paused ? '&#9654;' : '&#10074;&#10074;'; btn.setAttribute('aria-label', a.paused ? 'Play' : 'Pause'); };
      a.addEventListener('play', sync); a.addEventListener('pause', sync);
      btn.addEventListener('click', function (e) { e.stopPropagation(); stopWaiting(); if (a.paused) a.play(); else a.pause(); });
      var waiting = false, kick = function () { stopWaiting(); a.play().catch(function () {}); };
      var stopWaiting = function () { if (!waiting) return; waiting = false; document.removeEventListener('pointerdown', kick, true); document.removeEventListener('keydown', kick, true); };
      if (sessionStorage.getItem('song-off') !== '1') {
        a.play().catch(function () { waiting = true; document.addEventListener('pointerdown', kick, true); document.addEventListener('keydown', kick, true); });
      }
      a.addEventListener('pause', function () { sessionStorage.setItem('song-off', '1'); });
      a.addEventListener('play', function () { sessionStorage.removeItem('song-off'); });
      sync();
    }
  }

  // ---- Switch friend code: click to copy
  document.querySelectorAll('.fcode').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var code = a.getAttribute('data-code'), sm = a.querySelector('small');
      var done = function () { a.classList.add('copied'); sm.textContent = 'copied!'; setTimeout(function () { a.classList.remove('copied'); sm.textContent = code; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, function () {}); else done();
    });
  });

  // ---- Poke + Wall
  var pokeBtn = $('.poke button'), pokeN = $('[data-pokes]'), wall = $('.wall-posts'), form = $('.wall-form');
  function setPokes(n) { if (pokeN) pokeN.textContent = n === 1 ? 'poked 1 time' : 'poked ' + n + ' times'; }
  function fmt(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString([], { month: 'numeric', day: 'numeric', year: 'numeric' }); }
  function render(posts) {
    if (!wall) return;
    wall.textContent = '';
    if (!posts.length) { var e = document.createElement('p'); e.className = 'empty'; e.textContent = 'no posts yet. be the first!'; wall.appendChild(e); return; }
    posts.forEach(function (p) {
      var row = document.createElement('div'); row.className = 'post';
      var av = document.createElement('span'); av.className = 'av'; av.textContent = (p.name || '?').trim().charAt(0).toUpperCase();
      var body = document.createElement('div');
      var who = document.createElement('b'); who.textContent = p.name;
      var when = document.createElement('small'); when.textContent = fmt(p.at);
      var txt = document.createElement('p'); txt.textContent = p.text;
      body.appendChild(who); body.appendChild(when); body.appendChild(txt);
      row.appendChild(av); row.appendChild(body); wall.appendChild(row);
    });
  }
  function call(method, body) {
    return fetch(API, { method: method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j; }); });
  }
  var posts = [];
  call('GET').then(function (d) { posts = d.posts || []; render(posts); setPokes(d.pokes || 0); })
    .catch(function () { if (wall) wall.innerHTML = '<p class="empty">the wall is offline right now.</p>'; if (pokeN) pokeN.textContent = ''; });

  if (pokeBtn) {
    if (localStorage.getItem('poked') === '1') { pokeBtn.textContent = 'u poked Ryan!'; }
    pokeBtn.addEventListener('click', function () {
      pokeBtn.disabled = true;
      call('POST', { op: 'poke' }).then(function (d) { setPokes(d.pokes); localStorage.setItem('poked', '1'); pokeBtn.textContent = 'u poked Ryan!'; })
        .catch(function () { pokeBtn.textContent = 'try again'; })
        .then(function () { setTimeout(function () { pokeBtn.disabled = false; }, 1500); });
    });
  }

  if (form) {
    var nameIn = form.querySelector('[name=name]'), textIn = form.querySelector('[name=text]'), msg = form.querySelector('.msg');
    nameIn.value = localStorage.getItem('wall-name') || '';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = form.querySelector('button'); b.disabled = true; msg.textContent = 'posting\u2026';
      call('POST', { op: 'post', name: nameIn.value, text: textIn.value })
        .then(function (d) { localStorage.setItem('wall-name', nameIn.value); posts.unshift(d.post); render(posts); textIn.value = ''; msg.textContent = 'posted!'; })
        .catch(function (err) { msg.textContent = err.message; })
        .then(function () { b.disabled = false; });
    });
  }
})();
