/* Docs site chrome: theme toggle, search (local index, no server), mobile nav, copy buttons, token filter. */
(function () {
  var KEY = 'monodot-docs-theme', html = document.documentElement;
  function apply(pref) {
    var t = pref === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : pref;
    html.setAttribute('data-theme', t);
    document.querySelectorAll('[data-set-theme]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-theme') === pref ? 'true' : 'false'); });
  }
  var pref = 'dark'; try { pref = localStorage.getItem(KEY) || 'dark'; } catch (e) {}
  apply(pref);
  document.querySelectorAll('[data-set-theme]').forEach(function (b) {
    b.addEventListener('click', function () { pref = b.getAttribute('data-set-theme'); try { localStorage.setItem(KEY, pref); } catch (e) {} apply(pref); });
  });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () { if (pref === 'system') apply(pref); });

  var menu = document.querySelector('.menu-btn'), side = document.querySelector('nav.side');
  if (menu) menu.addEventListener('click', function () { var o = side.classList.toggle('is-open'); menu.setAttribute('aria-expanded', o ? 'true' : 'false'); });

  document.querySelectorAll('main pre').forEach(function (pre) {
    if (pre.closest('.pg')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy';
    b.onclick = function () { navigator.clipboard && navigator.clipboard.writeText(pre.innerText.replace(/Copy$/, '')); b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); };
    pre.appendChild(b);
  });

  /* Search: title > heading > body. Index is a JS file so the site also works from file://. */
  var input = document.getElementById('q'), box = document.getElementById('q-results'), base = html.getAttribute('data-base') || '';
  var idx = window.__SEARCH || [], active = -1, hits = [];
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function snippet(text, terms) {
    var low = text.toLowerCase(), at = low.indexOf(terms[0]); if (at < 0) return esc(text.slice(0, 110));
    var s = Math.max(0, at - 40), out = esc((s ? '…' : '') + text.slice(s, s + 120));
    terms.forEach(function (t) { out = out.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); });
    return out;
  }
  function search(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean); if (!terms.length) return [];
    return idx.map(function (d) {
      var score = 0, t = d.t.toLowerCase(), hd = d.h.join(' ').toLowerCase(), x = d.x.toLowerCase();
      for (var i = 0; i < terms.length; i++) {
        var w = terms[i], s = 0;
        if (t === w) s += 40; else if (t.indexOf(w) === 0) s += 25; else if (t.indexOf(w) > -1) s += 15;
        if (hd.indexOf(w) > -1) s += 6;
        if (x.indexOf(w) > -1) s += 2;
        if (!s) return null; score += s;
      }
      return { d: d, score: score + (d.k === 'Component' ? 1 : 0), terms: terms };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 10);
  }
  function show() {
    hits = search(input.value); active = hits.length ? 0 : -1;
    box.hidden = !input.value.trim();
    box.innerHTML = hits.length ? hits.map(function (r, i) {
      return '<a role="option" id="q-o' + i + '" href="' + base + r.d.u + '"' + (i === active ? ' aria-selected="true"' : '') + '><span class="k">' + r.d.k + '</span><b>' + esc(r.d.t) + '</b><span class="s">' + snippet(r.d.x, r.terms) + '</span></a>';
    }).join('') : '<p class="none">No results for “' + esc(input.value) + '”</p>';
    input.setAttribute('aria-expanded', box.hidden ? 'false' : 'true');
    input.setAttribute('aria-activedescendant', active > -1 ? 'q-o' + active : '');
  }
  function move(d) {
    if (!hits.length) return; active = (active + d + hits.length) % hits.length;
    box.querySelectorAll('[role=option]').forEach(function (a, i) { if (i === active) { a.setAttribute('aria-selected', 'true'); a.scrollIntoView({ block: 'nearest' }); } else a.removeAttribute('aria-selected'); });
    input.setAttribute('aria-activedescendant', 'q-o' + active);
  }
  if (input) {
    input.addEventListener('input', show);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter' && active > -1) { e.preventDefault(); location.href = base + hits[active].d.u; }
      else if (e.key === 'Escape') { input.value = ''; show(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); } });
  }

  /* Tokens browser filter */
  var tf = document.getElementById('tok-q'), tg = document.getElementById('tok-group');
  if (tf) {
    var rows = document.querySelectorAll('#tok-table tbody tr'), count = document.getElementById('tok-count');
    var filter = function () {
      var q = tf.value.toLowerCase().trim(), g = tg.value, n = 0;
      rows.forEach(function (r) { var ok = (!g || r.getAttribute('data-g') === g) && (!q || r.textContent.toLowerCase().indexOf(q) > -1); r.hidden = !ok; if (ok) n++; });
      count.textContent = n + ' tokens';
    };
    tf.addEventListener('input', filter); tg.addEventListener('change', filter); filter();
    document.querySelectorAll('#tok-table [data-copy]').forEach(function (b) {
      b.addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(b.getAttribute('data-copy')); b.textContent = 'Copied'; setTimeout(function () { b.textContent = b.getAttribute('data-label'); }, 1200); });
    });
  }
})();
