/* Docs playground: controls generated from the .d.ts, live render in a themed canvas, JSX snippet,
   semantics list and an on-demand axe-core check. Classic script; needs React, ReactDOM, Monodot bundle, fixtures. */
(function () {
  var cfg = window.__PG; if (!cfg) return;
  var M = window.Monodot, h = React.createElement, fx = (window.MonodotDocsFixtures || {})[cfg.name];
  var root = document.getElementById('pg'); if (!root || !fx || !M[cfg.name]) { if (root) root.hidden = true; return; }
  var HIDE = { className: 1, id: 1, rel: 1, target: 1, value: 1, checked: 1, page: 1, as: 1, type: 1, onClick: 1, defaultValue: 0 };
  var state = Object.assign({}, fx.props);
  var theme = 'dark';
  var controls = cfg.controls.filter(function (c) { return !HIDE[c.name] && (c.name in state || c.required || c.kind === 'select' || c.kind === 'boolean'); });
  if ('children' in state && typeof state.children === 'string' && !controls.some(function (c) { return c.name === 'children'; })) controls.unshift({ name: 'children', kind: 'text', type: 'React.ReactNode', required: false });

  var form = root.querySelector('.pg-controls'), canvas = root.querySelector('.pg-canvas'), code = root.querySelector('.pg-code code');
  function field(c) {
    var row = document.createElement('label'); row.className = 'pg-row';
    var name = document.createElement('span'); name.className = 'pg-name'; name.textContent = c.name + (c.required ? '' : '?');
    var el;
    if (c.kind === 'boolean') { el = document.createElement('input'); el.type = 'checkbox'; el.checked = !!state[c.name]; el.onchange = function () { set(c.name, el.checked); }; }
    else if (c.kind === 'select') {
      el = document.createElement('select');
      var list = c.options.indexOf('') === -1 && !c.required ? [''].concat(c.options) : c.options;
      list.forEach(function (o) { var op = document.createElement('option'); op.value = o; op.textContent = o === '' ? '(default)' : o; el.appendChild(op); });
      el.value = state[c.name] == null ? '' : String(state[c.name]);
      el.onchange = function () { set(c.name, el.value === 'true' ? true : el.value === 'false' ? false : /^\d+$/.test(el.value) && c.options.every(function (o) { return o === '' || /^\d+$/.test(o); }) ? Number(el.value) : el.value); };
    } else {
      el = document.createElement('input'); el.type = c.kind === 'number' ? 'number' : 'text';
      el.value = state[c.name] == null ? '' : state[c.name];
      el.oninput = function () { set(c.name, c.kind === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value); };
    }
    el.className = 'pg-input'; el.setAttribute('aria-describedby', 'pg-type-' + c.name);
    var type = document.createElement('span'); type.className = 'pg-type'; type.id = 'pg-type-' + c.name; type.textContent = c.type;
    row.append(name, el, type); return row;
  }
  controls.forEach(function (c) { form.appendChild(field(c)); });
  if (!controls.length) form.innerHTML = '<p class="pg-empty">No simple props to control. See the examples below.</p>';

  function clean() {
    var p = {};
    Object.keys(state).forEach(function (k) { var v = state[k]; if (v === '' || v == null || (v === false && k !== 'open' && fx.props[k] !== true)) return; p[k] = v; });
    return p;
  }
  function set(k, v) {
    state[k] = v;
    var inp = form.querySelector('[aria-describedby="pg-type-' + k + '"]');
    if (inp) { if (inp.type === 'checkbox') inp.checked = !!v; else if (String(inp.value) !== String(v)) inp.value = v; }
    render();
  }

  var roots = [];
  function render() {
    var props = Object.assign(clean(), fx.data || {});
    if (fx.closes) props.onClose = function () { set(fx.closes, false); };
    var children = props.children; delete props.children;
    var C = M[cfg.name];
    var el = fx.render ? function () { return fx.render(C, Object.assign({}, props, children != null ? { children: children } : {}), h, M, set); } : function () { return h(C, props, children); };
    var themes = theme === 'both' ? ['dark', 'light'] : [theme];
    if (roots.length !== themes.length) {
      roots.forEach(function (r) { r.root.unmount(); }); canvas.innerHTML = ''; roots = [];
      themes.forEach(function (t) { var d = document.createElement('div'); d.className = 'pg-pane'; canvas.appendChild(d); roots.push({ el: d, root: ReactDOM.createRoot(d) }); });
    }
    canvas.className = 'pg-canvas' + (themes.length > 1 ? ' is-split' : '') + (fx.wide ? ' is-wide' : '');
    roots.forEach(function (r, i) {
      r.el.setAttribute('data-theme', themes[i]);
      r.root.render(h(M.ToastProvider || React.Fragment, null, h(el, { key: cfg.name + JSON.stringify(state) })));
    });
    code.textContent = jsx(cfg.name, clean(), fx.data || {}, fx);
    clearTimeout(render.t); render.t = setTimeout(semantics, 80);
  }

  function attr(k, v) {
    if (v === true) return k;
    if (v === false) return k + '={false}';
    if (typeof v === 'number') return k + '={' + v + '}';
    return k + '=' + JSON.stringify(String(v));
  }
  function jsx(name, p, data, f) {
    var children = p.children; delete p.children;
    var parts = Object.keys(p).map(function (k) { return attr(k, p[k]); }).concat(Object.keys(data).map(function (k) { return typeof data[k] === 'string' ? attr(k, data[k]) : k + '={' + k + '}'; }));
    if (f.closes) parts.push('onClose={() => set' + f.closes[0].toUpperCase() + f.closes.slice(1) + '(false)}');
    var one = '<' + name + (parts.length ? ' ' + parts.join(' ') : '');
    var long = one.length > 72;
    var open = long ? '<' + name + '\n  ' + parts.join('\n  ') + (children != null ? '\n>' : '\n') : one;
    var s = children != null ? open + (long ? '\n  ' + children + '\n' : '>' + children) + '</' + name + '>' : open + (long ? '/>' : ' />');
    var imp = 'import { ' + name + " } from '@studio/monodot-react" + (cfg.entry ? '/' + cfg.entry : '') + "';\n\n";
    return imp + s;
  }

  /* Semantics: role, accessible name and state of what the component rendered (a quick screen-reader view). */
  var ROLE = { BUTTON: 'button', A: 'link', SELECT: 'combobox', TEXTAREA: 'textbox', DIALOG: 'dialog', NAV: 'navigation', UL: 'list', OL: 'list', TABLE: 'table', PROGRESS: 'progressbar', OUTPUT: 'status', H1: 'heading', H2: 'heading', H3: 'heading', H4: 'heading', H5: 'heading', H6: 'heading', HEADER: 'banner', IMG: 'img', SVG: null };
  function roleOf(e) {
    var r = e.getAttribute('role'); if (r) return r === 'presentation' || r === 'none' ? null : r;
    if (e.tagName === 'INPUT') return { checkbox: 'checkbox', radio: 'radio', range: 'slider', file: 'button (file)' }[e.type] || 'textbox';
    if (e.tagName === 'A' && !e.hasAttribute('href')) return null;
    return ROLE[e.tagName] || null;
  }
  function nameOf(e) {
    var n = e.getAttribute('aria-label');
    if (!n && e.getAttribute('aria-labelledby')) n = e.getAttribute('aria-labelledby').split(' ').map(function (id) { var t = document.getElementById(id); return t ? t.textContent : ''; }).join(' ');
    if (!n && e.id) { var l = document.querySelector('label[for="' + e.id + '"]'); if (l) n = l.textContent; }
    if (!n && e.closest('label') && e.tagName === 'INPUT') n = e.closest('label').textContent;
    if (!n && e.tagName === 'TABLE') { var c = e.querySelector('caption'); n = c && c.textContent; }
    if (!n && /^(button|link|tab|menuitem|option|heading|switch|status)$/.test(roleOf(e))) n = e.textContent;
    if (!n && e.alt) n = e.alt;
    return (n || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  function stateOf(e) {
    var s = [];
    ['checked', 'selected', 'expanded', 'current', 'pressed', 'invalid', 'busy', 'disabled'].forEach(function (a) { var v = e.getAttribute('aria-' + a); if (v && v !== 'false') s.push(a + (v === 'true' ? '' : '=' + v)); else if (v === 'false' && /^(checked|expanded|pressed)$/.test(a)) s.push('not ' + a); });
    if (e.disabled) s.push('disabled'); if (e.checked) s.push('checked'); if (e.required) s.push('required');
    if (/^H[1-6]$/.test(e.tagName)) s.push('level ' + e.tagName[1]);
    return s.filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ');
  }
  function semantics() {
    var pane = canvas.firstElementChild; if (!pane) return;
    var rows = [];
    pane.querySelectorAll('*').forEach(function (e) {
      if (e.closest('[aria-hidden="true"]')) return;
      var r = roleOf(e); if (!r) return;
      rows.push('<tr><td><code>' + r + '</code></td><td>' + (esc(nameOf(e)) || '<span class="pg-warn">no name</span>') + '</td><td>' + esc(stateOf(e)) + '</td></tr>');
    });
    root.querySelector('.pg-sem tbody').innerHTML = rows.join('') || '<tr><td colspan="3">No roles exposed (static content).</td></tr>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* axe-core on demand (same engine as Storybook's a11y addon and the repo's Playwright tests). */
  var axeBtn = root.querySelector('.pg-axe'), axeOut = root.querySelector('.pg-axe-out');
  axeBtn.onclick = function () {
    axeBtn.disabled = true; axeOut.textContent = 'Running axe-core…';
    var go = function () {
      window.axe.run(canvas, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }).then(function (r) {
        axeBtn.disabled = false;
        axeOut.innerHTML = r.violations.length
          ? '<ul>' + r.violations.map(function (v) { return '<li><strong>' + esc(v.impact || '') + '</strong> ' + esc(v.help) + ' (' + v.nodes.length + ') <a href="' + esc(v.helpUrl) + '">rule</a></li>'; }).join('') + '</ul>'
          : 'No WCAG 2.2 AA violations in this state (' + r.passes.length + ' rules passed). Automated checks find roughly a third of issues: also test with a keyboard and a screen reader.';
      });
    };
    if (window.axe) return go();
    var s = document.createElement('script'); s.src = cfg.base + 'assets/axe.min.js'; s.onload = go; s.onerror = function () { axeOut.textContent = 'axe-core not found in this build.'; axeBtn.disabled = false; }; document.head.appendChild(s);
  };

  root.querySelectorAll('[data-pg-theme]').forEach(function (b) {
    b.onclick = function () { theme = b.getAttribute('data-pg-theme'); root.querySelectorAll('[data-pg-theme]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render(); };
  });
  root.querySelector('.pg-reset').onclick = function () { state = Object.assign({}, fx.props); form.querySelectorAll('.pg-row').forEach(function (r) { r.remove(); }); controls.forEach(function (c) { form.appendChild(field(c)); }); render(); };
  root.querySelector('.pg-copy').onclick = function (e) { navigator.clipboard && navigator.clipboard.writeText(code.textContent); e.target.textContent = 'Copied'; setTimeout(function () { e.target.textContent = 'Copy'; }, 1200); };
  render();
})();
